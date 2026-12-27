import { Router } from "express";

import {
  getFavorites,
  toggleFavorite,
} from "../controllers/favorite.controller";

import { protect } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { appIdSchema } from "../validators/game.schema";

const router = Router();

router.get(
  "/",
  protect,
  getFavorites
);

router.post(
  "/",
  protect,
  validate(appIdSchema),
  toggleFavorite
);

export default router;