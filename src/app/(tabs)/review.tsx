import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../../domain/catalog";
import { formatCount } from "../../domain/i18n-plural";
import {
  findIdea,
  isPersonalIdea,
  samePersonalContent,
} from "../../domain/personal-ideas";
import { savedReflectionLinks } from "../../domain/reflection-edit";
import {
  dueReviews,
  gradeReview,
  limitSessionQueue,
  previewReviewDueAt,
  reviewIntervals,
  setReviewSuspended,
  type Rating,
  type SessionCap,
} from "../../domain/reviews";
import { Button, LibraryStatus } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { colors, ui } from "../../ui/theme";
import { selectionState } from "../../ui/selection-state";
import { useClock } from "../../ui/use-clock";
import { copyText } from "../../platform/copy-text";
import { useLocale } from "../../ui/locale-context";
import { formatLocaleDate } from "../../domain/locale-dates";
import { sameRevisionAssociation } from "../../domain/library";
import { usePacks } from "../../ui/pack-context";
import { rememberPackCard } from "../../domain/pack-references";

function RecallChoice({
  label,
  text,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  text: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...selectionState(selected, disabled)}
      disabled={disabled}
      onPress={onPress}
      style={[
        ui.chip,
        { maxWidth: "100%" },
        selected && ui.chipActive,
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[ui.chipText, selected && { color: colors.paper }]}>
        {text}
      </Text>
    </Pressable>
  );
}

