import { useReducedMotion } from "../../ui/use-reduced-motion";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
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
import { brand } from "../../brand";
import { setInterests } from "../../domain/discovery";
import {
  buildFeed,
  feedTopics,
  feedFormats,
  type FeedEntry,
  type FeedFormat,
} from "../../domain/feed";
import type { DynamicCatalog } from "../../domain/dynamic-catalog";
import { usePacks } from "../../ui/pack-context";
import { deviceLocale } from "../../platform/locale";
import type { Library } from "../../domain/library";
import { LibraryStatus } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { selectionState } from "../../ui/selection-state";
import SwipeFeed, { feedColors, serif } from "../../ui/swipe-feed";
import { colors } from "../../ui/theme";

/** A ranking snapshot. Saving or viewing cards never reorders it. */
interface Session {
  number: number;
  queue: readonly FeedEntry[];
  format: FeedFormat;
  baselineRevision: number;
  catalogEpoch: number;
}
/** The first session after opening continues from the card last on show. */
function openingSession(
  library: Library,
  format: FeedFormat,
  baselineRevision: number,
  catalogEpoch: number,
  catalog?: DynamicCatalog,
  language?: string,
): Session {
  const ranked = buildFeed(
    library,
    { format, deviceLanguage: language },
    catalog,
  );
  const resume = ranked.find(
    (entry) => entry.idea.id === library.discovery.resumeId,
  );
  return {
    number: 0,
    format,
    baselineRevision,
    catalogEpoch,
    queue: resume
      ? [resume, ...ranked.filter((entry) => entry !== resume)]
      : ranked,
  };
}

export default function Home() {
  const reduceMotion = useReducedMotion();
  const params = useLocalSearchParams<{ format?: string | string[] }>();
  const router = useRouter();
  const requested = Array.isArray(params.format)
    ? params.format[0]
    : params.format;
  const format = feedFormats.find((value) => value === requested) ?? "all";
  const { library, phase, store, baselineRevision } = useLibrary();
  const { catalog, phase: packPhase, epoch: catalogEpoch, host } = usePacks();
  const [language] = useState(() => deviceLocale() ?? "en");
  const focused = useIsFocused();
  const [opened, setOpened] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [choosing, setChoosing] = useState(false);
  const onboarded = library.discovery.onboardingDone;
  if (!opened && phase === "ready") setOpened(true);
  if (phase === "ready" && !onboarded && session) setSession(null);
  if (
    phase === "ready" &&
    choosing &&
    (!onboarded || session?.baselineRevision !== baselineRevision)
  )
    setChoosing(false);
  if (
    phase === "ready" &&
    onboarded &&
    packPhase === "ready" &&
    catalog &&
    (!session ||
      session.format !== format ||
      session.baselineRevision !== baselineRevision ||
      session.catalogEpoch !== catalogEpoch)
  )
    setSession({
      ...openingSession(
        library,
        format,
        baselineRevision,
        catalogEpoch,
        catalog,
        language,
      ),
      number: (session?.number ?? -1) + 1,
    });

  function startOver() {
    setSession((previous) => {
      const number = (previous?.number ?? 0) + 1;
      const current = store.getSnapshot();
      const packs = host.getSnapshot();
      if (packs.phase !== "ready" || !packs.catalog) return previous;
      return {
        number,
        format,
        baselineRevision: current.baselineRevision,
        catalogEpoch: packs.epoch,
        queue: buildFeed(
          current.library,
          { seed: number, format, deviceLanguage: language },
          packs.catalog,
        ),
      };
    });
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.page}>
      {focused && <StatusBar style="light" />}
      {session &&
      (phase !== "ready" ||
        (onboarded && session.baselineRevision === baselineRevision)) ? (
        <SwipeFeed
          key={session.number}
          queue={session.queue}
          format={session.format}
          onChooseFormat={(value) => router.setParams({ format: value })}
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
        animationType={reduceMotion ? "none" : "slide"}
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
