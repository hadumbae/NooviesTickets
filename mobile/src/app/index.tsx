import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { generateSlug } from "@noovies-tickets/common";

/**
 * Hello screen: NativeWind lays it out, Paper draws the button, and `common` makes the slug.
 * The slug uses React Native's own `Text`: `className` only works on React Native components, not Paper's.
 */
export default function HomeScreen() {
  const [slug, setSlug] = useState<string | null>(null);

  const handlePress = () => {
    console.log("Up And Running");
    setSlug(generateSlug("Up And Running"));
  };

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-white">
      <Button mode="contained" onPress={handlePress}>
        Up And Running
      </Button>
      {slug && <Text className="text-primary">{slug}</Text>}
    </View>
  );
}
