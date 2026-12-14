import { useQuery } from "@tanstack/react-query";
import { healthSchema } from "@field/shared";

async function checkService() {
  const url = process.env.EXPO_PUBLIC_API_URL;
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
