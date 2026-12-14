import type { MiddlewareHandler } from "hono";
import type { Bindings } from "../routes/catalogue";
type Env = { Bindings: Bindings };
export const publicAccess: MiddlewareHandler<Env> = async (c, next) => {
  c.header("Cache-Control", "no-store");
  const limiter = c.env?.PUBLIC_LIMIT;
  if (!limiter) return c.json({ error: { code: "SERVICE_UNAVAILABLE" } }, 503);
  const { success } = await limiter.limit({
    key: c.req.header("CF-Connecting-IP") ?? "local",
  });
  if (!success) {
    c.header("Retry-After", "60");
    return c.json({ error: { code: "RATE_LIMITED" } }, 429);
  }
  return next();
};
export const publicCache: MiddlewareHandler<Env> = async (c, next) => {
  const url = new URL(c.req.url);
  if (
    url.search.length > 4096 ||
    [...url.searchParams.keys()].some(
      (k) => url.searchParams.getAll(k).length > 1,
    )
  )
    return c.json({ error: { code: "INVALID_REQUEST" } }, 400);
  const cacheable =
    c.req.method === "GET" &&
    !url.pathname.endsWith("/discover") &&
    !url.searchParams.has("q");
  const cache = (
    globalThis as typeof globalThis & { caches?: { default?: Cache } }
  ).caches?.default;
  url.searchParams.sort();
  const key = url.toString();
  if (cacheable && cache) {
    try {
      const hit = await cache.match(key);
      if (hit) return hit;
    } catch {
      /* Serve the database response if edge cache is unavailable. */
    }
  }
  await next();
  if (!cacheable || c.res.status !== 200) {
    c.header("Cache-Control", "no-store");
    return;
  }
  c.header("Cache-Control", "public, max-age=60, s-maxage=300");
  if (cache) {
    const copy = c.res.clone();
    c.executionCtx.waitUntil(cache.put(key, copy).catch(() => {}));
  }
};
