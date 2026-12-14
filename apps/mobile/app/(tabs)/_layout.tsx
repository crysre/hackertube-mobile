import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePalette } from "../../components/ui";
const routes = [
  ["index", "Home", "home-outline"],
  ["explore", "Explore", "compass-outline"],
  ["search", "Search", "search-outline"],
  ["library", "Library", "bookmark-outline"],
] as const;
export default function Navigation() {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        tabBarStyle: { backgroundColor: p.bg, borderTopColor: p.line },
      }}
    >
      {routes.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
