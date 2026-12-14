import { useState } from "react";
import { taxonomyPage, appName } from "@field/shared";
import { usePages } from "../../lib/catalogue";
import { Action, Chips, Heading, Screen, Notice } from "../../components/ui";
import { Videos } from "../../components/videos";
export default function Home() {
  const [category, setCategory] = useState<string>();
  const filters = usePages("/categories", {}, taxonomyPage);
  return (
    <Screen>
      <Heading>{appName}</Heading>
      <Videos
        path="/feed"
        params={{ category }}
        empty="No recommendations in this category yet."
        header={
          <>
            <Chips>
              <Action
                label="All recommendations"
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
