import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import { youtubeId } from "@field/shared";
import { badRequest, pageParams, videoParams } from "../utils/pagination";
import {
  detail,
  exists,
  mentions,
  taxonomy,
  videos,
  type Reader,
} from "../repositories/catalogue";

export type Bindings = {
  DATABASE_URL: string;
  PUBLIC_LIMIT: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
};
type Env = { Bindings: Bindings };
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) badRequest();
  return result.data;
}
export function routes(open: (env: Bindings) => Reader) {
  const app = new Hono<Env>();
  async function read<T>(c: Context<Env>, fn: (db: Reader) => Promise<T>) {
    const db = open(c.env);
    try {
      return c.json(await fn(db));
    } finally {
      await db.close();
    }
  }
  for (const mode of ["feed", "videos", "search", "discover"] as const) {
    app.get("/" + mode, (c) => {
      const p = parse(videoParams, c.req.query());
      if (mode === "search" && !p.q) badRequest();
      if (mode === "discover" && (p.cursor || p.sort || c.req.query("limit")))
        badRequest();
      return read(c, (db) => videos(db, c.req.path, p, mode));
    });
  }
  app.get("/videos/:id", (c) => {
    const id = parse(youtubeId, c.req.param("id"));
    parse(z.object({}).strict(), c.req.query());
    return read(c, (db) => detail(db, id));
  });
  for (const kind of ["related", "mentions"] as const) {
    app.get("/videos/:id/" + kind, (c) => {
      const id = parse(youtubeId, c.req.param("id"));
      const p = parse(pageParams, c.req.query());
      return read(c, async (db) => {
        await exists(db, "video", id);
        return kind === "mentions"
          ? mentions(db, c.req.path, p, id)
          : videos(db, c.req.path, p, "related", id);
      });
    });
  }
  for (const kind of ["category", "topic"] as const) {
    const prefix = kind === "category" ? "/categories" : "/topics";
    app.get(prefix, (c) => {
      const p = parse(pageParams, c.req.query());
      return read(c, (db) => taxonomy(db, c.req.path, p, kind === "category"));
    });
    app.get(prefix + "/:id/videos", (c) => {
      const id = parse(
        z
          .string()
          .min(1)
          .max(kind === "category" ? 120 : 160),
        c.req.param("id"),
      );
      const p = parse(videoParams, c.req.query());
      if (p[kind] && p[kind] !== id) badRequest();
      return read(c, async (db) => {
        await exists(db, kind, id);
        return videos(db, c.req.path, { ...p, [kind]: id }, "videos");
      });
    });
  }
  return app;
}
