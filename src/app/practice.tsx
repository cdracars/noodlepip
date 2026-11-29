import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthoredPractice } from "../ui/authored-practice";
import { LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { ui } from "../ui/theme";

export default function PracticeRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  const [opened, setOpened] = useState(false);
  if (!opened && phase !== "loading") setOpened(true);
  const selected = Array.isArray(id) ? id[0] : id;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, { paddingHorizontal: 16 }]}
      >
        {opened ? (
          <AuthoredPractice storyId={selected ?? ""} />
        ) : (
          <LibraryStatus />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
