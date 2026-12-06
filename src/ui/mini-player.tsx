import { Link, usePathname } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSyncExternalStore } from "react";
import { ideas } from "../domain/catalog";
import { pauseSupported } from "../platform/narration";
import { Button } from "./components";
import { IosNarrationHint } from "./ios-narration-hint";
import { useStoryAudio } from "./audio-queue-context";
import {
  getNarrationState,
  serverNarrationState,
  subscribeNarrationState,
} from "./narration-state";
import { colors, ui } from "./theme";

const tabPaths = new Set(["/", "/explore", "/pocket", "/review"]);
export function MiniPlayer({ location }: { location: "tabs" | "reader" }) {
  const path = usePathname();
  const audio = useStoryAudio();
  const engine = useSyncExternalStore(
    subscribeNarrationState,
    getNarrationState,
    serverNarrationState,
  );
  const state = audio.session;
  if ((location === "tabs") !== tabPaths.has(path) || !state) return null;
  const card = ideas.find(
    (item) => item.id === state.queue.ids[state.queue.index],
  );
  const pending = state.phase === "preparing" || state.commandBusy;
  const requestedDifferent =
    state.targetIndex !== state.queue.index &&
    ["error", "interrupted"].includes(state.phase);
  const requestedCard = ideas.find(
    (item) => item.id === state.queue.ids[state.targetIndex],
  );
  return (
    <SafeAreaView
      edges={
        location === "reader" ? ["bottom", "left", "right"] : ["left", "right"]
      }
      testID="story-mini-player"
      style={styles.surface}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          {state.phase === "completed"
            ? "Story listening complete"
            : state.phase === "preparing"
              ? "Saving the next listening position"
              : state.phase === "paused"
                ? "Story audio paused"
                : state.phase === "playing" && engine === "starting"
                  ? "Preparing the device voice"
                  : "Story audio"}{" "}
          · Card {state.queue.index + 1} of {state.queue.ids.length}
        </Text>
        <Link
          href={{
            pathname: "/story",
            params: { id: state.storyId, audio: "1" },
          }}
          accessibilityLabel="Open current audio card"
          style={styles.link}
        >
          {card?.title ?? "Current story card"}
        </Link>
        {requestedDifferent && (
          <Text style={ui.muted}>
            Requested card {state.targetIndex + 1} of {state.queue.ids.length}:{" "}
            {requestedCard?.title}
          </Text>
        )}
        {state.message && (
          <Text
            accessibilityRole={state.phase === "error" ? "alert" : undefined}
            style={
              state.phase === "error" ? { color: colors.danger } : ui.muted
            }
          >
            {state.message}
          </Text>
        )}
        {state.phase === "playing" && (
          <IosNarrationHint style={ui.muted} />
        )}
        <View style={ui.row}>
          {["playing", "paused"].includes(state.phase) && pauseSupported() && (
            <Button
              label={
                state.phase === "paused"
                  ? "Resume story audio"
                  : "Pause story audio"
              }
              disabled={!!pending || engine === "starting"}
              onPress={audio.togglePause}
            />
          )}
          {["error", "interrupted"].includes(state.phase) && (
            <Button
              label={
                state.phase === "error"
                  ? "Retry story audio"
                  : requestedDifferent
                    ? "Play requested audio card"
                    : "Restart audio card"
              }
              onPress={audio.retry}
            />
          )}
          <Button
            label="Previous audio card"
            disabled={!!pending || state.queue.index === 0}
            onPress={audio.previous}
          />
          <Button
            label="Next audio card"
            disabled={
              !!pending || state.queue.index >= state.queue.ids.length - 1
            }
            onPress={audio.next}
          />
          <Button label="Stop story audio" onPress={audio.close} />
        </View>
        <Text style={ui.muted}>
          Foreground only. Listening never marks ideas learned.
          {!pauseSupported()
            ? " This engine has no pause; restart a stopped card from the beginning."
            : ""}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.soft,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  scroll: { maxHeight: 220 },
  content: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  link: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "700",
    color: colors.ink,
    textDecorationLine: "underline",
    minHeight: 44,
    paddingVertical: 10,
  },
});
