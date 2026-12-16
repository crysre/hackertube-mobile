import { FlatList, View, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { taxonomyPage } from "@field/shared";
import { usePages } from "../lib/catalogue";
import {
  Screen,
  Heading,
  Action,
  usePalette,
  Copy,
  Notice,
} from "../components/ui";
import { library, changeLocal, useLibraryRevision } from "../stores/library";
import { preferredTopics } from "../features/preferences";
export default function Preferences() {
  useLibraryRevision();
  const palette = usePalette();
  const selected = preferredTopics(),
    theme = library().preference("theme") ?? "system";
  const q = usePages("/topics", {}, taxonomyPage);
  const topics = [
    ...new Set([
      ...selected,
      ...(q.data?.pages.flatMap((p) => p.data.map((t) => t.name)) ?? []),
    ]),
  ];
  function toggle(t: string) {
    changeLocal((s) => {
      const values = new Set(preferredTopics());
      if (values.has(t)) values.delete(t);
      else values.add(t);
      s.setPreference("topics", JSON.stringify([...values]));
    });
  }
  return (
    <Screen>
      <Action
        back
        label="Back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/library")
        }
      />
      <Heading>Preferences</Heading>
      <FlatList
        data={topics}
        keyExtractor={(t) => t}
        ListHeaderComponent={
          <>
            <View style={{ paddingHorizontal: 20, gap: 6 }}>
              <Copy title>Appearance</Copy>
              {(["system", "light", "dark"] as const).map((choice) => {
                const checked = theme === choice;
                const label = {
                  system: "System",
                  light: "Light",
                  dark: "Dark",
                }[choice];
                return (
                  <TouchableOpacity
                    key={choice}
                    accessibilityLabel={label}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    onPress={() =>
                      changeLocal((store) =>
                        store.setPreference("theme", choice),
                      )
                    }
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      minHeight: 50,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: 12,
                      backgroundColor: palette.surface,
                      borderWidth: 1,
                      borderColor: checked ? palette.accent : palette.surface,
                    }}
                  >
                    <Ionicons
                      name={
                        choice === "system"
                          ? "phone-portrait-outline"
                          : choice === "light"
                            ? "sunny-outline"
                            : "moon-outline"
                      }
                      size={20}
                      color={palette.ink}
                    />
                    <View style={{ flex: 1 }}>
                      <Copy>{label}</Copy>
                    </View>
                    {checked && (
                      <Ionicons
                        name="checkmark-circle"
                        color={palette.accent}
                        size={22}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ padding: 20, gap: 8 }}>
              <Action
                wide
                icon="information-circle-outline"
                label="About, privacy and licences"
                onPress={() => router.push("/about")}
              />
              <Copy title>Preferred topics</Copy>
              <Copy muted>
                Home gives these topics extra weight. Preferences and viewing
                history stay on this device.
              </Copy>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
            <Action
              icon={selected.includes(item) ? "checkmark" : "add"}
              label={item}
              selected={selected.includes(item)}
              onPress={() => toggle(item)}
            />
          </View>
        )}
        ListFooterComponent={
          q.isError ? (
            <Notice
              message="Could not load topics."
              retry={() => void q.refetch()}
            />
          ) : q.isFetching ? (
            <Notice busy message="Loading topics…" />
          ) : q.hasNextPage ? (
            <Action
              label="More topics"
              onPress={() => void q.fetchNextPage()}
            />
          ) : null
        }
      />
    </Screen>
  );
}
