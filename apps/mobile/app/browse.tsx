import { router, useLocalSearchParams } from "expo-router";
import { Screen, Heading, Notice, Action } from "../components/ui";
import { Videos } from "../components/videos";
export default function Browse() {
  const { id, mode, title } = useLocalSearchParams<{
    id?: string;
    mode?: string;
    title?: string;
  }>();
  const path =
    mode === "feed"
      ? "/feed"
      : mode === "search" && id
        ? "/search"
        : (mode === "categories" || mode === "topics") &&
            typeof id === "string" &&
            id
          ? "/" + mode + "/" + encodeURIComponent(id) + "/videos"
          : undefined;
  return (
    <Screen>
      <Action
        back
        label="Back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/explore")
        }
      />
      {path ? (
        <Videos
          path={path}
          params={mode === "search" ? { q: id } : {}}
          header={<Heading>{title || "Collection"}</Heading>}
        />
      ) : (
        <Notice message="Unknown collection." />
      )}
    </Screen>
  );
}
