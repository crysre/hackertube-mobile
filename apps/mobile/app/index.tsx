import { Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { appName } from "@field/shared";
import { useServiceHealth } from "../hooks/useServiceHealth";
export default function Home() {
  const health = useServiceHealth();
  return (
    <SafeAreaView className="flex-1 bg-stone-50 dark:bg-stone-950">
      <View className="flex-1 justify-center gap-4 px-7">
        <Text
          accessibilityRole="header"
          className="text-4xl font-bold text-stone-950 dark:text-white"
        >
          {appName}
        </Text>
        <Text className="text-lg text-stone-700 dark:text-stone-200">
          Videos recommended by the Hacker News community.
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          className="text-stone-600 dark:text-stone-300"
        >
          {health.isFetching
            ? "Connecting…"
            : health.isSuccess
              ? "Service connected"
              : "Service unreachable"}
        </Text>
        {health.isError && (
          <Pressable
            accessibilityRole="button"
            className="self-start rounded-lg bg-stone-800 p-4"
            onPress={() => void health.refetch()}
          >
            <Text className="text-white">Retry connection</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
