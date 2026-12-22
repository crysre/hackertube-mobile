import type { LocalVideo } from "./localRepository";
import type { Params } from "./request";

type Video = LocalVideo & { publishedAt?: string | null };
type Taxon = { id: string; name: string };
type Snapshot = {
  videos: Video[];
  categories: Taxon[];
  topics: Taxon[];
  related: Record<string, string[]>;
  mentions: Record<string, string>;
};

// A bundled snapshot is immutable, so offsets are stable across page requests.
function page<T>(rows: T[], { cursor, limit }: Params) {
  const start = Number(cursor ?? 0);
  const size = Number(limit ?? 20);
  if (
    !Number.isSafeInteger(start) ||
    start < 0 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 50
  )
    throw Error("Invalid catalogue page.");
  const end = start + size;
  return {
    data: rows.slice(start, end),
    nextCursor: end < rows.length ? String(end) : null,
  };
}

function newestFirst(a: Video, b: Video) {
  const left = a.publishedAt ?? "";
  const right = b.publishedAt ?? "";
  if (left !== right) return left > right ? -1 : 1;
  return a.id < b.id ? -1 : a.id === b.id ? 0 : 1;
}

function relevance(video: Video, terms: string[]) {
  const title = video.title.toLowerCase();
  const tags = [video.channelName, video.primaryTopic, ...video.topics]
    .join(" ")
    .toLowerCase();
  const summary = video.summary?.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (title.includes(term)) score += 4;
    else if (tags.includes(term)) score += 2;
    else if (summary?.includes(term)) score += 1;
    else return 0;
  }
  return score;
}

function videoList(videos: Video[], mode: string, params: Params) {
  const { category, topic, minDuration, maxDuration, sort } = params;
  const matches = videos.filter((video) => {
    if (mode === "feed" && !video.recommendationCount) return false;
    if (category && !video.categories.includes(category)) return false;
    if (topic && !video.topics.includes(topic)) return false;
    const seconds = video.durationSeconds;
    if (minDuration && (seconds === null || seconds < Number(minDuration)))
      return false;
    if (maxDuration && (seconds === null || seconds > Number(maxDuration)))
      return false;
    return true;
  });

  // The export is already ordered by score, then video ID.
  const query = params.q?.trim().toLowerCase();
  if (sort === "published") matches.sort(newestFirst);
  if (!query) return matches;
  const terms = query.split(/\s+/);
  const ranked = matches
    .map((video) => ({ video, rank: relevance(video, terms) }))
    .filter(({ rank }) => rank > 0);
  if (!sort) ranked.sort((a, b) => b.rank - a.rank);
  return ranked.map(({ video }) => video);
}

function missing(): never {
  throw Error("This item is no longer in the catalogue.");
}

export function createSnapshotReader(snapshot: Snapshot) {
  const byId = new Map(snapshot.videos.map((video) => [video.id, video]));
  return (path: string, params: Params) => {
    if (path === "/health") return { status: "ok", version: 1 };
    const route = path.replace(/^\/api\/v1\//, "");
    if (route === "categories" || route === "topics")
      return page(snapshot[route], params);

    const item = /^videos\/([^/]+)(?:\/(mentions|related))?$/.exec(route);
    if (item) {
      const video = byId.get(item[1]!) ?? missing();
      if (item[2] === "mentions") {
        const comments = snapshot.mentions[video.id] ?? "[]";
        return page(JSON.parse(comments), params);
      }
      if (item[2] === "related") {
        const ids = snapshot.related[video.id] ?? [];
        return page(
          ids.map((id) => byId.get(id) ?? missing()),
          params,
        );
      }
      return { data: video };
    }

    const collection = /^(categories|topics)\/([^/]+)\/videos$/.exec(route);
    if (collection) {
      const kind = collection[1] === "categories" ? "categories" : "topics";
      const id = decodeURIComponent(collection[2]!);
      if (!snapshot[kind].some((entry) => entry.id === id)) missing();
      const filter = kind === "categories" ? "category" : "topic";
      return page(
        videoList(snapshot.videos, "videos", { ...params, [filter]: id }),
        params,
      );
    }
    if (!["feed", "videos", "search", "discover"].includes(route)) missing();
    const rows = videoList(snapshot.videos, route, params);
    if (route === "discover") {
      if (!rows.length) return { data: [], nextCursor: null };
      // Some translated ARM runtimes can produce an invalid random index.
      const index = Math.floor(Math.random() * rows.length);
      const pick = rows[index] ?? rows[Date.now() % rows.length];
      return { data: [pick], nextCursor: null };
    }
    return page(rows, params);
  };
}
