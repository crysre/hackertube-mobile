import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { youtubeId } from "@field/shared";

const name = z.string().trim().min(1);
const count = z.number().int().nonnegative();
const video = z.object({
  vid: youtubeId,
  url: z.url(),
  title: name,
  channel: name,
  summary: z.string(),
  why_hn: z.string(),
  primary_topic: name,
  content_type: name,
  level: name,
  shelf_life: name,
  tags: z.array(name),
  categories: z.array(z.object({ id: name })),
  quote: z
    .object({
      text: z.string(),
      hn_comment_id: count,
      year: z.union([z.string(), count]),
    })
    .nullable(),
  hn: z.object({ recommenders: count }).passthrough(),
  score: z.number().finite(),
});
const mention = z.object({
  vid: youtubeId,
  hn_comment_id: count.positive(),
  hn_url: z.url(),
  author: z.string(),
  month: z.string(),
  story_title: z.string(),
  stance: name,
  why: z.string(),
  quote: z.string(),
  text: z.string(),
});
const graph = z.object({
  vid: youtubeId,
  related: z.array(
    z.object({ vid: youtubeId, shared_recommenders: count.positive() }),
  ),
});
const taxonomy = z.object({
  areas: z.array(
    z.object({
      id: name,
      name,
      categories: z.array(
        z.object({ id: name, name, description: z.string() }),
      ),
    }),
  ),
});

export async function readDataset(dir: string) {
  const hash = createHash("sha256");
  async function file(filename: string) {
    const bytes = await readFile(join(dir, filename));
    hash.update(filename + "\0" + bytes.length + "\0");
    hash.update(bytes);
    return bytes;
  }
  const report = { invalid: 0, skipped: 0, errors: [] as string[] };
  function invalid(location: string) {
    report.invalid++;
    if (report.errors.length < 12) report.errors.push(location);
  }
  async function lines<T>(
    filename: string,
    schema: z.ZodType<T>,
    key: (r: T) => string,
  ) {
    const rows = new Map<string, T>();
    const content = (await file(filename))
      .toString("utf8")
      .trimEnd()
      .split("\n");
    for (const [i, line] of content.entries()) {
      try {
        const row = schema.parse(JSON.parse(line));
        const id = key(row);
        if (rows.has(id)) {
          if (JSON.stringify(rows.get(id)) !== JSON.stringify(row))
            invalid(filename + " conflicting key at line " + (i + 1));
          else report.skipped++;
          continue;
        }
        rows.set(id, row);
      } catch {
        invalid(filename + " line " + (i + 1));
      }
    }
    return [...rows.values()];
  }
  const doc = (await file("DATA.md")).toString("utf8");
  const date = /Exported (\d{4}-\d{2}-\d{2})\./.exec(doc)?.[1];
  if (!date || !doc.includes("opendatacommons.org/licenses/by/1-0/"))
    throw Error(
      "Review changed publisher documentation or licence before importing",
    );
  const categories = taxonomy
    .parse(JSON.parse((await file("taxonomy.json")).toString()))
    .areas.flatMap((a) =>
      a.categories.map((c) => ({ ...c, areaId: a.id, areaName: a.name })),
    );
  const videos = await lines("videos.jsonl", video, (r) => r.vid);
  const mentions = await lines(
    "mentions.jsonl",
    mention,
    (r) => r.vid + "/" + r.hn_comment_id,
  );
  const related = await lines("related.jsonl", graph, (r) => r.vid);
  const videoIds = new Set(videos.map((v) => v.vid)),
    categoryIds = new Set(categories.map((c) => c.id));
  if (
    !videos.length ||
    !categories.length ||
    categoryIds.size !== categories.length
  )
    invalid("empty catalogue or duplicate category");
  for (const v of videos) {
    if (
      v.categories.some((c) => !categoryIds.has(c.id)) ||
      v.url !== "https://www.youtube.com/watch?v=" + v.vid
    )
      invalid("video reference " + v.vid);
  }
  for (const m of mentions) {
    if (
      !videoIds.has(m.vid) ||
      m.hn_url !== "https://news.ycombinator.com/item?id=" + m.hn_comment_id
    )
      invalid("mention reference " + m.hn_comment_id);
  }
  for (const r of related) {
    if (
      !videoIds.has(r.vid) ||
      r.related.some((e) => !videoIds.has(e.vid) || e.vid === r.vid)
    )
      invalid("related reference " + r.vid);
  }
  const ids = z
    .array(youtubeId)
    .parse(JSON.parse((await file("embedding_ids.json")).toString()));
  const npy = await file("embeddings.npy");
  const headerLength = npy.readUInt16LE(8),
    header = npy.subarray(10, 10 + headerLength).toString("ascii");
  const shape = /'shape':\s*\((\d+),\s*384\)/.exec(header);
  if (
    npy.subarray(0, 6).toString("hex") !== "934e554d5059" ||
    npy.readUInt16LE(6) !== 1 ||
    !header.includes("'<f2'") ||
    !header.includes("'fortran_order': False") ||
    Number(shape?.[1]) !== ids.length ||
    npy.length !== 10 + headerLength + ids.length * 768
  )
    throw Error("Unsupported embedding matrix");
  if (new Set(ids).size !== ids.length || ids.some((id) => !videoIds.has(id)))
    invalid("embedding IDs");
  const vectors = new DataView(
    npy.buffer,
    npy.byteOffset + 10 + headerLength,
    ids.length * 768,
  );
  function embedding(index: number) {
    const values = [];
    for (let j = 0; j < 384; j++) {
      const n = vectors.getUint16(index * 768 + j * 2, true);
      const exp = (n >> 10) & 31,
        frac = n & 1023;
      if (exp === 31) throw Error("Non-finite embedding for " + ids[index]);
      values.push(
        (n & 32768 ? -1 : 1) *
          (exp === 0 ? frac * 2 ** -24 : (1 + frac / 1024) * 2 ** (exp - 15)),
      );
    }
    return "[" + values.join(",") + "]";
  }
  if (report.invalid) throw Error(JSON.stringify({ ...report, imported: 0 }));
  return {
    videos,
    mentions,
    related,
    categories,
    ids,
    embedding,
    digest: hash.digest("hex"),
    date,
    report,
  };
}
export type Dataset = Awaited<ReturnType<typeof readDataset>>;
