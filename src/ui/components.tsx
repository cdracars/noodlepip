import { useReaderTheme } from "./reader-surface";
import { Link } from "expo-router";
import { useRef, useState } from "react";
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import {
  captureRemovalUndo,
  type RemovalUndo,
} from "../domain/collection-undo";
import { toggleSaved } from "../domain/library";
import { isPersonalIdea } from "../domain/personal-ideas";
import { storyForIdea } from "../domain/stories";
import { useLibrary } from "./library-context";
import { usePacks } from "./pack-context";
import { rememberPackCard } from "../domain/pack-references";
import { useReducedMotion } from "./use-reduced-motion";
import { ui } from "./theme";

export function Button({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { ui, active } = useReaderTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        { opacity: active ? 1 : disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={ui.buttonText}>{label}</Text>
    </Pressable>
  );
}
export function LibraryStatus() {
  const { ui } = useReaderTheme();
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
export function SaveButton({
  idea,
  onRemoved,
}: {
  idea: Idea;
  // Supplied only by Pocket. Called after a removal is persisted, never on failure.
  onRemoved?: (removal: RemovalUndo) => void;
}) {
  const { colors, ui } = useReaderTheme();
  const { library, phase, store } = useLibrary();
  const { catalog, host: packHost } = usePacks();
  const renderedReference = catalog?.cardContext(idea.id)?.reference;
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const changing = useRef(false);
  const [feedback, setFeedback] = useState<{
    ideaId: string;
    text: string;
  } | null>(null);
  const saved = library.collections.some((item) =>
    item.ideaIds.includes(idea.id),
  );
  async function toggle(id: string) {
    if (changing.current) return;
    changing.current = true;
    setBusy(true);
    setError(null);
    setFeedback(null);
    let persisted = false;
    let removal: RemovalUndo | undefined;
    try {
      let confirmation = "";
      let captured: RemovalUndo | undefined;
      await store.update(
        (state) => {
          const collection = state.collections.find((item) => item.id === id);
          if (!collection) throw new Error("Collection changed.");
          confirmation = `${collection.ideaIds.includes(idea.id) ? "Removed from" : "Saved in"} ${collection.name}.`;
          captured = collection.ideaIds.includes(idea.id)
            ? captureRemovalUndo(
                state,
                id,
                [idea.id],
                store.getSnapshot().baselineRevision,
              )
            : undefined;
          let prepared = state;
          if (
            idea.id.startsWith("pack:") &&
            !collection.ideaIds.includes(idea.id)
          ) {
            const current = packHost.getSnapshot();
            const context = current.catalog?.cardContext(idea.id);
            const release = current.installed?.packs.find(
              (file) => file.manifest.packId === context?.packId,
            );
            if (
              current.phase !== "ready" ||
              !context ||
              !release ||
              context.reference.digest !== renderedReference?.digest
            )
              throw new Error(
                "This content changed. Reopen the current card before saving it.",
              );
            prepared = rememberPackCard(
              state,
              { id: idea.id, title: idea.title, packTitle: context.packTitle },
              {
                packId: context.packId,
                version: release.manifest.version,
                digest: release.releaseDigest,
              },
            );
          }
          return toggleSaved(prepared, idea.id, id);
        },
        idea.id.startsWith("pack:") ? packHost.prepare : undefined,
      );
      persisted = true;
      removal = captured;
      setFeedback({ ideaId: idea.id, text: confirmation });
      if (Platform.OS === "ios")
        AccessibilityInfo.announceForAccessibility(confirmation);
    } catch {
      setError("Could not save that change. Please try again.");
    } finally {
      changing.current = false;
      setBusy(false);
    }
    if (persisted && removal) onRemoved?.(removal);
  }
  return (
    <>
      <Button
        label={saved ? "Saved · Edit collections" : "Save idea +"}
        disabled={phase !== "ready"}
        onPress={() => {
          setFeedback(null);
          setError(null);
          setOpen(true);
        }}
      />
      <Modal
        visible={open}
        animationType={reduceMotion ? "none" : "slide"}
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
            <View
              accessibilityLabel="Collection save status"
              {...(Platform.OS === "web"
                ? {
                    role: "status" as const,
                    "aria-live": "polite" as const,
                    accessibilityAtomic: true,
                  }
                : { accessibilityLiveRegion: "polite" as const })}
            >
              <Text style={ui.muted}>
                {feedback?.ideaId === idea.id ? feedback.text : ""}
              </Text>
            </View>
            {error && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {error}
              </Text>
            )}
            <Text style={ui.muted}>Create more collections in Library.</Text>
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
export function IdeaCard({
  idea,
  index,
  onRemoved,
}: {
  idea: Idea;
  index?: number;
  onRemoved?: (removal: RemovalUndo) => void;
}) {
  const { library } = useLibrary();
  const { catalog } = usePacks();
  const personal = isPersonalIdea(idea);
  const story = personal
    ? undefined
    : catalog
      ? catalog.storyForIdea(idea.id)
      : storyForIdea(idea.id);
  const sourceStory = story;
  const packContext = idea.id.startsWith("pack:")
    ? catalog?.cardContext(idea.id)
    : undefined;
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
          idea.id.startsWith("pack:")
            ? { pathname: "/pack-card", params: { id: idea.id } }
            : sourceStory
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
          {personal
            ? "Your idea"
            : packContext
              ? `${packContext.packTitle} · ${packContext.license}`
              : "Original idea"}
        </Text>
      </View>
      <SaveButton idea={idea} onRemoved={onRemoved} />
    </View>
  );
}
