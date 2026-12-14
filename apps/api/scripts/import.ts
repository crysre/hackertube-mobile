import { readDataset } from "./dataset";
import { publish } from "./publish";
import { database } from "../src/repositories/database";

async function main() {
  const dir = process.argv[2];
  if (!dir)
    throw Error(
      "Usage: import:dataset <extracted hackertube-data directory> [--validate]",
    );
  const data = await readDataset(dir);
  if (process.argv.includes("--validate")) {
    for (let i = 0; i < data.ids.length; i++) data.embedding(i);
    console.log(
      JSON.stringify({
        digest: data.digest,
        videos: data.videos.length,
        mentions: data.mentions.length,
        vectors: data.ids.length,
        ...data.report,
      }),
    );
    return;
  }
  const client = database(process.env);
  try {
    const report = await client.$transaction(
      (tx) =>
        publish(
          { execute: (q) => tx.$executeRaw(q), query: (q) => tx.$queryRaw(q) },
          data,
        ),
      { timeout: 900000, maxWait: 30000 },
    );
    console.log(JSON.stringify(report));
  } finally {
    await client.$disconnect();
  }
}
main().catch((error) => {
  console.error(
    "Import failed; imported 0 records.",
    error instanceof Error
      ? error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")
      : "Unknown error",
  );
  process.exitCode = 1;
});
