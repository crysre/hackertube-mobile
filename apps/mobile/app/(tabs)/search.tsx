import { useState, useEffect } from "react";
import { TextInput, View } from "react-native";
import {
  Screen,
  Heading,
  Chips,
  Action,
  usePalette,
  Copy,
} from "../../components/ui";
import { Videos } from "../../components/videos";
import { recentSearches, rememberSearch } from "../../features/recentSearches";
import { taxonomyPage } from "@field/shared";
import { usePages } from "../../lib/catalogue";
import { bundledCatalogue } from "../../lib/catalogueMode";
export default function Search() {
  const [input, setInput] = useState(""),
    [term, setTerm] = useState(""),
    [recent, setRecent] = useState(recentSearches);
  const [topic, setTopic] = useState<string>(),
    [duration, setDuration] = useState(0),
    [sort, setSort] = useState<string>(),
    [filters, setFilters] = useState(false);
  const topics = usePages("/topics", {}, taxonomyPage, filters);
  const p = usePalette();
  useEffect(() => {
    const timer = setTimeout(() => setTerm(input.trim()), 350);
    return () => clearTimeout(timer);
  }, [input]);
  const submit = (text: string) => {
    const clean = text.trim();
    if (clean) {
      setTerm(clean);
      setInput(clean);
      setRecent(rememberSearch(clean));
    }
  };
  return (
    <Screen>
      <Heading>Search</Heading>
      <View
        style={{
          paddingHorizontal: 20,
          gap: 8,
          paddingBottom: 14,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: p.surface,
            borderRadius: 14,
          }}
        >
          <TextInput
            accessibilityLabel="Search videos"
            placeholder="Search videos"
            placeholderTextColor={p.muted}
            value={input}
            maxLength={128}
            returnKeyType="search"
            onChangeText={setInput}
            onSubmitEditing={() => submit(input)}
            style={{
              flex: 1,
              minHeight: 48,
              borderColor: p.line,
              borderRadius: 12,
              padding: 12,
              color: p.ink,
              fontSize: 18,
              backgroundColor: p.surface,
            }}
          />
          {input.length > 0 && (
            <Action
              iconOnly
              icon="close-circle"
              label="Clear search"
              onPress={() => {
                setInput("");
                setTerm("");
              }}
            />
          )}
        </View>
        <Action
          iconOnly
          icon="options-outline"
          expanded={filters}
          label="Filters"
          selected={filters || !!topic || !!duration || !!sort}
          onPress={() => setFilters(!filters)}
        />
      </View>
      <Videos
        path="/search"
        params={{
          q: term,
          topic,
          sort,
          maxDuration: duration === 1 ? "1199" : undefined,
          minDuration: duration === 2 ? "1200" : undefined,
        }}
        enabled={!!term && term === input.trim()}
        empty={
          input.trim() !== term
            ? "Searching…"
            : input.trim()
              ? duration
                ? "No matches with a known duration in this range."
                : "No matching videos."
              : "Enter a title, subject or keyword."
        }
        header={
          <>
            {filters && (
              <>
                {(topic || duration || sort) && (
                  <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
                    <Action
                      icon="refresh"
                      label="Reset filters"
                      onPress={() => {
                        setDuration(0);
                        setTopic(undefined);
                        setSort(undefined);
                      }}
                    />
                  </View>
                )}
                {!bundledCatalogue && (
                  <Chips>
                    {[
                      "Any duration",
                      "Under 20 minutes",
                      "20 minutes or longer",
                    ].map((t, i) => (
                      <Action
                        key={t}
                        label={t}
                        selected={duration === i}
                        onPress={() => setDuration(i)}
                      />
                    ))}
                  </Chips>
                )}
                <Chips>
                  {[
                    [undefined, "Relevance"],
                    ["score", "Score"],
                    ["published", "Newest"],
                  ]
                    .filter(([s]) => !bundledCatalogue || s !== "published")
                    .map(([s, label]) => (
                      <Action
                        key={label}
                        label={label!}
                        selected={sort === s}
                        onPress={() => setSort(s)}
                      />
                    ))}
                </Chips>
                <Chips>
                  <Action
                    label="All topics"
                    selected={!topic}
                    onPress={() => setTopic(undefined)}
                  />
                  {topics.data?.pages
                    .flatMap((x) => x.data)
                    .map((t) => (
                      <Action
                        key={t.id}
                        label={t.name}
                        selected={t.id === topic}
                        onPress={() => setTopic(t.id)}
                      />
                    ))}
                  {topics.isError ? (
                    <Action
                      label="Retry topics"
                      onPress={() => void topics.refetch()}
                    />
                  ) : topics.hasNextPage ? (
                    <Action
                      label="More topics"
                      disabled={topics.isFetching}
                      onPress={() => void topics.fetchNextPage()}
                    />
                  ) : null}
                </Chips>
              </>
            )}
            {!input.trim() && recent.length > 0 && (
              <>
                <View style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
                  <Copy title>Recent searches</Copy>
                </View>
                <Chips>
                  {recent.map((t) => (
                    <Action key={t} label={t} onPress={() => submit(t)} />
                  ))}
                </Chips>
              </>
            )}
          </>
        }
      />
    </Screen>
  );
}
