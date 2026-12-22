import Constants from "expo-constants";
import { useInfiniteQuery } from "@tanstack/react-query";
import { request, resolveServiceUrl, type Params } from "./request";
import { bundledCatalogue } from "./catalogueMode";
import { createSnapshotReader } from "./snapshot";

let readSnapshot: ReturnType<typeof createSnapshotReader> | undefined;

export async function api<T>(
  path: string,
  params: Params,
  schema: { parse(value: unknown): T },
  signal?: AbortSignal,
) {
  if (bundledCatalogue) {
    if (signal?.aborted) throw Error("Cancelled");
    // Load the generated module only when opening the on-device catalogue.
    readSnapshot ??= createSnapshotReader(
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("../assets/catalogue.cjs"),
    );
    return schema.parse(readSnapshot(path, params));
  }
  return request(
    resolveServiceUrl(
      process.env.EXPO_PUBLIC_API_URL,
      __DEV__ ? Constants.expoConfig?.hostUri : undefined,
    ),
    path,
    params,
    schema,
    signal,
  );
}
export function usePages<T>(
  path: string,
  params: Params,
  schema: { parse(value: unknown): { data: T[]; nextCursor: string | null } },
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: ["catalogue", path, params],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      api("/api/v1" + path, { ...params, cursor: pageParam }, schema, signal),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: bundledCatalogue ? Infinity : 60000,
    retry: 1,
  });
}
