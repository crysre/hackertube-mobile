import { openDatabaseSync } from "expo-sqlite";
import { useSyncExternalStore } from "react";
import { localRepository } from "../lib/localRepository";
let repo: ReturnType<typeof localRepository> | undefined;
export const library = () =>
  (repo ??= localRepository(openDatabaseSync("fieldnotes-v1.db")));
let revision = 0;
const listeners = new Set<() => void>();
export function changeLocal(
  action: (store: ReturnType<typeof library>) => void,
) {
  action(library());
  revision++;
  for (const notify of listeners) notify();
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const useLibraryRevision = () =>
  useSyncExternalStore(
    subscribe,
    () => revision,
    () => 0,
  );
