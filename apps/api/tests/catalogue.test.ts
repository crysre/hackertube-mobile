import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src";
import { postgres, connection } from "../scripts/postgres-local";
import type { PGlite } from "@electric-sql/pglite";
import type { Bindings } from "../src/routes/catalogue";

let db: PGlite;
const close = vi.fn(async () => {});
const open = vi.fn(() => ({ ...connection(db), close }));
const app = createApp(open);
const env: Bindings = {
  DATABASE_URL: "unused",
  PUBLIC_LIMIT: { limit: async () => ({ success: true }) },
};
const get = (path: string) => app.request("/api/v1" + path, {}, env);
const ids = ["aaaaaaaaaaa", "bbbbbbbbbbb", "ccccccccccc", "ddddddddddd"];
beforeAll(async () => {
  db = await postgres();
  await db.exec(`INSERT INTO "DatasetVersion"(digest,"sourceUrl","exportedAt") VALUES ('fixture','urn:test',now());
 INSERT INTO "Category"(id,name,"areaId","areaName") VALUES ('science','Science','one','One'),('empty','Empty','one','One');
 INSERT INTO "Topic"(name) VALUES ('logic'),('math');
 INSERT INTO "Video"(id,title,url,summary,hn,score,"recommendationCount",digest,"updatedAt","durationSeconds","publishedAt")
 VALUES ('aaaaaaaaaaa','Vector calculus','urn:a','Linear algebra','{}',8.5,3,'fixture',now(),180,'2024-01-01'),
 ('bbbbbbbbbbb','Vector geometry','urn:b','Mathematics','{}',8.5,2,'fixture',now(),120,'2024-01-01'),
 ('ccccccccccc','Logic','urn:c','Reasoning','{}',1,1,'fixture',now(),NULL,NULL),
 ('ddddddddddd','Clock','urn:d','Timing','{}',0,0,'fixture',now(),300,NULL);
 INSERT INTO "_CategoryToVideo" VALUES ('science','aaaaaaaaaaa'),('science','bbbbbbbbbbb');
 INSERT INTO "VideoTopic" VALUES ('aaaaaaaaaaa','math'),('bbbbbbbbbbb','math');
 INSERT INTO "RelatedVideo" VALUES ('aaaaaaaaaaa','bbbbbbbbbbb',2),('aaaaaaaaaaa','ccccccccccc',1);
 INSERT INTO "HackerNewsMention" ("videoId","commentId",url,stance) VALUES ('aaaaaaaaaaa',1,'urn:1','rec'),('aaaaaaaaaaa',2,'urn:2','reference');`);
}, 30000);
afterAll(async () => {
  await db.close();
});
async function list(path: string) {
  const res = await get(path);
  expect(res.status).toBe(200);
  return res.json() as Promise<{
    data: { id: string; commentId?: number; sharedRecommenders?: number }[];
    nextCursor: string | null;
  }>;
}
describe("catalogue routes with PostgreSQL", () => {
  it.each(["score", "published"])(
    "walks tied and missing values once in %s order",
    async (sort) => {
      let path = "/videos?sort=" + sort + "&limit=1";
      const seen: string[] = [];
      for (let i = 0; i < 5; i++) {
        const result = await list(path);
        seen.push(...result.data.map((v) => v.id));
        if (!result.nextCursor) break;
        path = "/videos?sort=" + sort + "&limit=1&cursor=" + result.nextCursor;
      }
      expect(seen).toEqual(ids);
    },
  );
  it("filters recommendations, duration, categories and topics", async () => {
    expect((await list("/feed")).data.map((r) => r.id)).toEqual(
      ids.slice(0, 3),
    );
    expect(
      (
        await list("/categories/science/videos?topic=math&minDuration=121")
      ).data.map((r) => r.id),
    ).toEqual(ids.slice(0, 1));
    expect(
      (await list("/topics/math/videos?maxDuration=150")).data.map((r) => r.id),
    ).toEqual([ids[1]]);
    expect((await list("/categories/empty/videos")).data).toEqual([]);
  });
  it("matches full-text queries and handles empty results", async () => {
    expect((await list("/search?q=vectors")).data.map((r) => r.id)).toEqual(
      ids.slice(0, 2),
    );
    expect((await list("/search?q=notincatalogue")).data).toEqual([]);
    expect((await get("/search?q=logic")).headers.get("Cache-Control")).toBe(
      "no-store",
    );
  });
  it("serves details, related evidence, mention pages and taxonomy", async () => {
    const result = await (await get("/videos/" + ids[0])).json();
    expect(result.data).toMatchObject({
      topics: ["math"],
      categories: ["science"],
      score: 8.5,
      thumbnailUrl: expect.stringContaining(ids[0]!),
    });
    const related = await list("/videos/" + ids[0] + "/related?limit=1");
    expect(related.data[0]?.sharedRecommenders).toBe(2);
    expect(
      (
        await list(
          "/videos/" + ids[0] + "/related?limit=1&cursor=" + related.nextCursor,
        )
      ).data[0]?.id,
    ).toBe(ids[2]);
    const mentions = await list("/videos/" + ids[0] + "/mentions?limit=1");
    expect(
      (
        await list(
          "/videos/" + ids[0] + "/mentions?cursor=" + mentions.nextCursor,
        )
      ).data[0]?.commentId,
    ).toBe(1);
    for (const path of ["/categories", "/topics"]) {
      const first = await list(path + "?limit=1");
      expect(
        (await list(path + "?cursor=" + first.nextCursor)).data,
      ).toHaveLength(1);
    }
  });
  it("returns a random filtered video without caching", async () => {
    const res = await get("/discover?topic=math");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(ids.slice(0, 2)).toContain((await res.json()).data[0].id);
    expect((await get("/videos")).headers.get("Cache-Control")).toContain(
      "s-maxage",
    );
  });
  it.each([
    "/videos?limit=51",
    "/videos?limit=-1",
    "/search",
    "/search?q=",
    "/videos?sort=bad",
    "/feed?cursor=bad",
    "/videos?minDuration=10&maxDuration=1",
    "/videos/x",
    "/videos?limit=1&limit=2",
    "/discover?cursor=abc",
  ])("rejects invalid input %s", async (path) => {
    expect((await get(path)).status).toBe(400);
  });
  it("rejects cursor reuse with different filters", async () => {
    const page = await list("/videos?limit=1");
    expect(
      (await get("/videos?topic=math&cursor=" + page.nextCursor)).status,
    ).toBe(400);
  });
  it.each([
    "/videos/zzzzzzzzzzz",
    "/videos/zzzzzzzzzzz/related",
    "/categories/missing/videos",
    "/topics/missing/videos",
  ])("reports a missing parent for %s", async (path) => {
    expect((await get(path)).status).toBe(404);
  });
  it("limits requests before opening a database connection", async () => {
    open.mockClear();
    const res = await app.request(
      "/api/v1/feed",
      {},
      { ...env, PUBLIC_LIMIT: { limit: async () => ({ success: false }) } },
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(open).not.toHaveBeenCalled();
  });
  it("closes the reader and sanitises database failures", async () => {
    const close = vi.fn(async () => {});
    const broken = createApp(() => ({
      query: async () => {
        throw Error("private detail");
      },
      close,
    }));
    const res = await broken.request("/api/v1/videos", {}, env);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: { code: "INTERNAL_ERROR" } });
    expect(close).toHaveBeenCalledOnce();
  });
});

it("serves an edge cache hit without opening the database and still applies the rate limit", async () => {
  const stored = new Map<string, Response>();
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(job: Promise<unknown>) {
      pending.push(job);
    },
    passThroughOnException() {},
    props: {},
  };
  vi.stubGlobal("caches", {
    default: {
      match: async (key: string) => stored.get(key)?.clone(),
      put: async (key: string, response: Response) => {
        stored.set(key, response);
      },
    },
  });
  try {
    open.mockClear();
    const url = "https://fieldnotes.example/api/v1/feed?limit=1";
    const first = await app.fetch(new Request(url), env, ctx);
    await Promise.all(pending);
    const second = await app.fetch(new Request(url), env, ctx);
    expect(await second.json()).toEqual(await first.json());
    expect(second.headers.get("Cache-Control")).toContain("public");
    expect(open).toHaveBeenCalledTimes(1);
    const denied = await app.fetch(
      new Request(url),
      { ...env, PUBLIC_LIMIT: { limit: async () => ({ success: false }) } },
      ctx,
    );
    expect(denied.status).toBe(429);
  } finally {
    vi.unstubAllGlobals();
  }
});
