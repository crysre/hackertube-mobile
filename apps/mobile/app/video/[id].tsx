import { useState } from "react";
import { View, Linking, Share, Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  youtubeId,
  videoDetail,
  mentionPage,
  type VideoPreview,
} from "@field/shared";
import { Screen, Action, Notice, Copy, usePalette } from "../../components/ui";
import { Videos } from "../../components/videos";
import { Player } from "../../components/player";
import { api, usePages } from "../../lib/catalogue";
import { library, useLibraryRevision, changeLocal } from "../../stores/library";
async function open(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Could not open link", "Check your connection and try again.");
  }
}
export default function Detail() {
  const { id, play } = useLocalSearchParams<{ id: string; play?: string }>();
  const client = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const expanded = expandedId === id;
  const valid = youtubeId.safeParse(id).success;
  useLibraryRevision();
  const path = "/videos/" + encodeURIComponent(id ?? "");
  const query = useQuery({
    queryKey: ["detail", id],
    enabled: valid,
    initialData: () => (valid ? library().detail(id) : undefined),
    initialDataUpdatedAt: 0,
    placeholderData: () => {
      const v = client.getQueryData<VideoPreview>(["selected-video"]);
      return v && v.id === id
        ? {
            data: {
              ...v,
              summary: null,
              whyHn: null,
              topics: v.topics ?? [],
              availability: v.availability ?? "unknown",
              categories: [],
            },
          }
        : undefined;
    },
    queryFn: ({ signal }) => api("/api/v1" + path, {}, videoDetail, signal),
    retry: 1,
  });
  const mentions = usePages(
    path + "/mentions",
    { limit: "3" },
    mentionPage,
    expanded && !!query.data && valid,
  );
  const p = usePalette();
  const v = query.data?.data;
  const back = (
    <Action
      back
      label="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
    />
  );
  if (!valid || !v)
    return (
      <Screen>
        {back}
        <Notice
          busy={valid && query.isPending}
          message={
            !valid
              ? "Invalid video ID."
              : query.isError
                ? query.error.message
                : "Loading video…"
          }
          retry={
            valid && query.isError ? () => void query.refetch() : undefined
          }
        />
      </Screen>
    );
  const url = "https://www.youtube.com/watch?v=" + v.id;
  return (
    <Screen>
      {back}
      <Player key={v.id} video={v} startOnOpen={play === "1"} />
      <Videos
        enabled={expanded}
        path={path + "/related"}
        empty={expanded ? "No related videos in this export." : ""}
        header={
          <View style={{ gap: 16, padding: 20 }}>
            <Copy title>{v.title}</Copy>
            {v.channelName && <Copy muted>{v.channelName}</Copy>}
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {(["saved", "liked"] as const).map((kind) => {
                const active = library().contains(kind, id);
                return (
                  <Action
                    key={kind}
                    icon={
                      kind === "saved"
                        ? active
                          ? "bookmark"
                          : "bookmark-outline"
                        : active
                          ? "heart"
                          : "heart-outline"
                    }
                    selected={active}
                    label={
                      kind === "saved"
                        ? active
                          ? "Saved"
                          : "Save"
                        : active
                          ? "Liked"
                          : "Like"
                    }
                    onPress={() => {
                      try {
                        changeLocal((s) =>
                          s.set(kind, v, !s.contains(kind, id)),
                        );
                      } catch {
                        Alert.alert(
                          "Could not update the library",
                          "Check available device storage and try again.",
                        );
                      }
                    }}
                  />
                );
              })}
            </View>
            <Action
              label={expanded ? "Hide description" : "Description"}
              wide
              expanded={expanded}
              onPress={() => setExpandedId(expanded ? null : id)}
            />
            {expanded && (
              <>
                <Copy muted>Playback requires an internet connection.</Copy>
                {v.availability !== "unknown" &&
                  v.availability !== "available" && (
                    <Copy muted>
                      Playback status: {v.availability.replaceAll("_", " ")}.
                    </Copy>
                  )}
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  <Action
                    selected
                    icon="logo-youtube"
                    label="Open in YouTube"
                    onPress={() => void open(url)}
                  />
                  <Action
                    icon="share-outline"
                    label="Share"
                    onPress={() =>
                      void Share.share({ message: v.title + "\n" + url }).catch(
                        () => Alert.alert("Sharing is unavailable."),
                      )
                    }
                  />
                </View>
                {v.summary && <Copy>{v.summary}</Copy>}
                <Copy title>Why this video?</Copy>
                <Copy>
                  {v.whyHn ||
                    "Selected from HackerTube’s community recommendation dataset."}
                </Copy>
                <Copy muted>
                  Source score {v.score} · {v.recommendationCount} HN
                  recommenders
                </Copy>
                <Copy title>HN discussion</Copy>
                {mentions.isPending ? (
                  <Notice busy message="Loading comments…" />
                ) : null}
                {mentions.data?.pages
                  .flatMap((pg) => pg.data)
                  .map((m) => (
                    <View
                      key={m.commentId}
                      style={{
                        gap: 8,
                        paddingLeft: 12,
                        borderLeftColor: p.accent,
                        borderLeftWidth: 2,
                      }}
                    >
                      <Copy muted>
                        {[m.author, m.month, m.stance]
                          .filter(Boolean)
                          .join(" · ")}
                      </Copy>
                      {m.text && <Copy>{m.text}</Copy>}
                      <Action
                        label="View HN comment"
                        onPress={() =>
                          void open(
                            "https://news.ycombinator.com/item?id=" +
                              m.commentId,
                          )
                        }
                      />
                    </View>
                  ))}
                {mentions.isError ? (
                  <Notice
                    message="Comments could not load."
                    retry={() =>
                      mentions.isFetchNextPageError
                        ? void mentions.fetchNextPage()
                        : void mentions.refetch()
                    }
                  />
                ) : mentions.hasNextPage ? (
                  <Action
                    label="More comments"
                    disabled={mentions.isFetching}
                    onPress={() => void mentions.fetchNextPage()}
                  />
                ) : mentions.data && !mentions.data.pages[0]?.data.length ? (
                  <Copy muted>No comments in this export.</Copy>
                ) : null}
                <Copy title>Related videos</Copy>
              </>
            )}
          </View>
        }
      />
    </Screen>
  );
}
