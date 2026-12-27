export interface Game {
  appId: number;
  name: string;
  publisher: string;
  image: string;
  ccu: number;
  peak: number;
  reviewScore: number;
  reviewCount: number;
  weekly: {
    rank: number;
    lastRank: number | null;
  } | null;
  genres: string[];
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

export interface GameDetails {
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
  discount: number;
  steamLink: string;
}