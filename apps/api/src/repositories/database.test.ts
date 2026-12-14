import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { database } from "./database";

describe("database bindings", () => {
  it.each([
    {},
    { DATABASE_URL: "invalid" },
    { DATABASE_URL: "https://example.com/catalog" },
    { DATABASE_URL: "postgresql://localhost" },
  ])("rejects invalid configuration before connecting", (env) => {
    expect(() => database(env)).toThrow(ZodError);
  });
});
