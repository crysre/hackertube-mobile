import React from "react";
import { act, create } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import { Player } from "../components/player";
import { playerEvent, playerSource } from "../lib/youtube";
const state = vi.hoisted(() => ({
  appChange: null,
  leave: null,
  save: vi.fn(),
}));
vi.mock("expo-application", () => ({ applicationId: "org.fieldnotes.mobile" }));
vi.mock("expo-router", async () => {
  const { useEffect } = await import("react");
  return {
    useFocusEffect: (cb) =>
      useEffect(() => {
        state.leave = cb();
        return state.leave;
      }, [cb]),
  };
});
vi.mock("react-native", () => ({
  View: "view",
  AppState: {
    currentState: "active",
    addEventListener: (_, cb) => {
      state.appChange = cb;
      return { remove: () => {} };
    },
  },
  Linking: { openURL: vi.fn() },
}));
vi.mock("../components/ui", () => ({
  Action: (props) => <button {...props} />,
  Copy: ({ children }) => <span>{children}</span>,
}));
vi.mock("../components/videos", () => ({ Thumbnail: () => <img /> }));
vi.mock("react-native-webview", () => ({
  WebView: (props) => <webview {...props} />,
}));
vi.mock("../stores/library", () => ({
  changeLocal: (action) => action({ set: state.save }),
}));
const video = { id: "abcdefghijk", availability: "unknown" };
let root;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
afterEach(async () => {
  if (root) await act(() => root.unmount());
  root = null;
  state.save.mockClear();
});
async function render(v = video, startOnOpen = false) {
  await act(() => {
    root = create(<Player video={v} startOnOpen={startOnOpen} />);
  });
  await act(() =>
    root.root
      .findByType("view")
      .props.onLayout({ nativeEvent: { layout: { width: 350 } } }),
  );
}
it("uses the installed app identity and validates IDs before generating HTML", () => {
  const player = playerSource(video.id, "Host.Exp.Exponent");
  expect(player.baseUrl).toBe("https://host.exp.exponent/");
  expect(player.html).toContain("https://www.youtube.com/embed/abcdefghijk");
  expect(player.html).toContain("origin=https%3A%2F%2Fhost.exp.exponent");
  expect(playerSource("bad", "org.test")).toBeNull();
  expect(playerSource(video.id, null)).toBeNull();
  expect(
    playerEvent('{"id":"other","event":"playing"}', video.id),
  ).toBeUndefined();
});
it.each(["background", "blur"])(
  "records only confirmed playback once and releases the WebView on %s",
  async (reason) => {
    await render();
    expect(root.root.findAllByType("webview")).toHaveLength(0);
    await act(() => root.root.findByType("button").props.onPress());
    const player = root.root.findByType("webview");
    const send = (event) =>
      player.props.onMessage({
        nativeEvent: {
          url: "https://org.fieldnotes.mobile/",
          data: JSON.stringify({ id: video.id, event }),
        },
      });
    await act(() => send("ready"));
    expect(state.save).not.toHaveBeenCalled();
    await act(() => {
      send("playing");
      send("playing");
    });
    expect(state.save).toHaveBeenCalledExactlyOnceWith("history", video, true);
    await act(() =>
      reason === "blur" ? state.leave() : state.appChange("background"),
    );
    expect(root.root.findAllByType("webview")).toHaveLength(0);
  },
);
it("leaves known restricted videos available for the external fallback", async () => {
  await render({ ...video, availability: "age_restricted" });
  expect(root.root.findAllByType("button")).toHaveLength(0);
  expect(state.save).not.toHaveBeenCalled();
});
it.each([
  [100, "private"],
  [101, "disabled"],
  [150, "disabled"],
  [153, "identity"],
  [5, "play"],
])("surfaces player error %s", (code, word) => {
  expect(
    playerEvent(
      JSON.stringify({ id: video.id, event: "error", code }),
      video.id,
    ).message,
  ).toContain(word);
});
it("requests playback on card entry and handles a blocked start without recording history", async () => {
  await render(video, true);
  const player = root.root.findByType("webview");
  expect(player.props.containerStyle).toMatchObject({ flex: 0, height: 200 });
  expect(player.props.mediaPlaybackRequiresUserAction).toBe(false);
  expect(player.props.source.html).toContain("playVideo()");
  await act(() =>
    player.props.onMessage({
      nativeEvent: {
        url: player.props.source.baseUrl,
        data: JSON.stringify({ id: video.id, event: "blocked" }),
      },
    }),
  );
  expect(root.root.findByType("span").props.children).toContain("Tap Play");
  expect(state.save).not.toHaveBeenCalled();
});