function RecallCard({
  idea: initialIdea,
  onSaved,
  onBegin,
  onDismiss,
  onSkip,
  onBusyChange,
  locked,
  eligible,
  collectionId,
}: {
  idea: Idea;
  onSaved: (rating: Rating, expectedBaseline: number) => void;
  onBegin: (idea: Idea) => void;
  onDismiss: () => void;
  onSkip: () => void;
  onBusyChange: (busy: boolean) => void;
  locked: boolean;
  eligible: boolean;
  collectionId?: string;
}) {
  const { library, store, phase, baselineRevision } = useLibrary();
  const { catalog, phase: contentPhase, host: packHost } = usePacks();
  const [openedEditorial] = useState(() => {
    const reference = catalog?.cardContext(initialIdea.id)?.reference;
    return reference
      ? { revision: reference.revision, digest: reference.digest }
      : null;
  });
  const { formattingLocale } = useLocale();
  const [openedBaseline] = useState(baselineRevision);
  const [openedReview] = useState(() => {
    const row = library.reviews.find((item) => item.ideaId === initialIdea.id);
    return row
      ? Object.freeze({
          ...row,
          reflectionRevision: row.reflectionRevision
            ? Object.freeze({ ...row.reflectionRevision })
            : null,
          assessmentRevision: row.assessmentRevision
            ? Object.freeze({ ...row.assessmentRevision })
            : null,
        })
      : undefined;
  });
  const [idea] = useState(() =>
    Object.freeze(
      isPersonalIdea(initialIdea)
        ? {
            ...initialIdea,
            sourceAttachment: initialIdea.sourceAttachment
              ? Object.freeze({ ...initialIdea.sourceAttachment })
              : null,
          }
        : { ...initialIdea },
    ),
  );
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<{
    snapshot: string;
    text: string;
    failed: boolean;
  } | null>(null);
  const [discard, setDiscard] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmPause, setConfirmPause] = useState(false);
  const [assessmentAt, setAssessmentAt] = useState(() => Date.now());
  const { now: clockNow } = useClock();
  const [observedClock, setObservedClock] = useState(clockNow);
  if (clockNow !== observedClock) {
    setObservedClock(clockNow);
    if (revealed && Math.abs(clockNow - assessmentAt) >= 30_000 && !busy)
      setAssessmentAt(clockNow);
  }
  const previous = library.reviews.find((item) => item.ideaId === idea.id);
  const latest = findIdea(library, idea.id, catalog ?? undefined);
  const changed =
    !latest ||
    latest.title !== idea.title ||
    latest.body !== idea.body ||
    latest.prompt !== idea.prompt ||
    latest.topic !== idea.topic ||
    (isPersonalIdea(idea) &&
      (!isPersonalIdea(latest) || latest.originId !== idea.originId));
  const reviewChanged =
    previous?.dueAt !== openedReview?.dueAt ||
    previous?.step !== openedReview?.step ||
    previous?.attempts !== openedReview?.attempts ||
    previous?.lastReviewedAt !== openedReview?.lastReviewedAt ||
    previous?.reflection !== openedReview?.reflection ||
    previous?.suspended !== openedReview?.suspended ||
    !sameRevisionAssociation(
      previous?.reflectionRevision ?? null,
      openedReview?.reflectionRevision ?? null,
    ) ||
    !sameRevisionAssociation(
      previous?.assessmentRevision ?? null,
      openedReview?.assessmentRevision ?? null,
    );
  const baselineChanged = baselineRevision !== openedBaseline;
  const latestReference = catalog?.cardContext(idea.id)?.reference;
  const latestEditorial = latestReference
    ? { revision: latestReference.revision, digest: latestReference.digest }
    : null;
  const revisionChanged = !sameRevisionAssociation(
    openedEditorial,
    latestEditorial,
  );
  const canGrade =
    eligible &&
    !changed &&
    !reviewChanged &&
    contentPhase === "ready" &&
    !revisionChanged;
  const canPause = canGrade && !baselineChanged;
  const answerTooLong = answer.length > 4_000;
  let againDue: number | null = null;
  let rememberedDue: number | null = null;
  if (canGrade && phase === "ready") {
    try {
      againDue = previewReviewDueAt(
        library,
        idea.id,
        "again",
        assessmentAt,
        idea,
        catalog ?? undefined,
        openedEditorial,
      );
      rememberedDue = previewReviewDueAt(
        library,
        idea.id,
        "remembered",
        assessmentAt,
        idea,
        catalog ?? undefined,
        openedEditorial,
      );
    } catch {
      /* The existing changed/due state keeps grading disabled. */
    }
  }
  async function grade(rating: Rating) {
    if (answerTooLong) return;
    const expectedBaseline = store.getSnapshot().baselineRevision;
    const actualNow = Date.now();
    if (Math.abs(actualNow - assessmentAt) >= 30_000) {
      setAssessmentAt(actualNow);
      setError(
        "Schedule preview refreshed for your device clock. Choose your assessment again.",
      );
      return;
    }
    setBusy(true);
    onBusyChange(true);
    setError(null);
    try {
      await store.update((state) => {
        if (store.getSnapshot().baselineRevision !== expectedBaseline)
          throw new Error(
            "Your library changed. Your recall draft is still here to copy before continuing.",
          );
        const currentContent = packHost.getSnapshot();
        if (currentContent.phase !== "ready" || !currentContent.catalog)
          throw new Error(
            "Verified content is changing. Your recall draft is still here.",
          );
        const graded = gradeReview(
          state,
          idea.id,
          rating,
          answer,
          assessmentAt,
          idea,
          collectionId,
          openedReview,
          currentContent.catalog,
          openedEditorial,
        );
        if (!idea.id.startsWith("pack:")) return graded;
        const context = currentContent.catalog.cardContext(idea.id);
        const release = currentContent.installed?.packs.find(
          (file) => file.manifest.packId === context?.packId,
        );
        if (!context || !release)
          throw new Error(
            "This pack release could not be verified. Your recall draft is still here.",
          );
        return rememberPackCard(
          graded,
          { id: idea.id, title: idea.title, packTitle: context.packTitle },
          {
            packId: context.packId,
            version: release.manifest.version,
            digest: release.releaseDigest,
          },
        );
      }, packHost.prepare);
      onSaved(rating, expectedBaseline);
    } catch (problem) {
      setAssessmentAt(Date.now());
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not save your review. Your answer is still here.",
      );
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }
  async function copyDraft() {
    if (copying || !answer.length) return;
    // Copy this explicit tap's full draft, independently of current library data.
    const snapshot = answer;
    setCopying(true);
    setCopyFeedback(null);
    try {
      const result = await copyText(snapshot);
      setCopyFeedback({
        snapshot,
        failed: result !== "copied",
        text:
          result === "copied"
            ? "Recall draft copied."
            : "Could not copy. Select your answer above to copy it manually. Your draft is still here.",
      });
    } catch {
      setCopyFeedback({
        snapshot,
        failed: true,
        text: "Could not copy. Select your answer above to copy it manually. Your draft is still here.",
      });
    } finally {
      setCopying(false);
    }
  }
  async function pauseRecall() {
    if (busy || locked || phase !== "ready" || !canPause) return;
    const expectedBaseline = openedBaseline;
    onBegin(idea);
    setBusy(true);
    onBusyChange(true);
    setError(null);
    try {
      await store.update((state) => {
        const current = state.reviews.find((item) => item.ideaId === idea.id);
        const content = packHost.getSnapshot();
        if (content.phase !== "ready" || !content.catalog)
          throw new Error(
            "Public content could not be verified. Your recall draft is still here.",
          );
        const reference = content.catalog.cardContext(idea.id)?.reference;
        const currentEditorial = reference
          ? { revision: reference.revision, digest: reference.digest }
          : null;
        const currentIdea = findIdea(state, idea.id, content.catalog);
        if (
          store.getSnapshot().baselineRevision !== expectedBaseline ||
          !currentIdea ||
          !samePersonalContent(currentIdea, idea) ||
          (isPersonalIdea(idea) &&
            (!isPersonalIdea(currentIdea) ||
              currentIdea.originId !== idea.originId)) ||
          current?.dueAt !== openedReview?.dueAt ||
          current?.step !== openedReview?.step ||
          current?.attempts !== openedReview?.attempts ||
          current?.lastReviewedAt !== openedReview?.lastReviewedAt ||
          current?.reflection !== openedReview?.reflection ||
          current?.suspended !== openedReview?.suspended ||
          !sameRevisionAssociation(
            current?.reflectionRevision ?? null,
            openedReview?.reflectionRevision ?? null,
          ) ||
          !sameRevisionAssociation(
            current?.assessmentRevision ?? null,
            openedReview?.assessmentRevision ?? null,
          ) ||
          !sameRevisionAssociation(currentEditorial, openedEditorial)
        )
          throw new Error(
            "Your library changed. Your recall draft is still here to copy before continuing.",
          );
        return setReviewSuspended(state, idea.id, true, Date.now());
      }, packHost.prepare);
      if (store.getSnapshot().baselineRevision === expectedBaseline)
        onDismiss();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not pause recall. Your answer is still here.",
      );
    } finally {
      setBusy(false);
      onBusyChange(false);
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
          setCopyFeedback(null);
        }}
        editable={!busy && !locked}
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
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      {!revealed ? (
        <>
          <Button
            label="Reveal idea"
            disabled={answerTooLong || locked}
            onPress={() => {
              onBegin(idea);
              setAssessmentAt(Date.now());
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
          {againDue !== null && (
            <Text testID="recall-again-date" style={ui.muted}>
              Keep practicing next due: {new Date(againDue).toISOString()} (
              {formatLocaleDate(againDue, formattingLocale, "due")})
            </Text>
          )}
          {rememberedDue !== null && (
            <Text testID="recall-remembered-date" style={ui.muted}>
              Remembered next due: {new Date(rememberedDue).toISOString()} (
              {formatLocaleDate(rememberedDue, formattingLocale, "due")})
            </Text>
          )}
          <Button
            label="Keep practicing · Tomorrow"
            disabled={
              busy ||
              locked ||
              phase !== "ready" ||
              !canGrade ||
              answerTooLong ||
              againDue === null ||
              rememberedDue === null
            }
            onPress={() => {
              void grade("again");
            }}
          />
          <Button
            label="Remembered it"
            disabled={
              busy ||
              locked ||
              phase !== "ready" ||
              !canGrade ||
              answerTooLong ||
              againDue === null ||
              rememberedDue === null
            }
            onPress={() => {
              void grade("remembered");
            }}
          />
        </>
      )}
      {baselineChanged && (
        <Text style={ui.muted}>
          Your library changed. Pausing is unavailable for this open recall
          draft. Continue with an unchanged review, or copy your draft before
          opening the latest idea.
        </Text>
      )}
      {!confirmPause ? (
        <Button
          label="Pause recall for this idea"
          disabled={busy || locked || phase !== "ready" || !canPause}
          onPress={() => {
            if (answer.length > 0 || revealed) setConfirmPause(true);
            else void pauseRecall();
          }}
        />
      ) : (
        <View style={ui.error}>
          <Text style={ui.body}>
            Discard this unsaved recall draft and pause recall? Your saved
            schedule and reflection will stay unchanged.
          </Text>
          <Button
            label="Discard draft and pause recall"
            disabled={busy || locked || phase !== "ready" || !canPause}
            onPress={() => void pauseRecall()}
          />
          <Button
            label="Keep draft and continue recall"
            disabled={busy}
            onPress={() => setConfirmPause(false)}
          />
        </View>
      )}
      {!confirmSkip ? (
        <Button
          label="Skip for this session"
          disabled={busy || locked || !canGrade}
          onPress={() => {
            if (answer.length > 0 || revealed) setConfirmSkip(true);
            else onSkip();
          }}
        />
      ) : (
        <View style={ui.error}>
          <Text style={ui.body}>
            Discard this unsaved recall draft and skip? Its saved schedule and
            reflection will not change.
          </Text>
          <Button
            label="Discard draft and skip"
            disabled={locked || busy || !canGrade}
            onPress={onSkip}
          />
          <Button
            label="Keep draft and stay on this idea"
            onPress={() => setConfirmSkip(false)}
          />
        </View>
      )}
      {!canGrade && (
        <View style={ui.error}>
          <Text style={ui.body}>
            {contentPhase !== "ready"
              ? "Public content is being verified. Your draft and the original text are still here; wait for verification before assessing."
              : revisionChanged
                ? "This content revision changed. Your draft and the original text are still here to copy; reopen the current card before assessing."
                : changed
                  ? "This idea changed or was removed. Your draft and the original text are still here to copy."
                  : reviewChanged
                    ? "This review schedule changed. Your draft and the original text are still here to copy."
                    : "This idea is no longer due. Your draft is still here to copy."}
          </Text>
          <Button
            label="Copy recall draft"
            disabled={copying || !answer.length}
            onPress={() => void copyDraft()}
          />
          <Text
            accessibilityRole={
              copyFeedback?.snapshot === answer && copyFeedback.failed
                ? "alert"
                : undefined
            }
            accessibilityLiveRegion="polite"
            style={ui.muted}
          >
            {copyFeedback?.snapshot === answer ? copyFeedback.text : ""}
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

const reviewIntervalLabel = `${reviewIntervals.slice(0, -1).join(", ")} and then ${formatCount(
  reviewIntervals[reviewIntervals.length - 1],
  { one: "{count} day", other: "{count} days" },
)}`;

export default function Review() {
  const { library, phase, store, baselineRevision } = useLibrary();
  const { catalog, phase: contentPhase } = usePacks();
  const { formattingLocale } = useLocale();
  const { now, refresh } = useClock();
  const [grades, setGrades] = useState({ remembered: 0, again: 0 });
  const completed = grades.remembered + grades.again;
  const [grading, setGrading] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [pinnedIdea, setPinnedIdea] = useState<Idea | null>(null);
  const [cardRevision, setCardRevision] = useState(0);
  const [collectionId, setCollectionId] = useState("");
  const [pendingCollection, setPendingCollection] = useState<string | null>(
    null,
  );
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [sessionCap, setSessionCap] = useState<SessionCap>("all");
  const [sessionBaseline, setSessionBaseline] = useState(baselineRevision);
  if (sessionBaseline !== baselineRevision) {
    setSessionBaseline(baselineRevision);
    setSkippedIds([]);
    setGrades({ remembered: 0, again: 0 });
    setPendingCollection(null);
  }
  function changeCollection(id: string) {
    if (id === collectionId) return;
    if (pinnedIdea) setPendingCollection(id);
    else {
      setCollectionId(id);
      setGrades({ remembered: 0, again: 0 });
      setSkippedIds([]);
    }
  }
  const due = dueReviews(
    library,
    now,
    collectionId || undefined,
    skippedIds,
    catalog ?? undefined,
  );
  const queue = limitSessionQueue(due, sessionCap, completed);
  const capReached =
    sessionCap !== "all" && completed >= sessionCap && due.length > 0;
  const stillDue = dueReviews(
    library,
    now,
    collectionId || undefined,
    [],
    catalog ?? undefined,
  ).length;
  const active =
    pinnedIdea ??
    (catalog && queue[0]
      ? findIdea(library, queue[0].ideaId, catalog)
      : undefined);
  const next = library.reviews
    .filter(
      (item) =>
        !item.suspended &&
        item.dueAt > now &&
        (!collectionId ||
          library.collections
            .find((collection) => collection.id === collectionId)
            ?.ideaIds.includes(item.ideaId)),
    )
    .sort((a, b) => a.dueAt - b.dueAt)[0];
  const savedLinks = savedReflectionLinks(library, catalog ?? undefined);
  const unavailableCount = catalog
    ? library.reviews.filter(
        (row) =>
          (!collectionId ||
            library.collections
              .find((collection) => collection.id === collectionId)
              ?.ideaIds.includes(row.ideaId)) &&
          !findIdea(library, row.ideaId, catalog),
      ).length
    : 0;
  const paused = library.reviews.filter((item) => item.suspended);
  async function resumeRecall(ideaId: string) {
    if (resuming || grading || phase !== "ready") return;
    const expectedBaseline = store.getSnapshot().baselineRevision;
    setResuming(true);
    setResumeError(null);
    try {
      await store.update((state) => {
        if (store.getSnapshot().baselineRevision !== expectedBaseline)
          throw new Error(
            "Your library changed. Choose the idea to resume again.",
          );
        return setReviewSuspended(state, ideaId, false, Date.now());
      });
      refresh();
    } catch (problem) {
      setResumeError(
        problem instanceof Error ? problem.message : "Could not resume recall.",
      );
    } finally {
      setResuming(false);
    }
  }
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
        {unavailableCount > 0 && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {formatCount(unavailableCount, {
              one: "{count} unavailable idea is kept out of recall. Its saved note and due date are unchanged.",
              other:
                "{count} unavailable ideas are kept out of recall. Their saved notes and due dates are unchanged.",
            })}
          </Text>
        )}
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
            <Text style={ui.eyebrow}>Recall from a collection</Text>
            <View style={ui.row}>
              <RecallChoice
                label="Recall collection: All due ideas"
                text="All due ideas"
                selected={!collectionId}
                disabled={grading || resuming}
                onPress={() => changeCollection("")}
              />
              {library.collections.map((collection) => (
                <RecallChoice
                  key={collection.id}
                  label={`Recall collection: ${collection.name}`}
                  text={collection.name}
                  selected={collectionId === collection.id}
                  disabled={grading || resuming}
                  onPress={() => changeCollection(collection.id)}
                />
              ))}
            </View>
            <Text style={ui.muted}>
              Current recall scope:{" "}
              {collectionId
                ? (library.collections.find((item) => item.id === collectionId)
                    ?.name ?? "Unavailable collection")
                : "All due ideas"}
            </Text>
            <Text style={ui.eyebrow}>Session limit</Text>
            <View style={ui.row}>
              {([5, 10, "all"] as const).map((cap) => (
                <RecallChoice
                  key={String(cap)}
                  text={cap === "all" ? "All due" : `${cap} ideas`}
                  selected={sessionCap === cap}
                  label={
                    cap === "all"
                      ? "Session limit: All due ideas"
                      : `Session limit: ${cap} ideas`
                  }
                  disabled={grading || resuming}
                  onPress={() => setSessionCap(cap)}
                />
              ))}
            </View>
            <Text style={ui.muted}>
              {`Current session limit: ${sessionCap === "all" ? "All due ideas" : `${sessionCap} ideas`}`}
            </Text>
            {pendingCollection !== null && (
              <View style={ui.error}>
                <Text style={ui.body}>
                  Changing collection will discard this unsaved recall draft.
                  Saved reviews are unchanged.
                </Text>
                <Button
                  label="Discard draft and change collection"
                  onPress={() => {
                    setCollectionId(pendingCollection);
                    setPendingCollection(null);
                    setPinnedIdea(null);
                    setCardRevision((revision) => revision + 1);
                    setGrades({ remembered: 0, again: 0 });
                    setSkippedIds([]);
                  }}
                />
                <Button
                  label="Keep current recall draft"
                  onPress={() => setPendingCollection(null)}
                />
              </View>
            )}
            <Text
              testID="recall-session-counts"
              accessibilityLiveRegion="polite"
              style={ui.eyebrow}
            >
              {due.length} due · {completed} reviewed this session
            </Text>
            <Text testID="recall-session-skipped" style={ui.muted}>
              {skippedIds.length} skipped this session. Skipped ideas stay due.
            </Text>
            {active ? (
              <RecallCard
                key={`${active.id}-${cardRevision}`}
                idea={active}
                collectionId={collectionId || undefined}
                locked={
                  pendingCollection !== null ||
                  resuming ||
                  contentPhase !== "ready"
                }
                onBusyChange={setGrading}
                eligible={due.some((item) => item.ideaId === active.id)}
                onBegin={setPinnedIdea}
                onSkip={() => {
                  setSkippedIds((ids) =>
                    ids.includes(active.id) ? ids : [...ids, active.id],
                  );
                  setPinnedIdea(null);
                  setCardRevision((revision) => revision + 1);
                }}
                onDismiss={() => {
                  setPinnedIdea(null);
                  setCardRevision((revision) => revision + 1);
                }}
                onSaved={(rating, expectedBaseline) => {
                  if (store.getSnapshot().baselineRevision !== expectedBaseline)
                    return;
                  setPinnedIdea(null);
                  setGrades((counts) => ({
                    ...counts,
                    [rating]: counts[rating] + 1,
                  }));
                  refresh();
                }}
              />
            ) : !catalog ? (
              <Text style={ui.muted}>Opening verified content for recall…</Text>
            ) : (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {capReached
                    ? "Session limit reached."
                    : skippedIds.length
                      ? "Skipped ideas are still due."
                      : completed
                        ? "A little wiser. Nicely done."
                        : "You are all caught up."}
                </Text>
                {capReached ? (
                  <View testID="recall-session-cap" style={{ gap: 8 }}>
                    <Text style={ui.body}>
                      {formatCount(stillDue, {
                        one: "{count} more idea is still due.",
                        other: "{count} more ideas are still due.",
                      })}{" "}
                      Stopping here is fine. They wait for your next session and
                      your schedule is saved.
                    </Text>
                    <Button
                      label="Continue with the remaining due ideas"
                      onPress={() => setSessionCap("all")}
                    />
                    <Link href="/" style={ui.body}>
                      Stop for now and return to Discover →
                    </Link>
                  </View>
                ) : (
                  <Text style={ui.body}>
                    {next
                      ? `Next review: ${findIdea(library, next.ideaId, catalog ?? undefined)?.title ?? "Your next idea"} · ${formatLocaleDate(next.dueAt, formattingLocale, "due")}. Your schedule is saved.`
                      : skippedIds.length
                        ? "Start a new session to return to the ideas you skipped. Their schedules and saved reflections are unchanged."
                        : collectionId
                          ? "No due ideas in this collection. Choose All due ideas or save an idea to this collection."
                          : "Mark an idea as read to add it to your recall queue."}
                  </Text>
                )}
                {(completed > 0 || skippedIds.length > 0) && (
                  <View testID="recall-session-recap" style={{ gap: 8 }}>
                    <Text accessibilityRole="header" style={ui.heading}>
                      Session recap
                    </Text>
                    <Text style={ui.muted}>
                      Scope:{" "}
                      {collectionId
                        ? (library.collections.find(
                            (item) => item.id === collectionId,
                          )?.name ?? "Unavailable collection")
                        : "All due ideas"}
                    </Text>
                    <Text style={ui.body}>
                      Remembered: {grades.remembered} saved{" "}
                      {grades.remembered === 1 ? "assessment" : "assessments"}
                    </Text>
                    <Text style={ui.body}>
                      Keep practicing: {grades.again} saved{" "}
                      {grades.again === 1 ? "assessment" : "assessments"}
                    </Text>
                    <Text style={ui.body}>
                      Skipped: {skippedIds.length} · still due
                    </Text>
                    <Text style={ui.muted}>
                      Assessment counts include successful saves only. Skipping
                      does not change saved reviews. These session totals are
                      local to this screen and reset when you start a new
                      session, change collection, or load a different library.
                    </Text>
                  </View>
                )}
                {(completed > 0 || skippedIds.length > 0) && (
                  <Button
                    label="Start a new recall session"
                    onPress={() => {
                      setSkippedIds([]);
                      setGrades({ remembered: 0, again: 0 });
                      refresh();
                    }}
                  />
                )}
                <Link href="/" style={ui.body}>
                  Discover another idea →
                </Link>
              </View>
            )}
            <Text style={ui.muted}>
              Remembered ideas return after {reviewIntervalLabel}. Keep
              practicing starts again tomorrow. Early rereading does not move a
              review forward.
            </Text>
          </>
        )}
        {paused.length > 0 && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Paused ideas
            </Text>
            <Text style={ui.body}>
              These ideas stay out of recall until you resume them. Their saved
              schedules and reflections are kept.
            </Text>
            {resumeError && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {resumeError}
              </Text>
            )}
            {paused.map((item) => (
              <View key={item.ideaId} style={{ gap: 8 }}>
                <Text style={ui.muted}>
                  {item.dueAt === 0
                    ? "Saved due date: Ready before pausing"
                    : `Saved due date: ${formatLocaleDate(item.dueAt, formattingLocale, "due")}`}
                </Text>
                <Button
                  label={`Resume recall: ${findIdea(library, item.ideaId, catalog ?? undefined)?.title ?? "Unavailable idea"}`}
                  disabled={resuming || grading || phase !== "ready"}
                  onPress={() => void resumeRecall(item.ideaId)}
                />
              </View>
            ))}
          </View>
        )}
        {savedLinks.length > 0 && (
          <>
            <Text style={ui.eyebrow}>Saved reflections</Text>
            {savedLinks.map((item) => (
              <Link
                key={item.ideaId}
                href={{ pathname: "/reflection", params: { id: item.ideaId } }}
                style={[ui.body, { minHeight: 44, paddingVertical: 10 }]}
              >
                {`Edit reflection: ${item.title}`}
              </Link>
            ))}
          </>
        )}
        <Link href="/pocket" style={ui.body}>
          Your pocket →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
