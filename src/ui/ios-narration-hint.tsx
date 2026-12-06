import { Platform, Text, type StyleProp, type TextStyle } from "react-native";

export function IosNarrationHint({ style }: { style: StyleProp<TextStyle> }) {
  if (Platform.OS !== "ios") return null;
  return <Text style={style}>No sound? Check Silent Mode and volume.</Text>;
}
