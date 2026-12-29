export interface StoreFacts {
  isFree: boolean;
  /** US cents; null when the game cannot be bought */
  price: number | null;
  originalPrice: number | null;
  /** percent off right now, 0 when not on sale */
  discount: number;
  saleEnds: string | null;
  releasedAt: string | null;
  /** percent of Steam reviews that are positive, 0 without reviews */
  reviewScore: number;
  reviewCount: number;
  /** review score adjusted for few reviews; rank and judge by this one */
  rating: number;
}

export interface Game extends StoreFacts {
  appId: number;
  name: string;
  publisher: string;
  image: string;
  /** 0 when unknown (outside the top 100) */
  ccu: number;
  peak: number;
  weekly: {
    rank: number;
    lastRank: number | null;
  } | null;
  genres: string[];
}

export interface GameList {
  total: number;
  data: Game[];
}

export interface GameHistoryItem {
  date: string;
  ccu: number;
}

export interface GameResponse {
  success: boolean;
  updatedAt: string;
  page: number;
  total: number;
  data: Game[];
}

export interface RatingsData {
  avgRating: number;
  total: number;
  positive: number;
  negative: number;
  recommendPercent: number;
  userRating: number | null;
  userRecommended: boolean | null;
}

export interface GameDetails extends StoreFacts {
  /** players now, also for games outside the top 100 */
  live: Game | null;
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
  steamLink: string;
}