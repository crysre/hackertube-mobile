import {
  ActivityIndicator,
  TouchableOpacity,
  Text,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { createContext, useContext } from "react";
import type { ComponentProps, ReactNode } from "react";
const light = {
  bg: "#FAFAF9",
  ink: "#191d1c",
  muted: "#535f5b",
  line: "#d9dfda",
  accent: "#096653",
  surface: "#e9eeea",
};
const dark = {
  bg: "#101113",
  ink: "#eff3ec",
  muted: "#B5BBC4",
  line: "#34373C",
  accent: "#87E4C7",
  surface: "#222428",
};
export function resolveTheme(
  preference: unknown,
  system: string | null | undefined,
) {
  if (preference === "light" || preference === "dark") return preference;
  return system === "dark" ? "dark" : "light";
}
export const ThemeContext = createContext<"light" | "dark">("light");
export const usePalette = () =>
  useContext(ThemeContext) === "dark" ? dark : light;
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
        fontSize: large ? 29 : title ? 21 : 16,
        lineHeight: large ? 35 : title ? 27 : 24,
        letterSpacing: large ? -0.8 : title ? -0.35 : 0,
        fontWeight: title ? "700" : "400",
        flexShrink: 1,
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
export function Heading({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingVertical: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <Copy title large>
        {children}
      </Copy>
      {action}
    </View>
  );
}
type IconName = ComponentProps<typeof Ionicons>["name"];
export function Action({
  icon,
  wide = false,
  back = false,
  iconOnly = false,
  label,
  onPress,
  selected,
  expanded,
  disabled,
}: {
  icon?: IconName;
  wide?: boolean;
  back?: boolean;
  iconOnly?: boolean;
  label: string;
  onPress: () => void;
  selected?: boolean;
  expanded?: boolean;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <TouchableOpacity
      activeOpacity={0.62}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ selected, disabled, expanded }}
      onPress={onPress}
      style={{
        alignSelf: wide ? "stretch" : "flex-start",
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginLeft: back ? 8 : 0,
        borderRadius: wide ? 14 : 22,
        minHeight: 44,
        justifyContent: wide ? "flex-start" : "center",
        paddingHorizontal: iconOnly ? 11 : 14,
        paddingVertical: 9,
        borderWidth: 0,
        borderColor: selected ? p.accent : p.line,
        backgroundColor: back ? "transparent" : selected ? p.accent : p.surface,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {(icon || back) && (
        <Ionicons
          accessible={false}
          name={icon ?? "chevron-back"}
          size={iconOnly ? 22 : 19}
          color={selected ? p.bg : p.ink}
        />
      )}
      {!iconOnly && (
        <Text
          style={{
            flexShrink: 1,
            flexGrow: wide ? 1 : 0,
            color: selected ? p.bg : p.ink,
            fontSize: 15,
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      )}
      {wide && (
        <Ionicons
          accessible={false}
          name={
            expanded === undefined
              ? "chevron-forward"
              : expanded
                ? "chevron-up"
                : "chevron-down"
          }
          size={18}
          color={selected ? p.bg : p.muted}
        />
      )}
    </TouchableOpacity>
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
        paddingBottom: 6,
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
