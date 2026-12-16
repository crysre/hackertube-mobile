import type { ExpoConfig } from "expo/config";
import brand from "../../packages/shared/constants/brand.json";

if (["preview", "production"].includes(process.env.EAS_BUILD_PROFILE ?? "")) {
  const endpoint = process.env.EXPO_PUBLIC_API_URL;
  if (
    !endpoint ||
    !URL.canParse(endpoint) ||
    new URL(endpoint).protocol !== "https:"
  ) {
    throw new Error(
      "Set EXPO_PUBLIC_API_URL to the deployed HTTPS Worker URL in the selected EAS environment.",
    );
  }
}

const config: ExpoConfig = {
  name: brand.name,
  slug: "fieldnotes-mobile",
  scheme: "fieldnotes",
  version: "0.1.0",
  plugins: ["expo-router", "expo-system-ui", "./withAppPalette.cjs"],
  userInterfaceStyle: "automatic",
  android: { package: "org.fieldnotes.mobile" },
  ios: { bundleIdentifier: "org.fieldnotes.mobile" },
};
export default config;
