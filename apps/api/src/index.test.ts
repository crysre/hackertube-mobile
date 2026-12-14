import { describe, expect, it } from "vitest";
import { healthSchema } from "@field/shared";
import app from "./index";
describe("Worker", () => {
  it("reports liveness without a database binding", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(healthSchema.safeParse(await res.json()).success).toBe(true);
  });
  it("returns a structured 404", async () => {
    const res = await app.request("/missing");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: "NOT_FOUND" } });
  });
});
