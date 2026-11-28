import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { allIdeas } from "../domain/personal-ideas";
import { addCollection } from "../domain/library";
import { Button, IdeaCard, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";
import LearningStatus from "../ui/learning-status";
import { Link } from "expo-router";
import { selectionState } from "../ui/selection-state";
import { stories, storyForIdea } from "../domain/stories";

export default function Pocket() {
  const { library, phase, store } = useLibrary();
  const [selected, setSelected] = useState("pocket");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const collection =
    library.collections.find((item) => item.id === selected) ??
    library.collections[0];
  const readingStories = stories.flatMap((story) => {
    const position = story.ideaIds.indexOf(
      library.discovery.storyPositions[story.id],
    );
    return position < 0 ? [] : [{ story, position }];
  });
  const savedIdeas = allIdeas(library).filter((idea) =>
    collection.ideaIds.includes(idea.id),
  );
  const needle = query.trim().toLocaleLowerCase();
  const matchingIdeas = savedIdeas.filter((idea) => {
    const story = storyForIdea(idea.id);
    return `${idea.title} ${idea.body} ${idea.topic} ${story?.title ?? ""} ${story?.author ?? ""}`
      .toLocaleLowerCase()
      .includes(needle);
  });
  async function create() {
    setBusy(true);
    setError(null);
    const id = `collection-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      await store.update((state) => addCollection(state, name, id));
      setName("");
      setSelected(id);
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not create that collection. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, styles.content]}
      >
        <Text style={ui.eyebrow}>Good thoughts, kept close</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Your pocket.
        </Text>
        <Text style={ui.body}>
          A home for the ideas you want to come back to.
        </Text>
        <LibraryStatus />
        <View style={ui.row}>
          <Link href="/explore" style={[ui.chip, styles.navLink]}>
            Discover ideas →
          </Link>
          <Link href="/" style={[ui.chip, styles.navLink]}>
            Back to feed →
          </Link>
          <Link href="/settings" style={[ui.chip, styles.navLink]}>
            Your learning and interests →
          </Link>
        </View>
        <LearningStatus />
        {phase === "ready" && (
          <>
            {readingStories.length > 0 && (
              <View style={styles.shelf}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {"Stories you're reading"}
                </Text>
                <Text style={ui.muted}>
                  Your last place, not a completion score.
                </Text>
                {readingStories.map(({ story, position }) => (
                  <View key={story.id} style={[ui.card, styles.story]}>
                    <Text style={ui.eyebrow}>
                      Card {position + 1} of {story.ideaIds.length} ·{" "}
                      {story.topic}
                    </Text>
                    <Text style={ui.heading}>{story.title}</Text>
                    <Text style={ui.muted}>{story.author}</Text>
                    <Link
                      href={{ pathname: "/story", params: { id: story.id } }}
                      accessibilityLabel={`Resume ${story.title}`}
                      style={[ui.body, styles.link]}
                    >
                      Resume story →
                    </Link>
                  </View>
                ))}
              </View>
            )}
            <View style={ui.card}>
              <Text style={ui.heading}>Make a little room</Text>
              <TextInput
                accessibilityLabel="New collection name"
                placeholder="Name a collection"
                placeholderTextColor={colors.muted}
                style={ui.input}
                value={name}
                onChangeText={setName}
                maxLength={40}
              />
              <Button
                label="Create collection +"
                disabled={busy || !name.trim()}
                onPress={() => {
                  void create();
                }}
              />
              {error && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  {error}
                </Text>
              )}
            </View>
            <View style={ui.row}>
              {library.collections.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  {...selectionState(collection.id === item.id)}
                  onPress={() => setSelected(item.id)}
                  style={[ui.chip, collection.id === item.id && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      collection.id === item.id && { color: colors.paper },
                    ]}
                  >
                    {item.name} · {item.ideaIds.length}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={ui.eyebrow}>
              {collection.ideaIds.length} saved · {library.readIds.length} read
              overall
            </Text>
            <Text accessibilityRole="header" style={ui.heading}>
              {collection.name}
            </Text>
            <TextInput
              accessibilityLabel="Search saved ideas"
              placeholder="Search this collection by idea, topic or source"
              placeholderTextColor={colors.muted}
              style={ui.input}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Button label="Clear saved search" onPress={() => setQuery("")} />
            )}
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              {matchingIdeas.length} of {savedIdeas.length} saved ideas
            </Text>
            {matchingIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
            {savedIdeas.length > 0 && matchingIdeas.length === 0 && (
              <View style={[ui.card, styles.story]}>
                <Text style={ui.heading}>No saved ideas match.</Text>
                <Text style={ui.body}>
                  Try a title, source author, topic or phrase, or clear the
                  search to see everything in {collection.name}.
                </Text>
              </View>
            )}
            {collection.ideaIds.length === 0 && (
              <View style={ui.card}>
                <Text style={ui.heading}>Room for a good idea.</Text>
                <Text style={ui.body}>
                  Choose “Save idea” on any read to keep it here.
                </Text>
                <Link href="/explore" style={[ui.body, styles.link]}>
                  Find something to save →
                </Link>
              </View>
            )}
          </>
        )}
        <Text style={ui.muted}>
          Saved on this device. Export a backup to keep your pocket when moving
          devices or reinstalling.
        </Text>
        <View style={ui.row}>
          <Link href="/personal" style={[ui.body, styles.link]}>
            Your ideas →
          </Link>
          <Link href="/write" style={[ui.body, styles.link]}>
            Write an idea +
          </Link>
        </View>
        <Link href="/backups" style={[ui.body, styles.link]}>
          Manage backups →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  shelf: { gap: 12 },
  navLink: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  story: { padding: 18, gap: 8 },
  link: { minHeight: 44, paddingVertical: 10, textDecorationLine: "underline" },
});
