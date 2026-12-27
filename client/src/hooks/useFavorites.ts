import { useCallback } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";

import { getErrorMessage } from "../api/axios";
import {
  getFavorites,
  toggleFavoriteApi,
} from "../api/favorites";
import { useProtectedAction } from "./useProtectedAction";

const NO_FAVORITES: number[] = [];

export const useFavorites = () => {
  const queryClient = useQueryClient();
  const { user, runProtected } = useProtectedAction();
  const userId = user?._id;

  const { data, isLoading } = useQuery({
    queryKey: ["favorites", userId],
    queryFn: getFavorites,
    enabled: !!userId,
  });

  const toggleFavorite = useCallback(
    (appId: number) =>
      runProtected(async () => {
        try {
          const { favorited } = await toggleFavoriteApi({ appId });

          queryClient.setQueryData<number[]>(
            ["favorites", userId],
            (current = []) => {
              const others = current.filter((id) => id !== appId);
              return favorited ? [...others, appId] : others;
            }
          );

          toast.success(
            favorited
              ? "Added to favorites"
              : "Removed from favorites"
          );
        } catch (error) {
          toast.error(
            getErrorMessage(error, "Failed to update favorites")
          );
        }
      }),
    [queryClient, runProtected, userId]
  );

  return {
    userId,
    favorites: data ?? NO_FAVORITES,
    isLoading,
    toggleFavorite,
  };
};
