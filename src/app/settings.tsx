import { Link, type Href } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { summarize } from "../domain/backup";
import { ideaTopics, type Idea } from "../domain/catalog";
import {
  resetDiscovery,
  setInterests,
  undoDismissIdea,
} from "../domain/discovery";
import type { Library } from "../domain/library";
import { setFollowAlongHighlight } from "../domain/learning-history";
import type { LanguagePreference } from "../domain/locale";
import { DiscoverySettings } from "../ui/discovery-settings";
import { ReadingPlanSettings } from "../ui/reading-plan-settings";
import { ReaderSurfaceSettings } from "../ui/reader-surface-settings";
import { findIdea, isPersonalIdea } from "../domain/personal-ideas";
import { storyForIdea } from "../domain/stories";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { useLocale } from "../ui/locale-context";
import { selectionState } from "../ui/selection-state";
import { TopicVisibility } from "../ui/topic-visibility";
import { colors, ui } from "../ui/theme";
import { usePacks } from "../ui/pack-context";

const pageSize = 6;
const destinations: readonly { href: Href; label: string }[] = [
  { href: "/explore", label: "Explore →" },
  { href: "/review", label: "Recall practice →" },
  { href: "/pocket", label: "My Stashes · Pocket →" },
  { href: "/personal", label: "Your ideas →" },
  { href: "/write", label: "Write an idea +" },
  { href: "/backups", label: "Backups & restore →" },
];

type Section = "interests" | "dismissed" | "reset" | "highlight";
interface Feedback {
  section: Section;
  failed: boolean;
  text: string;
}

