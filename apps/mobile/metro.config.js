const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("node:path");
const config = getDefaultConfig(__dirname);

// Native Gradle builds can start Metro at the app root on Windows.
if (process.env.EXPO_NO_METRO_WORKSPACE_ROOT === "1") {
  const modules = path.resolve(__dirname, "../../node_modules");
  config.watchFolders = [modules, path.resolve(__dirname, "../../packages")];
  config.resolver.nodeModulesPaths = [
    path.join(__dirname, "node_modules"),
    modules,
  ];
}

// Remote builds can run from a checkout without the publisher export.
if (process.env.EXPO_PUBLIC_API_URL) {
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) => {
    if (name === "../assets/catalogue.cjs") return { type: "empty" };
    return (resolve ?? context.resolveRequest)(context, name, platform);
  };
}

module.exports = withNativeWind(config, {
  input: "./global.css",
});
