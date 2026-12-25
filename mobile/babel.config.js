/**
 * Babel config. NativeWind turns `className` into React Native styles at build time,
 * so JSX has to go through its transform.
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }], "nativewind/babel"],
  };
};
