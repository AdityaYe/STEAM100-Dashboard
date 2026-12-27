import axios from "axios";
import { cache as detailsCache } from "../utils/cache";
import { logger } from "../utils/logger";

interface GameDetails {
  name: string;
  image: string;
  description: string;
  developers: string[];
  publishers: string[];
  genres: string[];
  releaseDate: string;
  platforms: {
    windows: boolean;
    mac: boolean;
    linux: boolean;
  };
  price: string;
  /** percent off right now, 0 when not on sale */
  discount: number;
  /** percent of Steam reviews that are positive, 0 without reviews */
  reviewScore: number;
  reviewCount: number;
}

interface WeeklyRank {
  rank: number;
  lastRank: number | null;
}

export interface Game {
  appId: number;
  name: string;
  publisher: string;
  image: string;
  genres: string[];
  /** players in game right now */
  ccu: number;
  /** highest concurrent player count today */
  peak: number;
  reviewScore: number;
  reviewCount: number;
  /** place in Steam's most played chart; null when not in its top 100 */
  weekly: WeeklyRank | null;
}

interface Snapshot {
  games: Game[];
  /** when Steam counted the players */
  updatedAt: string;
}

const STEAM_API = "https://api.steampowered.com";
const IMAGE_CDN =
  "https://shared.akamai.steamstatic.com/store_item_assets/";

// Steam recounts every 5 minutes; checking each minute picks that up quickly
const CACHE_TIME = 60 * 1000;
const DETAILS_CACHE_SECONDS = 6 * 60 * 60;
const WEEKLY_CACHE_SECONDS = 60 * 60;
const PLAYERS_CACHE_SECONDS = 5 * 60;
const LOOKUP_BATCH = 20;

const TAGS_PER_GAME = 20;
const STRONG_TAGS = 10;

// Steam store tag ids of the genres the client can filter by
const GENRE_TAGS: Record<number, string> = {
  9: "Strategy",
  19: "Action",
  21: "Adventure",
  122: "RPG",
  492: "Indie",
  597: "Casual",
  599: "Simulation",
  701: "Sports",
};

const STEAM_TIMEOUT = 10_000;

let cache: Snapshot | null = null;
let lastFetch = 0;
let pending: Promise<Snapshot> | null = null;

// concurrent callers share one refresh instead of each hitting Steam
export const fetchSteamGames = (): Promise<Snapshot> =>
  (pending ??= loadGames().finally(() => {
    pending = null;
  }));

const toGame = (
  appId: number,
  ccu: number,
  peak: number,
  weekly: Record<number, WeeklyRank>
): Game => {
  const details = detailsCache.get<GameDetails>(appId);

  return {
    appId,
    name: details?.name ?? `App ${appId}`,
    publisher: details?.publishers[0] ?? "Unknown",
    image: details?.image ?? "",
    genres: details?.genres ?? [],
    ccu,
    peak,
    reviewScore: details?.reviewScore ?? 0,
    reviewCount: details?.reviewCount ?? 0,
    weekly: weekly[appId] ?? null,
  };
};

const fetchPlayerCount = async (appId: number): Promise<number> => {
  const key = `players:${appId}`;
  const cached = detailsCache.get<number>(key);

  if (cached !== undefined) {
    return cached;
  }

  try {
    const { data } = await axios.get(
      `${STEAM_API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/`,
      { timeout: STEAM_TIMEOUT, params: { appid: appId } }
    );
    const players: number = data?.response?.player_count ?? 0;

    detailsCache.set(key, players, PLAYERS_CACHE_SECONDS);

    return players;
  } catch (error) {
    // the game still shows, just without a player count
    logger.warn(
      `Steam player count error for ${appId}:`,
      (error as Error).message
    );

    return 0;
  }
};

// Any games by id. Those outside the top 100 have no peak: Steam only
// publishes it for the chart.
export const fetchGamesByIds = async (
  appIds: number[]
): Promise<Snapshot> => {
  const { games: top, updatedAt } = await fetchSteamGames();
  const games = top.filter((game) => appIds.includes(game.appId));
  const others = appIds.filter(
    (appId) => !games.some((game) => game.appId === appId)
  );

  if (others.length) {
    const weekly = await fetchWeeklyRanks();

    for (let i = 0; i < others.length; i += LOOKUP_BATCH) {
      const batch = others.slice(i, i + LOOKUP_BATCH);

      const [players] = await Promise.all([
        Promise.all(batch.map(fetchPlayerCount)),
        loadMissingDetails(batch),
      ]);

      games.push(
        ...batch.map((appId, index) =>
          toGame(appId, players[index] ?? 0, 0, weekly)
        )
      );
    }
  }

  return { games, updatedAt };
};

