import { FlatList, View, Appearance } from "react-native";
import { router } from "expo-router";
import { taxonomyPage } from "@field/shared";
import { usePages } from "../lib/catalogue";
import { Screen, Heading, Action, Chips, Copy, Notice } from "../components/ui";
import { library, changeLocal, useLibraryRevision } from "../stores/library";
import { preferredTopics } from "../features/preferences";
export default function Preferences() {
  useLibraryRevision();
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
            <Chips>
              {(["system", "light", "dark"] as const).map((c) => (
                <Action
                  key={c}
                  icon={
                    c === "system"
                      ? "phone-portrait-outline"
                      : c === "dark"
                        ? "moon-outline"
                        : "sunny-outline"
                  }
                  label={c.charAt(0).toUpperCase() + c.slice(1)}
                  selected={theme === c}
                  onPress={() => {
                    changeLocal((s) => s.setPreference("theme", c));
                    Appearance.setColorScheme(c === "system" ? null : c);
                  }}
                />
              ))}
            </Chips>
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
