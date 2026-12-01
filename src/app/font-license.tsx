import { Link } from "expo-router";
import { ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import notice from "../domain/font-license.json";
import { ui } from "../ui/theme";

export default function FontLicense() {
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        <Link href="/settings" style={ui.body}>
          Back to Settings
        </Link>
        <Text accessibilityRole="header" style={ui.title}>
          Card-image font license
        </Text>
        <Text style={ui.heading}>{notice.name}</Text>
        <Text style={ui.body}>
          {notice.license}. The font retains its own license, separately from
          the app&apos;s original MIT content.
        </Text>
        <Text selectable style={ui.muted}>
          Source: {notice.sourceUrl}
        </Text>
        <Text selectable testID="card-font-license" style={ui.body}>
          {notice.notice}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
