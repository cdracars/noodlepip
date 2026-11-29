import { Link, usePreventRemove, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { checksForStory } from "../domain/checks";
import { answerLesson, createLesson } from "../domain/lesson";
import { learnPracticedIdeas } from "../domain/practice";
import { findStory } from "../domain/stories";
import { Button, LibraryStatus } from "./components";
import { IdeaCheck } from "./idea-check";
import { useLibrary } from "./library-context";
import { colors, ui } from "./theme";

export function AuthoredPractice({
  storyId,
  onClose,
}: {
  storyId: string;
  onClose?: () => void;
}) {
  return <Practice key={storyId} storyId={storyId} onClose={onClose} />;
}

function Practice({
  storyId,
  onClose,
}: {
  storyId: string;
  onClose?: () => void;
}) {
  const router = useRouter();
  const { library, phase, store } = useLibrary();
  const [questions] = useState(() => checksForStory(storyId));
  const [lesson, setLesson] = useState(() =>
    createLesson(questions.map((check) => check.id)),
  );
  const [result, setResult] = useState<boolean | null>(null);
  const [touched, setTouched] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const repeatRemoval = useRef<(() => void) | null>(null);
  const current = questions.find((check) => check.id === lesson.currentId);
  const story = findStory(storyId);
  const completedIdeas = questions
    .filter((check) => lesson.completedIds.includes(check.id))
    .map((check) => check.ideaId);
  const allLearned =
    completedIdeas.length > 0 &&
    completedIdeas.every((id) => library.readIds.includes(id));
  const dirty = current
    ? touched || attempt > 0 || result !== null
    : completedIdeas.length > 0 && !allLearned;
  const recap = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (current || completedIdeas.length === 0) return;
    if (Platform.OS === "web") recap.current?.focus();
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(
        "Story checks complete. Learning is unchanged until you choose Mark practiced cards learned.",
      );
  }, [current, completedIdeas.length]);
  const disablePrevention = usePreventRemove(
    (dirty || busy) && !leaving,
    ({ repeat }) => {
      if (busy) return;
      repeatRemoval.current = repeat;
      setConfirmEnd(true);
    },
  );
  useEffect(() => {
    if (!dirty || Platform.OS !== "web") return;
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  function finish() {
    if (busy) return;
    setLeaving(true);
    disablePrevention();
    const repeat = repeatRemoval.current;
    repeatRemoval.current = null;
    if (repeat) repeat();
    else if (onClose) onClose();
    else if (story)
      router.dismissTo({ pathname: "/source", params: { id: story.id } });
    else router.replace("/explore");
  }
  async function learn() {
    if (busy || completedIdeas.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await store.update((state) =>
        learnPracticedIdeas(state, completedIdeas, Date.now()),
      );
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not save learning. The practice results are still here.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!story || questions.length === 0)
    return (
      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.heading}>
          No authored checks for this story yet.
        </Text>
        <Text style={ui.body}>
          You can still read and reflect on the bundled stories. No learning was
          changed.
        </Text>
        <Link href="/explore" style={styles.link}>
          Explore stories →
        </Link>
      </View>
    );
  return (
    <View style={styles.panel}>
      <Text style={ui.eyebrow}>Optional story checks</Text>
      <Text accessibilityRole="header" style={ui.title}>
        {story.title}
      </Text>
      <Text style={ui.muted}>
        Answers and session progress stay here temporarily. Checks are practice,
        not a test of mastery. Nothing is marked learned automatically.
      </Text>
      <LibraryStatus />
      <View style={confirmEnd ? { display: "none" } : undefined}>
        {current ? (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              {lesson.completedIds.length} of {questions.length} checks
              completed · {lesson.missedIds.length} have needed another try
            </Text>
            <IdeaCheck
              key={`${current.id}-${attempt}`}
              check={current}
              allowRetry={false}
              onAnswered={setResult}
              onSelectionChange={() => setTouched(true)}
            />
            {result !== null && (
              <Button
                label="Continue practice"
                onPress={() => {
                  setLesson(answerLesson(lesson, current.id, result));
                  setResult(null);
                  setAttempt((count) => count + 1);
                }}
              />
            )}
          </>
        ) : (
          <View style={ui.card}>
            <Text
              ref={recap}
              {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
              accessibilityRole="header"
              style={ui.heading}
            >
              Story checks complete.
            </Text>
            <Text style={ui.body}>
              {questions.length - lesson.missedIds.length} of {questions.length}{" "}
              correct on the first try. {lesson.missedIds.length} revisited
              after a miss.
            </Text>
            <Text style={ui.muted}>
              Your learning and review schedule are unchanged until you choose
              the action below. New learning is first due after 24 hours;
              existing review dates stay as they are.
            </Text>
            <Button
              label={
                allLearned
                  ? "Practiced cards learned ✓"
                  : "Mark practiced cards learned"
              }
              disabled={busy || phase !== "ready" || allLearned}
              onPress={() => void learn()}
            />
            {error && (
              <View style={ui.error}>
                <Text accessibilityRole="alert" style={ui.body}>
                  {error} Your practice results are still here.
                </Text>
                {phase === "error" ? (
                  <Button
                    label="Reload library"
                    onPress={() => void store.load()}
                  />
                ) : (
                  <Button
                    label="Retry saving practiced learning"
                    disabled={busy || phase !== "ready"}
                    onPress={() => void learn()}
                  />
                )}
              </View>
            )}
            {allLearned && (
              <Text accessibilityLiveRegion="polite" style={ui.body}>
                These cards are marked learned in your library.
              </Text>
            )}
            <Link
              href={{ pathname: "/source", params: { id: story.id } }}
              style={styles.link}
            >
              View source progress →
            </Link>
          </View>
        )}
      </View>
      {confirmEnd ? (
        <View style={ui.error}>
          <Text accessibilityRole="alert" style={ui.body}>
            End these checks? Your temporary answers and practice results will
            be discarded. Saved learning stays unchanged.
          </Text>
          <Button label="Confirm end checks" disabled={busy} onPress={finish} />
          <Button
            label="Keep checking"
            onPress={() => {
              repeatRemoval.current = null;
              setConfirmEnd(false);
            }}
          />
        </View>
      ) : (
        <Button
          label="End checks"
          disabled={busy}
          onPress={() => {
            if (dirty) setConfirmEnd(true);
            else finish();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 20 },
  link: {
    color: colors.ink,
    fontSize: 17,
    lineHeight: 27,
    paddingVertical: 12,
    minHeight: 48,
    textDecorationLine: "underline",
  },
});
