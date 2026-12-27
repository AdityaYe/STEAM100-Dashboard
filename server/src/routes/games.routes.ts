import { Router } from "express";

import {
  getGameDetails,
  getGameHistory,
  getTopGames,
} from "../controllers/games.controller";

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

export default router;