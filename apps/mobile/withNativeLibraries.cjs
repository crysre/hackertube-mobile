const { withGradleProperties } = require("expo/config-plugins");

// Let Android extract the installed ABI's libraries. On ARM translation,
// SoLoader otherwise searches the APK under the host's x86_64 ABI.
module.exports = (config) =>
  withGradleProperties(config, (mod) => {
    const key = "expo.useLegacyPackaging";
    const existing = mod.modResults.find(
      (item) => item.type === "property" && item.key === key,
    );
    if (existing) existing.value = "true";
    else mod.modResults.push({ type: "property", key, value: "true" });
    return mod;
  });
