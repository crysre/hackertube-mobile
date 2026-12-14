import { Prisma } from "@prisma/client";
import type { Dataset } from "./dataset";

export interface ImportConnection {
  execute(sql: Prisma.Sql): Promise<unknown>;
  query<T>(sql: Prisma.Sql): Promise<T[]>;
}
const sql = Prisma.sql;
const identifier = (name: string) => Prisma.raw('"' + name + '"');
const source = "https://hackertube.org/download/hackertube-data.zip";

export async function publish(db: ImportConnection, d: Dataset) {
  // The caller owns the transaction. Serialize competing publishers before inspecting its state.
  await db.execute(
    sql`LOCK TABLE "DatasetVersion" IN SHARE ROW EXCLUSIVE MODE`,
  );
  const [current] = await db.query<{ digest: string }>(
    sql`SELECT digest FROM "Video" LIMIT 1`,
  );
  const counts: Record<string, number> = {};
  if (current?.digest === d.digest)
    return {
      unchanged: true,
      imported: counts,
      skipped: d.videos.length,
      invalid: 0,
    };
  async function insert(
    table: string,
    columns: string[],
    rows: Iterable<Record<string, unknown>>,
    conflict: Prisma.Sql = Prisma.empty,
  ) {
    const relation = identifier(table),
      cols = Prisma.join(columns.map(identifier));
    let batch: Record<string, unknown>[] = [];
    async function flush() {
      if (!batch.length) return;
      await db.execute(
        sql`INSERT INTO ${relation} (${cols}) SELECT ${cols} FROM jsonb_populate_recordset(NULL::${relation},${JSON.stringify(batch)}::jsonb) ${conflict}`,
      );
      counts[table] = (counts[table] ?? 0) + batch.length;
      batch = [];
    }
    for (const row of rows) {
      batch.push(row);
      if (batch.length === 200) await flush();
    }
    await flush();
  }
  await db.execute(
    sql`INSERT INTO "DatasetVersion" (digest,"sourceUrl","exportedAt") VALUES (${d.digest},${source},${d.date}::date) ON CONFLICT (digest) DO NOTHING`,
  );
  for (const table of [
    "VideoEmbedding",
    "RelatedVideo",
    "HackerNewsMention",
    "VideoTopic",
    "_CategoryToVideo",
    "Topic",
    "Category",
  ]) {
    await db.execute(sql`DELETE FROM ${identifier(table)}`);
  }
  await insert(
    "Category",
    ["id", "name", "description", "areaId", "areaName"],
    d.categories,
  );
  const channels = new Set(d.videos.map((v) => v.channel));
  await insert(
    "Channel",
    ["name"],
    [...channels].map((name) => ({ name })),
    sql`ON CONFLICT DO NOTHING`,
  );
  const now = new Date().toISOString();
  const videos = d.videos.map((v) => ({
    id: v.vid,
    title: v.title,
    url: v.url,
    channelName: v.channel,
    summary: v.summary,
    whyHn: v.why_hn,
    primaryTopic: v.primary_topic,
    contentType: v.content_type,
    level: v.level,
    shelfLife: v.shelf_life,
    quote: v.quote,
    hn: v.hn,
    score: v.score,
    recommendationCount: v.hn.recommenders,
    digest: d.digest,
    updatedAt: now,
  }));
  const columns = Object.keys(videos[0]!);
  await insert(
    "Video",
    columns,
    videos,
    sql`ON CONFLICT (id) DO UPDATE SET ${Prisma.join(columns.filter((c) => c !== "id").map((c) => sql`${identifier(c)}=EXCLUDED.${identifier(c)}`))}`,
  );
  await db.execute(sql`DELETE FROM "Video" WHERE digest <> ${d.digest}`);
  await db.execute(
    sql`DELETE FROM "Channel" c WHERE NOT EXISTS (SELECT 1 FROM "Video" v WHERE v."channelName"=c.name)`,
  );
  const associations = d.videos.flatMap((v) =>
    [...new Set([v.primary_topic, ...v.tags])].map((topicName) => ({
      videoId: v.vid,
      topicName,
    })),
  );
  await insert(
    "Topic",
    ["name"],
    [...new Set(associations.map((a) => a.topicName))].map((name) => ({
      name,
    })),
  );
  await insert("VideoTopic", ["videoId", "topicName"], associations);
  await insert(
    "_CategoryToVideo",
    ["A", "B"],
    d.videos.flatMap((v) =>
      [...new Set(v.categories.map((c) => c.id))].map((A) => ({ A, B: v.vid })),
    ),
  );
  await insert(
    "HackerNewsMention",
    [
      "videoId",
      "commentId",
      "url",
      "author",
      "month",
      "storyTitle",
      "stance",
      "why",
      "quote",
      "text",
    ],
    d.mentions.map((m) => ({
      videoId: m.vid,
      commentId: m.hn_comment_id,
      url: m.hn_url,
      author: m.author,
      month: m.month,
      storyTitle: m.story_title,
      stance: m.stance,
      why: m.why,
      quote: m.quote,
      text: m.text,
    })),
  );
  await insert(
    "RelatedVideo",
    ["sourceId", "targetId", "sharedRecommenders"],
    d.related.flatMap((r) =>
      [...new Map(r.related.map((e) => [e.vid, e])).values()].map((e) => ({
        sourceId: r.vid,
        targetId: e.vid,
        sharedRecommenders: e.shared_recommenders,
      })),
    ),
  );
  function* embeddings() {
    for (const [i, videoId] of d.ids.entries())
      yield { videoId, embedding: d.embedding(i) };
  }
  await insert("VideoEmbedding", ["videoId", "embedding"], embeddings());
  return {
    unchanged: false,
    imported: counts,
    skipped: d.report.skipped,
    invalid: 0,
  };
}
