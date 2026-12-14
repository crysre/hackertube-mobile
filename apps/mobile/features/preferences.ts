import { library } from "../stores/library";
export function preferredTopics(): string[] {
  try {
    const v: unknown = JSON.parse(library().preference("topics") ?? "[]");
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}
