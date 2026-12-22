import { useQuery } from "@tanstack/react-query";
import { healthSchema } from "@field/shared";
import { api } from "../lib/catalogue";
import { bundledCatalogue } from "../lib/catalogueMode";
export function useServiceHealth() {
  return useQuery({
    queryKey: ["health"],
    enabled: !bundledCatalogue,
    queryFn: ({ signal }) => api("/health", {}, healthSchema, signal),
    retry: false,
  });
}
