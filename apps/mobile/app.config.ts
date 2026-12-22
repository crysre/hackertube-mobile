import type { ExpoConfig } from "expo/config";
import brand from "../../packages/shared/constants/brand.json";

if (["preview", "production"].includes(process.env.EAS_BUILD_PROFILE ?? "")) {
  const endpoint = process.env.EXPO_PUBLIC_API_URL;
  if (
    endpoint &&
    (!URL.canParse(endpoint) || new URL(endpoint).protocol !== "https:")
  ) {
    throw new Error(
      "Use an HTTPS endpoint for EXPO_PUBLIC_API_URL or leave it unset to bundle the catalogue.",
    );
  }
}

const config: ExpoConfig = {
  name: brand.name,
  slug: "fieldnotes-mobile",
  scheme: "fieldnotes",
  version: "0.2.1",
  plugins: [
    "expo-router",
    "expo-system-ui",
    "./withAppPalette.cjs",
    "./withNativeLibraries.cjs",
  ],
  userInterfaceStyle: "automatic",
  android: { package: "org.fieldnotes.mobile", versionCode: 3 },
  ios: { bundleIdentifier: "org.fieldnotes.mobile" },
};
export default config;
