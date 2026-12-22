import { useState, useMemo } from "react";
import { router } from "expo-router";
import { FlatList, View, Alert } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Screen, Heading, Notice, Action, Chips } from "../../components/ui";
import { VideoCard } from "../../components/videos";
import { library, useLibraryRevision, changeLocal } from "../../stores/library";
import type { Shelf } from "../../lib/localRepository";
import { useServiceHealth } from "../../hooks/useServiceHealth";
import { bundledCatalogue } from "../../lib/catalogueMode";
export default function Library() {
  const [kind, setKind] = useState<Shelf>("saved"),
    [limit, setLimit] = useState(30);
  const rev = useLibraryRevision(),
    client = useQueryClient(),
    health = useServiceHealth();
  const rows = useMemo(() => {
    return library().list(kind, limit + 1);
  }, [kind, limit, rev]);
  return (
    <Screen>
      <Heading
        action={
          <Action
            iconOnly
            icon="settings-outline"
            label="Preferences"
            onPress={() => router.push("/preferences")}
          />
        }
      >
        Library
      </Heading>
      <FlatList
        data={rows.slice(0, limit)}
        keyExtractor={(v) => v.id}
        renderItem={({ item }) => <VideoCard video={item} />}
        ListHeaderComponent={
          <Chips>
            {(["saved", "liked", "history"] as const).map((k) => (
              <Action
                key={k}
                label={
                  {
                    saved: "Saved",
                    liked: "Liked",
                    history: "History",
                  }[k]
                }
                selected={kind === k}
                onPress={() => {
                  setKind(k);
                  setLimit(30);
                }}
              />
            ))}
          </Chips>
        }
        ListEmptyComponent={
          <Notice
            message={
              {
                saved: "Videos you save appear here.",
                liked: "Videos you like appear here.",
                history: "Start playing a video to add it to your history.",
              }[kind]
            }
          />
        }
        ListFooterComponent={
          <View style={{ padding: 20, gap: 12 }}>
            {rows.length > limit && (
              <Action label="Load more" onPress={() => setLimit(limit + 30)} />
            )}
            {kind === "history" && rows.length > 0 && (
              <Action
                icon="trash-outline"
                label="Clear watch history"
                onPress={() =>
                  Alert.alert(
                    "Clear watch history?",
                    "This removes viewing history from this device.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Clear",
                        style: "destructive",
                        onPress: () => changeLocal((s) => s.clearHistory()),
                      },
                    ],
                  )
                }
              />
            )}
            {bundledCatalogue ? (
              <Notice message="Catalogue available offline" />
            ) : (
              <>
                <Action
                  label="Clear catalogue cache"
                  onPress={() =>
                    Alert.alert(
                      "Clear cached catalogue?",
                      "Saved and liked videos stay in your library.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Clear",
                          onPress: async () => {
                            await client.cancelQueries();
                            library().clearCache();
                            client.removeQueries({
                              predicate: (q) =>
                                ["detail", "catalogue"].includes(
                                  String(q.queryKey[0]),
                                ),
                            });
                          },
                        },
                      ],
                    )
                  }
                />
                <Notice
                  message={
                    health.isSuccess
                      ? "Service connected"
                      : health.isPending
                        ? "Checking connection…"
                        : "Service unreachable"
                  }
                  retry={
                    health.isError ? () => void health.refetch() : undefined
                  }
                />
              </>
            )}
          </View>
        }
      />
    </Screen>
  );
}
