import { useQuery } from "@tanstack/react-query";
import { healthSchema } from "@field/shared";
import { api } from "../lib/catalogue";
export function useServiceHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api("/health", {}, healthSchema, signal),
    retry: false,
  });
}
