import { Prisma } from "@prisma/client";
import { HTTPException } from "hono/http-exception";
import { youtubeId } from "@field/shared";
import { pagination, badRequest, type VideoParams } from "../utils/pagination";
const sql = Prisma.sql;
export interface Reader {
  query<T>(q: Prisma.Sql): Promise<T[]>;
  close(): Promise<void>;
}
type Preview = {
  id: string;
  score: number;
  publishedAt: Date | null;
  [key: string]: unknown;
};
const preview = sql`v.id,v.title,v."channelName",coalesce(v."thumbnailUrl",'https://i.ytimg.com/vi/'||v.id||'/hqdefault.jpg') AS "thumbnailUrl",v."durationSeconds",v."recommendationCount",v.score::float8 AS score,v."publishedAt",v."primaryTopic",v.availability`;

export async function exists(
  db: Reader,
  kind: "category" | "topic" | "video",
  id: string,
) {
  const table = {
    category: sql`"Category"`,
    topic: sql`"Topic"`,
    video: sql`"Video"`,
  }[kind];
  const key = kind === "topic" ? sql`name` : sql`id`;
  if (!(await db.query(sql`SELECT 1 FROM ${table} WHERE ${key}=${id}`)).length)
    throw new HTTPException(404);
}
export async function videos(
  db: Reader,
  path: string,
  p: VideoParams,
  mode: "feed" | "videos" | "search" | "discover" | "related",
  relatedId?: string,
) {
  const { after, page } = pagination(path, p);
  const conditions: Prisma.Sql[] = [];
  if (mode === "feed") conditions.push(sql`v."recommendationCount">0`);
  if (p.category)
    conditions.push(
      sql`EXISTS (SELECT 1 FROM "_CategoryToVideo" c WHERE c."B"=v.id AND c."A"=${p.category})`,
    );
  if (p.topic)
    conditions.push(
      sql`EXISTS (SELECT 1 FROM "VideoTopic" t WHERE t."videoId"=v.id AND t."topicName"=${p.topic})`,
    );
  if (p.minDuration !== undefined)
    conditions.push(sql`v."durationSeconds">=${p.minDuration}`);
  if (p.maxDuration !== undefined)
    conditions.push(sql`v."durationSeconds"<=${p.maxDuration}`);
  const search = sql`websearch_to_tsquery('english',${p.q ?? ""})`;
  if (p.q) conditions.push(sql`v.search @@ ${search}`);
  const source = relatedId
    ? sql`JOIN "RelatedVideo" r ON r."targetId"=v.id AND r."sourceId"=${relatedId}`
    : Prisma.empty;
  const published = p.sort === "published";
  const rank = relatedId
    ? sql`r."sharedRecommenders"`
    : published
      ? sql`v."publishedAt"`
      : p.q && !p.sort
        ? sql`ts_rank(v.search,${search})::float8`
        : sql`v.score`;
  if (after) {
    if (!youtubeId.safeParse(after.id).success) badRequest();
    if (published) {
      if (after.value === null)
        conditions.push(sql`v."publishedAt" IS NULL AND v.id>${after.id}`);
      else {
        if (
          typeof after.value !== "string" ||
          !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(after.value) ||
          !Number.isFinite(Date.parse(after.value))
        )
          badRequest();
        const stamp = sql`${after.value.slice(0, -1)}::timestamp`;
        conditions.push(
          sql`(v."publishedAt" IS NULL OR ${rank}<${stamp} OR (${rank}=${stamp} AND v.id>${after.id}))`,
        );
      }
    } else {
      if (typeof after.value !== "number") badRequest();
      conditions.push(
        sql`(${rank}<${after.value} OR (${rank}=${after.value} AND v.id>${after.id}))`,
      );
    }
  }
  const where = conditions.length
    ? sql`WHERE ${Prisma.join(
        conditions.map((c) => sql`(${c})`),
        " AND ",
      )}`
    : Prisma.empty;
  const order =
    mode === "discover"
      ? sql`random()`
      : sql`${rank} DESC ${published ? sql`NULLS LAST` : Prisma.empty},v.id ASC`;
  const rankValue = published
    ? sql`to_char(${rank},'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`
    : sql`(${rank})::float8`;
  const feedTopics =
    mode === "feed"
      ? sql`, ARRAY(SELECT t."topicName" FROM "VideoTopic" t WHERE t."videoId"=v.id ORDER BY t."topicName") AS topics`
      : Prisma.empty;
  const rows = await db.query<
    Preview & { position: number | string | Date | null }
  >(
    sql`SELECT ${preview}${feedTopics},${rankValue} AS position FROM "Video" v ${source} ${where} ORDER BY ${order} LIMIT ${mode === "discover" ? 1 : p.limit + 1}`,
  );
  const result = page(rows, (r) => ({
    id: r.id,
    value: r.position instanceof Date ? r.position.toISOString() : r.position,
  }));
  return {
    ...result,
    data: result.data.map(({ position, ...v }) =>
      relatedId ? { ...v, sharedRecommenders: position } : v,
    ),
  };
}
export async function detail(db: Reader, id: string) {
  const [row] =
    await db.query(sql`SELECT ${preview},v.url,v.description,v.summary,v."whyHn",v."contentType",v.level,v."shelfLife",v.quote,v.hn,
 ARRAY(SELECT t."topicName" FROM "VideoTopic" t WHERE t."videoId"=v.id ORDER BY 1) AS topics,
 ARRAY(SELECT c."A" FROM "_CategoryToVideo" c WHERE c."B"=v.id ORDER BY 1) AS categories
 FROM "Video" v WHERE v.id=${id}`);
  if (!row) throw new HTTPException(404);
  return { data: row };
}
export async function taxonomy(
  db: Reader,
  path: string,
  p: Pick<VideoParams, "limit" | "cursor">,
  categories: boolean,
) {
  const { after, page } = pagination(path, p);
  const query = categories
    ? sql`SELECT id,name,description,"areaId","areaName" FROM "Category"`
    : sql`SELECT name AS id,name FROM "Topic"`;
  const key = categories ? sql`id` : sql`name`;
  const rows = await db.query<{ id: string }>(
    sql`${query} ${after ? sql`WHERE ${key}>${after.id}` : Prisma.empty} ORDER BY ${key} LIMIT ${p.limit + 1}`,
  );
  return page(rows, (r) => ({ id: r.id, value: null }));
}
export async function mentions(
  db: Reader,
  path: string,
  p: Pick<VideoParams, "limit" | "cursor">,
  id: string,
) {
  const { after, page } = pagination(path, p);
  if (after && (!/^\d{1,10}$/.test(after.id) || Number(after.id) > 2147483647))
    badRequest();
  const rows = await db.query<{ commentId: number }>(
    sql`SELECT "commentId",url,author,month,"storyTitle",stance,why,quote,text FROM "HackerNewsMention" WHERE "videoId"=${id} ${after ? sql`AND "commentId"<${Number(after.id)}` : Prisma.empty} ORDER BY "commentId" DESC LIMIT ${p.limit + 1}`,
  );
  return page(rows, (r) => ({ id: String(r.commentId), value: null }));
}
