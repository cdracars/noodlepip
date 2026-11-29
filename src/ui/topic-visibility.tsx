import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ideaTopics } from "../domain/catalog";
import { setHiddenTopics } from "../domain/learning-history";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

/** A saved preference affects future ranking; it never deletes saved material. */
export function TopicVisibility() {
  const { library, phase, store } = useLibrary();
  const [selected, setSelected] = useState<readonly string[]>(
    library.preferences.hiddenTopics,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await store.update((state) => setHiddenTopics(state, selected));
      setNotice("Topic visibility saved. Refresh the feed to apply it.");
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not save topic visibility. Your selection is still here.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={ui.card}>
      <Text accessibilityRole="header" style={ui.heading}>
        Hidden topics
      </Text>
      <Text style={ui.body}>
        Keep topics out of future discovery. Saved ideas, private writing and
        learning history stay in your library. Explore can explicitly include
        hidden topics.
      </Text>
      <View style={ui.row}>
        {ideaTopics.map((topic) => {
          const hidden = selected.includes(topic);
          return (
            <Pressable
              key={topic}
              accessibilityRole="button"
              accessibilityLabel={`Hide ${topic}`}
              {...selectionState(hidden, busy || phase !== "ready")}
              disabled={busy || phase !== "ready"}
              onPress={() => {
                setSelected((current) =>
                  hidden
                    ? current.filter((item) => item !== topic)
                    : [...current, topic],
                );
                setNotice("");
              }}
              style={[ui.chip, hidden && ui.chipActive]}
            >
              <Text style={[ui.chipText, hidden && { color: colors.paper }]}>
                {hidden ? "Hidden: " : "Show: "}
                {topic}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        label="Show all topics"
        disabled={busy || phase !== "ready"}
        onPress={() => {
          setSelected([]);
          setNotice("");
        }}
      />
      <Button
        label="Save hidden topics"
        disabled={busy || phase !== "ready"}
        onPress={() => void save()}
      />
      <Text accessibilityLiveRegion="polite" style={ui.muted}>
        {notice}
      </Text>
      {!!error && (
        <View style={ui.error}>
          <Text accessibilityRole="alert" style={ui.body}>
            {error} Your selection is still here.
          </Text>
          {phase === "error" ? (
            <Button
              label="Reload topic preferences"
              onPress={() => void store.load()}
            />
          ) : (
            <Button
              label="Retry topic preferences"
              disabled={busy || phase !== "ready"}
              onPress={() => void save()}
            />
          )}
        </View>
      )}
    </View>
  );
}
