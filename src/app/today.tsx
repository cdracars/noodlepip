import { Link, type Href } from "expo-router";
import { useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  learningDays,
  learningSummary,
  setDailyGoal,
} from "../domain/learning-history";
import { findIdea, isPersonalIdea } from "../domain/personal-ideas";
import {
  buildLearningHistoryReport,
  describeLearningHistoryReport,
  learningHistoryFileName,
  serializeLearningHistoryReport,
  type HistoryExportDescription,
  type LearningHistoryReport,
} from "../domain/history-export";
import { saveBackupFile } from "../platform/backup-files";
import type { Library } from "../domain/library";
import { normalizeSearch } from "../domain/catalog-search";
import { formatCount } from "../domain/i18n-plural";
import { dueReviews } from "../domain/reviews";
import { stories, storyForIdea } from "../domain/stories";
import { continuingStories } from "../domain/continuation";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import {
  LearningTimeline,
  sevenCalendarDayTotal,
} from "../ui/learning-timeline";
import { selectionState } from "../ui/selection-state";
import { colors, ui } from "../ui/theme";
import { useClock } from "../ui/use-clock";
import { useLocale } from "../ui/locale-context";
import { formatLocaleDate, formatRelativeDate } from "../domain/locale-dates";
import { buildReadingPlan } from "../domain/reading-plan";
import { usePacks } from "../ui/pack-context";

const goals = [3, 5, 10] as const;

function ideaHref(library: Library, id: string): Href {
  if (id.startsWith("pack:")) return { pathname: "/pack-card", params: { id } };
  const idea = findIdea(library, id);
  if (idea && isPersonalIdea(idea))
    return { pathname: "/personal", params: { id } };
  const story = storyForIdea(id);
  return story
    ? { pathname: "/story", params: { id: story.id, idea: id } }
    : { pathname: "/idea/[id]", params: { id } };
}

function deviceTimeZone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof tz === "string" && tz.trim().length > 0 ? tz.trim() : null;
  } catch {
    return null;
  }
}