export default function Settings() {
  const { library, phase, store, baselineRevision } = useLibrary();
  const { catalog } = usePacks();
  const [preferencesOpened, setPreferencesOpened] = useState(false);
  if (!preferencesOpened && phase === "ready") setPreferencesOpened(true);
  const writing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [seenLimit, setSeenLimit] = useState(pageSize);
  const [dismissedLimit, setDismissedLimit] = useState(pageSize);
  const [confirmReset, setConfirmReset] = useState(false);
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (lastPhase.current !== "ready" && phase === "ready") {
      setFeedback(null);
      setConfirmReset(false);
    }
    lastPhase.current = phase;
  }, [phase]);

  const { interests, seenIds, dismissedIds } = library.discovery;
  const totals = summarize(library);
  const seen = [...seenIds].reverse();
  const dismissed = [...dismissedIds].reverse();

  // Everything on screen comes from the store, which publishes only after a
  // successful write. Controls stay enabled while saving to keep keyboard focus.
  async function save(
    section: Section,
    change: (current: Library) => Library,
    saved: string,
    failed: string,
  ): Promise<boolean> {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    setFeedback(null);
    let succeeded = false;
    try {
      await store.update(change);
      succeeded = true;
    } catch {
      // Reported below. A change from another window also shows LibraryStatus.
    }
    const text = succeeded ? saved : failed;
    setFeedback({ section, failed: !succeeded, text });
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
    writing.current = false;
    setBusy(false);
    return succeeded;
  }

  function toggleInterest(topic: Idea["topic"]) {
    const add = !interests.includes(topic);
    void save(
      "interests",
      (current) => {
        const others = current.discovery.interests.filter(
          (item) => item !== topic,
        );
        return setInterests(current, add ? [...others, topic] : others);
      },
      "Interests saved.",
      "Could not save your interests. Your previous choices are unchanged. Please try again.",
    );
  }

  function restore(id: string, title: string) {
    void save(
      "dismissed",
      (current) => undoDismissIdea(current, id),
      `“${title}” is no longer dismissed.`,
      `Could not undo that dismissal. “${title}” is still dismissed. Please try again.`,
    );
  }

  async function reset() {
    const succeeded = await save(
      "reset",
      resetDiscovery,
      "Recommendations reset. Your collections, private writing and review schedules were kept.",
      "Could not reset recommendations. Your preferences and history are unchanged. Please try again.",
    );
    if (!succeeded) return;
    setConfirmReset(false);
    setSeenLimit(pageSize);
    setDismissedLimit(pageSize);
  }

  function status(section: Section) {
    if (feedback?.section !== section) return null;
    return feedback.failed ? (
      <View style={ui.error}>
        <Text accessibilityRole="alert" style={styles.danger}>
          {feedback.text}
        </Text>
      </View>
    ) : (
      <Text accessibilityLiveRegion="polite" style={ui.muted}>
        {feedback.text}
      </Text>
    );
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={[ui.content, styles.content]}>
        <Link href="/" dismissTo style={[ui.chip, styles.navLink]}>
          ← Back to feed
        </Link>
        <View style={styles.header}>
          <Text style={ui.eyebrow}>Your corner</Text>
          <Text accessibilityRole="header" style={ui.title}>
            Settings & profile
          </Text>
          <Text style={ui.body}>
            Shape your recommendations and look back at what has crossed your
            path. No account; this stays on your device.
          </Text>
        </View>
        <LibraryStatus />
        <View style={ui.row}>
          <Link href="/today" style={[ui.chip, styles.navLink]}>
            Today and learning history
          </Link>
          <Link href="/health" style={[ui.chip, styles.navLink]}>
            Offline and library health
          </Link>
          <Link href="/packs" style={[ui.chip, styles.navLink]}>
            Manage content packs
          </Link>
          <Link href="/font-license" style={[ui.chip, styles.navLink]}>
            Card-image font license
          </Link>
        </View>
        {preferencesOpened && <TopicVisibility key={baselineRevision} />}
        {preferencesOpened && <LanguagePreferences key={baselineRevision} />}
        {preferencesOpened && <DiscoverySettings />}
        {preferencesOpened && <ReadingPlanSettings />}
        {preferencesOpened && <ReaderSurfaceSettings />}
        {preferencesOpened && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Follow spoken words
            </Text>
            <Text style={ui.body}>
              Highlight words reported by your speech engine in the story
              reader. Turning this off keeps the prose selectable and does not
              stop audio or change what is learned. Some voices do not report
              word positions.
            </Text>
            <Text style={ui.body}>
              Spoken-word highlighting:{" "}
              {library.preferences.followAlongHighlight ? "On" : "Off"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Spoken-word highlighting"
              {...selectionState(
                library.preferences.followAlongHighlight,
                busy || phase !== "ready",
              )}
              disabled={busy || phase !== "ready"}
              style={[
                ui.chip,
                library.preferences.followAlongHighlight && ui.chipActive,
              ]}
              onPress={() => {
                const enabled = !library.preferences.followAlongHighlight;
                void save(
                  "highlight",
                  (current) => setFollowAlongHighlight(current, enabled),
                  `Spoken-word highlighting ${enabled ? "enabled" : "disabled"}.`,
                  "Could not save spoken-word highlighting. Your previous choice is unchanged. Please try again.",
                );
              }}
            >
              <Text
                style={[
                  ui.chipText,
                  library.preferences.followAlongHighlight && {
                    color: colors.paper,
                  },
                ]}
              >
                {library.preferences.followAlongHighlight
                  ? "Turn highlighting off"
                  : "Turn highlighting on"}
              </Text>
            </Pressable>
            {status("highlight")}
          </View>
        )}
        {phase !== "ready" && feedback?.failed && (
          <Text accessibilityRole="alert" style={ui.body}>
            {feedback.text} Reload your library above before retrying.
          </Text>
        )}
        {phase === "ready" && (
          <View style={styles.stats}>
            <Stat value={totals.saved} label="Saved" />
            <Stat value={totals.read} label="Read or learned" />
            <Stat value={seenIds.length} label="Seen in discovery" />
            <Stat value={totals.personalIdeas} label="Written by you" />
          </View>
        )}
        <View style={ui.row}>
          {destinations.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              style={[ui.chip, styles.navLink]}
            >
              {item.label}
            </Link>
          ))}
        </View>

        {phase === "ready" && (
          <>
            <View style={[ui.card, styles.card]}>
              <Text accessibilityRole="header" style={ui.heading}>
                Your interests
              </Text>
              <Text style={ui.muted}>
                Pick any topics to guide your For you feed. Each choice saves
                right away. If a feed is already open, use Refresh feed there.
              </Text>
              <View style={ui.row}>
                {ideaTopics.map((topic) => {
                  const selected = interests.includes(topic);
                  return (
                    <Pressable
                      key={topic}
                      accessibilityRole="button"
                      accessibilityLabel={topic}
                      {...selectionState(selected)}
                      onPress={() => toggleInterest(topic)}
                      style={({ pressed }) => [
                        ui.chip,
                        selected && ui.chipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[ui.chipText, selected && styles.selectedText]}
                      >
                        {selected ? `✓ ${topic}` : topic}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={ui.muted}>
                {interests.length === 0
                  ? "No topics chosen."
                  : `${interests.length} ${interests.length === 1 ? "topic" : "topics"} chosen.`}
              </Text>
              {status("interests")}
            </View>

            <View style={[ui.card, styles.card]}>
              <Text accessibilityRole="header" style={ui.heading}>
                Recently seen
              </Text>
              <Text style={ui.eyebrow}>Seen, not necessarily learned</Text>
              {seen.length === 0 ? (
                <Text style={ui.body}>
                  No history yet. Cards you view in your feed will appear here.
                </Text>
              ) : (
                <>
                  <Text style={ui.muted}>
                    Newest additions first. Viewing a card again does not move
                    it up.
                  </Text>
                  {seen.slice(0, seenLimit).map((id) => (
                    <IdeaEntry
                      key={id}
                      library={library}
                      id={id}
                      note={
                        library.readIds.includes(id)
                          ? "Read or learned"
                          : "Seen"
                      }
                    />
                  ))}
                  <More
                    shown={seenLimit}
                    total={seen.length}
                    label="Show more history"
                    onPress={() => setSeenLimit(seenLimit + pageSize)}
                  />
                </>
              )}
            </View>

            <View style={[ui.card, styles.card]}>
              <Text accessibilityRole="header" style={ui.heading}>
                Dismissed ideas
              </Text>
              {dismissed.length === 0 ? (
                <Text style={ui.body}>
                  Nothing dismissed. Ideas you mark “Less like this” will appear
                  here.
                </Text>
              ) : (
                <>
                  <Text style={ui.muted}>
                    Undo a dismissal to let that idea return to your
                    recommendations.
                  </Text>
                  {dismissed.slice(0, dismissedLimit).map((id) => {
                    const title =
                      findIdea(library, id, catalog ?? undefined)?.title ??
                      library.externalCards.find((item) => item.id === id)
                        ?.title ??
                      id;
                    return (
                      <IdeaEntry key={id} library={library} id={id}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Undo dismiss: ${title}`}
                          onPress={() => restore(id, title)}
                          style={({ pressed }) => [
                            ui.chip,
                            styles.undo,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text style={ui.chipText}>Undo dismiss</Text>
                        </Pressable>
                      </IdeaEntry>
                    );
                  })}
                  <More
                    shown={dismissedLimit}
                    total={dismissed.length}
                    label="Show more dismissed ideas"
                    onPress={() => setDismissedLimit(dismissedLimit + pageSize)}
                  />
                </>
              )}
              {status("dismissed")}
            </View>

            <View style={[ui.card, styles.card]}>
              <Text accessibilityRole="header" style={ui.heading}>
                Start recommendations fresh
              </Text>
              <Text style={ui.body}>
                Clears your interests, seen history, dismissals, feed resume
                point and story places. Topic setup will be offered again.
              </Text>
              <Text style={ui.muted}>
                Keeps your collections, saved ideas, private writing, read and
                learned marks, review schedules and reflections.
              </Text>
              {!confirmReset ? (
                <Button
                  label="Reset recommendations"
                  onPress={() => {
                    setFeedback(null);
                    setConfirmReset(true);
                  }}
                />
              ) : (
                <View style={styles.confirm}>
                  <Text accessibilityLiveRegion="polite" style={ui.body}>
                    Reset recommendations now? There is no undo button. To keep
                    a copy of these preferences, export a backup first.
                  </Text>
                  <Button
                    label="Confirm reset recommendations"
                    onPress={() => {
                      void reset();
                    }}
                  />
                  <Button
                    label="Cancel reset"
                    disabled={busy}
                    onPress={() => {
                      setFeedback(null);
                      setConfirmReset(false);
                    }}
                  />
                </View>
              )}
              {status("reset")}
            </View>
          </>
        )}
        {busy && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            Saving…
          </Text>
        )}
        <Text style={ui.muted}>
          Preferences and history are included in backups you export.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={ui.muted}>
        <Text style={ui.heading}>{value}</Text>
        {`\n${label}`}
      </Text>
    </View>
  );
}

/** One history or dismissal row, linking to the reader that suits the idea. */
function IdeaEntry({
  library,
  id,
  note,
  children,
}: {
  library: Library;
  id: string;
  note?: string;
  children?: ReactNode;
}) {
  const { catalog } = usePacks();
  const idea = findIdea(library, id, catalog ?? undefined);
  const external = library.externalCards.find((item) => item.id === id);
  if (!idea)
    return (
      <View style={styles.entry}>
        {external ? (
          <>
            <Text style={ui.muted}>
              Content unavailable. Unverified saved label.
            </Text>
            <Link
              href={{ pathname: "/pack-card", params: { id } }}
              accessibilityLabel={`Open unavailable saved idea: ${external.title}`}
              style={styles.entryTitle}
            >
              {external.title}
            </Link>
          </>
        ) : (
          <Text style={ui.muted}>An idea that is not in this version.</Text>
        )}
        {children}
      </View>
    );
  const personal = isPersonalIdea(idea);
  const story = personal
    ? undefined
    : catalog
      ? catalog.storyForIdea(id)
      : storyForIdea(id);
  // Book and article cards open in their story, where the source is credited.
  const sourced = story;
  const href: Href = personal
    ? { pathname: "/personal", params: { id } }
    : id.startsWith("pack:")
      ? { pathname: "/pack-card", params: { id } }
      : sourced
        ? { pathname: "/story", params: { id: sourced.id, idea: id } }
        : { pathname: "/idea/[id]", params: { id } };
  return (
    <View style={styles.entry}>
      <Text style={ui.muted}>
        {idea.topic}
        {personal ? " · Your idea" : ""}
        {note ? ` · ${note}` : ""}
      </Text>
      <Link
        href={href}
        accessibilityLabel={
          sourced && !id.startsWith("pack:")
            ? `Open story for ${idea.title}`
            : `Read ${idea.title}`
        }
        style={styles.entryTitle}
      >
        {idea.title} →
      </Link>
      {sourced && (
        <Text style={ui.muted}>
          In “{sourced.title}”. Opens this exact card.
        </Text>
      )}
      {children}
    </View>
  );
}

function More({
  shown,
  total,
  label,
  onPress,
}: {
  shown: number;
  total: number;
  label: string;
  onPress: () => void;
}) {
  if (shown >= total) return null;
  return (
    <>
      <Text style={ui.muted}>
        Showing {shown} of {total}.
      </Text>
      <Button label={label} onPress={onPress} />
    </>
  );
}

function LanguagePreferences() {
  const { library, phase, store } = useLibrary();
  const { locale } = useLocale();
  const [draft, setDraft] = useState<LanguagePreference>(
    library.preferences.language,
  );
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [feedback, setFeedback] = useState<{
    failed: boolean;
    text: string;
  } | null>(null);
  async function saveLanguage() {
    if (writing.current || phase !== "ready") return;
    writing.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await store.update((current) => ({
        ...current,
        preferences: { ...current.preferences, language: draft },
      }));
      setFeedback({ failed: false, text: "Language saved." });
    } catch {
      setFeedback({
        failed: true,
        text: "Could not save language. Your selection is still here. The change is not confirmed. Reload stored data before retrying if needed.",
      });
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  const disabled = busy || phase !== "ready";
  return (
    <View style={[ui.card, styles.card]}>
      <Text accessibilityRole="header" style={ui.heading}>
        Navigation language
      </Text>
      <Text style={ui.body}>
        Choose the language for the four main navigation tabs. Your writing,
        saved ideas and learning stay as they are.
      </Text>
      <Text style={ui.muted}>
        Active navigation: {locale === "es" ? "Español (AI draft)" : "English"}.
      </Text>
      <View style={ui.row}>
        {(
          [
            ["system", "Use system language"],
            ["en", "English"],
            ["es", "Español (AI draft)"],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label}
            {...selectionState(draft === value, disabled)}
            disabled={disabled}
            style={[ui.chip, draft === value && ui.chipActive]}
            onPress={() => {
              setDraft(value);
              setFeedback(null);
            }}
          >
            <Text style={[ui.chipText, draft === value && styles.selectedText]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={ui.muted}>
        AI draft navigation only. Other text uses English fallback.
      </Text>
      <Text style={ui.muted}>
        Spanish draft generated with Codex; no qualified language review
        recorded.
      </Text>
      <Button
        label="Save language"
        disabled={disabled || draft === library.preferences.language}
        onPress={() => void saveLanguage()}
      />
      {feedback && (
        <Text
          accessibilityRole={feedback.failed ? "alert" : undefined}
          accessibilityLiveRegion="polite"
          style={feedback.failed ? styles.danger : ui.muted}
        >
          {feedback.text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 16 },
  header: { gap: 8 },
  navLink: {
    ...StyleSheet.flatten(ui.chipText),
    alignSelf: "flex-start",
    overflow: "hidden",
  },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stat: {
    flexGrow: 1,
    flexBasis: 130,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.soft,
  },
  card: { padding: 18, gap: 12 },
  pressed: { opacity: 0.75 },
  selectedText: { color: colors.paper },
  entry: {
    gap: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  entryTitle: {
    ...StyleSheet.flatten(ui.body),
    fontWeight: "700",
    paddingVertical: 8,
  },
  storyLink: {
    ...StyleSheet.flatten(ui.muted),
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
  undo: { alignSelf: "flex-start" },
  confirm: { gap: 12 },
  danger: { color: colors.danger, fontSize: 15, lineHeight: 22 },
});
