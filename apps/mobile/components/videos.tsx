import {
  FlatList,
  Image,
  Pressable,
  Text,
  View,
  RefreshControl,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { videoPage, type VideoPreview } from "@field/shared";
import { useMemo, useState, type ReactElement } from "react";
import { usePages } from "../lib/catalogue";
import { durationLabel, type Params } from "../lib/request";
import { Action, Copy, Notice, usePalette } from "./ui";
import type { RankedVideo } from "../features/ranking";
export function Thumbnail({ video }: { video: VideoPreview }) {
  const p = usePalette();
  const [failed, setFailed] = useState<string | null>(null);
  const time = durationLabel(video.durationSeconds);
  return (
    <View
      style={{
        backgroundColor: p.surface,
        aspectRatio: 16 / 9,
        borderRadius: 12,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {video.thumbnailUrl && failed !== video.thumbnailUrl ? (
        <Image
          source={{ uri: video.thumbnailUrl }}
          accessible={false}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
          onError={() => setFailed(video.thumbnailUrl)}
        />
      ) : (
        <Copy muted>Preview unavailable</Copy>
      )}
      {time && (
        <Text
          style={{
            position: "absolute",
            bottom: 8,
            right: 8,
            color: "white",
            backgroundColor: "#181b18",
            paddingHorizontal: 6,
            borderRadius: 4,
          }}
        >
          {time}
        </Text>
      )}
    </View>
  );
}
export function VideoCard({ video }: { video: RankedVideo }) {
  const p = usePalette();
  const client = useQueryClient();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        video.title,
        video.channelName,
        video.recommendationCount + " HN recommenders",
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={() => {
        client.setQueryData(["selected-video"], video);
        router.push({
          pathname: "/video/[id]",
          params: { id: video.id, play: "1" },
        });
      }}
      style={({ pressed }) => ({
        gap: 8,
        marginHorizontal: 20,
        paddingVertical: 15,
        borderBottomColor: p.line,
        borderBottomWidth: 1,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Thumbnail video={video} />
      <Text style={{ fontSize: 20, fontWeight: "600", color: p.ink }}>
        {video.title}
      </Text>
      <Copy muted>
        {[video.channelName, video.recommendationCount + " HN recommenders"]
          .filter(Boolean)
          .join("  ·  ")}
      </Copy>
      {video.reason && <Copy muted>{video.reason}</Copy>}
    </Pressable>
  );
}
function Skeleton() {
  const p = usePalette();
  return (
    <View
      accessible
      accessibilityLabel="Loading videos"
      style={{ padding: 20, gap: 12 }}
    >
      <View
        style={{
          backgroundColor: p.surface,
          aspectRatio: 16 / 9,
          borderRadius: 12,
        }}
      />
      <View style={{ backgroundColor: p.surface, height: 18, width: "75%" }} />
      <View style={{ backgroundColor: p.surface, height: 14, width: "40%" }} />
    </View>
  );
}
export function Videos({
  path,
  params = {},
  header,
  empty = "No videos match these filters.",
  enabled = true,
  rank,
}: {
  path: string;
  params?: Params;
  header?: ReactElement;
  empty?: string;
  enabled?: boolean;
  rank?: (page: VideoPreview[]) => RankedVideo[];
}) {
  const q = usePages(path, params, videoPage, enabled);
  const p = usePalette();
  const rows = useMemo(
    () =>
      Array.from(
        new Map(
          q.data?.pages
            .flatMap((page) => (rank ? rank(page.data) : page.data))
            .map((v) => [v.id, v]),
        ).values(),
      ),
    [q.data, rank],
  );
  const more = () => {
    if (q.hasNextPage && !q.isFetching) void q.fetchNextPage();
  };
  return (
    <FlatList
      data={enabled ? rows : []}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(v) => v.id}
      renderItem={({ item }) => <VideoCard video={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        !enabled ? (
          empty ? (
            <Notice message={empty} />
          ) : null
        ) : q.isPending ? (
          <Skeleton />
        ) : q.isError ? (
          <Notice message={q.error.message} retry={() => void q.refetch()} />
        ) : (
          <Notice message={empty} />
        )
      }
      refreshControl={
        enabled ? (
          <RefreshControl
            tintColor={p.accent}
            refreshing={q.isRefetching && !q.isFetchingNextPage}
            onRefresh={() => void q.refetch()}
          />
        ) : undefined
      }
      onEndReached={() => {
        if (!q.isFetchNextPageError) more();
      }}
      onEndReachedThreshold={0.35}
      ListFooterComponent={
        enabled && rows.length ? (
          <View style={{ padding: 16 }}>
            {q.isFetchingNextPage ? (
              <Notice busy message="Loading more videos…" />
            ) : q.isError ? (
              <Notice
                message="Could not update the list."
                retry={() =>
                  q.isFetchNextPageError ? more() : void q.refetch()
                }
              />
            ) : q.hasNextPage ? (
              <Action label="Load more" onPress={more} />
            ) : null}
          </View>
        ) : null
      }
    />
  );
}
