import Storage from "expo-sqlite/kv-store";
const key = "recent-searches-v1";
export function recentSearches(): string[] {
  try {
    const value: unknown = JSON.parse(Storage.getItemSync(key) ?? "[]");
    return Array.isArray(value)
      ? value
          .filter((v): v is string => typeof v === "string" && v.length <= 128)
          .slice(0, 8)
      : [];
  } catch {
    return [];
  }
}
export function rememberSearch(term: string) {
  const previous = recentSearches();
  const next = [
    term,
    ...previous.filter((x) => x.toLowerCase() !== term.toLowerCase()),
  ].slice(0, 8);
  try {
    Storage.setItemSync(key, JSON.stringify(next));
  } catch {
    /* Search remains usable if device storage is unavailable. */
  }
  return next;
}
