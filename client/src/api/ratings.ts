import api from "./axios";
import type { RatingsData } from "../types/api";

interface RatingPayload {
  appId: number;
  rating?: number;
  recommended?: boolean | null;
}

export const submitRating =
  async (
    data: RatingPayload
  ) => {
    const res = await api.post(
      "/api/ratings",
      data
    );

    return res.data;
  };

export const getRatings =
  async (
    appId: number
  ): Promise<RatingsData> => {
    const res = await api.get(
      `/api/ratings/${appId}`
    );

    return res.data;
  };