import { currentRegion } from "../../lib/region";
import type { PriceComparison } from "../../api/prices";
import type { GameDetails } from "../../types/api";

export interface BestOffer {
  price: number;
  store: string;
  url: string;
  discount: number;
  isFree: boolean;
}

export const getBestOffer = (
  game: GameDetails,
  prices?: PriceComparison
): BestOffer | null => {
  if (game.isFree) {
    return {
      price: 0,
      store: "Steam",
      url: game.steamLink,
      discount: 0,
      isFree: true,
    };
  }

  // other stores only give dollars, which cannot be compared with
  // Steam's own price for another country
  const cheapest =
    currentRegion.code === "US" ? prices?.offers[0] : undefined;

  if (
    cheapest &&
    (game.price === null || cheapest.price <= game.price)
  ) {
    return {
      price: cheapest.price,
      store: cheapest.store,
      url: cheapest.url,
      discount: cheapest.discount,
      isFree: false,
    };
  }

  if (game.price !== null) {
    return {
      price: game.price,
      store: "Steam",
      url: game.steamLink,
      discount: game.discount,
      isFree: false,
    };
  }

  return null;
};
