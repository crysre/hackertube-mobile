import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePalette } from "../../components/ui";
const routes = [
  ["index", "Home", "home-outline", "home"],
  ["explore", "Explore", "compass-outline", "compass"],
  ["search", "Search", "search-outline", "search"],
  ["library", "Library", "bookmark-outline", "bookmark"],
] as const;
export default function Navigation() {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        tabBarLabelStyle: { fontWeight: "600", fontSize: 12 },
        tabBarStyle: { backgroundColor: p.bg, borderTopColor: p.line },
      }}
    >
      {routes.map(([name, title, icon, activeIcon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? activeIcon : icon}
                color={color}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
