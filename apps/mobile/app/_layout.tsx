import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Appearance } from "react-native";
import { library } from "../stores/library";
import { attachOfflineCache } from "../lib/offline";
import { Notice, Screen } from "../components/ui";
const client = new QueryClient();
export default function Layout() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      const theme = library().preference("theme");
      if (theme === "light" || theme === "dark")
        Appearance.setColorScheme(theme);
      stop = attachOfflineCache(client, library());
      setReady(true);
    } catch {
      setFailed(true);
    }
    return () => stop?.();
  }, [attempt]);
  if (failed)
    return (
      <Screen>
        <Notice
          message="Local storage could not open. Check your device storage and retry."
          retry={() => {
            setFailed(false);
            setAttempt((a) => a + 1);
          }}
        />
      </Screen>
    );
  if (!ready) return null;
  return (
    <QueryClientProvider client={client}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
