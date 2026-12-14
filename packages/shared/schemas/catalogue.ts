import { z } from "zod";
import { videoPreview } from "./video";
function page<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), nextCursor: z.string().nullable() });
}
export const videoPage = page(videoPreview);
export const taxonomyPage = page(
  z.object({ id: z.string(), name: z.string() }),
);
export const mentionPage = page(
  z.object({
    commentId: z.number().int().positive(),
    author: z.string().nullable(),
    text: z.string().nullable(),
    stance: z.string(),
    storyTitle: z.string().nullable(),
    month: z.string().nullable(),
  }),
);
export const videoDetail = z.object({
  data: videoPreview.extend({
    summary: z.string().nullable(),
    whyHn: z.string().nullable(),
    availability: z.string(),
    topics: z.array(z.string()),
    categories: z.array(z.string()),
  }),
});
