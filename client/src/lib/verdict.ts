import type { StoreFacts } from "../types/api";
import { formatCents, formatUsd } from "./format.ts";

export type VerdictTone = "good" | "wait" | "bad" | "neutral";

export interface Verdict {
  tone: VerdictTone;
  label: string;
  /** why, in plain words, most important first */
  reasons: string[];
}

const MIN_REVIEWS = 50;
// SteamDB-style rating, roughly Steam's "Very Positive" and "Mixed"
const LIKED = 78;
const DISLIKED = 60;
// within 10% of the all-time low counts as the low
const NEAR_LOW = 1.1;
// clearly cheaper before: waiting usually pays off
const WAS_CHEAPER = 1.3;

/**
 * Should you buy it now? Uses only facts shown on the page.
 * bestPrice and lowest are US cents; leave them out while unknown.
 * Prices are compared in dollars only, never across currencies.
 */
export const getVerdict = (
  game: StoreFacts,
  prices: {
    bestPrice?: number;
    lowest?: number;
    onSale?: boolean;
  } = {}
): Verdict => {
  const { rating, reviewScore, reviewCount } = game;
  const { lowest } = prices;
  const price = prices.bestPrice ?? game.price;

  if (!game.isFree && price === null) {
    return {
      tone: "neutral",
      label: "Not for sale",
      reasons: ["This game cannot be bought right now"],
    };
  }

  const reviews = `${reviewScore}% of ${reviewCount.toLocaleString("en-US")} reviews are positive`;

  if (reviewCount < MIN_REVIEWS) {
    return {
      tone: "neutral",
      label: "Too early to tell",
      reasons: ["Not enough reviews yet"],
    };
  }

  if (rating < DISLIKED) {
    return {
      tone: "bad",
      label: game.isFree ? "Probably skip" : "Not worth it",
      reasons: [`Only ${reviews}`],
    };
  }

  const liked = rating >= LIKED;
  const opinion = liked ? reviews : `Opinions are split: ${reviews}`;

  if (game.isFree || price === null) {
    return {
      tone: liked ? "good" : "neutral",
      label: liked ? "Worth playing" : "Worth a try",
      reasons: [opinion, "Free to play"],
    };
  }

  const atLow = lowest !== undefined && price <= lowest * NEAR_LOW;
  const wasCheaper =
    lowest !== undefined && price > lowest * WAS_CHEAPER;
  const onSale = prices.onSale ?? game.discount > 0;

  const priceReason = atLow
    ? "At or near its lowest price ever"
    : wasCheaper
    ? `Has been as low as ${formatUsd(lowest)}`
    : onSale && game.discount > 0
    ? `Down from ${formatCents(game.originalPrice!)}`
    : onSale
    ? "On sale"
    : "At full price";

  const reasons = [opinion, priceReason];

  if (!liked) {
    return {
      tone: atLow && onSale ? "neutral" : "wait",
      label:
        atLow && onSale
          ? "Only if it's your genre"
          : onSale
          ? "Wait for a bigger sale"
          : "Wait for a sale",
      reasons,
    };
  }

  if (atLow) {
    return { tone: "good", label: "Buy now", reasons };
  }

  if (onSale) {
    return { tone: "good", label: "Good deal", reasons };
  }

  return wasCheaper
    ? { tone: "wait", label: "Wait for a sale", reasons }
    : { tone: "good", label: "Worth buying", reasons };
};
