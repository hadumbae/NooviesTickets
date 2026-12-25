// https://docs.expo.dev/guides/using-eslint/
// A plain array rather than `defineConfig`: config files resolve the repo root's ESLint 9.17,
// which predates `eslint/config`.
const expoConfig = require("eslint-config-expo/flat");

module.exports = [
  ...expoConfig,
  {
    ignores: ["dist/*", ".expo/*"],
  },
];
