import { z } from "zod";

export const appIdSchema = z.object({
  appId: z.coerce.number().int().positive(),
});

// 0 or null clears the field
export const ratingSchema = appIdSchema
  .extend({
    rating: z.number().int().min(0).max(5).nullable().optional(),
    recommended: z.boolean().nullable().optional(),
  })
  .refine(
    (body) =>
      body.rating !== undefined ||
      body.recommended !== undefined,
    "rating or recommended is required"
  );
