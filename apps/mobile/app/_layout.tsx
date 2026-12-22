import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useState } from "react";
import { Appearance, useColorScheme } from "react-native";
import { library, useLibraryRevision } from "../stores/library";
import { attachOfflineCache } from "../lib/offline";
import { bundledCatalogue } from "../lib/catalogueMode";
import { Notice, Screen, ThemeContext, resolveTheme } from "../components/ui";
const client = new QueryClient({
  defaultOptions: {
    queries: { networkMode: bundledCatalogue ? "always" : "online" },
    mutations: { networkMode: bundledCatalogue ? "always" : "online" },
  },
});
export default function Layout() {
  useLibraryRevision();
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      const store = library();
      if (!bundledCatalogue) stop = attachOfflineCache(client, store);
      setReady(true);
    } catch {
      setFailed(true);
    }
    return () => stop?.();
  }, [attempt]);
  const preference = ready ? library().preference("theme") : undefined;
  useLayoutEffect(() => {
    if (ready)
      Appearance.setColorScheme(
        preference === "light" || preference === "dark" ? preference : null,
      );
  }, [ready, preference]);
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
  const theme = resolveTheme(preference, system);
  return (
    <QueryClientProvider client={client}>
      <ThemeContext.Provider value={theme}>
        <StatusBar style={theme === "dark" ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}
