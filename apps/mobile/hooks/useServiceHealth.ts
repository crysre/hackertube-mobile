import { useQuery } from "@tanstack/react-query";
import { healthSchema } from "@field/shared";
import Constants from "expo-constants";

function serviceUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  const hostUri = __DEV__ && Constants.expoConfig?.hostUri;
  if (hostUri) {
    const metroHost = new URL(`http://${hostUri}`).hostname;
    const api = new URL(configured || "http://localhost:8787");
    if (
      ["localhost", "127.0.0.1", "[::1]", "10.0.2.2"].includes(api.hostname)
    ) {
      api.hostname = metroHost;
    }
    return api.toString();
  }
  return configured;
}

async function checkService() {
  const url = serviceUrl();
  if (!url) throw new Error("Missing service address");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url.replace(/\/$/, "") + "/health", {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Service unavailable");
    return healthSchema.parse(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

export function useServiceHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: checkService,
    retry: false,
  });
}
