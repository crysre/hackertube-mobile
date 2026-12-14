import { z } from "zod";

export const youtubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/);

export const videoPreview = z.object({
  id: youtubeId,
  title: z.string(),
  channelName: z.string().nullable(),
  thumbnailUrl: z.url().nullable(),
  durationSeconds: z.number().int().nonnegative().nullable(),
  recommendationCount: z.number().int().nonnegative(),
  score: z.number(),
  availability: z.string().optional(),
  primaryTopic: z.string().nullable().optional(),
  topics: z.array(z.string()).optional(),
});
