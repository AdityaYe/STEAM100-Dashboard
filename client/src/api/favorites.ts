import api from "./axios";
import type { GameResponse } from "../types/api";

export const toggleFavoriteApi =
  async (data: {
    appId: number;
  }): Promise<{ favorited: boolean }> => {
    const res = await api.post(
      "/api/favorites",
      data
    );

    return res.data;
  };

// every favorite, also those no longer in the top 100
export const getFavoriteGames =
  async (): Promise<GameResponse> => {
    const res = await api.get(
      "/api/favorites/games"
    );

    return res.data;
  };

export const getFavorites =
  async (): Promise<number[]> => {
    const res = await api.get(
      "/api/favorites"
    );

    return res.data;
  };