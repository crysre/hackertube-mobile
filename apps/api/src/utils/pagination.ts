import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { Buffer } from "node:buffer";

export function badRequest(): never {
  throw new HTTPException(400);
}
export const pageParams = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().min(1).max(4096).optional(),
  })
  .strict();
export const videoParams = pageParams
  .extend({
    category: z.string().trim().min(1).max(120).optional(),
    topic: z.string().trim().min(1).max(160).optional(),
    minDuration: z.coerce.number().int().nonnegative().max(604800).optional(),
    maxDuration: z.coerce.number().int().nonnegative().max(604800).optional(),
    sort: z.enum(["score", "published"]).optional(),
    q: z.string().trim().min(1).max(128).optional(),
  })
  .refine(
    (p) =>
      p.minDuration === undefined ||
      p.maxDuration === undefined ||
      p.minDuration <= p.maxDuration,
  );
export type VideoParams = z.infer<typeof videoParams>;
type Key = { id: string; value: string | number | null };
const token = z
  .object({
    scope: z.string(),
    id: z.string().max(240),
    value: z.union([z.string().max(100), z.number(), z.null()]),
  })
  .strict();
export function pagination(
  path: string,
  params: z.infer<typeof pageParams> & Record<string, unknown>,
) {
  const { cursor, limit, ...filters } = params;
  const scope = JSON.stringify([path, filters]);
  let after: Key | undefined;
  if (cursor) {
    try {
      const raw = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
      const key = token.parse(raw);
      if (key.scope !== scope) badRequest();
      after = key;
    } catch {
      badRequest();
    }
  }
  function page<T>(rows: T[], key: (r: T) => Key) {
    const data = rows.slice(0, limit);
    const last = data.at(-1);
    const nextCursor =
      rows.length > limit && last !== undefined
        ? Buffer.from(JSON.stringify({ scope, ...key(last) })).toString(
            "base64url",
          )
        : null;
    return { data, nextCursor };
  }
  return { after, page };
}
