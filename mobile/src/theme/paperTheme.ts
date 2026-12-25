import { MD3LightTheme, type MD3Theme } from "react-native-paper";

import { brandColors } from "./colors";

export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: brandColors.primary,
    onPrimary: brandColors.onPrimary,
  },
};
