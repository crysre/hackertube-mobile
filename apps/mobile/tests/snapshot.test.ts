import { existsSync } from "node:fs";
import { URL } from "node:url";
import { expect, it, vi } from "vitest";
import {
  mentionPage,
  taxonomyPage,
  videoDetail,
  videoPage,
} from "@field/shared";
import { api } from "../lib/catalogue";
import { createSnapshotReader } from "../lib/snapshot";

vi.mock("expo-constants", () => ({ default: {} }));
vi.mock("../lib/catalogueMode", () => ({ bundledCatalogue: true }));

const first = {
  id: "aaaaaaaaaaa",
  title: "Linear algebra",
  topics: ["linear algebra"],
  categories: ["math"],
  score: 3,
  recommendationCount: 2,
  summary: "A vector primer",
  whyHn: null,
  availability: "unknown",
  durationSeconds: 500,
  thumbnailUrl: null,
  channelName: null,
};
const second = {
  ...first,
  id: "bbbbbbbbbbb",
  title: "Vector fields",
  score: 2,
  durationSeconds: null,
  publishedAt: "2024-01-01",
};
const third = {
  ...first,
  id: "ccccccccccc",
  title: "Geometry",
  topics: ["geometry"],
  summary: null,
  score: 1,
  recommendationCount: 0,
};
const read = createSnapshotReader({
  videos: [first, second, third],
  categories: [{ id: "math", name: "Math" }],
  topics: first.topics.map((name) => ({ id: name, name })),
  related: { [first.id]: [third.id, second.id] },
  mentions: {
    [first.id]: JSON.stringify([{ commentId: 2 }, { commentId: 1 }]),
  },
});
it("pages the local feed and resolves taxonomy routes and filters", () => {
  const feed = videoPage.parse(read("/api/v1/feed", { limit: "1" }));
  expect(feed.data[0]?.id).toBe(first.id);
  expect(
    videoPage.parse(read("/api/v1/feed", { cursor: feed.nextCursor! })),
  ).toMatchObject({ data: [{ id: second.id }], nextCursor: null });
  expect(taxonomyPage.parse(read("/api/v1/categories", {})).data).toEqual([
    { id: "math", name: "Math" },
  ]);
  expect(
    read("/api/v1/topics/linear%20algebra/videos", { maxDuration: "500" }),
  ).toEqual({ data: [first], nextCursor: null });
  expect(read("/api/v1/categories/math/videos", { topic: "geometry" })).toEqual(
    { data: [third], nextCursor: null },
  );
  expect(read("/api/v1/discover", { topic: "geometry" })).toEqual({
    data: [third],
    nextCursor: null,
  });
  expect(read("/api/v1/discover", { minDuration: "501" })).toEqual({
    data: [],
    nextCursor: null,
  });
});
it("still discovers a matching video if the random index is invalid", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(NaN);
  try {
    expect(read("/api/v1/discover", { topic: "geometry" })).toEqual({
      data: [third],
      nextCursor: null,
    });
  } finally {
    random.mockRestore();
  }
});
it("ranks search matches and respects score and publication order", () => {
  const search = (sort?: string) =>
    videoPage
      .parse(read("/api/v1/search", { q: "VECTOR algebra", sort }))
      .data.map((video) => video.id);
  expect(search()).toEqual([second.id, first.id]);
  expect(search("score")).toEqual([first.id, second.id]);
  expect(search("published")).toEqual([second.id, first.id]);
});
it("opens a video and pages its discussion and related videos", () => {
  const path = "/api/v1/videos/" + first.id;
  expect(videoDetail.parse(read(path, {})).data).toEqual(first);
  expect(read(path + "/mentions", { cursor: "1" })).toEqual({
    data: [{ commentId: 1 }],
    nextCursor: null,
  });
  expect(read(path + "/related", { limit: "1" })).toEqual({
    data: [third],
    nextCursor: "1",
  });
  expect(() => read("/api/v1/videos/zzzzzzzzzzz", {})).toThrow("no longer");
});

it.skipIf(!existsSync(new URL("../assets/catalogue.cjs", import.meta.url)))(
  "reads the generated catalogue through the app API with no network",
  async () => {
    const fetch = vi.fn(() => {
      throw Error("Unexpected network request");
    });
    vi.stubGlobal("fetch", fetch);
    try {
      const feed = await api("/api/v1/feed", {}, videoPage);
      expect(feed.data).toHaveLength(20);
      const path = "/api/v1/videos/" + feed.data[0]!.id;
      const { data } = await api(path, {}, videoDetail);
      expect(data.title).toBe(feed.data[0]!.title);
      const comments = await api(
        path + "/mentions",
        { limit: "3" },
        mentionPage,
      );
      expect(comments.data).toHaveLength(3);
      const search = await api(
        "/api/v1/search",
        { q: "linear algebra" },
        videoPage,
      );
      expect(search.data.length).toBeGreaterThan(0);
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  },
);
