import axios from "axios";
import { cache as detailsCache } from "../utils/cache";
import { DEFAULT_COUNTRY } from "../utils/country";
import { logger } from "../utils/logger";

/** store facts the client needs to judge a purchase */
interface StoreFacts {
  isFree: boolean;
  /** hundredths of the country's currency; null when not for sale there */
  price: number | null;
  originalPrice: number | null;
  /** percent off right now, 0 when not on sale */
  discount: number;
  /** ISO date, null when not on sale or Steam gives no end */
  saleEnds: string | null;
  /** ISO date, null when unknown */
  releasedAt: string | null;
  /** percent of Steam reviews that are positive, 0 without reviews */
  reviewScore: number;
  reviewCount: number;
  /** review score pulled towards 50 when there are few reviews */
  rating: number;
}

interface GameDetails extends StoreFacts {
  name: string;
  image: string;
  description: string;
  developers: string[];
  publishers: string[];
  genres: string[];
  platforms: {
    windows: boolean;
    mac: boolean;
    linux: boolean;
  };
}

interface WeeklyRank {
  rank: number;
  lastRank: number | null;
}

export interface Game extends StoreFacts {
  appId: number;
  name: string;
  publisher: string;
  image: string;
  genres: string[];
  /** players in game right now, 0 when not looked up */
  ccu: number;
  /** highest concurrent player count today */
  peak: number;
  /** place in Steam's most played chart; null when not in its top 100 */
  weekly: WeeklyRank | null;
}

interface Snapshot {
  games: Game[];
  /** when Steam counted the players */
  updatedAt: string;
}

export const STEAM_API = "https://api.steampowered.com";
const IMAGE_CDN =
  "https://shared.akamai.steamstatic.com/store_item_assets/";

// Steam recounts every 5 minutes; checking each minute picks that up quickly
const CACHE_TIME = 60 * 1000;
// prices and sales change, so not longer than an hour
const DETAILS_CACHE_SECONDS = 60 * 60;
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

export const STEAM_TIMEOUT = 10_000;

interface Refresh {
  snapshot?: Snapshot;
  loadedAt: number;
  pending?: Promise<Snapshot> | undefined;
}

// prices differ per country, so each has its own list
const refreshes = new Map<string, Refresh>();

const detailsKey = (appId: number, country: string) =>
  `${country}:${appId}`;

// concurrent callers share one refresh instead of each hitting Steam
export const fetchSteamGames = (
  country = DEFAULT_COUNTRY
): Promise<Snapshot> => {
  const refresh = refreshes.get(country) ?? { loadedAt: 0 };
  refreshes.set(country, refresh);

  return (refresh.pending ??= loadGames(refresh, country).finally(
    () => {
      refresh.pending = undefined;
    }
  ));
};

export const NO_FACTS: StoreFacts = {
  isFree: false,
  price: null,
  originalPrice: null,
  discount: 0,
  saleEnds: null,
  releasedAt: null,
  reviewScore: 0,
  reviewCount: 0,
  rating: 0,
};

const pickFacts = (details: StoreFacts): StoreFacts => ({
  isFree: details.isFree,
  price: details.price,
  originalPrice: details.originalPrice,
  discount: details.discount,
  saleEnds: details.saleEnds,
  releasedAt: details.releasedAt,
  reviewScore: details.reviewScore,
  reviewCount: details.reviewCount,
  rating: details.rating,
});

const toGame = (
  appId: number,
  ccu: number,
  peak: number,
  weekly: Record<number, WeeklyRank>,
  country: string
): Game => {
  const details = detailsCache.get<GameDetails>(
    detailsKey(appId, country)
  );

  return {
    appId,
    name: details?.name ?? `App ${appId}`,
    publisher: details?.publishers[0] ?? "Unknown",
    image: details?.image ?? "",
    genres: details?.genres ?? [],
    ccu,
    peak,
    ...(details ? pickFacts(details) : NO_FACTS),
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
  appIds: number[],
  country = DEFAULT_COUNTRY
): Promise<Snapshot> => {
  const { games: top, updatedAt } =
    await fetchSteamGames(country);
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
        loadMissingDetails(batch, country),
      ]);

      games.push(
        ...batch.map((appId, index) =>
          toGame(appId, players[index] ?? 0, 0, weekly, country)
        )
      );
    }
  }

  return { games, updatedAt };
};

