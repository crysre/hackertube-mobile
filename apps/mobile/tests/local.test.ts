import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  localRepository,
  type LocalSQL,
  type LocalVideo,
} from "../lib/localRepository";
import { attachOfflineCache } from "../lib/offline";
function sqlite() {
  const db = new DatabaseSync(":memory:");
  const adapter: LocalSQL = {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, ...args) => db.prepare(sql).run(...args),
    getAllSync: <T>(sql: string, ...args: (string | number)[]) =>
      db.prepare(sql).all(...args) as T[],
    getFirstSync: <T>(sql: string, ...args: (string | number)[]) =>
      (db.prepare(sql).get(...args) ?? null) as T | null,
  };
  return { store: localRepository(adapter), close: () => db.close() };
}
const video: LocalVideo = {
  id: "abcdefghijk",
  title: "Fixture",
  score: 3,
  channelName: null,
  thumbnailUrl: null,
  durationSeconds: null,
  recommendationCount: 1,
  topics: ["Math"],
  categories: [],
  summary: null,
  whyHn: null,
  availability: "unknown",
};
it("keeps independent saved, liked and watched records and orders history by last play", () => {
  const { store: s, close } = sqlite();
  try {
    s.set("saved", video, true);
    s.set("liked", video, true);
    s.set("history", video, true, 1);
    s.set("history", { ...video, id: "bbbbbbbbbbb" }, true, 2);
    s.set("history", video, true, 3);
    expect(s.list("history", 5).map((v) => v.id)).toEqual([
      video.id,
      "bbbbbbbbbbb",
    ]);
    s.set("liked", video, false);
    s.clearHistory();
    expect(s.list("history", 5)).toEqual([]);
    expect(s.contains("liked", video.id)).toBe(false);
    expect(s.detail(video.id)?.data).toEqual(video);
  } finally {
    close();
  }
});
it("restores bounded feed pages after restart and expires or clears only cached catalogue data", () => {
  const { store: s, close } = sqlite(),
    one = new QueryClient(),
    two = new QueryClient();
  try {
    const off = attachOfflineCache(one, s);
    const key = ["catalogue", "/feed", {}];
    one.setQueryData(key, {
      pages: [1, 2, 3, 4],
      pageParams: [null, "a", "b", "c"],
    });
    off();
    const detach = attachOfflineCache(two, s);
    expect(two.getQueryData(key)).toEqual({
      pages: [1, 2, 3],
      pageParams: [null, "a", "b"],
    });
    detach();
    s.set("saved", video, true);
    s.clearCache();
    expect(s.cached()).toEqual([]);
    expect(s.contains("saved", video.id)).toBe(true);
    s.cache("expired", "{}", 0);
    expect(s.cached()).toEqual([]);
  } finally {
    one.clear();
    two.clear();
    close();
  }
});
