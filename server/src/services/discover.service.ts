import axios from "axios";
import { logger } from "../utils/logger";
import {
  STEAM_API,
  STEAM_TIMEOUT,
  STORE_DATA_REQUEST,
  storeContext,
  toListedGames,
  type Game,
} from "./games.service";

const LIST_CACHE_TIME = 15 * 60 * 1000;
const SEARCH_CACHE_TIME = 5 * 60 * 1000;
const MAX_CACHED = 300;

const DEAL_COUNT = 200;
const MIN_DISCOUNT = 20;

const BESTSELLER_COUNT = 500;
const NEW_FOR_DAYS = 90;
// below this a review score says little
const MIN_REVIEWS = 50;

// Steam sort orders
const BY_POPULARITY = 10;
const BY_SALES = 12;

// Steam content flags: adults only, frequent sexual content
const ADULT_ONLY = [3, 4];

// Not every publisher sets those flags, so player tags count too. One tag
// alone is often a joke; Hentai or NSFW together with Sexual Content is not.
const EXPLICIT_TAGS = [9130, 24904];
const SEXUAL_CONTENT_TAG = 12095;

const isAdult = (item: any): boolean => {
  const flags: number[] = item.content_descriptorids ?? [];
  const tags: number[] = item.tagids ?? [];

  return (
    flags.some((id) => ADULT_ONLY.includes(id)) ||
    (tags.includes(SEXUAL_CONTENT_TAG) &&
      tags.some((id) => EXPLICIT_TAGS.includes(id)))
  );
};

interface Entry {
  games: Game[];
  loadedAt: number;
  pending?: Promise<Game[]> | undefined;
}

const lists = new Map<string, Entry>();

// Callers share one refresh, and the last list survives a Steam outage.
const cached = async (
  key: string,
  maxAge: number,
  load: () => Promise<Game[]>
): Promise<Game[]> => {
  const entry = lists.get(key) ?? { games: [], loadedAt: 0 };

  if (Date.now() - entry.loadedAt < maxAge) {
    return entry.games;
  }

  if (!lists.has(key)) {
    // drop the oldest: anyone can search for anything
    if (lists.size >= MAX_CACHED) {
      lists.delete(lists.keys().next().value!);
    }
    lists.set(key, entry);
  }

  entry.pending ??= load().finally(() => {
    entry.pending = undefined;
  });

  try {
    entry.games = await entry.pending;
    entry.loadedAt = Date.now();
  } catch (error) {
    logger.error(
      `Steam ${key} error:`,
      (error as Error).message
    );

    if (!entry.loadedAt) {
      throw new Error("Failed to load games from Steam");
    }
  }

  return entry.games;
};

const askSteam = async (
  method: string,
  country: string,
  input: object
) => {
  const { data } = await axios.get(
    `${STEAM_API}/IStoreQueryService/${method}/v1/`,
    {
      timeout: STEAM_TIMEOUT,
      params: {
        input_json: JSON.stringify({
          ...input,
          context: storeContext(country),
          data_request: STORE_DATA_REQUEST,
        }),
      },
    }
  );

  const items: any[] = data?.response?.store_items ?? [];

  return toListedGames(
    items.filter((item) => !isAdult(item)),
    country
  );
};

const queryStore = (
  country: string,
  count: number,
  sort: number,
  filters: object = {}
) =>
  askSteam("Query", country, {
    query: {
      start: 0,
      count,
      sort,
      filters: {
        released_only: true,
        type_filters: { include_games: true },
        ...filters,
      },
    },
  });

/** the most popular games on sale */
export const fetchDeals = (country: string) =>
  cached(`deals:${country}`, LIST_CACHE_TIME, async () => {
    const games = await queryStore(country, DEAL_COUNT, BY_POPULARITY, {
      price_filters: { min_discount_percent: MIN_DISCOUNT },
    });

    return games.filter((game) => game.discount > 0);
  });

/** best sellers released recently, best selling first */
export const fetchNewReleases = (country: string) =>
  cached(`new:${country}`, LIST_CACHE_TIME, async () => {
    const since = Date.now() - NEW_FOR_DAYS * 24 * 60 * 60 * 1000;
    const games = await queryStore(country, BESTSELLER_COUNT, BY_SALES);

    return games.filter(
      (game) =>
        game.reviewCount >= MIN_REVIEWS &&
        game.releasedAt !== null &&
        Date.parse(game.releasedAt) >= since
    );
  });

/** any game on Steam by name */
export const searchGames = (term: string, country: string) =>
  cached(
    `search:${country}:${term.toLowerCase()}`,
    SEARCH_CACHE_TIME,
    () =>
    askSteam("SearchSuggestions", country, {
      query_name: "search",
      search_term: term,
      max_results: 8,
      filters: { type_filters: { include_games: true } },
    })
  );