// Device-local calendar date, used only as the export form's starting value.
function localDayText(instant: number): string {
  const date = new Date(instant);
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Frozen when previewed: saving writes exactly this text, never a recomputed report.
type ExportPreview = {
  report: LearningHistoryReport;
  text: string;
  fileName: string;
  description: HistoryExportDescription;
};

const savedIdeaForms = {
  one: "{count} saved idea",
  other: "{count} saved ideas",
};
const learnedIdeaForms = {
  one: "{count} idea learned",
  other: "{count} ideas learned",
};
const undatedIdeaForms = {
  one: "{count} earlier learned idea has",
  other: "{count} earlier learned ideas have",
};
const dueIdeaForms = {
  one: "{count} idea due now →",
  other: "{count} ideas due now →",
};

export default function Today() {
  const { library, phase, store } = useLibrary();
  const { catalog } = usePacks();
  const { formattingLocale } = useLocale();
  const { now } = useClock();
  const timeZone = deviceTimeZone();
  const [draftGoal, setDraftGoal] = useState<(typeof goals)[number] | null>(
    null,
  );
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayQuery, setDayQuery] = useState("");
  const [historyMonth, setHistoryMonth] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const [expandContinuing, setExpandContinuing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportStart, setExportStart] = useState(() => localDayText(now));
  const [exportEnd, setExportEnd] = useState(() => localDayText(now));
  const [exportPreview, setExportPreview] = useState<ExportPreview | null>(
    null,
  );
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  function changeExportDate(which: "start" | "end", value: string) {
    if (which === "start") setExportStart(value);
    else setExportEnd(value);
    // Any edit invalidates the frozen preview so it cannot be saved out of date.
    setExportPreview(null);
    setExportError(null);
    setExportNotice("");
  }
  function previewExport() {
    setExportNotice("");
    setExportPreview(null);
    if (!timeZone) {
      setExportError(
        "This device's timezone is unavailable, so a learning report cannot be dated. Nothing was previewed.",
      );
      return;
    }
    try {
      const report = buildLearningHistoryReport(
        library,
        { start: exportStart, end: exportEnd, timeZone },
        catalog ?? undefined,
      );
      setExportError(null);
      setExportPreview({
        report,
        text: serializeLearningHistoryReport(report),
        fileName: learningHistoryFileName(report),
        description: describeLearningHistoryReport(report),
      });
    } catch (caught) {
      setExportError(
        caught instanceof Error
          ? caught.message
          : "The learning report could not be previewed.",
      );
    }
  }
  function cancelExport() {
    setExportPreview(null);
    setExportError(null);
    setExportNotice("Export preview closed.");
  }
  async function saveExport() {
    const preview = exportPreview;
    if (!preview || exportBusy) return;
    setExportBusy(true);
    setExportError(null);
    setExportNotice("");
    try {
      setExportNotice(
        await saveBackupFile(preview.text, preview.fileName, "learning-report"),
      );
    } catch (caught) {
      // The preview stays so the reader can retry without rebuilding it.
      setExportError(
        `${caught instanceof Error ? caught.message : "The learning report could not be saved."} The preview is still here, so you can try again.`,
      );
    } finally {
      setExportBusy(false);
    }
  }
  const saving = useRef(false);
  const summary = learningSummary(library, now);
  const days = learningDays(library, now, 7, formattingLocale);
  const sevenDayTotal = sevenCalendarDayTotal(days);
  const currentDate = new Date(now);
  const monthEnd = historyMonth
    ? new Date(historyMonth.year, historyMonth.month + 1, 0, 12)
    : null;
  const historyDays = monthEnd
    ? learningDays(
        library,
        monthEnd.getTime(),
        monthEnd.getDate(),
        formattingLocale,
      )
    : days;
  const day =
    historyDays.find((item) => item.day === selectedDay) ??
    historyDays.find((item) => item.day === days[0].day) ??
    historyDays[0];
  const dayIdeas = (day?.ideaIds ?? []).flatMap((id) => {
    const idea = findIdea(library, id, catalog ?? undefined);
    return idea ? [idea] : [];
  });
  const dayMatches = dayIdeas.filter((idea) =>
    normalizeSearch(idea.title).includes(normalizeSearch(dayQuery)),
  );
  function selectDay(dayKey: string | null) {
    setSelectedDay(dayKey);
    setDayQuery("");
  }
  const monthLabel = monthEnd
    ? formatLocaleDate(monthEnd.getTime(), formattingLocale, "month")
    : undefined;
  const isCurrentMonth =
    historyMonth?.year === currentDate.getFullYear() &&
    historyMonth?.month === currentDate.getMonth();
  function browseMonth(direction: -1 | 1) {
    if (!historyMonth) return;
    const nextMonth = new Date(
      historyMonth.year,
      historyMonth.month + direction,
      1,
      12,
    );
    setHistoryMonth({
      year: nextMonth.getFullYear(),
      month: nextMonth.getMonth(),
    });
    selectDay(null);
  }
  const chosenGoal = draftGoal ?? library.preferences.dailyGoal;
  const readingPlan =
    library.preferences.planMode === "minutes"
      ? buildReadingPlan(library)
      : null;
  const seen = library.discovery.seenIds.length;
  const saved = new Set(
    library.collections.flatMap((collection) => collection.ideaIds),
  ).size;
  const due = dueReviews(library, now, undefined, [], catalog ?? undefined);
  const next = library.reviews
    .filter((review) => !review.suspended && review.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt || a.ideaId.localeCompare(b.ideaId))[0];
  const nextIdea = next
    ? findIdea(library, next.ideaId, catalog ?? undefined)
    : undefined;
  const allContinuing = continuingStories(library);
  const stalePlaces = stories.filter((story) => {
    const id = library.discovery.storyPositions[story.id];
    return id !== undefined && !story.ideaIds.includes(id);
  });
  const continuing = expandContinuing
    ? allContinuing
    : allContinuing.slice(0, 3);
  const completedSources = stories
    .filter(
      (story) =>
        story.ideaIds.length > 0 &&
        story.ideaIds.every((id) => library.readIds.includes(id)),
    )
    .filter(
      (story, index, self) =>
        self.findIndex((item) => item.id === story.id) === index,
    );

  async function saveGoal() {
    if (saving.current || phase !== "ready") return;
    saving.current = true;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await store.update((state) => setDailyGoal(state, chosenGoal));
      setDraftGoal(null);
      setNotice(
        "Your daily goal is saved. Choosing a pace does not mark ideas learned.",
      );
    } catch (problem) {
      setError(
        `${problem instanceof Error ? problem.message : "Could not save your goal."} Your choice is still here. Retry when your library is available.`,
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, styles.content]}
      >
        <Text style={ui.eyebrow}>Today / Your chosen pace</Text>
        <Text accessibilityRole="header" style={ui.title}>
          A little, every day.
        </Text>
        <Text style={ui.body}>
          Keep a useful thought, then carry it into your day. This page counts
          what you deliberately mark learned.
        </Text>
        <View style={ui.row}>
          <Link href="/" style={[ui.body, styles.link]}>
            For you →
          </Link>
          <Link href="/explore" style={[ui.body, styles.link]}>
            Explore ideas →
          </Link>
          <Link href="/settings" style={[ui.body, styles.link]}>
            Learning settings →
          </Link>
        </View>
        <LibraryStatus />
        {error && (
          <View style={ui.error}>
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
            {phase === "error" && (
              <Button
                label="Reload library for goal save"
                onPress={() => void store.load()}
              />
            )}
          </View>
        )}
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          {notice}
        </Text>
        {phase === "ready" && (
          <>
            {readingPlan && (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Read queue
                </Text>
                <Text style={ui.body}>
                  Estimated reading plan: about{" "}
                  {library.preferences.readingMinutes} minutes
                </Text>
                <Text style={ui.muted}>
                  Approximation at 200 body words per minute, rounded up with a
                  one-minute minimum per card; excludes video and lab duration.
                  No timer runs and reading does not mark ideas learned.
                </Text>
                <Text style={ui.body}>
                  Queue: about {readingPlan.minutes} minutes
                </Text>
                {readingPlan.entries.map(({ entry, minutes }) => (
                  <View key={entry.idea.id}>
                    <Link
                      href={ideaHref(library, entry.idea.id)}
                      accessibilityLabel={`Read planned idea: ${entry.idea.title}`}
                      style={ui.body}
                    >
                      {entry.idea.title} →
                    </Link>
                    <Text style={ui.muted}>
                      About {minutes} {minutes === 1 ? "minute" : "minutes"}
                    </Text>
                  </View>
                ))}
                {readingPlan.overBudgetFirst && (
                  <View>
                    <Text style={ui.body}>
                      No card fits your chosen budget. The first card needs
                      about {readingPlan.overBudgetFirst.minutes} minutes.
                    </Text>
                    <Link
                      href={ideaHref(
                        library,
                        readingPlan.overBudgetFirst.entry.idea.id,
                      )}
                      accessibilityLabel={`Read over-budget idea: ${readingPlan.overBudgetFirst.entry.idea.title}`}
                      style={ui.body}
                    >
                      Read this card anyway:{" "}
                      {readingPlan.overBudgetFirst.entry.idea.title} →
                    </Link>
                  </View>
                )}
                {readingPlan.entries.length === 0 &&
                  !readingPlan.overBudgetFirst && (
                    <Text style={ui.body}>
                      No unlearned Read cards are available. You can change your
                      discovery choices or explore.
                    </Text>
                  )}
              </View>
            )}
            <View style={[ui.card, styles.goal]}>
              <Text accessibilityRole="header" style={ui.heading}>
                {summary.todayCount} learned today
              </Text>
              <Text style={ui.body}>Goal: {summary.goal} ideas</Text>
              <Text style={ui.muted}>
                {summary.remaining > 0
                  ? `${summary.remaining} more to reach your chosen pace. You can stop whenever you like.`
                  : "You've reached your chosen pace. Stop here or keep exploring; your learning stays yours."}
              </Text>
              <Text style={ui.eyebrow}>Choose a daily goal</Text>
              <View style={ui.row}>
                {goals.map((goal) => (
                  <Pressable
                    key={goal}
                    accessibilityRole="button"
                    accessibilityLabel={`Daily goal: ${goal}`}
                    {...selectionState(chosenGoal === goal, busy)}
                    disabled={busy}
                    onPress={() => {
                      setDraftGoal(goal);
                      setError(null);
                      setNotice("");
                    }}
                    style={[ui.chip, chosenGoal === goal && ui.chipActive]}
                  >
                    <Text
                      style={[
                        ui.chipText,
                        chosenGoal === goal && { color: colors.paper },
                      ]}
                    >
                      {goal} ideas
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Button
                label={error ? "Retry goal save" : "Save daily goal"}
                disabled={busy || chosenGoal === library.preferences.dailyGoal}
                onPress={() => void saveGoal()}
              />
              <Text style={ui.muted}>
                A goal is a preference, not a streak or a score. Reading, saving
                and watching do not complete it automatically.
              </Text>
            </View>
            <View style={ui.row}>
              <Text style={styles.stat}>{seen} seen in discovery</Text>
              <Text style={styles.stat}>
                {formatCount(saved, savedIdeaForms)}
              </Text>
              <Text style={styles.stat}>
                {library.readIds.length} learned overall
              </Text>
            </View>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={ui.heading}>
                Your last seven days
              </Text>
              <Text style={ui.body}>
                Seven-calendar-day total:{" "}
                {formatCount(sevenDayTotal, learnedIdeaForms)}
              </Text>
              <Text style={ui.muted}>
                A seven-calendar-day count, not a streak or mastery score. Local
                calendar days, with the newest first. A quiet day does not erase
                earlier learning.
              </Text>
              <View style={ui.row}>
                <Button
                  label={
                    historyMonth
                      ? "Show last seven days"
                      : "Browse history by month"
                  }
                  onPress={() => {
                    setHistoryMonth(
                      historyMonth
                        ? null
                        : {
                            year: currentDate.getFullYear(),
                            month: currentDate.getMonth(),
                          },
                    );
                    selectDay(null);
                  }}
                />
              </View>
              {historyMonth && (
                <View style={styles.section}>
                  <Text
                    accessibilityRole="header"
                    accessibilityLiveRegion="polite"
                    style={ui.heading}
                  >
                    {monthLabel}
                  </Text>
                  <View style={ui.row}>
                    <Button
                      label="Previous history month"
                      disabled={
                        historyMonth.year === 1970 && historyMonth.month === 0
                      }
                      onPress={() => browseMonth(-1)}
                    />
                    <Button
                      label="Next history month"
                      disabled={isCurrentMonth}
                      onPress={() => browseMonth(1)}
                    />
                  </View>
                  <Text style={ui.muted}>
                    Local calendar dates, newest first. Browse earlier months
                    without changing your learning record.
                  </Text>
                </View>
              )}
              <LearningTimeline
                days={historyDays}
                selectedDay={day?.day ?? null}
                onSelect={selectDay}
              />
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {day?.label ?? "Your learning"}
                </Text>
                <TextInput
                  accessibilityLabel="Search selected learning day"
                  placeholder="Find a learned title on this day"
                  value={dayQuery}
                  onChangeText={setDayQuery}
                  style={ui.input}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {dayQuery.length > 0 && (
                  <Button
                    label="Clear day search"
                    onPress={() => setDayQuery("")}
                  />
                )}
                <Text accessibilityLiveRegion="polite" style={ui.muted}>
                  {dayMatches.length} of {dayIdeas.length} learned ideas shown
                  for this day
                </Text>
                {dayMatches.length > 0 ? (
                  dayMatches.map((idea) => (
                    <Link
                      key={idea.id}
                      href={ideaHref(library, idea.id)}
                      accessibilityLabel={`Read learned idea: ${idea.title}`}
                      style={[ui.body, styles.link]}
                    >
                      {idea.title} {"\u2192"}
                    </Link>
                  ))
                ) : (
                  <Text style={ui.body}>
                    {dayIdeas.length > 0
                      ? "No learned titles match this search on the selected day."
                      : "No dated learning on this day. Choose one useful idea when it suits you."}
                  </Text>
                )}
                {summary.totalUndated > 0 && (
                  <Text style={ui.muted}>
                    {formatCount(summary.totalUndated, undatedIdeaForms)} no
                    recorded date.{" "}
                    {summary.totalUndated === 1 ? "It is" : "They are"} not
                    counted as learning today.
                  </Text>
                )}
                <Text style={ui.muted}>
                  Dates record the first explicit learning action. History opens
                  the current idea text, including any later edits to your
                  writing.
                </Text>
                <Text style={ui.muted}>
                  {timeZone
                    ? `Local timezone: ${timeZone}`
                    : "Local timezone unavailable"}
                </Text>
                <Text style={ui.muted}>
                  Timezone changes can regroup timestamps without changing
                  stored first-learning events.
                </Text>
                {library.readIds.length === 0 && (
                  <Link href="/explore" style={[ui.body, styles.link]}>
                    Find your first useful idea →
                  </Link>
                )}
              </View>
            </View>
            <View style={ui.card}>
              <Text accessibilityRole="header" style={ui.heading}>
                Learning report
              </Text>
              <Text style={ui.muted}>
                A read-only report of public ideas learned between two local
                dates. It is not an importable backup.
              </Text>
              {!exportOpen ? (
                <Button
                  label="Export learning history"
                  onPress={() => setExportOpen(true)}
                />
              ) : (
                <View style={styles.section}>
                  <TextInput
                    accessibilityLabel="Export start date"
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    style={ui.input}
                    value={exportStart}
                    editable={!exportBusy}
                    onChangeText={(value) => changeExportDate("start", value)}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TextInput
                    accessibilityLabel="Export end date"
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.muted}
                    style={ui.input}
                    value={exportEnd}
                    editable={!exportBusy}
                    onChangeText={(value) => changeExportDate("end", value)}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Button
                    label="Preview export"
                    onPress={previewExport}
                    disabled={exportBusy}
                  />
                  {exportError && (
                    <Text accessibilityRole="alert" style={ui.muted}>
                      {exportError}
                    </Text>
                  )}
                  {exportPreview && (
                    <View style={styles.section}>
                      <Text accessibilityRole="header" style={ui.heading}>
                        Export preview
                      </Text>
                      <Text style={ui.body}>
                        {exportPreview.description.rangeLabel}
                      </Text>
                      <Text style={ui.muted}>
                        {`Timezone: ${exportPreview.description.timeZone}`}
                      </Text>
                      <Text style={ui.muted}>
                        {`Fields: ${exportPreview.description.fields.join(", ")}`}
                      </Text>
                      {exportPreview.description.exclusions.map((line) => (
                        <Text key={line} style={ui.muted}>
                          {line}
                        </Text>
                      ))}
                      <Text style={ui.muted}>
                        {exportPreview.description.notBackup}
                      </Text>
                      <View
                        accessibilityRole="region"
                        accessibilityLabel="Export preview JSON"
                        style={styles.preview}
                      >
                        <Text selectable style={ui.body}>
                          {exportPreview.text}
                        </Text>
                      </View>
                      <Button
                        label="Save report file"
                        onPress={saveExport}
                        disabled={exportBusy}
                      />
                      <Button
                        label="Cancel export"
                        onPress={cancelExport}
                        disabled={exportBusy}
                      />
                    </View>
                  )}
                </View>
              )}
              {exportNotice !== "" && (
                <Text accessibilityLiveRegion="polite" style={ui.muted}>
                  {exportNotice}
                </Text>
              )}
            </View>
            <View style={ui.card}>
              <Text accessibilityRole="header" style={ui.heading}>
                Ready to remember?
              </Text>
              <Link
                href="/review"
                accessibilityLabel="Open due reviews"
                style={[ui.body, styles.link]}
              >
                {formatCount(due.length, dueIdeaForms)}
              </Link>
              {next && nextIdea ? (
                <Text style={ui.muted}>
                  Next due: {nextIdea.title} ·{" "}
                  {formatLocaleDate(next.dueAt, formattingLocale, "due")} ·{" "}
                  {formatRelativeDate(next.dueAt, now, formattingLocale)}
                </Text>
              ) : (
                <Text style={ui.muted}>
                  {due.length
                    ? "Your due ideas are ready whenever you are."
                    : "Newly learned ideas return for recall after 24 hours. Earlier schedules keep their dates."}
                </Text>
              )}
            </View>
            {allContinuing.length > 0 && (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Your saved places
                </Text>
                <Text style={ui.muted}>
                  Most recently saved places first. Older places without a
                  recorded time follow. These are reading positions, not
                  completion scores.
                </Text>
                {continuing.map(({ story, id }) => (
                  <Link
                    key={story.id}
                    href={{
                      pathname: "/story",
                      params: { id: story.id, idea: id },
                    }}
                    accessibilityLabel={`Resume ${story.title}`}
                    style={[ui.body, styles.link]}
                  >
                    {story.title} · card {story.ideaIds.indexOf(id) + 1} →
                  </Link>
                ))}
                {allContinuing.length > 3 && (
                  <Button
                    label={
                      expandContinuing
                        ? "Show fewer saved places"
                        : `Show all ${allContinuing.length} saved places`
                    }
                    onPress={() => setExpandContinuing((prev) => !prev)}
                  />
                )}
              </View>
            )}
            {stalePlaces.length > 0 && (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  A saved source has changed
                </Text>
                {stalePlaces.map((story) => (
                  <View key={story.id} style={styles.section}>
                    <Text style={ui.body}>
                      Saved place unavailable: {story.title}
                    </Text>
                    <Text style={ui.muted}>
                      This card no longer belongs to this source. Your saved
                      place was kept; opening the overview does not mark a
                      replacement learned.
                    </Text>
                    <Link
                      href={{ pathname: "/source", params: { id: story.id } }}
                      accessibilityLabel={`Open source overview: ${story.title}`}
                      style={[ui.body, styles.link]}
                    >
                      Open source overview {"\u2192"}
                    </Link>
                  </View>
                ))}
              </View>
            )}
            {completedSources.length > 0 && (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Completed sources
                </Text>
                <Text style={ui.muted}>
                  Every card in these sources has been deliberately learned.
                </Text>
                {completedSources.map((story) => (
                  <Link
                    key={story.id}
                    href={{
                      pathname: "/source",
                      params: { id: story.id },
                    }}
                    accessibilityLabel={`Completed source: ${story.title}`}
                    style={[ui.body, styles.link]}
                  >
                    {story.title} · {story.author} →
                  </Link>
                ))}
              </View>
            )}
            <View style={ui.card}>
              <Text accessibilityRole="header" style={ui.heading}>
                Keep it close
              </Text>
              <Link href="/pocket" style={[ui.body, styles.link]}>
                Open saved learning →
              </Link>
              <Link href="/personal" style={[ui.body, styles.link]}>
                Your private ideas →
              </Link>
              <Link href="/write" style={[ui.body, styles.link]}>
                Write a thought →
              </Link>
              <Text style={ui.muted}>
                Opening these links does not publish your writing. Your library
                stays on this device unless you explicitly share or export it.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  preview: { padding: 12, backgroundColor: colors.soft },
  goal: { padding: 18, backgroundColor: colors.soft },
  section: { gap: 14 },
  link: { minHeight: 44, paddingVertical: 10, textDecorationLine: "underline" },
  stat: {
    ...StyleSheet.flatten(ui.muted),
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.soft,
  },
  error: { color: colors.danger, fontSize: 16, lineHeight: 24 },
});
