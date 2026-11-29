import { useEffect, useRef, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import { Button } from "./components";
import { colors, ui } from "./theme";

/**
 * Lists every card. A jump is saved by the reader before this closes, so a
 * failed one leaves the sheet open on the current card with a retry.
 */
export function StoryContents({
  open,
  storyTitle,
  cards,
  currentIndex,
  learnedIds,
  busy,
  blocked,
  onJump,
  onRetry,
  onClose,
  onClosed,
}: {
  open: boolean;
  storyTitle: string;
  cards: readonly Idea[];
  currentIndex: number;
  learnedIds: readonly string[];
  busy: boolean;
  blocked: boolean;
  onJump: (ideaId: string) => void;
  onRetry: () => void;
  onClose: () => void;
  /** Runs once the sheet has left the screen, when focus can move back. */
  onClosed: () => void;
}) {
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const wasOpen = useRef(false);
  const problem = `Could not save your place. You are still on card ${currentIndex + 1}.`;
  const order = [
    ...cards.slice(currentIndex + 1),
    ...cards.slice(0, currentIndex + 1),
  ];
  const nextUnlearned = order.find((item) => !learnedIds.includes(item.id));
  const wraps = nextUnlearned
    ? cards.findIndex((item) => item.id === nextUnlearned.id) <= currentIndex
    : false;

  useEffect(() => {
    const closed = wasOpen.current && !open;
    wasOpen.current = open;
    // Android's Modal does not report its dismissal.
    if (closed && Platform.OS === "android") onClosed();
  }, [open, onClosed]);
  useEffect(() => {
    if (!open || !blocked || busy) return;
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(problem);
  }, [open, blocked, busy, problem]);

  return (
    <Modal
      visible={open}
      // The web focus trap holds focus until an exit animation ends.
      animationType={Platform.OS === "web" ? "none" : "slide"}
      {...(Platform.OS === "web" ? { "aria-label": "Story contents" } : {})}
      onRequestClose={onClose}
      onDismiss={Platform.OS === "android" ? undefined : onClosed}
      onShow={() => {
        if (Platform.OS === "web") heading.current?.focus();
        else
          AccessibilityInfo.announceForAccessibility(
            `Story contents. ${cards.length} cards. You are on card ${currentIndex + 1}.`,
          );
      }}
    >
      <SafeAreaView style={ui.page}>
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={styles.fill}
        >
          <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.content}
          >
            <Text
              ref={heading}
              {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
              accessibilityRole="header"
              style={ui.heading}
            >
              Story contents
            </Text>
            <Text style={ui.body}>{storyTitle}</Text>
            <Button label="Close contents" onPress={onClose} />
            {blocked && !busy && (
              <View style={ui.error}>
                <Text accessibilityRole="alert" style={ui.body}>
                  {problem}
                </Text>
                <Button label="Retry saving place" onPress={onRetry} />
              </View>
            )}
            <View accessibilityLiveRegion="polite">
              {busy && <Text style={ui.muted}>Saving your place…</Text>}
            </View>
            {cards.map((item, position) => {
              const current = position === currentIndex;
              const learned = learnedIds.includes(item.id)
                ? "Learned"
                : "Not learned";
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Card ${position + 1}: ${item.title}. ${learned}.${current ? " You are here." : ""}`}
                  accessibilityState={{ selected: current }}
                  onPress={() => onJump(item.id)}
                  style={[styles.row, current && styles.current]}
                >
                  <Text style={ui.muted}>Card {position + 1}</Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={ui.muted}>
                    {learned}
                    {current ? " · You are here" : ""}
                  </Text>
                </Pressable>
              );
            })}
            {nextUnlearned ? (
              <Button
                label={
                  wraps
                    ? "Read first remaining unlearned card"
                    : "Read next unlearned card"
                }
                disabled={busy || blocked}
                onPress={() => onJump(nextUnlearned.id)}
              />
            ) : (
              <Text style={ui.body}>
                Every card in this story is marked learned.
              </Text>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: {
    minHeight: 48,
    padding: 16,
    gap: 4,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
  },
  current: {
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.soft,
  },
  title: { fontSize: 17, lineHeight: 25, fontWeight: "700", color: colors.ink },
});
