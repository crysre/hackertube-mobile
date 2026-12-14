import { expect, it } from "vitest";
import { postgres, connection } from "../scripts/postgres-local";
import { readDataset } from "../scripts/dataset";
import { publish } from "../scripts/publish";
import { createApp } from "../src";
import { videoPreview } from "@field/shared";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

it("deduplicates a release, preserves scores, atomically replaces associations and rejects invalid input", async () => {
  const dir = await mkdtemp(join(tmpdir(), "catalogue-fixture-"));
  const db = await postgres();
  try {
    const vid = "abcdefghijk";
    const v = {
      vid,
      title: "Test video",
      url: "https://www.youtube.com/watch?v=" + vid,
      channel: "Fixture",
      summary: "",
      why_hn: "",
      primary_topic: "physics",
      tags: ["mechanics"],
      content_type: "talk",
      level: "intro",
      shelf_life: "evergreen",
      categories: [{ id: "science" }],
      quote: null,
      hn: { recommenders: 2 },
      score: 2.75,
    };
    const save = (name: string, data: string | Buffer) =>
      writeFile(join(dir, name), data);
    const header =
      "{'descr': '<f2', 'fortran_order': False, 'shape': (1, 384), }\n";
    const matrix = Buffer.alloc(10 + header.length + 768);
    Buffer.from("934e554d50590100", "hex").copy(matrix);
    matrix.writeUInt16LE(header.length, 8);
    matrix.write(header, 10, "ascii");
    await Promise.all([
      save(
        "DATA.md",
        "Exported 2026-10-31. https://opendatacommons.org/licenses/by/1-0/",
      ),
      save("videos.jsonl", [v, v].map((r) => JSON.stringify(r)).join("\n")),
      save(
        "taxonomy.json",
        JSON.stringify({
          areas: [
            {
              id: "a",
              name: "Area",
              categories: [{ id: "science", name: "Science", description: "" }],
            },
          ],
        }),
      ),
      save("related.jsonl", JSON.stringify({ vid, related: [] })),
      save(
        "mentions.jsonl",
        JSON.stringify({
          vid,
          hn_comment_id: 1,
          hn_url: "https://news.ycombinator.com/item?id=1",
          author: "A",
          month: "2026-01",
          story_title: "Story",
          stance: "rec",
          why: "",
          text: "text",
          quote: "",
        }),
      ),
      save("embedding_ids.json", JSON.stringify([vid])),
      save("embeddings.npy", matrix),
    ]);
    const d = await readDataset(dir);
    expect(d.report.skipped).toBe(1);
    const run = (data: typeof d) =>
      db.transaction((tx) => publish(connection(tx), data));
    expect((await run(d)).imported.Video).toBe(1);
    expect((await run(d)).unchanged).toBe(true);
    expect((await db.query('SELECT score::float FROM "Video"')).rows).toEqual([
      { score: 2.75 },
    ]);
    await expect(
      run({ ...d, digest: "bad", embedding: () => "invalid" }),
    ).rejects.toThrow();
    expect((await run(d)).unchanged).toBe(true);
    await save("videos.jsonl", JSON.stringify({ ...v, tags: [] }));
    await run(await readDataset(dir));
    expect((await db.query('SELECT name FROM "Topic"')).rows).toEqual([
      { name: "physics" },
    ]);
    await save("videos.jsonl", "{}");
    await expect(readDataset(dir)).rejects.toThrow(/invalid/);
  } finally {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  }
}, 60000);
it.skipIf(!process.env.FIELDNOTES_TEST_DATA)(
  "publishes the complete publisher snapshot into PostgreSQL",
  async () => {
    const db = await postgres();
    try {
      const d = await readDataset(process.env.FIELDNOTES_TEST_DATA!);
      const report = await db.transaction((tx) => publish(connection(tx), d));
      expect(report.imported.Video).toBe(d.videos.length);
      expect(report.imported.VideoEmbedding).toBe(d.ids.length);
      const app = createApp(() => ({
        ...connection(db),
        close: async () => {},
      }));
      const env = {
        DATABASE_URL: "unused",
        PUBLIC_LIMIT: { limit: async () => ({ success: true }) },
      };
      const feed = await app.request("/api/v1/feed?limit=5", {}, env);
      expect(feed.status).toBe(200);
      const page = await feed.json();
      const first = videoPreview.parse(page.data[0]);
      expect(first.recommendationCount).toBeGreaterThan(0);
      const original = d.videos.find((v) => v.vid === first.id)!;
      expect(first.score).toBe(original.score);
      const details = await (
        await app.request("/api/v1/videos/" + first.id, {}, env)
      ).json();
      expect(details.data.whyHn).toBe(original.why_hn);
      const mentions = await (
        await app.request("/api/v1/videos/" + first.id + "/mentions", {}, env)
      ).json();
      expect(mentions.data[0].url).toMatch(
        /^https:\/\/news\.ycombinator\.com\/item\?id=/,
      );
    } finally {
      await db.close();
    }
  },
  300000,
);
