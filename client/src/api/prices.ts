import axios from "axios";

const CHEAPSHARK = "https://www.cheapshark.com";
const API = `${CHEAPSHARK}/api/1.0`;

export interface StoreOffer {
  store: string;
  /** US cents */
  price: number;
  discount: number;
  url: string;
}

export interface PriceComparison {
  /** cheapest first */
  offers: StoreOffer[];
  /** lowest price ever seen in any tracked store */
  lowest: { price: number; date: string } | null;
}

const toCents = (dollars: string) =>
  Math.round(Number(dollars) * 100);

let stores: Promise<Map<string, string>> | null = null;

const getStores = () =>
  (stores ??= axios
    .get(`${API}/stores`)
    .then(
      ({ data }) =>
        new Map<string, string>(
          data.map((store: { storeID: string; storeName: string }) => [
            store.storeID,
            store.storeName,
          ])
        )
    )
    .catch((error) => {
      stores = null;
      throw error;
    }));

// CheapShark asks to be called from the visitor's browser when a game is
// opened, not in bulk, and that shop links go through its redirect.
export const getPrices = async (
  appId: number
): Promise<PriceComparison> => {
  const { data: matches } = await axios.get(`${API}/games`, {
    params: { steamAppID: appId },
    // 404 means no tracked store sells it, e.g. a free game
    validateStatus: (status) => status === 200 || status === 404,
  });

  if (!matches.length) {
    return { offers: [], lowest: null };
  }

  const [names, { data: game }] = await Promise.all([
    getStores(),
    axios.get(`${API}/games`, {
      params: { id: matches[0].gameID },
    }),
  ]);

  const offers: StoreOffer[] = game.deals.map(
    (deal: {
      storeID: string;
      dealID: string;
      price: string;
      savings: string;
    }) => ({
      store: names.get(deal.storeID) ?? "Other store",
      price: toCents(deal.price),
      discount: Math.round(Number(deal.savings)),
      // dealID arrives already URL-encoded
      url: `${CHEAPSHARK}/redirect?dealID=${deal.dealID}`,
    })
  );

  const low = game.cheapestPriceEver;

  return {
    offers: offers.sort((a, b) => a.price - b.price),
    lowest: low?.price
      ? {
          price: toCents(low.price),
          date: new Date(low.date * 1000).toISOString(),
        }
      : null,
  };
};
