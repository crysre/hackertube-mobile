import { QueryClient } from "@tanstack/react-query";
import type { localRepository } from "./localRepository";
type Disk = Pick<ReturnType<typeof localRepository>, "cached" | "cache">;
export function attachOfflineCache(client: QueryClient, store: Disk) {
  for (const row of store.cached()) {
    try {
      const { key, data, at } = JSON.parse(row.payload);
      if (
        Array.isArray(key) &&
        ["detail", "catalogue"].includes(key[0]) &&
        typeof at === "number"
      )
        client.setQueryData(key, data, { updatedAt: at });
    } catch {
      /* A damaged entry can be fetched again. */
    }
  }
  return client.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    const { queryKey: key, queryHash, state } = event.query;
    if (key[0] !== "catalogue" && key[0] !== "detail") return;
    const data = state.data as
      { pages?: unknown[]; pageParams?: unknown[] } | undefined;
    if (!data) return;
    const snapshot = Array.isArray(data.pages)
      ? {
          pages: data.pages.slice(0, 3),
          pageParams: data.pageParams?.slice(0, 3),
        }
      : data;
    try {
      store.cache(
        queryHash,
        JSON.stringify({ key, data: snapshot, at: state.dataUpdatedAt }),
        state.dataUpdatedAt,
      );
    } catch {
      /* A full disk must not prevent online reading. */
    }
  });
}
