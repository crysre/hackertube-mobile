import { resolveTheme } from "../components/ui";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { Videos } from "../components/videos";
import Detail from "../app/video/[id]";
const state = vi.hoisted(() => ({ page: {}, detail: {}, id: "abcdefghijk" }));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
vi.mock("../components/player", () => ({
  Player: () => <div>YouTube player</div>,
}));
vi.mock("../stores/library", () => ({
  useLibraryRevision: () => 0,
  library: () => ({ contains: () => false, detail: () => undefined }),
  changeLocal: vi.fn(),
}));
vi.mock("expo-router", () => ({
  router: {},
  useLocalSearchParams: () => ({ id: state.id }),
}));
vi.mock("../lib/catalogue", () => ({
  api: vi.fn(),
  usePages: () => state.page,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({}),
  useQuery: () => state.detail,
}));
vi.mock("react-native-safe-area-context", () => ({
  SafeAreaView: ({ children }) => <div>{children}</div>,
}));
vi.mock("react-native", () => ({
  useColorScheme: () => "light",
  Platform: { select: () => "serif" },
  View: ({ children, accessibilityLabel }) => (
    <div aria-label={accessibilityLabel}>{children}</div>
  ),
  Image: () => <img alt="" />,
  Text: ({ children }) => <span>{children}</span>,
  TouchableOpacity: ({ children }) => <button>{children}</button>,
  RefreshControl: () => null,
  ActivityIndicator: () => null,
  ScrollView: ({ children }) => <div>{children}</div>,
  Linking: {},
  Share: {},
  Alert: {},
  FlatList: ({
    data,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
    renderItem,
  }) => (
    <div>
      {ListHeaderComponent}
      {data.length
        ? data.map((item) => (
            <React.Fragment key={item.id}>
              {renderItem({ item })}
            </React.Fragment>
          ))
        : ListEmptyComponent}
      {ListFooterComponent}
    </div>
  ),
}));
beforeEach(() => {
  state.id = "abcdefghijk";
  state.detail = {};
  state.page = { data: { pages: [{ data: [], nextCursor: null }] } };
});
it("renders loading, empty and retry states on the video list", () => {
  expect(renderToStaticMarkup(<Videos path="/feed" />)).toContain(
    "No videos match",
  );
  state.page = { isPending: true };
  expect(renderToStaticMarkup(<Videos path="/feed" />)).toContain(
    "Loading videos",
  );
  state.page = { isError: true, error: Error("Network unavailable") };
  const failed = renderToStaticMarkup(<Videos path="/feed" />);
  expect(failed).toContain("Network unavailable");
  expect(failed).toContain("Retry");
});
it("keeps loaded cards visible after a pagination failure", () => {
  state.page = {
    isError: true,
    isFetchNextPageError: true,
    error: Error("Network unavailable"),
    data: {
      pages: [
        {
          data: [
            {
              id: "abcdefghijk",
              title: "A test talk",
              channelName: "Lectures",
              thumbnailUrl: null,
              durationSeconds: 3601,
              recommendationCount: 3,
              score: 4,
            },
          ],
        },
      ],
    },
  };
  const html = renderToStaticMarkup(<Videos path="/feed" />);
  expect(html).toContain("A test talk");
  expect(html).toContain("1:00:01");
  expect(html).toContain("Retry");
});
it("handles an invalid route ID and unavailable video metadata", () => {
  state.id = "bad";
  expect(renderToStaticMarkup(<Detail />)).toContain("Invalid video ID");
  state.id = "abcdefghijk";
  state.detail = {
    data: {
      data: {
        id: state.id,
        title: "Lecture",
        availability: "private",
        score: 3,
        recommendationCount: 1,
        durationSeconds: null,
      },
    },
  };
  const html = renderToStaticMarkup(<Detail />);
  expect(html).toContain("Description");
  expect(html).toContain("Save");
  expect(html).not.toContain("Open in YouTube");
  expect(html).not.toContain("Why this video?");
});

it.each(["light", "dark"])(
  "respects manual choices when the phone is %s",
  (system) => {
    expect(resolveTheme("light", system)).toBe("light");
    expect(resolveTheme("dark", system)).toBe("dark");
    expect(resolveTheme("system", system)).toBe(system);
    expect(resolveTheme(undefined, system)).toBe(system);
  },
);
