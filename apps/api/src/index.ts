import { Hono } from "hono";
import { logger } from "hono/logger";
import type { Health } from "@field/shared";
const app = new Hono();
app.use("*", logger());
app.get("/health", (c) =>
  c.json({ status: "ok", version: 1 } satisfies Health),
);
app.notFound((c) => c.json({ error: { code: "NOT_FOUND" } }, 404));
app.onError((_, c) => c.json({ error: { code: "INTERNAL_ERROR" } }, 500));
export default app;
