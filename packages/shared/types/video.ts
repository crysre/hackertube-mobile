import type { z } from "zod";
import type { videoPreview } from "../schemas/video";

export type VideoPreview = z.infer<typeof videoPreview>;
