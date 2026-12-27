import { Response } from "express";

import { Favorite } from "../models/Favorite.models";
import { asyncHandler } from "../utils/asyncHandler";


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

export const getFavorites = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user._id;

    const favorites = await Favorite.find({
      userId,
    })
      .select("appId")
      .lean();

    res.json(
      favorites.map((item) => item.appId)
    );
  }
);