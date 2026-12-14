import { z } from "zod";
export const healthSchema = z.object({
  status: z.literal("ok"),
  version: z.literal(1),
});
