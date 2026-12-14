import type { VideoPreview } from "@field/shared";
export const weights = {
  preferred: 4,
  liked: 2,
  saved: 1.5,
  watchedTopic: 0.5,
  related: 3,
  seen: 6,
  repeatChannel: 2,
  repeatTopic: 1,
};
export type Signals = {
  preferred: Set<string>;
  liked: Set<string>;
  saved: Set<string>;
  watchedTopics: Set<string>;
  related: Set<string>;
  watched: Set<string>;
};
export type RankedVideo = VideoPreview & { reason?: string };
export function rankPage(
  page: VideoPreview[],
  s: Signals,
  w = weights,
): RankedVideo[] {
  if (Object.values(s).every((set) => set.size === 0)) return page;
  const candidates = page.map((video) => {
    const tags = new Set([
      ...(video.topics ?? []),
      ...(video.primaryTopic ? [video.primaryTopic] : []),
    ]);
    const cues: [number, string][] = [];
    for (const [topics, weight, label] of [
      [s.preferred, w.preferred, "Preferred topic"],
      [s.liked, w.liked, "Topic you liked"],
      [s.saved, w.saved, "Topic you saved"],
      [s.watchedTopics, w.watchedTopic, "Previously watched topic"],
    ] as const) {
      const match = [...tags].find((t) => topics.has(t));
      if (match) cues.push([weight, label + " · " + match]);
    }
    if (s.related.has(video.id))
      cues.push([w.related, "Related to a saved or liked video"]);
    const score =
      cues.reduce((n, [value]) => n + value, video.score) -
      (s.watched.has(video.id) ? w.seen : 0);
    const reason = s.watched.has(video.id)
      ? "Previously watched"
      : cues.sort((a, b) => b[0] - a[0])[0]?.[1];
    return { video, score, reason };
  });
  const ranked: RankedVideo[] = [],
    channels = new Map<string, number>(),
    topics = new Map<string, number>();
  function adjusted(c: (typeof candidates)[number]) {
    return (
      c.score -
      (channels.get(c.video.channelName ?? "") ?? 0) * w.repeatChannel -
      (topics.get(c.video.primaryTopic ?? "") ?? 0) * w.repeatTopic
    );
  }
  while (candidates.length) {
    let best = 0;
    for (let i = 1; i < candidates.length; i++)
      if (adjusted(candidates[i]!) > adjusted(candidates[best]!)) best = i;
    const { video, reason } = candidates.splice(best, 1)[0]!;
    ranked.push({ ...video, reason });
    if (video.channelName)
      channels.set(
        video.channelName,
        (channels.get(video.channelName) ?? 0) + 1,
      );
    if (video.primaryTopic)
      topics.set(video.primaryTopic, (topics.get(video.primaryTopic) ?? 0) + 1);
  }
  return ranked;
}
