import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { once } from "node:events";
import { createApp } from "../src";
import { readDataset } from "./dataset";
import { publish } from "./publish";
import { postgres, connection } from "./postgres-local";

async function main() {
  const interfaces = Object.entries(networkInterfaces()).flatMap(
    ([name, entries]) =>
      (entries ?? [])
        .filter((e) => e.family === "IPv4" && !e.internal)
        .map((e) => ({ name, address: e.address })),
  );
  const host =
    process.env.FIELDNOTES_LAN_HOST ??
    interfaces.find((e) => /wi-?fi|wlan|^en0$/i.test(e.name))?.address ??
    interfaces.find((e) => !/(virtual|vEthernet|vmware)/i.test(e.name))
      ?.address;
  if (!host || !interfaces.some((e) => e.address === host))
    throw Error(
      "Set FIELDNOTES_LAN_HOST to the computer’s Wi-Fi IPv4 address.",
    );
  const apiPort = 8788,
    metroPort = 8082;
  const data = await readDataset(resolve("../../data/hackertube-data"));
  const db = await postgres();
  const server = createServer();
  const app = createApp(() => ({ ...connection(db), close: async () => {} }));
  let windowStart = Date.now(),
    requests = 0;
  const bindings = {
    DATABASE_URL: "local-preview",
    PUBLIC_LIMIT: {
      limit: async () => {
        if (Date.now() - windowStart >= 60000) {
          windowStart = Date.now();
          requests = 0;
        }
        return { success: ++requests <= 120 };
      },
    },
  };
  try {
    await db.transaction((tx) => publish(connection(tx), data));
    server.on("request", async (req, res) => {
      try {
        if (
          req.method !== "GET" ||
          !req.url?.startsWith("/") ||
          req.url.startsWith("//")
        ) {
          res.writeHead(400).end();
          return;
        }
        const result = await app.request(
          "http://localhost" + req.url,
          {},
          bindings,
        );
        res.writeHead(result.status, Object.fromEntries(result.headers));
        res.end(await result.text());
      } catch {
        res.writeHead(500).end();
      }
    });
    server.listen(apiPort, host);
    await once(server, "listening");
    const url = "http://" + host + ":" + apiPort;
    console.log(
      "Serving " +
        data.videos.length +
        " videos at " +
        url +
        ". Open exp://" +
        host +
        ":" +
        metroPort +
        " in Expo Go on the same Wi-Fi.",
    );
    const expo = createRequire(resolve("../mobile/package.json")).resolve(
      "expo/bin/cli",
    );
    const child = spawn(
      process.execPath,
      [expo, "start", "--go", "--lan", "--port", String(metroPort)],
      {
        cwd: resolve("../mobile"),
        env: {
          ...process.env,
          EXPO_PUBLIC_API_URL: url,
          REACT_NATIVE_PACKAGER_HOSTNAME: host,
        },
        stdio: "inherit",
      },
    );
    const stop = () => child.kill();
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    try {
      const [code] = await once(child, "exit");
      process.exitCode = Number(code ?? 0);
    } finally {
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
    }
  } finally {
    server.close();
    await db.close();
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "Preview failed");
  process.exitCode = 1;
});
