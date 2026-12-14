import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { Health } from "@field/shared";
import { database } from "./repositories/database";
import type { Reader } from "./repositories/catalogue";
import { routes, type Bindings } from "./routes/catalogue";
import { publicAccess, publicCache } from "./middleware/public";

export function createApp(open: (env: Bindings) => Reader) {
  const app = new Hono<{ Bindings: Bindings }>();
  app.use("*", async (c, next) => {
    const start = Date.now();
    await next();
    console.info(
      JSON.stringify({
        method: c.req.method,
        route: c.req.routePath,
        status: c.res.status,
        ms: Date.now() - start,
      }),
    );
  });
  app.use("/health", (c, next) =>
    c.env?.PUBLIC_LIMIT ? publicAccess(c, next) : next(),
  );
  app.get("/health", (c) =>
    c.json({ status: "ok", version: 1 } satisfies Health),
  );
  app.use("/api/v1/*", publicAccess, publicCache);
  app.route("/api/v1", routes(open));
  app.notFound((c) => c.json({ error: { code: "NOT_FOUND" } }, 404));
  app.onError((err, c) => {
    const status = err instanceof HTTPException ? err.status : 500;
    c.header("Cache-Control", "no-store");
    return c.json(
      {
        error: {
          code:
            status === 400
              ? "INVALID_REQUEST"
              : status === 404
                ? "NOT_FOUND"
                : "INTERNAL_ERROR",
        },
      },
      status,
    );
  });
  return app;
}
export default createApp((env) => {
  const client = database(env);
  return {
    query: (q) => client.$queryRaw(q),
    close: () => client.$disconnect(),
  };
});
