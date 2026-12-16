import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Appearance, useColorScheme } from "react-native";
import { library, useLibraryRevision } from "../stores/library";
import { attachOfflineCache } from "../lib/offline";
import { Notice, Screen, ThemeContext, resolveTheme } from "../components/ui";
const client = new QueryClient();
export default function Layout() {
  useLibraryRevision();
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      Appearance.setColorScheme(null);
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
  const theme = resolveTheme(library().preference("theme"), system);
  return (
    <QueryClientProvider client={client}>
      <ThemeContext.Provider value={theme}>
        <StatusBar style={theme === "dark" ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}
