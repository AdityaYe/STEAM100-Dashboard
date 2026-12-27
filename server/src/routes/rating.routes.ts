import { Router } from "express";

import {
  upsertRating,
  getGameRatings,
  clearRating,
} from "../controllers/rating.controller";


import { protect, optionalAuth } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { requireNumericId } from "../middleware/requireNumericId.middleware";
import { appIdSchema, ratingSchema } from "../validators/game.schema";

const router = Router();

router.param("appId", requireNumericId);

router.get(
  "/:appId",
  optionalAuth,
  getGameRatings
);

router.post(
  "/",
  protect,
  validate(ratingSchema),
  upsertRating
);

router.delete(
  "/",
  protect,
  validate(appIdSchema),
  clearRating
);

export default router;