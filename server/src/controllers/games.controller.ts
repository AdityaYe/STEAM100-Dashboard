import { Request, Response } from "express";

import {
  fetchGameDetails,
  fetchGamesByIds,
  fetchSteamGames,
  NO_FACTS,
} from "../services/games.service";
import { GameHistory } from "../models/GameHistory.models";
import { asyncHandler } from "../utils/asyncHandler";
import { getCountry } from "../utils/country";
import { logger } from "../utils/logger";

const PAGE_LIMIT = 10;

const SORT_FIELDS = [
  "ccu",
  "peak",
  "rating",
];

// repeated query params arrive as arrays; treat those as absent
const queryString = (value: unknown) =>
  typeof value === "string" ? value : "";

export const getTopGames = asyncHandler(
  async (req: Request, res: Response) => {
    res.set("Cache-Control", "public, max-age=30");

    const page = Math.max(
      1,
      Math.floor(Number(req.query.page)) || 1
    );
    const limit = PAGE_LIMIT;

    const search =
      queryString(req.query.search).toLowerCase();

    const sortBy =
      queryString(req.query.sortBy) || "ccu";

    const genres =
      queryString(req.query.genres)
        .split(",")
        .filter(Boolean);

    const order =
      req.query.order === "asc" ? "asc" : "desc";

    const { games, updatedAt } =
      await fetchSteamGames(getCountry(req));

    let filtered = [...games];

    if (search) {
      filtered = filtered.filter((game: any) =>
        game.name.toLowerCase().includes(search)
      );
    }

    if (genres.length > 0) {
      filtered = filtered.filter((game: any) =>
        game.genres?.some((genre: string) =>
          genres.includes(genre)
        )
      );
    }

    if (SORT_FIELDS.includes(sortBy)) {
      filtered.sort((a: any, b: any) =>
        order === "desc"
          ? b[sortBy] - a[sortBy]
          : a[sortBy] - b[sortBy]
      );
    }

    if (String(req.query.all) === "true") {
      return res.json({
        success: true,
        updatedAt,
        page,
        total: filtered.length,
        data: filtered,
      });
    }

    const start = (page - 1) * limit;

    const paginated = filtered.slice(
      start,
      start + limit
    );

    res.json({
      success: true,
      updatedAt,
      page,
      total: filtered.length,
      data: paginated,
    });
  }
);

export const getGameDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const country = getCountry(req);

    const [details, live] = await Promise.all([
      fetchGameDetails(id, country).catch((error: Error) => {
        logger.error("Steam details error:", error.message);
      }),
      fetchGamesByIds([id], country).catch((error: Error) => {
        logger.error("Steam live data error:", error.message);
      }),
    ]);

    res.json({
      ...(details ?? {
        name: "Game Details Unavailable",
        image: "",
        description: "Steam data not available",
        developers: [],
        publishers: [],
        genres: [],
        platforms: { windows: false, mac: false, linux: false },
        ...NO_FACTS,
      }),
      live: live?.games[0] ?? null,
      steamLink: `https://store.steampowered.com/app/${id}`,
    });
  }
);

export const getGameHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);

    const history = await GameHistory.find({
      appId: id,
    })
      .select("-_id date ccu")
      .sort({ date: 1 })
      .lean();

    res.json(history);
  }
);