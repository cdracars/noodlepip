import { Link } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../../domain/catalog";
import { findIdea, isPersonalIdea } from "../../domain/personal-ideas";
import { dueReviews, gradeReview, type Rating } from "../../domain/reviews";
import { Button, LibraryStatus } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { colors, ui } from "../../ui/theme";
import { useClock } from "../../ui/use-clock";

function RecallCard({
  idea: initialIdea,
  onSaved,
  onBegin,
  onDismiss,
  eligible,
}: {
  idea: Idea;
  onSaved: () => void;
  onBegin: (idea: Idea) => void;
  onDismiss: () => void;
  eligible: boolean;
}) {
  const { library, store, phase } = useLibrary();
  const [idea] = useState(() => initialIdea);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discard, setDiscard] = useState(false);
  const previous = library.reviews.find((item) => item.ideaId === idea.id);
  const latest = findIdea(library, idea.id);
  const changed =
    !latest ||
    latest.title !== idea.title ||
    latest.body !== idea.body ||
    latest.prompt !== idea.prompt ||
    latest.topic !== idea.topic ||
    (isPersonalIdea(idea) &&
      (!isPersonalIdea(latest) || latest.originId !== idea.originId));
  const canGrade = eligible && !changed;
  const answerTooLong = answer.length > 4_000;
  async function grade(rating: Rating) {
    if (answerTooLong) return;
    setBusy(true);
    setError(null);
    try {
      await store.update((state) =>
        gradeReview(state, idea.id, rating, answer, Date.now(), idea),
      );
      onSaved();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not save your review. Your answer is still here.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>{idea.topic} / Recall first</Text>
      <Text accessibilityRole="header" style={ui.heading}>
        {idea.title}
      </Text>
      <Text style={ui.body}>{idea.prompt}</Text>
      <TextInput
        accessibilityLabel="Your recall answer"
        multiline
        value={answer}
        onFocus={() => onBegin(idea)}
        onChangeText={(text) => {
          onBegin(idea);
          setAnswer(text);
        }}
        editable={!busy}
        style={[ui.input, { minHeight: 120, textAlignVertical: "top" }]}
        placeholder="Try explaining it without peeking…"
        placeholderTextColor={colors.muted}
      />
      {answerTooLong && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          Your full answer is still here. Shorten it to 4,000 characters or
          fewer before saving your review.
        </Text>
      )}
      {!revealed ? (
        <>
          <Button
            label="Reveal idea"
            disabled={answerTooLong}
            onPress={() => {
              onBegin(idea);
              setRevealed(true);
            }}
          />
          <Text style={ui.muted}>
            Think it through first. Typing is optional.
          </Text>
        </>
      ) : (
        <>
          <Text style={ui.body}>{idea.body}</Text>
          {!!previous?.reflection && (
            <View style={{ gap: 8 }}>
              <Text style={ui.eyebrow}>Your last reflection</Text>
              <Text style={ui.body}>{previous.reflection}</Text>
            </View>
          )}
          <Text style={ui.muted}>
            How did that feel? This is your assessment, not an automated score.
            Your reflection stays on this device and is included in backups.
          </Text>
          {error && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {error}
            </Text>
          )}
          <Button
            label="Keep practicing · Tomorrow"
            disabled={busy || phase !== "ready" || !canGrade || answerTooLong}
            onPress={() => {
              void grade("again");
            }}
          />
          <Button
            label="Remembered it"
            disabled={busy || phase !== "ready" || !canGrade || answerTooLong}
            onPress={() => {
              void grade("remembered");
            }}
          />
        </>
      )}
      {!canGrade && (
        <View style={ui.error}>
          <Text style={ui.body}>
            {changed
              ? "This idea changed or was removed. Your draft and the original text are still here to copy."
              : "This idea is no longer due. Your draft is still here to copy."}
          </Text>
          {!discard ? (
            <Button
              label="Continue to the next due idea"
              onPress={() => setDiscard(true)}
            />
          ) : (
            <>
              <Text style={ui.body}>
                Discard this unsaved draft and continue?
              </Text>
              <Button label="Discard draft and continue" onPress={onDismiss} />
              <Button label="Keep my draft" onPress={() => setDiscard(false)} />
            </>
          )}
        </View>
      )}
    </View>
  );
}
export default function Review() {
  const { library, phase, store } = useLibrary();
  const { now, refresh } = useClock();
  const [completed, setCompleted] = useState(0);
  const [pinnedIdea, setPinnedIdea] = useState<Idea | null>(null);
  const [cardRevision, setCardRevision] = useState(0);
  const due = dueReviews(library, now);
  const active =
    pinnedIdea ?? (due[0] ? findIdea(library, due[0].ideaId) : undefined);
  const next = library.reviews
    .filter((item) => item.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt)[0];
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>Make it yours</Text>
        <Text accessibilityRole="header" style={ui.title}>
          A little recall.
        </Text>
        <Text style={ui.body}>
          Remember an idea before rereading it. A small effort now gives you
          something to build on.
        </Text>
        <LibraryStatus />
        <Link
          href="/settings"
          style={[ui.body, { minHeight: 44, paddingVertical: 10 }]}
        >
          Learning settings
        </Link>
        <Button
          label="Refresh schedule"
          disabled={phase === "loading"}
          onPress={() => {
            void store.reload().then(refresh);
          }}
        />
        {(phase === "ready" || !!active) && (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.eyebrow}>
              {due.length} due · {completed} reviewed this session
            </Text>
            {active ? (
              <RecallCard
                key={`${active.id}-${cardRevision}`}
                idea={active}
                eligible={due.some((item) => item.ideaId === active.id)}
                onBegin={setPinnedIdea}
                onDismiss={() => {
                  setPinnedIdea(null);
                  setCardRevision((revision) => revision + 1);
                }}
                onSaved={() => {
                  setPinnedIdea(null);
                  setCompleted((count) => count + 1);
                  refresh();
                }}
              />
            ) : (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {completed
                    ? "A little wiser. Nicely done."
                    : "You are all caught up."}
                </Text>
                <Text style={ui.body}>
                  {next
                    ? `Next review: ${findIdea(library, next.ideaId)?.title ?? "Your next idea"} · ${new Date(next.dueAt).toLocaleString()}. Your schedule is saved.`
                    : "Mark an idea as read to add it to your recall queue."}
                </Text>
                <Link href="/" style={ui.body}>
                  Discover another idea →
                </Link>
              </View>
            )}
            <Text style={ui.muted}>
              Remembered ideas return after 1, 3, 7, 14, 30, 60 and then 120
              days. Keep practicing starts again tomorrow. Early rereading does
              not move a review forward.
            </Text>
          </>
        )}
        <Link href="/pocket" style={ui.body}>
          Your pocket →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
