import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { brand } from "../brand";
import { setInterests } from "../domain/discovery";
import { buildFeed, feedTopics, type FeedEntry } from "../domain/feed";
import type { Library } from "../domain/library";
import { LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { selectionState } from "../ui/selection-state";
import SwipeFeed, { feedColors, serif } from "../ui/swipe-feed";
import { colors } from "../ui/theme";

/** A ranking snapshot. Saving or viewing cards never reorders it. */
interface Session {
  number: number;
  queue: readonly FeedEntry[];
}
/** The first session after opening continues from the card last on show. */
function openingSession(library: Library): Session {
  const ranked = buildFeed(library);
  const resume = ranked.find(
    (entry) => entry.idea.id === library.discovery.resumeId,
  );
  return {
    number: 0,
    queue: resume
      ? [resume, ...ranked.filter((entry) => entry !== resume)]
      : ranked,
  };
}

export default function Home() {
  const { library, phase, store } = useLibrary();
  const focused = useIsFocused();
  const [opened, setOpened] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [choosing, setChoosing] = useState(false);
  const onboarded = library.discovery.onboardingDone;
  if (!opened && phase === "ready") setOpened(true);
  if (!session && phase === "ready" && onboarded)
    setSession(openingSession(library));

  function startOver() {
    setSession((previous) => {
      const number = (previous?.number ?? 0) + 1;
      return {
        number,
        queue: buildFeed(store.getSnapshot().library, { seed: number }),
      };
    });
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.page}>
      {focused && <StatusBar style="light" />}
      {session ? (
        <SwipeFeed
          key={session.number}
          queue={session.queue}
          onChooseInterests={() => setChoosing(true)}
          onRefresh={startOver}
        />
      ) : opened && !onboarded ? (
        <InterestChooser />
      ) : (
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>
            {brand.name}
          </Text>
          <LibraryStatus />
        </View>
      )}
      <Modal
        visible={choosing}
        animationType="slide"
        onRequestClose={() => setChoosing(false)}
      >
        <SafeAreaView style={styles.page}>
          {choosing && (
            <InterestChooser
              onSaved={() => {
                startOver();
                setChoosing(false);
              }}
              onCancel={() => setChoosing(false)}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

/**
 * First launch saves even a skipped choice, so it is asked once. When reopened
 * from the feed, skipping leaves the saved interests and session alone.
 */
function InterestChooser({
  onSaved,
  onCancel,
}: {
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const { library, phase, store } = useLibrary();
  const [selected, setSelected] = useState<readonly string[]>(
    library.discovery.interests,
  );
  const [unsaved, setUnsaved] = useState<readonly string[] | null>(null);
  const saving = useRef(false);

  async function save(topics: readonly string[]) {
    if (saving.current) return;
    saving.current = true;
    try {
      await store.update((state) => setInterests(state, topics));
      setUnsaved(null);
      onSaved?.();
    } catch {
      setUnsaved(topics);
    } finally {
      saving.current = false;
    }
  }

  return (
    <SafeAreaView edges={["bottom"]} style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>{brand.name}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Something worth knowing, one card at a time.
        </Text>
        <Text style={styles.lead}>
          Swap a few minutes of scrolling for short ideas with their source
          close by. Pick what pulls you in, or skip and explore everything.
        </Text>
        <View style={styles.topics}>
          {feedTopics.map((topic) => {
            const chosen = selected.includes(topic);
            return (
              <Pressable
                key={topic}
                accessibilityRole="button"
                {...selectionState(chosen)}
                onPress={() =>
                  setSelected((current) =>
                    current.includes(topic)
                      ? current.filter((item) => item !== topic)
                      : [...current, topic],
                  )
                }
                style={[styles.topic, chosen && styles.topicChosen]}
              >
                <Text
                  style={[styles.topicText, chosen && styles.topicTextChosen]}
                >
                  {chosen ? "✓ " : ""}
                  {topic}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <LibraryStatus />
        {unsaved && (
          <View style={styles.failure}>
            <Text accessibilityRole="alert" style={styles.failureText}>
              Could not save your choice. Your selection is still here.
            </Text>
            <Action
              label="Retry saving interests"
              onPress={() => void save(unsaved)}
            />
          </View>
        )}
        <Action
          label="Start exploring"
          primary
          disabled={phase !== "ready"}
          onPress={() => void save(selected)}
        />
        <Action
          label="Skip for now"
          disabled={!onCancel && phase !== "ready"}
          onPress={onCancel ?? (() => void save([]))}
        />
        <Text style={styles.footnote}>
          Swipe up or press Next for another idea. Nothing is marked learned
          until you say so.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Action({
  label,
  onPress,
  primary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.actionPrimary,
        { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.actionText, primary && styles.actionTextPrimary]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: feedColors.night },
  content: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    padding: 24,
    gap: 16,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    color: feedColors.text,
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: "700",
  },
  lead: { color: feedColors.soft, fontSize: 17, lineHeight: 26 },
  topics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  topic: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: feedColors.line,
    backgroundColor: feedColors.surface,
  },
  topicChosen: { backgroundColor: colors.paper, borderColor: colors.paper },
  topicText: { color: feedColors.text, fontSize: 15, fontWeight: "600" },
  topicTextChosen: { color: feedColors.night },
  action: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: feedColors.line,
  },
  actionPrimary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  actionText: { color: feedColors.text, fontSize: 16, fontWeight: "700" },
  actionTextPrimary: { color: feedColors.night },
  footnote: { color: feedColors.soft, fontSize: 14, lineHeight: 21 },
  failure: { gap: 10 },
  failureText: { color: "#FFC2B5", fontSize: 15, lineHeight: 22 },
});