// Games Steam already described in a store reply. Player counts are only
// known for the top 100; asking for each game would be a call apiece.
export const toListedGames = async (
  storeItems: any[],
  country: string
): Promise<Game[]> => {
  storeItems.forEach((item) => cacheDetails(item, country));

  const [{ games: top }, weekly] = await Promise.all([
    fetchSteamGames(country),
    fetchWeeklyRanks(),
  ]);

  return storeItems
    .filter((item) => detailsCache.has(detailsKey(item.appid, country)))
    .map(
      (item) =>
        top.find((game) => game.appId === item.appid) ??
        toGame(item.appid, 0, 0, weekly, country)
    );
};

const loadGames = async (
  refresh: Refresh,
  country: string
): Promise<Snapshot> => {
  const now = Date.now();

  if (
    refresh.snapshot &&
    now - refresh.loadedAt < CACHE_TIME
  ) {
    return refresh.snapshot;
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
      loadMissingDetails(
        ranks.map((rank) => rank.appid),
        country
      ),
    ]);

    refresh.snapshot = {
      updatedAt: new Date(
        data.response.last_update * 1000
      ).toISOString(),
      games: ranks.map((rank) =>
        toGame(
          rank.appid,
          rank.concurrent_in_game,
          rank.peak_in_game,
          weekly,
          country
        )
      ),
    };
    refresh.loadedAt = now;

    return refresh.snapshot;
  } catch (error) {
    logger.error(
      "Steam charts error:",
      (error as Error).message
    );

    if (refresh.snapshot) {
      return refresh.snapshot;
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
  appId: number,
  country = DEFAULT_COUNTRY
): Promise<GameDetails | undefined> => {
  await loadMissingDetails([appId], country);

  return detailsCache.get<GameDetails>(
    detailsKey(appId, country)
  );
};

// Same idea as SteamDB's rating: 95% of 20 reviews says less than 90% of
// 20,000, so few reviews pull the score towards 50.
export const toRating = (score: number, count: number) =>
  count
    ? Math.round(
        score - (score - 50) * 2 ** -Math.log10(count + 1)
      )
    : 0;

// what Steam has to include in a reply for cacheDetails to work
export const STORE_DATA_REQUEST = {
  include_basic_info: true,
  include_assets: true,
  include_release: true,
  include_platforms: true,
  include_reviews: true,
  include_tag_count: TAGS_PER_GAME,
};

export const storeContext = (country: string) => ({
  language: "english",
  country_code: country,
});

// Only games missing from the cache are looked up,
// all in one request.
const loadMissingDetails = async (
  appIds: number[],
  country: string
) => {
  const missing = appIds.filter(
    (appId) => !detailsCache.has(detailsKey(appId, country))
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
          context: storeContext(country),
          data_request: STORE_DATA_REQUEST,
        }),
      },
    }
  );

  (data?.response?.store_items ?? []).forEach((item: any) =>
    cacheDetails(item, country)
  );
};

const toIso = (seconds?: number) =>
  seconds ? new Date(seconds * 1000).toISOString() : null;

const cacheDetails = (item: any, country: string) => {
  // Steam sends no name for delisted games
  if (!item.name) return;

  const { asset_url_format: path, header } = item.assets ?? {};
  const info = item.basic_info ?? {};
  const reviews = item.reviews?.summary_filtered;
  const offer = item.best_purchase_option;
  const price = offer ? Number(offer.final_price_in_cents) : null;
  const reviewScore = reviews?.percent_positive ?? 0;
  const reviewCount = reviews?.review_count ?? 0;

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
    platforms: {
      windows: !!item.platforms?.windows,
      mac: !!item.platforms?.mac,
      linux: !!item.platforms?.steamos_linux,
    },
    isFree: !!item.is_free,
    price: item.is_free ? 0 : price,
    originalPrice: offer?.original_price_in_cents
      ? Number(offer.original_price_in_cents)
      : price,
    discount: offer?.discount_pct ?? 0,
    saleEnds: toIso(
      offer?.active_discounts?.[0]?.discount_end_date
    ),
    releasedAt: toIso(item.release?.steam_release_date),
    reviewScore,
    reviewCount,
    rating: toRating(reviewScore, reviewCount),
  };

  detailsCache.set(
    detailsKey(item.appid, country),
    details,
    DETAILS_CACHE_SECONDS
  );
};
