export function resolveServiceUrl(configured?: string, hostUri?: string) {
  if (!hostUri) return configured;
  const api = configured || "http://localhost:8787";
  const metroHost = /^(\[[^\]]+\]|[^:/]+)/.exec(hostUri)?.[1];
  if (!metroHost) return api;
  return api.replace(
    /^(https?:\/\/)(localhost|127\.0\.0\.1|\[::1\]|10\.0\.2\.2)(?=[:/]|$)/i,
    (_, scheme: string) => scheme + metroHost,
  );
}
export type Params = Record<string, string | undefined>;
export async function request<T>(
  base: string | undefined,
  path: string,
  params: Params,
  schema: { parse(value: unknown): T },
  signal?: AbortSignal,
) {
  if (!base) throw Error("The catalogue address is missing.");
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined) query.set(key, value);
  const search = query.toString();
  const url = base.replace(/\/$/, "") + path + (search ? "?" + search : "");
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 10000);
  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok)
      throw Error(
        res.status === 404
          ? "This item is no longer in the catalogue."
          : res.status === 429
            ? "Too many requests. Try again in a minute."
            : "The catalogue service is unavailable.",
      );
    return schema.parse(await res.json());
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export function durationLabel(seconds: number | null) {
  if (seconds === null) return null;
  const mins = Math.floor(seconds / 60),
    sec = String(seconds % 60).padStart(2, "0");
  return mins < 60
    ? mins + ":" + sec
    : Math.floor(mins / 60) +
        ":" +
        String(mins % 60).padStart(2, "0") +
        ":" +
        sec;
}
