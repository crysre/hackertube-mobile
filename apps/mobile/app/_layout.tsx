import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Appearance } from "react-native";
import { library } from "../stores/library";
import { attachOfflineCache } from "../lib/offline";
const client = new QueryClient();
export default function Layout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      const theme = library().preference("theme");
      if (theme === "light" || theme === "dark")
        Appearance.setColorScheme(theme);
      stop = attachOfflineCache(client, library());
    } finally {
      setReady(true);
    }
    return () => stop?.();
  }, []);
  if (!ready) return null;
  return (
    <QueryClientProvider client={client}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
