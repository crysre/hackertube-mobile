import { router } from "expo-router";
import { useState } from "react";
import { taxonomyPage, appName } from "@field/shared";
import { usePages } from "../../lib/catalogue";
import { Action, Chips, Heading, Screen, Notice } from "../../components/ui";
import { Videos } from "../../components/videos";
import { useRanking } from "../../features/useRanking";
export default function Home() {
  const rank = useRanking();
  const [category, setCategory] = useState<string>();
  const filters = usePages("/categories", {}, taxonomyPage);
  return (
    <Screen>
      <Heading
        action={
          <Action
            iconOnly
            icon="options-outline"
            label="Preferences"
            onPress={() => router.push("/preferences")}
          />
        }
      >
        {appName}
      </Heading>
      <Videos
        rank={rank}
        path="/feed"
        params={{ category }}
        empty="No recommendations in this category yet."
        header={
          <>
            <Chips>
              <Action
                label="For you"
                selected={!category}
                onPress={() => setCategory(undefined)}
              />
              {filters.data?.pages
                .flatMap((p) => p.data)
                .map((c) => (
                  <Action
                    key={c.id}
                    label={c.name}
                    selected={category === c.id}
                    onPress={() => setCategory(c.id)}
                  />
                ))}
              {filters.hasNextPage && (
                <Action
                  label="More categories"
                  disabled={filters.isFetching}
                  onPress={() => void filters.fetchNextPage()}
                />
              )}
            </Chips>
            {filters.isError && (
              <Notice
                message="Categories could not load."
                retry={() => void filters.refetch()}
              />
            )}
          </>
        }
      />
    </Screen>
  );
}
