import type { ExpoConfig } from "expo/config";
import brand from "../../packages/shared/constants/brand.json";

const config: ExpoConfig = {
  name: brand.name,
  slug: "fieldnotes-mobile",
  scheme: "fieldnotes",
  version: "0.1.0",
  plugins: ["expo-router"],
  userInterfaceStyle: "automatic",
  android: { package: "org.fieldnotes.mobile" },
  ios: { bundleIdentifier: "org.fieldnotes.mobile" },
};
export default config;
