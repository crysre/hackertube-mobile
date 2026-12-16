const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

// The app supplies both palettes. Android must not recolor them a second time.
module.exports = (config) =>
  withAndroidStyles(config, (mod) => {
    const theme = AndroidConfig.Styles.getStyleParent(
      mod.modResults,
      AndroidConfig.Styles.getAppThemeGroup(),
    );
    if (theme?.$.parent === "Theme.AppCompat.Light.NoActionBar") {
      theme.$.parent = "Theme.AppCompat.DayNight.NoActionBar";
    }
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: "android:forceDarkAllowed",
      value: "false",
      targetApi: "q",
    });
    return mod;
  });