const loadGames = async (): Promise<Snapshot> => {
  const now = Date.now();

  if (cache && now - lastFetch < CACHE_TIME) {
    return cache;
  }

  try {
    const { data } = await axios.get(
      `${STEAM_API}/ISteamChartsService/GetGamesByConcurrentPlayers/v1/`,
      { timeout: STEAM_TIMEOUT }
    );

    const ranks: any[] = data?.response?.ranks ?? [];

    if (!ranks.length) {
      throw new Error("Steam returned no games");
    }

    const [weekly] = await Promise.all([
      fetchWeeklyRanks(),
      loadMissingDetails(ranks.map((rank) => rank.appid)),
    ]);

    cache = {
      updatedAt: new Date(
        data.response.last_update * 1000
      ).toISOString(),
      games: ranks.map((rank) =>
        toGame(
          rank.appid,
          rank.concurrent_in_game,
          rank.peak_in_game,
          weekly
        )
      ),
    };
    lastFetch = now;

    return cache;
  } catch (error) {
    logger.error(
      "Steam charts error:",
      (error as Error).message
    );

    if (cache) {
      return cache;
    }

    throw new Error("Failed to fetch Steam games");
  }
};

// An extra: if it fails, the game list still loads without it.
const fetchWeeklyRanks = async (): Promise<
  Record<number, WeeklyRank>
> => {
  const cached =
    detailsCache.get<Record<number, WeeklyRank>>("weekly");

  if (cached) {
    return cached;
  }

  try {
    const { data } = await axios.get(
      `${STEAM_API}/ISteamChartsService/GetMostPlayedGames/v1/`,
      { timeout: STEAM_TIMEOUT }
    );

    const weekly = Object.fromEntries(
      data.response.ranks.map((item: any) => [
        item.appid,
        {
          rank: item.rank,
          // Steam sends no positive rank for games new to the chart
          lastRank:
            item.last_week_rank > 0 ? item.last_week_rank : null,
        },
      ])
    );

    detailsCache.set("weekly", weekly, WEEKLY_CACHE_SECONDS);

    return weekly;
  } catch (error) {
    logger.warn(
      "Steam weekly chart error:",
      (error as Error).message
    );

    return {};
  }
};

// Tags come strongest first. Weak ones are misleading (Counter-Strike has
// "Strategy"), so they only count when no strong tag is a genre.
const getGenres = (tags: number[]): string[] => {
  const toGenres = (ids: number[]) =>
    ids.flatMap((id) => GENRE_TAGS[id] ?? []);

  const strong = toGenres(tags.slice(0, STRONG_TAGS));

  return strong.length ? strong : toGenres(tags).slice(0, 1);
};

const toNames = (creators: { name: string }[] = []) =>
  creators.map((creator) => creator.name);

export const fetchGameDetails = async (
  appId: number
): Promise<GameDetails | undefined> => {
  await loadMissingDetails([appId]);

  return detailsCache.get<GameDetails>(appId);
};

// Store info rarely changes, so only games missing from the cache
// are looked up, all in one request.
const loadMissingDetails = async (appIds: number[]) => {
  const missing = appIds.filter(
    (appId) => !detailsCache.has(appId)
  );

  if (!missing.length) {
    return;
  }

  const { data } = await axios.get(
    `${STEAM_API}/IStoreBrowseService/GetItems/v1/`,
    {
      timeout: STEAM_TIMEOUT,
      params: {
        input_json: JSON.stringify({
          ids: missing.map((appid) => ({ appid })),
          context: { language: "english", country_code: "US" },
          data_request: {
            include_basic_info: true,
            include_assets: true,
            include_release: true,
            include_platforms: true,
            include_reviews: true,
            include_tag_count: TAGS_PER_GAME,
          },
        }),
      },
    }
  );

  for (const item of data?.response?.store_items ?? []) {
    if (!item.name) continue;

    const { asset_url_format: path, header } = item.assets ?? {};
    const info = item.basic_info ?? {};
    const released = item.release?.steam_release_date;
    const reviews = item.reviews?.summary_filtered;

    const details: GameDetails = {
      name: item.name,
      image:
        path && header
          ? IMAGE_CDN + path.replace("${FILENAME}", header)
          : "",
      description: info.short_description ?? "",
      developers: toNames(info.developers),
      publishers: toNames(info.publishers),
      genres: getGenres(item.tagids ?? []),
      releaseDate: released
        ? new Date(released * 1000).toLocaleDateString("en-US", {
            dateStyle: "medium",
            timeZone: "UTC",
          })
        : "N/A",
      platforms: {
        windows: !!item.platforms?.windows,
        mac: !!item.platforms?.mac,
        linux: !!item.platforms?.steamos_linux,
      },
      price: item.is_free
        ? "Free"
        : item.best_purchase_option?.formatted_final_price ?? "N/A",
      discount: item.best_purchase_option?.discount_pct ?? 0,
      reviewScore: reviews?.percent_positive ?? 0,
      reviewCount: reviews?.review_count ?? 0,
    };

    detailsCache.set(item.appid, details, DETAILS_CACHE_SECONDS);
  }
};
