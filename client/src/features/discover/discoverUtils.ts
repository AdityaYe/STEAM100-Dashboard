import { GENRES } from "../../constants/genres";
import { formatCents } from "../../lib/format";
import { currentRegion } from "../../lib/region";
import type { Game } from "../../types/api";

export type DiscoverMode = "deals" | "new";

export type DealsSort = "rating" | "discount" | "price" | "ending";
export type NewSort = "selling" | "rating" | "newest";
export type DiscoverSort = DealsSort | NewSort;

export interface DiscoverFilters {
  genre: string;
  maxPrice: number | null;
  likedOnly: boolean;
  sort: DiscoverSort;
}

export interface SortOption<T extends string = DiscoverSort> {
  value: T;
  label: string;
  subtitleRank: string;
}

export const PAGE_SIZE = 24;
export const LIKED_RATING_THRESHOLD = 78;

// about this many dollars; the region turns it into a local amount
const VALID_MAX_PRICES = [5, 10, 20, 40] as const;

const toLocalCents = (dollars: number) =>
  dollars * currentRegion.unit * 100;

export const MAX_PRICE_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "", label: "Any" },
  ...VALID_MAX_PRICES.map((dollars) => ({
    value: String(dollars),
    label: formatCents(toLocalCents(dollars)),
  })),
];

export const DEALS_SORT_OPTIONS: ReadonlyArray<SortOption<DealsSort>> = [
  {
    value: "rating",
    label: "Best rated",
    subtitleRank: "Best rated first.",
  },
  {
    value: "discount",
    label: "Biggest discount",
    subtitleRank: "Biggest discounts first.",
  },
  {
    value: "price",
    label: "Lowest price",
    subtitleRank: "Lowest price first.",
  },
  {
    value: "ending",
    label: "Ending soon",
    subtitleRank: "Ending soonest first.",
  },
];

export const NEW_SORT_OPTIONS: ReadonlyArray<SortOption<NewSort>> = [
  {
    value: "selling",
    label: "Best selling",
    subtitleRank: "Best selling first.",
  },
  {
    value: "rating",
    label: "Best rated",
    subtitleRank: "Best rated first.",
  },
  {
    value: "newest",
    label: "Newest",
    subtitleRank: "Newest releases first.",
  },
];

export const getSortOptions = (
  mode: DiscoverMode
): ReadonlyArray<SortOption> =>
  mode === "deals" ? DEALS_SORT_OPTIONS : NEW_SORT_OPTIONS;

export const getDefaultSort = (mode: DiscoverMode): DiscoverSort =>
  mode === "deals" ? "rating" : "selling";

export const parseFilters = (
  searchParams: URLSearchParams,
  mode: DiscoverMode
): DiscoverFilters => {
  const rawGenre = searchParams.get("genre") ?? "";
  const genre = GENRES.includes(rawGenre) ? rawGenre : "";

  const rawMaxPrice = searchParams.get("maxPrice");
  const parsedPrice = rawMaxPrice ? Number(rawMaxPrice) : NaN;
  const maxPrice = (VALID_MAX_PRICES as readonly number[]).includes(parsedPrice)
    ? parsedPrice
    : null;

  const rawLiked = searchParams.get("liked");
  const likedOnly = rawLiked === "1" || rawLiked === "true";

  const rawSort = searchParams.get("sort");
  const validSorts = getSortOptions(mode).map((opt) => opt.value);
  const sort =
    rawSort && validSorts.includes(rawSort as DiscoverSort)
      ? (rawSort as DiscoverSort)
      : getDefaultSort(mode);

  return {
    genre,
    maxPrice,
    likedOnly,
    sort,
  };
};

export const countActiveFilters = (filters: DiscoverFilters): number =>
  (filters.genre ? 1 : 0) +
  (filters.maxPrice !== null ? 1 : 0) +
  (filters.likedOnly ? 1 : 0);

export const getSubtitle = (
  mode: DiscoverMode,
  sort: DiscoverSort
): string => {
  const options = getSortOptions(mode);
  const active =
    options.find((opt) => opt.value === sort) ?? options[0];
  const prefix =
    mode === "deals"
      ? "Popular Steam games on sale."
      : "Recent Steam best sellers.";
  return `${prefix} ${active.subtitleRank}`;
};

const getEffectivePrice = (game: Game): number => {
  if (game.isFree) return 0;
  return game.price ?? Number.POSITIVE_INFINITY;
};

const getFutureSaleEnd = (
  saleEnds: string | null,
  now: number
): number => {
  if (!saleEnds) return Number.POSITIVE_INFINITY;
  const ts = Date.parse(saleEnds);
  if (!Number.isFinite(ts) || ts <= now) {
    return Number.POSITIVE_INFINITY;
  }
  return ts;
};

const getReleaseTimestamp = (releasedAt: string | null): number => {
  if (!releasedAt) return Number.NEGATIVE_INFINITY;
  const ts = Date.parse(releasedAt);
  return Number.isFinite(ts) ? ts : Number.NEGATIVE_INFINITY;
};

export const filterAndSortGames = (
  games: Game[],
  filters: DiscoverFilters,
  mode: DiscoverMode,
  now: number
): Game[] => {
  const maxCents =
    filters.maxPrice !== null ? toLocalCents(filters.maxPrice) : null;

  const filtered = games.filter((game) => {
    if (filters.genre && !game.genres.includes(filters.genre)) {
      return false;
    }

    if (maxCents !== null && !game.isFree) {
      if (game.price === null || game.price > maxCents) {
        return false;
      }
    }

    if (filters.likedOnly && game.rating < LIKED_RATING_THRESHOLD) {
      return false;
    }

    return true;
  });

  if (mode === "new" && filters.sort === "selling") {
    return filtered;
  }

  const sorted = [...filtered];

  switch (filters.sort) {
    case "rating":
      sorted.sort(
        (a, b) =>
          b.rating - a.rating || b.reviewCount - a.reviewCount
      );
      break;
    case "discount":
      sorted.sort(
        (a, b) => b.discount - a.discount || b.rating - a.rating
      );
      break;
    case "price":
      sorted.sort(
        (a, b) =>
          getEffectivePrice(a) - getEffectivePrice(b) ||
          b.rating - a.rating
      );
      break;
    case "ending":
      sorted.sort(
        (a, b) =>
          getFutureSaleEnd(a.saleEnds, now) -
            getFutureSaleEnd(b.saleEnds, now) ||
          b.rating - a.rating
      );
      break;
    case "newest":
      sorted.sort(
        (a, b) =>
          getReleaseTimestamp(b.releasedAt) -
            getReleaseTimestamp(a.releasedAt) ||
          b.rating - a.rating
      );
      break;
    case "selling":
      break;
  }

  return sorted;
};
