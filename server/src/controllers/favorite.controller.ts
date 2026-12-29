import { Response } from "express";

import { Favorite } from "../models/Favorite.models";
import { fetchGamesByIds } from "../services/games.service";
import { asyncHandler } from "../utils/asyncHandler";
import { getCountry } from "../utils/country";


export const toggleFavorite = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const { appId } = req.body;


    const existing = await Favorite.findOne({
      userId,
      appId,
    });

    if (existing) {
      await existing.deleteOne();

      return res.json({
        favorited: false,
      });
    }

    await Favorite.create({
      userId,
      appId,
    });

    res.json({
      favorited: true,
    });
  }
);

const findFavoriteIds = async (userId: string) => {
  const favorites = await Favorite.find({ userId })
    .select("appId")
    .lean();

  return favorites.map((item) => item.appId);
};

export const getFavorites = asyncHandler(
  async (req: any, res: Response) => {
    res.json(await findFavoriteIds(req.user._id));
  }
);

export const getFavoriteGames = asyncHandler(
  async (req: any, res: Response) => {
    const { games, updatedAt } = await fetchGamesByIds(
      await findFavoriteIds(req.user._id),
      getCountry(req)
    );

    res.json({
      success: true,
      updatedAt,
      page: 1,
      total: games.length,
      data: games,
    });
  }
);
