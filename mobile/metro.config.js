/**
 * Metro (the bundler) config. Expo's defaults already handle the npm workspace,
 * so `@noovies-tickets/common` resolves from the repo root; NativeWind adds the CSS step.
 */
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./src/global.css" });
