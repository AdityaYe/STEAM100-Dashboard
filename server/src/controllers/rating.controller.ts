import { Response } from "express";

import { Rating } from "../models/Rating.models";
import { asyncHandler } from "../utils/asyncHandler";

export const upsertRating = asyncHandler(
  async (req: any, res: Response) => {
    const { appId, rating, recommended } = req.body;

    const update: any = {};
    const unset: any = {};

    if (rating) {
      update.rating = rating;
    } else if (rating !== undefined) {
      unset.rating = "";
    }

    if (recommended === null) {
      unset.recommended = "";
    } else if (recommended !== undefined) {
      update.recommended = recommended;
    }

    const payload: any = {};

    if (Object.keys(update).length) {
      payload.$set = update;
    }

    if (Object.keys(unset).length) {
      payload.$unset = unset;
    }

    const updated =
      await Rating.findOneAndUpdate(
        { userId: req.user._id, appId },
        payload,
        {
          upsert: true,
          returnDocument: "after",
        }
      );

    res.json(updated);
  }
);

export const getGameRatings = asyncHandler(
  async (req: any, res: Response) => {
    const appId = Number(req.params.appId);

    const countIf = (condition: object) => ({
      $sum: { $cond: [condition, 1, 0] },
    });

    const [[stats], userEntry] = await Promise.all([
      Rating.aggregate([
        { $match: { appId } },
        {
          $group: {
            _id: null,
            avg: { $avg: "$rating" },
            total: countIf({ $isNumber: "$rating" }),
            positive: countIf({ $eq: ["$recommended", true] }),
            negative: countIf({ $eq: ["$recommended", false] }),
          },
        },
      ]),
      req.user
        ? Rating.findOne({ userId: req.user._id, appId }).lean()
        : null,
    ]);

    const avg = stats?.avg ?? 0;
    const positive = stats?.positive ?? 0;
    const negative = stats?.negative ?? 0;
    const totalVotes = positive + negative;

    res.json({
      avgRating: Number(avg.toFixed(1)),
      total: stats?.total ?? 0,
      positive,
      negative,
      recommendPercent:
        totalVotes > 0
          ? Math.round((positive / totalVotes) * 100)
          : 50,
      userRating: userEntry?.rating ?? null,
      userRecommended: userEntry?.recommended ?? null,
    });
  }
);

export const clearRating = asyncHandler(
  async (req: any, res: Response) => {
    await Rating.findOneAndDelete({
      userId: req.user._id,
      appId: req.body.appId,
    });

    res.json({
      success: true,
    });
  }
);
