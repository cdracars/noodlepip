import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import type { Idea } from "../domain/catalog";
import { learnIdea } from "../domain/discovery";
import { storyForIdea } from "../domain/stories";
import { Button, SaveButton } from "./components";
import { useLibrary } from "./library-context";
import { colors, ui } from "./theme";

/** Watching or experimenting never invents learning progress. */
export function LessonActions({ idea }: { idea: Idea }) {
  const { library, phase, store } = useLibrary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const story = storyForIdea(idea.id);
  const learned = library.readIds.includes(idea.id);
  async function learn() {
    setBusy(true);
    setError(null);
    try {
      await store.update((state) => learnIdea(state, idea.id, Date.now()));
    } catch {
      setError(
        "Could not save learning progress. Reload your library if needed, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={ui.card}>
      <Text style={ui.heading}>Keep what you learned</Text>
      <Text style={ui.body}>
        Saving, watching and trying are separate from marking this idea learned.
      </Text>
      <SaveButton key={`save-${idea.id}`} idea={idea} />
      <Button
        label={learned ? "Learned ✓" : "Mark learned"}
        disabled={phase !== "ready" || busy || learned}
        onPress={() => void learn()}
      />
      {learned && (
        <Text style={ui.muted}>
          New learning is first scheduled for recall after 24 hours. Existing
          schedules keep their dates.
        </Text>
      )}
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      {story && (
        <Link
          href={{ pathname: "/story", params: { id: story.id, idea: idea.id } }}
          style={[ui.body, { minHeight: 44, paddingVertical: 10 }]}
        >
          Read the source story →
        </Link>
      )}
    </View>
  );
}
