import { expect, it } from "vitest";
import { videoPreview, youtubeId } from "@field/shared";

it("accepts unknown provider metadata and zero recommendations", () => {
  expect(
    videoPreview.safeParse({
      id: "abcdefghijk",
      title: "Development fixture",
      channelName: null,
      thumbnailUrl: null,
      durationSeconds: null,
      recommendationCount: 0,
      score: 0,
    }).success,
  ).toBe(true);
});

it.each(["", "1234567890", "abcdefghij/", "a".repeat(12)])(
  "rejects an invalid video ID %j",
  (id) => {
    expect(youtubeId.safeParse(id).success).toBe(false);
  },
);
