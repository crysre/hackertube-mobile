import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  View,
  useColorScheme,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ReactNode } from "react";
const light = {
  bg: "#faf9f6",
  ink: "#191d1c",
  muted: "#535f5b",
  line: "#d9dfda",
  accent: "#186653",
  surface: "#e9eeea",
};
const dark = {
  bg: "#131816",
  ink: "#eff3ec",
  muted: "#b3c0ba",
  line: "#35403a",
  accent: "#92d3b6",
  surface: "#232e28",
};
export const usePalette = () => (useColorScheme() === "dark" ? dark : light);
export function Copy({
  children,
  title = false,
  muted = false,
  large = false,
}: {
  children: ReactNode;
  title?: boolean;
  muted?: boolean;
  large?: boolean;
}) {
  const p = usePalette();
  return (
    <Text
      accessibilityRole={title ? "header" : undefined}
      style={{
        color: muted ? p.muted : p.ink,
        fontSize: large ? 36 : title ? 23 : 16,
        fontWeight: title ? "600" : "400",
        fontFamily: large
          ? Platform.select({ ios: "Georgia", android: "serif" })
          : undefined,
      }}
    >
      {children}
    </Text>
  );
}
export function Screen({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: p.bg }}
    >
      {children}
    </SafeAreaView>
  );
}
export function Heading({ children }: { children: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 14 }}>
      <Copy title large>
        {children}
      </Copy>
    </View>
  );
}
export function Action({
  label,
  onPress,
  selected,
  expanded,
  disabled,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  expanded?: boolean;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ selected, disabled, expanded }}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        borderRadius: 20,
        minHeight: 44,
        justifyContent: "center",
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: selected ? p.accent : p.line,
        backgroundColor: selected ? p.accent : p.bg,
        opacity: pressed || disabled ? 0.7 : 1,
      })}
    >
      <Text
        style={{
          color: selected ? p.bg : p.ink,
          fontSize: 15,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Chips({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 20,
        gap: 8,
        paddingBottom: 10,
      }}
    >
      {children}
    </ScrollView>
  );
}
export function Notice({
  message,
  retry,
  busy = false,
}: {
  message: string;
  retry?: () => void;
  busy?: boolean;
}) {
  const p = usePalette();
  return (
    <View accessibilityLiveRegion="polite" style={{ padding: 20, gap: 12 }}>
      {busy && (
        <ActivityIndicator
          color={p.accent}
          style={{ alignSelf: "flex-start" }}
        />
      )}
      <Copy muted>{message}</Copy>
      {retry && <Action label="Retry" onPress={retry} />}
    </View>
  );
}
