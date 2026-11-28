import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { brand } from "../brand";
import { allIdeas } from "../domain/personal-ideas";
import { IdeaCard, LibraryStatus } from "../ui/components";
import { colors, ui } from "../ui/theme";
import LearningStatus from "../ui/learning-status";
import { selectionState } from "../ui/selection-state";
import { useLibrary } from "../ui/library-context";

const topics = ["All ideas", "Attention", "Learning", "Decisions"] as const;
export default function Discover() {
  const { library } = useLibrary();
  const [topic, setTopic] = useState<string>("All ideas");
  const [query, setQuery] = useState("");
  const filtered = allIdeas(library).filter(
    (idea) =>
      (topic === "All ideas" || idea.topic === topic) &&
      `${idea.title} ${idea.body}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <View style={[ui.row, { justifyContent: "space-between" }]}>
          <Text style={ui.eyebrow}>Curiosity, to go</Text>
          <Link href="/pocket" style={[ui.chip, ui.chipText]}>
            Your pocket ↗
          </Link>
        </View>
        <View style={{ gap: 15 }}>
          <Text style={{ fontSize: 54, color: colors.ink }}>✳</Text>
          <Text accessibilityRole="header" style={ui.title}>
            A little wiser.{"\n"}A little at a time.
          </Text>
          <Text style={ui.body}>{brand.tagline}</Text>
          <Text style={ui.muted}>
            One good idea is plenty to start with. Find a keeper.
          </Text>
        </View>
        <LibraryStatus />
        <View style={ui.row}>
          <Link href="/write" style={[ui.chip, ui.chipText]}>
            Write an idea +
          </Link>
          <Link href="/personal" style={[ui.chip, ui.chipText]}>
            Your ideas →
          </Link>
        </View>
        <LearningStatus />
        <TextInput
          accessibilityLabel="Search ideas"
          placeholder="What are you curious about?"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          style={ui.input}
          autoCorrect={false}
        />
        <View style={ui.row}>
          {topics.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              {...selectionState(topic === item)}
              onPress={() => setTopic(item)}
              style={[ui.chip, topic === item && ui.chipActive]}
            >
              <Text
                style={[ui.chipText, topic === item && { color: colors.paper }]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityLiveRegion="polite" style={ui.eyebrow}>
          {filtered.length} little {filtered.length === 1 ? "idea" : "ideas"} ·
          No rush
        </Text>
        {filtered.map((idea, index) => (
          <IdeaCard key={idea.id} idea={idea} index={index} />
        ))}
        {filtered.length === 0 && (
          <Text style={ui.body}>
            No ideas here yet. Try a different word or topic.
          </Text>
        )}
        <Text style={ui.muted}>
          Original reads. No account. Your pocket stays on this device.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
