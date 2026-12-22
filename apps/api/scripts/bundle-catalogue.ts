import { rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { mentionPage, videoDetail } from "@field/shared";
import { readDataset } from "./dataset";

function compareIds(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Hermes stores a whole string as UTF-16 if it contains any non-ASCII
// characters. Keep the encoded JSON compact until JSON.parse restores them.
function compactJson(value: unknown) {
  return JSON.stringify(value).replace(
    /[\u0080-\uffff]/g,
    (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"),
  );
}

async function main() {
  const source = resolve(process.argv[2] ?? "../../data/hackertube-data");
  const output = resolve("../mobile/assets/catalogue.cjs");
  const data = await readDataset(source);
  const videos = data.videos
    .map((v) => {
      const video = {
        id: v.vid,
        title: v.title,
        channelName: v.channel,
        thumbnailUrl: `https://i.ytimg.com/vi/${v.vid}/hqdefault.jpg`,
        durationSeconds: null,
        recommendationCount: v.hn.recommenders,
        score: v.score,
        availability: "unknown",
        primaryTopic: v.primary_topic,
        topics: [...new Set([v.primary_topic, ...v.tags])].sort(),
        categories: [...new Set(v.categories.map((c) => c.id))].sort(),
        summary: v.summary,
        whyHn: v.why_hn,
      };
      return videoDetail.shape.data.parse(video);
    })
    .sort((a, b) => b.score - a.score || compareIds(a.id, b.id));
  const categories = data.categories
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => compareIds(a.id, b.id));
  const topics = [...new Set(videos.flatMap((v) => v.topics))]
    .sort()
    .map((name) => ({ id: name, name }));
  const related = Object.fromEntries(
    data.related.map((row) => [
      row.vid,
      [...new Map(row.related.map((edge) => [edge.vid, edge])).values()]
        .sort(
          (a, b) =>
            b.shared_recommenders - a.shared_recommenders ||
            compareIds(a.vid, b.vid),
        )
        .map((edge) => edge.vid),
    ]),
  );

  // Keep each video's discussion as a separate Hermes string so opening
  // the feed doesn't allocate objects for every comment in the archive.
  const comments = new Map<
    string,
    ReturnType<typeof mentionPage.parse>["data"]
  >();
  for (const m of data.mentions) {
    const group = comments.get(m.vid) ?? [];
    group.push({
      commentId: m.hn_comment_id,
      author: m.author,
      text: m.text,
      stance: m.stance,
      storyTitle: m.story_title,
      month: m.month,
    });
    comments.set(m.vid, group);
  }
  const mentions = Object.fromEntries(
    [...comments].map(([id, group]) => [
      id,
      compactJson(
        mentionPage.shape.data.parse(
          group.sort((a, b) => b.commentId - a.commentId),
        ),
      ),
    ]),
  );
  const catalogue = compactJson({
    date: data.date,
    videos,
    categories,
    topics,
    related,
  });
  const code = `module.exports = JSON.parse(${JSON.stringify(catalogue)});\nmodule.exports.mentions = ${JSON.stringify(mentions)};\n`;
  const temporary = `${output}.${process.pid}.tmp`;
  await writeFile(temporary, code);
  await rename(temporary, output);
  console.log(
    `Bundled ${videos.length} videos and ${data.mentions.length} mentions from ${data.date} in ${output}`,
  );
}

void main();
