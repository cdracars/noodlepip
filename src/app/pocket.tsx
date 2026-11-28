import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { allIdeas } from "../domain/personal-ideas";
import { addCollection } from "../domain/library";
import { Button, IdeaCard, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";
import LearningStatus from "../ui/learning-status";
import { Link } from "expo-router";
import { selectionState } from "../ui/selection-state";

export default function Pocket() {
  const { library, phase, store } = useLibrary();
  const [selected, setSelected] = useState("pocket");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const collection =
    library.collections.find((item) => item.id === selected) ??
    library.collections[0];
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
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>Good thoughts, kept close</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Your pocket.
        </Text>
        <Text style={ui.body}>
          A home for the ideas you want to come back to.
        </Text>
        <LibraryStatus />
        <Link href="/explore" style={ui.body}>
          Discover ideas →
        </Link>
        <Link href="/" style={ui.body}>
          Back to feed →
        </Link>
        <Link href="/settings" style={ui.body}>
          Your learning and interests →
        </Link>
        <Link href="/personal" style={ui.body}>
          Your ideas →
        </Link>
        <Link href="/write" style={ui.body}>
          Write an idea +
        </Link>
        <LearningStatus />
        {phase === "ready" && (
          <>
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
            {allIdeas(library)
              .filter((idea) => collection.ideaIds.includes(idea.id))
              .map((idea) => (
                <IdeaCard key={idea.id} idea={idea} />
              ))}
            {collection.ideaIds.length === 0 && (
              <View style={ui.card}>
                <Text style={ui.heading}>Room for a good idea.</Text>
                <Text style={ui.body}>
                  Choose “Save idea” on any read to keep it here.
                </Text>
              </View>
            )}
          </>
        )}
        <Text style={ui.muted}>
          Saved on this device. Export a backup to keep your pocket when moving
          devices or reinstalling.
        </Text>
        <Link href="/backups" style={ui.body}>
          Manage backups →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
