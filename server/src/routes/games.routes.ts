import { Router } from "express";

import {
  getGameDetails,
  getGameHistory,
  getTopGames,
} from "../controllers/games.controller";

import {
  getDeals,
  getNewReleases,
  getSearch,
} from "../controllers/discover.controller";

import { requireNumericId } from "../middleware/requireNumericId.middleware";

const router = Router();

router.param("id", requireNumericId);

router.get(
  "/games",
  getTopGames
);

router.get(
  "/game/:id",
  getGameDetails
);

router.get(
  "/game/:id/history",
  getGameHistory
);

router.get(
  "/deals",
  getDeals
);

router.get(
  "/new",
  getNewReleases
);

router.get(
  "/search",
  getSearch
);

export default router;