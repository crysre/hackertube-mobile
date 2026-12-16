import { useState } from "react";
import { FlatList, TouchableOpacity, View, Text } from "react-native";
import { router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { taxonomyPage, videoPage } from "@field/shared";
import { api, usePages } from "../../lib/catalogue";
import {
  Screen,
  Heading,
  Chips,
  Action,
  Copy,
  Notice,
  usePalette,
} from "../../components/ui";
export default function Explore() {
  const [kind, setKind] = useState<"categories" | "topics">("categories");
  const p = usePalette(),
    query = usePages("/" + kind, {}, taxonomyPage);
  const random = useMutation({
    mutationFn: () => api("/api/v1/discover", {}, videoPage),
    onSuccess: (page) => {
      const v = page.data[0];
      if (v) router.push({ pathname: "/video/[id]", params: { id: v.id } });
    },
  });
  function browse(mode: string, id: string, title: string) {
    router.push({ pathname: "/browse", params: { mode, id, title } });
  }
  return (
    <Screen>
      <Heading>Explore</Heading>
      <FlatList
        data={query.data?.pages.flatMap((x) => x.data) ?? []}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={
          <View style={{ gap: 24 }}>
            <View style={{ paddingHorizontal: 20, gap: 12 }}>
              <Copy title>Collections</Copy>
              <Action
                wide
                icon="ribbon-outline"
                label="Highly recommended"
                onPress={() => browse("feed", "", "Highly recommended")}
              />
              <Action
                wide
                icon="terminal-outline"
                label="Inside compilers"
                onPress={() => browse("search", "compiler", "Inside compilers")}
              />
              <Action
                wide
                icon="grid-outline"
                label="Linear algebra"
                onPress={() =>
                  browse("search", "linear algebra", "Linear algebra")
                }
              />
              <Action
                wide
                icon="shuffle"
                selected
                label={random.isPending ? "Finding a video…" : "Surprise me"}
                disabled={random.isPending}
                onPress={() => random.mutate()}
              />
            </View>
            {random.isError && (
              <Notice
                message={random.error.message}
                retry={() => random.mutate()}
              />
            )}
            {random.isSuccess && !random.data.data.length && (
              <Notice message="The catalogue is empty." />
            )}
            <Chips>
              {(["categories", "topics"] as const).map((k) => (
                <Action
                  key={k}
                  label={k === "categories" ? "Categories" : "Topics"}
                  selected={k === kind}
                  onPress={() => setKind(k)}
                />
              ))}
            </Chips>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => browse(kind, item.id, item.name)}
            style={{
              paddingVertical: 16,
              marginHorizontal: 20,
              borderBottomWidth: 1,
              borderColor: p.line,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Text style={{ flex: 1, fontSize: 18, color: p.ink }}>
              {item.name}
            </Text>
            <Text style={{ color: p.muted }}>›</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Notice
            busy={query.isPending}
            message={
              query.isPending
                ? "Loading…"
                : query.isError
                  ? query.error.message
                  : "No entries yet."
            }
            retry={query.isError ? () => void query.refetch() : undefined}
          />
        }
        ListFooterComponent={
          query.hasNextPage ? (
            <View style={{ padding: 20 }}>
              <Action
                disabled={query.isFetching}
                label={
                  query.isFetchNextPageError
                    ? "Retry loading more"
                    : "Load more"
                }
                onPress={() => void query.fetchNextPage()}
              />
            </View>
          ) : null
        }
      />
    </Screen>
  );
}
