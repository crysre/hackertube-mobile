import React from "react";
import { act, create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import Layout from "../app/_layout";
import Preferences from "../app/preferences";
import { library } from "../stores/library";
const device = vi.hoisted(() => ({ system: "dark", set: vi.fn() }));
vi.mock("expo-sqlite", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  return {
    openDatabaseSync: () => ({
      execSync: (sql) => db.exec(sql),
      runSync: (sql, ...args) => db.prepare(sql).run(...args),
      getFirstSync: (sql, ...args) => db.prepare(sql).get(...args),
    }),
  };
});
vi.mock("../lib/offline", () => ({ attachOfflineCache: () => () => {} }));
vi.mock("../lib/catalogue", () => ({ usePages: () => ({}) }));
vi.mock("expo-router", () => ({ Stack: () => <Preferences />, router: {} }));
vi.mock("expo-status-bar", () => ({ StatusBar: "status" }));
vi.mock("@expo/vector-icons/Ionicons", () => ({ default: "icon" }));
vi.mock("react-native-safe-area-context", () => ({ SafeAreaView: "screen" }));
vi.mock("react-native", () => ({
  Appearance: { setColorScheme: device.set },
  useColorScheme: () => device.system,
  FlatList: ({ ListHeaderComponent }) => ListHeaderComponent,
  TouchableOpacity: "button",
  View: "view",
  Text: "text",
}));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
it("applies taps to the screen, native appearance and SQLite across launches", async () => {
  let tree;
  const mount = async () => {
    await act(() => {
      tree = create(<Layout />);
    });
  };
  const tap = async (label) => {
    await act(() => {
      tree.root.findByProps({ accessibilityLabel: label }).props.onPress();
    });
  };
  function check(label, dark) {
    const screen = tree.root.findByType("screen");
    expect(screen.props.style.backgroundColor).toBe(
      dark ? "#101113" : "#FAFAF9",
    );
    expect(tree.root.findByType("status").props.style).toBe(
      dark ? "light" : "dark",
    );
    const selected = screen
      .findAllByType("button")
      .filter((b) => b.props.accessibilityState.checked);
    expect(selected.map((b) => b.props.accessibilityLabel)).toEqual([label]);
    expect(selected[0].findByType("text").props.style.color).toBe(
      dark ? "#eff3ec" : "#191d1c",
    );
    expect(device.set).toHaveBeenLastCalledWith(
      label === "System" ? null : label.toLowerCase(),
    );
  }
  await mount();
  check("System", true);
  await tap("Light");
  check("Light", false);
  expect(library().preference("theme")).toBe("light");
  await act(() => tree.unmount());
  await mount();
  check("Light", false);
  device.system = "light";
  await tap("Dark");
  check("Dark", true);
  await tap("System");
  check("System", false);
  await act(() => tree.unmount());
});
