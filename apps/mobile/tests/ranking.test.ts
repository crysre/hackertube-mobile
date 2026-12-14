import { expect, it } from "vitest";
import type { VideoPreview } from "@field/shared";
import { rankPage, type Signals, weights } from "../features/ranking";
const signals = (): Signals => ({
  preferred: new Set(),
  liked: new Set(),
  saved: new Set(),
  watchedTopics: new Set(),
  related: new Set(),
  watched: new Set(),
});
function video(
  id: string,
  score: number,
  topic: string,
  channelName: string,
): VideoPreview {
  return {
    id,
    score,
    primaryTopic: topic,
    topics: [topic],
    channelName,
    title: id,
    recommendationCount: 1,
    durationSeconds: null,
    thumbnailUrl: null,
  };
}
const a = video("aaaaaaaaaaa", 10, "physics", "Lab"),
  b = video("bbbbbbbbbbb", 9, "math", "Lab"),
  c = video("ccccccccccc", 8, "art", "Studio");
it("preserves cold start order, source scores and input arrays", () => {
  expect(rankPage([a, b, c], signals())).toEqual([a, b, c]);
});
it("explains interests and precomputed associations and lowers previously watched items", () => {
  for (const key of ["preferred", "liked", "saved", "watchedTopics"] as const) {
    const s = signals();
    s[key].add("math");
    const list = rankPage([a, b], s, {
      ...weights,
      [key === "watchedTopics" ? "watchedTopic" : key]: 4,
    });
    expect(list[0]).toMatchObject({
      id: b.id,
      score: 9,
      reason: expect.stringContaining("math"),
    });
  }
  const s = signals();
  s.related.add(c.id);
  s.watched.add(a.id);
  const result = rankPage([a, b, c], s);
  expect(result.map((v) => v.id)).toEqual([c.id, b.id, a.id]);
  expect(result[0]?.reason).toContain("Related");
});
it("varies channels when scores are close", () => {
  const s = signals();
  s.preferred.add("other");
  expect(rankPage([a, b, c], s).map((v) => v.id)).toEqual([a.id, c.id, b.id]);
});
