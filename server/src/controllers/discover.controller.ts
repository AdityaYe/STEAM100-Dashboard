import { Request, Response } from "express";

import {
  fetchDeals,
  fetchNewReleases,
  searchGames,
} from "../services/discover.service";
import type { Game } from "../services/games.service";
import { asyncHandler } from "../utils/asyncHandler";
import { getCountry } from "../utils/country";

const sendList =
  (load: (country: string) => Promise<Game[]>) =>
  async (req: Request, res: Response) => {
    const games = await load(getCountry(req));

    res.set("Cache-Control", "public, max-age=300");
    res.json({ total: games.length, data: games });
  };

export const getDeals = asyncHandler(sendList(fetchDeals));

export const getNewReleases = asyncHandler(sendList(fetchNewReleases));

export const getSearch = asyncHandler(
  async (req: Request, res: Response) => {
    const { q } = req.query;
    const term = typeof q === "string" ? q.trim().slice(0, 60) : "";

    // one letter matches half of Steam
    const games = term.length < 2 ? [] : await searchGames(term, getCountry(req));

    res.json({ total: games.length, data: games });
  }
);
