import { Link } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import { toggleSaved } from "../domain/library";
import { isPersonalIdea } from "../domain/personal-ideas";
import { storyForIdea } from "../domain/stories";
import { useLibrary } from "./library-context";
import { colors, ui } from "./theme";

export function Button({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={ui.buttonText}>{label}</Text>
    </Pressable>
  );
}
export function LibraryStatus() {
  const { phase, message, store } = useLibrary();
  if (phase === "ready") return null;
  return (
    <View accessibilityLiveRegion="polite" style={ui.error}>
      <Text style={ui.body}>
        {phase === "loading" ? "Opening your pocket…" : message}
      </Text>
      {phase === "error" && (
        <View style={{ gap: 12 }}>
          <Button
            label="Try again"
            onPress={() => {
              void store.load();
            }}
          />
          <Link href="/backups" style={ui.body}>
            Recover from a backup →
          </Link>
        </View>
      )}
    </View>
  );
}
export function SaveButton({ idea }: { idea: Idea }) {
  const { library, phase, store } = useLibrary();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saved = library.collections.some((item) =>
    item.ideaIds.includes(idea.id),
  );
  async function toggle(id: string) {
    setBusy(true);
    setError(null);
    try {
      await store.update((state) => toggleSaved(state, idea.id, id));
    } catch {
      setError("Could not save that change. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        label={saved ? "Saved · Edit collections" : "Save idea +"}
        disabled={phase !== "ready"}
        onPress={() => setOpen(true)}
      />
      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView contentContainerStyle={ui.content}>
            <Text style={ui.eyebrow}>A place for this idea</Text>
            <Text accessibilityRole="header" style={ui.heading}>
              {idea.title}
            </Text>
            {library.collections.map((item) => (
              <Button
                key={item.id}
                disabled={busy}
                label={`${item.ideaIds.includes(idea.id) ? "✓ " : "+ "}${item.name}`}
                onPress={() => {
                  void toggle(item.id);
                }}
              />
            ))}
            {error && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {error}
              </Text>
            )}
            <Text style={ui.muted}>
              Create more collections in your Pocket.
            </Text>
            <Button
              label="Done"
              disabled={busy}
              onPress={() => setOpen(false)}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
export function IdeaCard({ idea, index }: { idea: Idea; index?: number }) {
  const { library } = useLibrary();
  const personal = isPersonalIdea(idea);
  const story = personal ? undefined : storyForIdea(idea.id);
  const sourceStory = story?.kind !== "original" ? story : undefined;
  const minutes = Math.max(
    1,
    Math.ceil(idea.body.trim().split(/\s+/).length / 200),
  );
  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>
        {idea.topic}
        {index !== undefined ? ` / ${String(index + 1).padStart(2, "0")}` : ""}
        {library.readIds.includes(idea.id) ? " · Read" : ""}
      </Text>
      <Link
        href={
          sourceStory
            ? {
                pathname: "/story",
                params: { id: sourceStory.id, idea: idea.id },
              }
            : {
                pathname: personal ? "/personal" : "/idea/[id]",
                params: { id: idea.id },
              }
        }
        accessibilityLabel={`Read ${idea.title}`}
      >
        <Text style={ui.heading}>{idea.title} ↗</Text>
      </Link>
      <Text style={ui.body} numberOfLines={3}>
        {idea.body}
      </Text>
      <View style={ui.row}>
        <Text style={ui.muted}>
          {minutes} {minutes === 1 ? "minute" : "minutes"} ·{" "}
          {personal ? "Your idea" : "Original idea"}
        </Text>
      </View>
      <SaveButton idea={idea} />
    </View>
  );
}
