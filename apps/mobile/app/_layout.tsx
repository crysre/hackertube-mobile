import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { library } from "../stores/library";
import { attachOfflineCache } from "../lib/offline";
const client = new QueryClient();
export default function Layout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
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
