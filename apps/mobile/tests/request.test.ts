import { afterEach, expect, it, vi } from "vitest";
import { videoPage } from "@field/shared";
import { durationLabel, request, resolveServiceUrl } from "../lib/request";
afterEach(() => vi.unstubAllGlobals());
it("preserves the Expo LAN host and a remote API override", () => {
  expect(resolveServiceUrl(undefined, "192.168.1.3:8081")).toBe(
    "http://192.168.1.3:8787/",
  );
  expect(resolveServiceUrl("https://api.example.org", "192.168.1.3:8081")).toBe(
    "https://api.example.org/",
  );
});
it("encodes search filters and opaque cursors and accepts empty pages", async () => {
  const fetch = vi.fn(async () =>
    Response.json({ data: [], nextCursor: null }),
  );
  vi.stubGlobal("fetch", fetch);
  expect(
    await request(
      "https://api.example",
      "/api/v1/search",
      { q: "C++ & SQL", cursor: "tok=" },
      videoPage,
    ),
  ).toEqual({ data: [], nextCursor: null });
  expect(fetch).toHaveBeenCalledWith(
    "https://api.example/api/v1/search?q=C%2B%2B+%26+SQL&cursor=tok%3D",
    expect.anything(),
  );
});
it("propagates offline failures and reports a removed video", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValueOnce(new Response(null, { status: 404 })),
  );
  await expect(request("http://test", "/a", {}, videoPage)).rejects.toThrow(
    "offline",
  );
  await expect(request("http://test", "/a", {}, videoPage)).rejects.toThrow(
    "no longer",
  );
});
it("formats long videos and preserves unknown durations", () => {
  expect(durationLabel(null)).toBeNull();
  expect(durationLabel(65)).toBe("1:05");
  expect(durationLabel(3661)).toBe("1:01:01");
});
