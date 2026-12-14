import { useMemo } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { VideoPreview } from "@field/shared";
import { library, useLibraryRevision } from "../stores/library";
import { preferredTopics } from "./preferences";
import { rankPage } from "./ranking";
export function useRanking() {
  const revision = useLibraryRevision(),
    client = useQueryClient();
  return useMemo(() => {
    const store = library(),
      liked = store.list("liked", 100),
      saved = store.list("saved", 100),
      history = store.list("history", 100);
    const related = new Set<string>();
    for (const id of new Set([...liked, ...saved].map((v) => v.id))) {
      const graph = client.getQueryData<InfiniteData<{ data: VideoPreview[] }>>(
        ["catalogue", "/videos/" + id + "/related", {}],
      );
      for (const p of graph?.pages ?? [])
        for (const v of p.data) related.add(v.id);
    }
    const s = {
      preferred: new Set(preferredTopics()),
      liked: new Set(liked.flatMap((v) => v.topics)),
      saved: new Set(saved.flatMap((v) => v.topics)),
      watchedTopics: new Set(history.flatMap((v) => v.topics)),
      related,
      watched: new Set(history.map((v) => v.id)),
    };
    return (page: VideoPreview[]) => rankPage(page, s);
  }, [revision, client]);
}
