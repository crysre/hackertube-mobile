import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, View, Linking } from "react-native";
import { useFocusEffect } from "expo-router";
import { applicationId } from "expo-application";
import { WebView } from "react-native-webview";
import type { LocalVideo } from "../lib/localRepository";
import { playerSource, playerEvent } from "../lib/youtube";
import { Thumbnail } from "./videos";
import { Action, Copy } from "./ui";
import { changeLocal } from "../stores/library";
export function Player({
  video,
  startOnOpen = false,
}: {
  video: LocalVideo;
  startOnOpen?: boolean;
}) {
  const [focused, setFocused] = useState(false),
    [active, setActive] = useState(AppState.currentState === "active"),
    [session, setSession] = useState(startOnOpen ? 1 : 0),
    [blocked, setBlocked] = useState(false),
    [error, setError] = useState("");
  const [width, setWidth] = useState(0),
    [ready, setReady] = useState(false);
  const played = useRef(false);
  const source = useMemo(
    () => playerSource(video.id, applicationId),
    [video.id],
  );
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setSession(0);
      };
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      setActive(s === "active");
      if (s !== "active") setSession(0);
    });
    return () => sub.remove();
  }, []);
  const eligible =
    video.availability === "available" || video.availability === "unknown";
  const mounted = !!(
    source &&
    eligible &&
    width >= 200 &&
    focused &&
    active &&
    session
  );
  useEffect(() => {
    if (!mounted || ready) return;
    const timer = setTimeout(
      () =>
        setError(
          "The player is taking longer to connect. Check your internet connection.",
        ),
      15000,
    );
    return () => clearTimeout(timer);
  }, [mounted, ready, session]);
  function start() {
    played.current = false;
    setReady(false);
    setBlocked(false);
    setError("");
    setSession((v) => v + 1);
  }
  function external(url: string) {
    if (/^https:\/\//i.test(url))
      void Linking.openURL(url).catch(() =>
        setError("Could not open the link."),
      );
  }
  return (
    <View
      style={{ gap: 10, flexShrink: 0 }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {mounted && source ? (
        <WebView
          key={session}
          source={source}
          accessibilityLabel="YouTube video player"
          containerStyle={{
            flex: 0,
            height: Math.max(200, (width * 9) / 16),
            backgroundColor: "black",
          }}
          scrollEnabled={false}
          originWhitelist={["*"]}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          allowsPictureInPictureMediaPlayback={false}
          allowsAirPlayForMediaPlayback={false}
          allowFileAccess={false}
          mixedContentMode="never"
          onOpenWindow={(e) => external(e.nativeEvent.targetUrl)}
          onShouldStartLoadWithRequest={(r) =>
            r.url === "about:blank" || r.url.startsWith("https://")
          }
          onError={() =>
            setError(
              "The player could not connect. Check your internet connection.",
            )
          }
          onMessage={(e) => {
            const sender = e.nativeEvent.url;
            if (
              sender !== source.baseUrl &&
              sender !== source.baseUrl.slice(0, -1) &&
              sender !== "about:blank"
            )
              return;
            const msg = playerEvent(e.nativeEvent.data, video.id);
            if (!msg) return;
            if (msg.event === "error") {
              setReady(true);
              setError(msg.message);
              return;
            }
            setBlocked(msg.event === "blocked");
            setError("");
            setReady(true);
            if (msg.event === "playing" && !played.current) {
              try {
                changeLocal((s) => s.set("history", video, true));
                played.current = true;
              } catch {
                setError("Watch history could not be saved on this device.");
              }
            }
          }}
        />
      ) : (
        <Thumbnail video={video} />
      )}
      {blocked && !error && (
        <Copy muted>Tap Play in the YouTube player to start.</Copy>
      )}
      {error && <Copy muted>{error}</Copy>}
      {eligible && source && width >= 200 && (!session || !!error) && (
        <Action
          label={error ? "Reload YouTube player" : "Play video"}
          onPress={start}
        />
      )}
    </View>
  );
}
