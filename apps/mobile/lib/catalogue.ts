import Constants from "expo-constants";
import { useInfiniteQuery } from "@tanstack/react-query";
import { request, resolveServiceUrl, type Params } from "./request";
export function api<T>(
  path: string,
  params: Params,
  schema: { parse(value: unknown): T },
  signal?: AbortSignal,
) {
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
    staleTime: 60000,
    retry: 1,
  });
}
