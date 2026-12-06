import { usePacks } from "./pack-context";
import { rememberPackCard } from "../domain/pack-references";
import { useReducedMotion } from "./use-reduced-motion";
// One frozen discovery session: a snapped vertical pager, one card per viewport.
// Paging behaviour was informed by Stash's Feed.java at commit 1787c668 (MIT):
// settle on a whole card and finish on an explicit end page. No code was copied.
// Its dwell-time read marking and endless batching are deliberately left out.
import { Link, useIsFocused, type ExternalPathString } from "expo-router";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import {
  discoverySourceForIdea,
  hideDiscoverySource,
  type DiscoverySource,
} from "../domain/discovery-controls";
import {
  dismissIdea,
  learnIdea,
  recordExposure,
  undoDismissIdea,
} from "../domain/discovery";
import {
  feedFormats,
  feedSourceKinds,
  feedTopics,
  firstUnlearnedInSource,
  kindLanding,
  sourceKindOnly,
  summarizeMix,
  unseenOnly,
  type FeedEntry,
  type FeedFormat,
  type FeedSourceKind,
} from "../domain/feed";
import { activityForIdea } from "../domain/activities";
import { videosForIdea } from "../domain/videos";
import type { Library } from "../domain/library";
import { LibraryStatus, SaveButton } from "./components";
import { ListenButton } from "./listen-button";
import { LearningVideo } from "./learning-video";
import { LearningActivity } from "./learning-activity";
import { selectionState } from "./selection-state";
import { useLibrary } from "./library-context";
import { colors } from "./theme";
import { ShareIdeaButton } from "./share-idea-button";
import { CardInteraction } from "./card-interaction";
import { readerTextStyle } from "./reader-controls";
import { useLayoutDirection } from "./layout-direction";

export const feedColors = {
  night: "#0E1613",
  surface: "#18241F",
  line: "#31453B",
  text: colors.paper,
  soft: "#B4C7BC",
};
export const serif = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia, serif",
});
/** Navigation chrome stops growing here so the card keeps most of the screen. */
const chromeScale = 1.4;
const sessionSize = 5;
const sourceKindLabels: Record<FeedSourceKind, string> = {
  all: "All",
  book: "Books",
  article: "Articles",
  original: "Original series",
};

/** A learning signal to save, and what the feed shows once it has been saved. */
interface Action {
  change: (library: Library) => Library;
  saved?: () => void;
  /** Shown with a retry when the write fails. */
  problem: string;
  retry: string;
}
/** The last saved change, with the idea to restore if it hid one. */
interface Notice {
  text: string;
  undoId?: string;
}

export default function SwipeFeed({
  queue,
  format,
  onChooseFormat,
  onChooseInterests,
  onRefresh,
}: {
  queue: readonly FeedEntry[];
  format: FeedFormat;
  onChooseFormat: (format: FeedFormat) => void;
  onChooseInterests: () => void;
  onRefresh: () => void;
}) {
  const { library, phase, store } = useLibrary();
  const { catalog, host, phase: packPhase } = usePacks();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(
    queue[0]?.idea.id ?? null,
  );
  const [attempts, setAttempts] = useState(0);
  const [limit, setLimit] = useState(sessionSize);
  const [stopped, setStopped] = useState(false);
  const [viewed, setViewed] = useState<readonly string[]>(() =>
    queue.slice(0, 1).map((item) => item.idea.id),
  );
  // What was true at the start, so cards and recaps describe only real changes.
  const [before] = useState(() => ({
    seen: new Set(library.discovery.seenIds),
    saved: savedIds(library),
    read: new Set(library.readIds),
    at: Date.now(),
  }));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [failed, setFailed] = useState<Action | null>(null);
  const [confirmSource, setConfirmSource] = useState<DiscoverySource | null>(
    null,
  );
  // Removing a source consumes it in this frozen session. Restore can only
  // reintroduce it when Refresh builds and mounts a new session.
  const [removedSources, setRemovedSources] = useState<readonly string[]>(
    library.discovery.hiddenSourceKeys,
  );
  const hiddenSources = new Set([
    ...removedSources,
    ...library.discovery.hiddenSourceKeys,
  ]);
  if (
    library.discovery.hiddenSourceKeys.some(
      (key) => !removedSources.includes(key),
    )
  )
    setRemovedSources([...hiddenSources]);
  // Source kind lives in this one session, like unseen-only: a new session starts at All.
  const [sourceKind, setSourceKind] = useState<FeedSourceKind>("all");
  // Unseen-only lives in this one session: it is never saved, and a new session resets it.
  const [unseenDeck, setUnseenDeck] = useState<readonly FeedEntry[] | null>(
    null,
  );
  const unseenOnlyOn = unseenDeck !== null;
  const sourceKey = (id: string) =>
    discoverySourceForIdea(id, catalog ?? undefined)?.key ?? `idea:${id}`;
  const available = (id: string) =>
    !id.startsWith("pack:") || catalog?.resolveCard(id).status === "available";
  const dismissed = (id: string) =>
    !available(id) ||
    library.discovery.dismissedIds.includes(id) ||
    hiddenSources.has(sourceKey(id));
  // Mode selection freezes eligibility. The session's own exposures must not
  // consume its navigation history or postpone the five-card recap.
  const base = (unseenDeck ?? queue).filter(
    (item) =>
      available(item.idea.id) && !hiddenSources.has(sourceKey(item.idea.id)),
  );
  // A source kind is a view over the frozen cards: it adds none and reorders none.
  const deck = sourceKindOnly(base, sourceKind, catalog ?? undefined);
  const kindMissing =
    sourceKind !== "all" &&
    sourceKindOnly(queue, sourceKind, catalog ?? undefined).every((item) =>
      dismissed(item.idea.id),
    );
  const visible = deck
    .slice(0, limit)
    .filter((item) => !dismissed(item.idea.id));
  const upcoming = summarizeMix(
    deck
      .slice(limit, limit + sessionSize)
      .filter((item) => !dismissed(item.idea.id)),
  );
  // Counting the cards ahead still finds the right slot if this one is hidden.
  const order = (id: string) => deck.findIndex((item) => item.idea.id === id);
  const index =
    activeId === null
      ? visible.length
      : visible.filter((item) => order(item.idea.id) < order(activeId)).length;
  const active = visible[index];
  const ready = phase === "ready" && packPhase === "ready";
  const learned = !!active && library.readIds.includes(active.idea.id);
  const undoId = notice?.undoId;
  const exhausted = limit >= deck.length;
  const allTopicsHidden = feedTopics.every((topic) =>
    library.preferences.hiddenTopics.includes(topic),
  );

  function prepareCard(state: Library, id: string): Library {
    if (!id.startsWith("pack:")) return state;
    const current = host.getSnapshot();
    const displayed = queue.find((entry) => entry.idea.id === id)?.idea;
    const live = current.catalog?.findIdea(id);
    const context = current.catalog?.cardContext(id);
    const release = current.installed?.packs.find(
      (file) => file.manifest.packId === context?.packId,
    );
    if (
      current.phase !== "ready" ||
      !current.catalog ||
      current.catalog !== catalog ||
      !displayed ||
      !live ||
      !context ||
      !release ||
      JSON.stringify(displayed) !== JSON.stringify(live) ||
      current.catalog.resolveCard(id).status !== "available"
    )
      throw new Error("This content changed. Refresh the feed before saving.");
    return rememberPackCard(
      state,
      { id, title: live.title, packTitle: context.packTitle },
      {
        packId: context.packId,
        version: release.manifest.version,
        digest: release.releaseDigest,
      },
    );
  }
  /** Nothing moves or changes on screen until the library has been written. */
  async function attempt(action: Action) {
    try {
      await store.update(
        action.change,
        catalog?.ideas.some((idea) => idea.id.startsWith("pack:"))
          ? host.prepare
          : undefined,
      );
      setFailed(null);
      action.saved?.();
    } catch {
      // The card stays where it is, and the same action can be tried again.
      setFailed(action);
    } finally {
      setAttempts((count) => count + 1);
    }
  }
  function show(id: string | null) {
    setActiveId(id);
    setStopped(false);
    if (id) setViewed((ids) => (ids.includes(id) ? ids : [...ids, id]));
  }
  function savingPlace(id: string, saved: () => void): Action {
    return {
      change: (state) => recordExposure(prepareCard(state, id), id),
      saved,
      problem: `Could not save your place. You are still on ${
        active ? `card ${index + 1}` : "the recap"
      }.`,
      retry: "Retry saving place",
    };
  }
  /** One past the last card is the recap, which has no place to save. */
  function goTo(position: number) {
    const target = visible[position]?.idea.id;
    if (!target) {
      if (position === visible.length) {
        show(null);
        setNotice(null);
        setFailed(null);
      }
      return;
    }
    void attempt(
      savingPlace(target, () => {
        show(target);
        if (target !== active?.idea.id) setNotice(null);
      }),
    );
  }
  function showAllEligible() {
    const first = sourceKindOnly(queue, sourceKind, catalog ?? undefined).find(
      (item) => !dismissed(item.idea.id),
    )?.idea.id;
    setUnseenDeck(null);
    show(first ?? null);
    setNotice(null);
  }
  function toggleUnseen() {
    if (unseenOnlyOn) {
      setUnseenDeck(null);
      const position = sourceKindOnly(
        queue,
        sourceKind,
        catalog ?? undefined,
      ).findIndex((item) => item.idea.id === activeId);
      setLimit(
        Math.max(
          sessionSize,
          Math.ceil((position + 1) / sessionSize) * sessionSize,
        ),
      );
      return;
    }
    const eligible = unseenOnly(
      queue.filter((item) => !dismissed(item.idea.id)),
      library.discovery.seenIds,
    );
    const current = queue.find(
      (item) => item.idea.id === activeId && !dismissed(item.idea.id),
    );
    setUnseenDeck(
      current
        ? [
            current,
            ...eligible.filter((item) => item.idea.id !== current.idea.id),
          ]
        : eligible,
    );
    setLimit(sessionSize);
  }
  /**
   * Moves to where a kind change lands. Nothing is written: exposure and
   * learning are recorded only by the reader's own navigation, never by a filter.
   */
  function chooseKind(kind: FeedSourceKind) {
    if (kind === sourceKind) return;
    setSourceKind(kind);
    const usable = base.filter((item) => !dismissed(item.idea.id));
    const target =
      kindLanding(usable, kind, activeId, catalog ?? undefined) ?? null;
    const position = sourceKindOnly(base, kind, catalog ?? undefined).findIndex(
      (item) => item.idea.id === target,
    );
    if (position >= limit)
      setLimit(Math.ceil((position + 1) / sessionSize) * sessionSize);
    if (target !== activeId) {
      show(target);
      setNotice(null);
    }
  }
  function keepGoing() {
    const extended = limit + sessionSize;
    const next = deck
      .slice(limit, extended)
      .find((item) => !library.discovery.dismissedIds.includes(item.idea.id))
      ?.idea.id;
    function open() {
      setLimit(extended);
      show(next ?? null);
      setNotice(null);
    }
    if (!next) return open();
    void attempt(savingPlace(next, open));
  }
  function learn(id: string) {
    void attempt({
      change: (state) =>
        learnIdea(prepareCard(state, id), id, Date.now(), catalog ?? undefined),
      problem: "Could not mark this idea learned. It is still unmarked.",
      retry: "Retry marking learned",
      saved: () =>
        setNotice({ text: "Marked learned. Recall opens in about 24 hours." }),
    });
  }
  function lessLikeThis({ id, title }: Idea) {
    const next = visible[index + 1]?.idea.id;
    void attempt({
      change: (state) => {
        const hidden = dismissIdea(prepareCard(state, id), id);
        return next ? recordExposure(prepareCard(hidden, next), next) : hidden;
      },
      problem: "Could not hide this idea. It is still in your feed.",
      retry: "Retry hiding idea",
      saved: () => {
        show(next ?? null);
        setNotice({ text: `Showing less like this: ${title}`, undoId: id });
      },
    });
  }
  function hideSource(source: DiscoverySource) {
    const next = deck.find(
      (entry) =>
        !dismissed(entry.idea.id) && sourceKey(entry.idea.id) !== source.key,
    )?.idea.id;
    void attempt({
      change: (state) => {
        const prepared = active ? prepareCard(state, active.idea.id) : state;
        return hideDiscoverySource(
          prepared,
          source.key,
          host.getSnapshot().catalog ?? undefined,
        );
      },
      problem:
        "Could not hide this source. The card and your choice are still here.",
      retry: "Retry hiding source",
      saved: () => {
        setConfirmSource(null);
        show(next ?? null);
        setNotice({
          text: `Hidden source: ${source.title}. Saved ideas and learning were kept.`,
        });
      },
    });
  }
  function undo(id: string) {
    void attempt({
      change: (state) =>
        recordExposure(undoDismissIdea(prepareCard(state, id), id), id),
      problem: "Could not restore that idea. It is still hidden.",
      retry: "Retry undo",
      saved: () => {
        show(id);
        setNotice(null);
      },
    });
  }
  // Showing the first card saves the place, never that anything was learned.
  const saveOpeningPlace = useEffectEvent(() => {
    const opening = active?.idea.id;
    if (!opening) return;
    const action = savingPlace(opening, () => {});
    store
      .update(
        action.change,
        opening.startsWith("pack:") ? host.prepare : undefined,
      )
      .catch(() => setFailed(action));
  });
  useEffect(() => {
    saveOpeningPlace();
  }, []);

  const currentCardMessage = active
    ? `Card ${index + 1} of ${visible.length}: ${active.idea.title}`
    : "Session recap";
  // One channel per platform: a persistent web status, or native screen-reader
  // announcements. The visible counter is deliberately not another live region.
  const lastCardAnnouncement = useRef<string | null>(null);
  useEffect(() => {
    if (
      Platform.OS === "web" ||
      !focused ||
      lastCardAnnouncement.current === currentCardMessage
    )
      return;
    lastCardAnnouncement.current = currentCardMessage;
    AccessibilityInfo.announceForAccessibility(currentCardMessage);
  }, [focused, currentCardMessage]);

  // Android and web already use the visible polite feedback region and alert.
  // iOS needs a direct announcement, after the same persisted state is published.
  const feedbackMessage = failed?.problem ?? notice?.text ?? null;
  const lastFeedbackAnnouncement = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS !== "ios" || !focused) return;
    if (feedbackMessage && lastFeedbackAnnouncement.current !== feedbackMessage)
      AccessibilityInfo.announceForAccessibility(feedbackMessage);
    lastFeedbackAnnouncement.current = feedbackMessage;
  }, [focused, feedbackMessage]);

  // One card per swipe, however far a fling or trackpad carried the scroll.
  const pager = usePager(index, height, attempts, (page) => {
    if (ready) goTo(index + Math.sign(page - index));
  });

  return (
    <View style={styles.screen}>
      {Platform.OS === "web" && (
        <Text
          role="status"
          accessibilityLabel="Current card"
          accessibilityLiveRegion="polite"
          // RN Web 0.21.4's standard aria-atomic mapping reads the wrong value;
          // its supported compatibility prop preserves the actual DOM flag.
          {...{ accessibilityAtomic: true }}
          style={styles.announcement}
        >
          {focused ? currentCardMessage : ""}
        </Text>
      )}
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={chromeScale}
          style={styles.wordmark}
        >
          For you
        </Text>
        <View style={styles.nav}>
          <Link href="/today" style={styles.link}>
            Today
          </Link>
          <Link href="/settings" style={styles.link}>
            Settings
          </Link>
        </View>
        <View style={[styles.row, { width: "100%" }]}>
          {feedFormats.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={
                value === "all"
                  ? "For You"
                  : value[0].toUpperCase() + value.slice(1)
              }
              {...selectionState(format === value)}
              onPress={() => onChooseFormat(value)}
              style={[
                styles.chip,
                format === value && { backgroundColor: feedColors.text },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  format === value && { color: feedColors.night },
                ]}
              >
                {value === "all"
                  ? "For You"
                  : value[0].toUpperCase() + value.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.row, { width: "100%" }]}>
          {feedSourceKinds.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={
                value === "all" ? "All sources" : sourceKindLabels[value]
              }
              {...selectionState(sourceKind === value)}
              onPress={() => chooseKind(value)}
              style={[
                styles.chip,
                sourceKind === value && { backgroundColor: feedColors.text },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  sourceKind === value && { color: feedColors.night },
                ]}
              >
                {sourceKindLabels[value]}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.row, styles.tools]}>
          <View style={[styles.row, { maxWidth: "100%" }]}>
            <Chip label="Choose interests" onPress={onChooseInterests} />
            {(active || !exhausted) && (
              <Chip
                label="Refresh feed"
                disabled={!ready}
                onPress={onRefresh}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Unseen only"
              {...selectionState(unseenOnlyOn)}
              onPress={toggleUnseen}
              style={[
                styles.chip,
                unseenOnlyOn && { backgroundColor: feedColors.text },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  unseenOnlyOn && { color: feedColors.night },
                ]}
              >
                Unseen only
              </Text>
            </Pressable>
          </View>
          {active && (
            <Text maxFontSizeMultiplier={chromeScale} style={styles.counter}>
              Card {index + 1} of {visible.length}
            </Text>
          )}
        </View>
      </View>
      {!ready && (
        <View style={styles.status}>
          <LibraryStatus />
        </View>
      )}
      <View
        style={styles.viewport}
        onLayout={(event) => {
          const measured = Math.floor(event.nativeEvent.layout.height);
          if (measured > 0) setHeight(measured);
        }}
      >
        {height > 0 && (
          <ScrollView
            {...pager}
            testID="feed-pager"
            pagingEnabled
            disableIntervalMomentum
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            {visible.map((entry, position) => (
              <Page
                key={entry.idea.id}
                height={height}
                active={position === index}
              >
                {Math.abs(position - index) <= 1 && (
                  <Card
                    entry={entry}
                    active={position === index}
                    compact={height < 430}
                    learned={library.readIds.includes(entry.idea.id)}
                    seen={before.seen.has(entry.idea.id)}
                  />
                )}
              </Page>
            ))}
            <Page height={height} active={!active}>
              {visible.length - index <= 1 && (
                <Recap
                  ending={
                    queue.length === 0
                      ? "empty"
                      : kindMissing
                        ? "kind-unavailable"
                        : unseenOnlyOn && exhausted
                          ? "unseen-spent"
                          : exhausted
                            ? "exhausted"
                            : stopped
                              ? "stopped"
                              : "session"
                  }
                  counts={sessionCounts(library, viewed, before)}
                  upcoming={upcoming}
                  allTopicsHidden={allTopicsHidden}
                  ready={ready}
                  onContinue={keepGoing}
                  onStop={() => setStopped(true)}
                  onRefresh={onRefresh}
                  onShowAll={showAllEligible}
                  onShowAllSources={() => chooseKind("all")}
                />
              )}
            </Page>
          </ScrollView>
        )}
      </View>
      <SafeAreaView edges={["bottom"]} style={styles.dock}>
        {confirmSource && (
          <View style={styles.messages}>
            <Text style={styles.notice}>
              Hide “{confirmSource.title}” from discovery?{" "}
              {confirmSource.cardCount} catalog cards.
            </Text>
            <View style={styles.controlRow}>
              <DockButton
                label="Confirm hide source"
                disabled={!ready}
                onPress={() => hideSource(confirmSource)}
              />
              <DockButton
                label="Cancel hide source"
                onPress={() => {
                  setConfirmSource(null);
                  setFailed(null);
                }}
              />
            </View>
          </View>
        )}
        {failed && (
          <View style={[styles.messages, styles.message]}>
            <Text
              accessibilityRole="alert"
              maxFontSizeMultiplier={chromeScale}
              style={styles.problem}
            >
              {failed.problem}
            </Text>
            <View style={styles.messageAction}>
              <DockButton
                label={failed.retry}
                disabled={!ready}
                onPress={() => void attempt(failed)}
              />
            </View>
          </View>
        )}
        <View accessibilityLiveRegion="polite" style={styles.messages}>
          {notice && (
            <View style={styles.message}>
              <Text maxFontSizeMultiplier={chromeScale} style={styles.notice}>
                {notice.text}
              </Text>
              {undoId !== undefined && (
                <View style={styles.messageAction}>
                  <DockButton
                    label="Undo"
                    disabled={!ready}
                    onPress={() => undo(undoId)}
                  />
                </View>
              )}
            </View>
          )}
        </View>
        {!active && (
          <View style={styles.controls}>
            <View style={styles.controlRow}>
              <DockButton
                label="Previous idea"
                text="Previous"
                disabled={!ready || index === 0}
                onPress={() => goTo(index - 1)}
              />
            </View>
          </View>
        )}
        {active && (
          <View style={[styles.controls, width >= 700 && styles.controlsWide]}>
            <View style={styles.controlRow}>
              <View style={styles.control}>
                <SaveButton key={active.idea.id} idea={active.idea} />
              </View>
              <DockButton
                label={learned ? "Learned ✓" : "Mark learned"}
                disabled={!ready || learned}
                onPress={() => learn(active.idea.id)}
              />
            </View>
            <View style={styles.controlRow}>
              <DockButton
                label="Previous idea"
                text="Previous"
                disabled={!ready || index === 0}
                onPress={() => goTo(index - 1)}
              />
              <DockButton
                label="Less like this"
                disabled={!ready}
                onPress={() => lessLikeThis(active.idea)}
              />
              <DockButton
                label="Hide source"
                disabled={!ready}
                onPress={() =>
                  setConfirmSource(
                    discoverySourceForIdea(
                      active.idea.id,
                      catalog ?? undefined,
                    ) ?? null,
                  )
                }
              />
              <DockButton
                label="Next idea"
                text="Next"
                primary
                disabled={!ready}
                onPress={() => goTo(index + 1)}
              />
            </View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

/**
 * Keeps the pager resting on the saved card, and reports a swipe once the scroll
 * has come to rest squarely on another card. Time on a card means nothing here.
 */
function usePager(
  index: number,
  height: number,
  attempts: number,
  onSwipe: (page: number) => void,
) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const shown = useRef(index);
  const offset = useRef(0);
  // Set while an animated move is under way, so it is not mistaken for a swipe.
  const heading = useRef<number | null>(null);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A hidden screen can report a reset scroll position.
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  useLayoutEffect(() => {
    clearTimeout(settling.current);
    if (!focused) return;
    const y = index * height;
    const animated = !reducedMotion && Math.abs(shown.current - index) === 1;
    shown.current = index;
    heading.current = animated && Math.abs(offset.current - y) > 2 ? y : null;
    ref.current?.scrollTo({ y, animated });
  }, [index, height, attempts, focused, reducedMotion]);
  useEffect(() => () => clearTimeout(settling.current), []);

  function takeOver() {
    heading.current = null;
  }
  return {
    ref,
    onTouchStart: takeOver,
    ...(Platform.OS === "web" ? { onWheel: takeOver } : null),
    onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
      const y = event.nativeEvent.contentOffset.y;
      offset.current = y;
      clearTimeout(settling.current);
      if (heading.current !== null) {
        if (Math.abs(y - heading.current) <= 2) heading.current = null;
        return;
      }
      if (!focused || height === 0) return;
      settling.current = setTimeout(() => {
        const page = Math.round(y / height);
        if (page !== index && Math.abs(y - page * height) <= 2) onSwipe(page);
      }, 150);
    },
  };
}

function savedIds(library: Library): ReadonlySet<string> {
  return new Set(library.collections.flatMap((item) => item.ideaIds));
}
/** Counts what really happened. Seeing a card is never counted as learning it. */
function sessionCounts(
  library: Library,
  viewed: readonly string[],
  before: { saved: ReadonlySet<string>; read: ReadonlySet<string>; at: number },
) {
  const saved = savedIds(library);
  const newlySaved = viewed.filter(
    (id) => saved.has(id) && !before.saved.has(id),
  );
  const newlyLearned = viewed.filter(
    (id) => library.readIds.includes(id) && !before.read.has(id),
  );
  const recalled = library.reviews.filter(
    (item) => (item.lastReviewedAt ?? 0) >= before.at,
  );
  return [
    `${viewed.length} ${viewed.length === 1 ? "idea" : "ideas"} seen`,
    `${newlySaved.length} newly saved`,
    `${newlyLearned.length} marked learned`,
    `${recalled.length} recalled`,
  ];
}

const endings = {
  session: {
    title: "That’s a session.",
    note: "Seeing a card does not mark it learned. Stop here, or take a few more.",
  },
  stopped: {
    title: "A good place to stop.",
    note: "Your saves and learned marks stay on this device. Come back when you are curious.",
  },
  exhausted: {
    title: "You’ve reached the end of this feed.",
    note: "Nothing is invented to keep you scrolling. Refreshing brings back ideas you have already seen, marked as such.",
  },
  empty: {
    title: "Nothing in this feed right now.",
    note: "Ideas you asked to see less of stay hidden. Your saved ideas are still in your pocket.",
  },
  "kind-unavailable": {
    title: "No cards from this source kind right now.",
    note: "Your saves and learned marks are unchanged. Show all sources to bring back the other cards.",
  },
  "unseen-spent": {
    title: "No unseen cards are left.",
    note: "Seen is not the same as learned. Choose All eligible cards to bring back the ones you have already seen.",
  },
};

function forwardLabel(label: string, direction: "ltr" | "rtl") {
  return direction === "rtl" ? `← ${label}` : `${label} →`;
}

function Recap({
  ending,
  counts,
  upcoming,
  allTopicsHidden,
  ready,
  onContinue,
  onStop,
  onRefresh,
  onShowAll,
  onShowAllSources,
}: {
  ending: keyof typeof endings;
  counts: readonly string[];
  upcoming: ReturnType<typeof summarizeMix>;
  allTopicsHidden: boolean;
  ready: boolean;
  onContinue: () => void;
  onStop: () => void;
  onRefresh: () => void;
  onShowAll: () => void;
  onShowAllSources: () => void;
}) {
  const direction = useLayoutDirection();
  const more = ending === "session" || ending === "stopped";
  const [previewing, setPreviewing] = useState(false);
  return (
    <ScrollView
      nestedScrollEnabled
      bounces={false}
      alwaysBounceVertical={false}
      style={styles.card}
      contentContainerStyle={styles.recap}
    >
      <Text style={[styles.eyebrow, { color: colors.accent }]}>
        Session recap
      </Text>
      <Text accessibilityRole="header" style={styles.title}>
        {endings[ending].title}
      </Text>
      {ending !== "empty" &&
        counts.map((line) => (
          <Text key={line} style={styles.count}>
            {line}
          </Text>
        ))}
      {more && previewing && <NextMix mix={upcoming} />}
      <Text style={styles.meta}>{endings[ending].note}</Text>
      <View style={styles.recapActions}>
        <View style={styles.row}>
          {ending === "unseen-spent" ? (
            <DockButton
              label="All eligible cards"
              primary
              disabled={!ready}
              onPress={onShowAll}
            />
          ) : ending === "kind-unavailable" ? (
            <DockButton
              label="Show all sources"
              primary
              disabled={!ready}
              onPress={onShowAllSources}
            />
          ) : (
            <DockButton
              label={more ? "Continue exploring" : "Refresh feed"}
              primary
              disabled={!ready}
              onPress={more ? onContinue : onRefresh}
            />
          )}
        </View>
        {more && (
          <View style={styles.row}>
            <DockButton
              label={previewing ? "Hide next session" : "Preview next session"}
              onPress={() => setPreviewing((open) => !open)}
            />
          </View>
        )}
        {ending === "session" && (
          <View style={styles.row}>
            <DockButton label="Stop here" onPress={onStop} />
          </View>
        )}
        {ending === "unseen-spent" && (
          <View style={styles.row}>
            <DockButton
              label="Refresh feed"
              disabled={!ready}
              onPress={onRefresh}
            />
          </View>
        )}
        {ending === "empty" && allTopicsHidden && (
          <View style={styles.row}>
            <Link
              href="/settings"
              accessibilityLabel="Manage hidden topics"
              style={styles.source}
            >
              {forwardLabel("Manage hidden topics", direction)}
            </Link>
          </View>
        )}
      </View>
      <View style={styles.attribution}>
        <Link href="/review" style={styles.source}>
          {forwardLabel("Practice recall", direction)}
        </Link>
        <Link href="/explore" style={styles.source}>
          {forwardLabel("Browse the library", direction)}
        </Link>
      </View>
    </ScrollView>
  );
}

/** Shape of the next batch only: no titles, so nothing is spoiled or seen. */
function NextMix({ mix }: { mix: ReturnType<typeof summarizeMix> }) {
  const topics = Object.entries(mix.topics)
    .map(([topic, count]) => `${topic} ${count}`)
    .join(" · ");
  return (
    <View accessibilityLiveRegion="polite" style={styles.preview}>
      {mix.cards === 0 ? (
        <Text style={styles.meta}>
          No more cards are queued in this session.
        </Text>
      ) : (
        <>
          <Text style={styles.count}>
            Next {mix.cards} {mix.cards === 1 ? "card" : "cards"}
          </Text>
          <Text style={styles.meta}>
            Read {mix.presentations.read} · Watch {mix.presentations.watch} ·
            Try {mix.presentations.try}
          </Text>
          <Text style={styles.meta}>Topics: {topics}</Text>
        </>
      )}
      <Text style={styles.meta}>
        Previewing marks nothing seen or learned, and changes no order.
      </Text>
    </View>
  );
}

/** Only the card on show may be reached by touch, keyboard or screen reader. */
function Page({
  height,
  active,
  children,
}: {
  height: number;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <View
      testID={active ? "active-card" : undefined}
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      {...(Platform.OS === "web" ? { inert: !active } : null)}
      style={[styles.page, { height }]}
    >
      {children}
    </View>
  );
}

function isWebAddress(url: string): url is ExternalPathString {
  return url.startsWith("https://");
}

function Card({
  entry,
  active,
  compact,
  learned,
  seen,
}: {
  entry: FeedEntry;
  active: boolean;
  compact: boolean;
  learned: boolean;
  seen: boolean;
}) {
  const { idea, source, accent } = entry;
  const direction = useLayoutDirection();
  const { library } = useLibrary();
  const { catalog } = usePacks();
  const readingStyle = readerTextStyle(library.preferences.readerSize, {
    fontSize: 17,
    lineHeight: 26,
  });
  const [checking, setChecking] = useState(false);
  if (!active && checking) setChecking(false);
  // Opening the explanation is a local view only: no save, learning or position change.
  const [explaining, setExplaining] = useState(false);
  if (!active && explaining) setExplaining(false);
  const sourceStart = entry.storyId
    ? firstUnlearnedInSource(library, entry.storyId, catalog ?? undefined)
    : undefined;
  const clips = videosForIdea(idea.id);
  const clip = clips.find((item) => item.kind === "original") ?? clips[0];
  const activity = activityForIdea(idea.id);
  // A takeaway quoted straight from the body would only repeat it.
  const takeaway = idea.body.includes(entry.takeaway) ? null : entry.takeaway;
  return (
    <ScrollView
      nestedScrollEnabled
      bounces={false}
      alwaysBounceVertical={false}
      style={styles.card}
    >
      {entry.presentation === "read" && (
        <Motif topic={idea.topic} accent={accent} compact={compact} />
      )}
      <View style={styles.cardText}>
        <Text style={[styles.eyebrow, { color: accent }]}>
          {idea.topic}
          {learned ? " · Learned" : ""}
          {seen ? " · Seen before" : ""}
        </Text>
        <Text style={styles.meta}>
          {entry.series}
          {entry.total > 1 ? ` · ${entry.position} of ${entry.total}` : ""}
        </Text>
        <Text accessibilityRole="header" style={styles.title}>
          {idea.title}
        </Text>
        {active && !checking && entry.presentation === "watch" && clip && (
          <View
            style={{
              backgroundColor: colors.paper,
              borderRadius: 20,
              padding: 12,
              gap: 10,
            }}
          >
            <LearningVideo
              key={clip.id}
              lesson={clip}
              active={active}
              compact
            />
            {clip.kind === "original" && (
              <Link
                href={{ pathname: "/watch", params: { id: clip.id } }}
                style={{ color: colors.ink, minHeight: 44, paddingVertical: 10 }}
              >
                {forwardLabel("Open full video and transcript", direction)}
              </Link>
            )}
            {clips
              .filter((item) => item.kind === "source")
              .map((item) => (
                <Link
                  key={item.id}
                  href={{ pathname: "/watch", params: { id: item.id } }}
                  style={{
                    color: colors.ink,
                    minHeight: 44,
                    paddingVertical: 10,
                  }}
                >
                  {forwardLabel(`Watch source video: ${item.title}`, direction)}
                </Link>
              ))}
          </View>
        )}
        {active && !checking && entry.presentation === "try" && activity && (
          <View
            style={{
              backgroundColor: colors.paper,
              borderRadius: 20,
              padding: 12,
              gap: 10,
            }}
          >
            <LearningActivity
              key={activity.id}
              activityId={activity.id}
              compact
            />
            <Link
              accessibilityLabel={`Open interactive: ${activity.title}`}
              href={{ pathname: "/activity", params: { id: activity.id } }}
              style={{ color: colors.ink, minHeight: 44, paddingVertical: 10 }}
            >
              {forwardLabel("Open the full interactive", direction)}
            </Link>
          </View>
        )}
        {entry.hook !== idea.title && (
          <Text style={[styles.hook, { color: accent }]}>{entry.hook}</Text>
        )}
        {active ? (
          <CardInteraction
            key={idea.id}
            idea={idea}
            dark
            onChange={setChecking}
          >
            <Text selectable style={[styles.body, readingStyle]}>
              {idea.body}
            </Text>
          </CardInteraction>
        ) : (
          <Text style={[styles.body, readingStyle]}>{idea.body}</Text>
        )}
        {active && !checking && (
          <ListenButton
            key={`listen-${idea.id}`}
            dark
            text={`${idea.title}. ${idea.body}`}
          />
        )}
        {takeaway && (
          <View
            testID="feed-takeaway"
            style={[styles.takeaway, { borderColor: accent }]}
          >
            <Text style={styles.meta}>Takeaway</Text>
            <Text style={styles.body}>{takeaway}</Text>
          </View>
        )}
        <Text style={styles.meta}>{entry.reason}</Text>
        {active && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Why this card"
            accessibilityState={{ expanded: explaining }}
            onPress={() => setExplaining((open) => !open)}
            style={styles.source}
          >
            <Text style={styles.source}>
              {explaining ? "Hide why this card" : "Why this card?"}
            </Text>
          </Pressable>
        )}
        {active && explaining && (
          <View style={styles.explain}>
            {entry.signals.length === 0 ? (
              <Text style={styles.meta}>
                None of the saved or chosen signals applied. The session order
                placed this card.
              </Text>
            ) : (
              entry.signals.map((signal) => (
                <Text key={signal.kind} style={styles.meta}>
                  • {signal.label}
                </Text>
              ))
            )}
          </View>
        )}
        <View style={styles.attribution}>
          {entry.storyId && (
            <Link
              href={{ pathname: "/source", params: { id: entry.storyId } }}
              accessibilityLabel="About this source"
              style={styles.source}
            >
              {forwardLabel("About this source", direction)}
            </Link>
          )}
          {activity && entry.presentation !== "try" && (
            <Link
              accessibilityLabel={`Open interactive: ${activity.title}`}
              href={{ pathname: "/activity", params: { id: activity.id } }}
              style={styles.source}
            >
              {forwardLabel("Try this idea", direction)}
            </Link>
          )}
          {clip && entry.presentation !== "watch" && (
            <Link
              href={{ pathname: "/watch", params: { id: clip.id } }}
              style={styles.source}
            >
              {forwardLabel("Watch this idea", direction)}
            </Link>
          )}
          {source && isWebAddress(source.url) ? (
            <Link
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              accessibilityLabel={`Source: ${source.label} (external website, needs internet)`}
              style={styles.source}
            >
              Source: {source.label} ↗ · needs internet
            </Link>
          ) : (
            <Text style={styles.meta}>
              {source ? `Source: ${source.label}` : "No source link listed"}
            </Text>
          )}
          {entry.storyId && (
            <Link
              href={{
                pathname: "/story",
                params: { id: entry.storyId, idea: idea.id },
              }}
              accessibilityLabel="Read story"
              style={[styles.source, { color: accent }]}
            >
              {forwardLabel("Read story", direction)}
            </Link>
          )}
          {entry.storyId && sourceStart && (
            <Link
              href={{
                pathname: "/story",
                params: { id: entry.storyId, idea: sourceStart.ideaId },
              }}
              accessibilityLabel={
                sourceStart.allLearned
                  ? "Start this source again from its first card"
                  : "Continue source from first unlearned card"
              }
              style={styles.source}
            >
              {forwardLabel(
                sourceStart.allLearned
                  ? "Start this source again"
                  : "Continue source from first unlearned card",
                direction,
              )}
            </Link>
          )}
        </View>
        {active && !idea.id.startsWith("pack:") && (
          <ShareIdeaButton key={`share-${idea.id}`} idea={idea} />
        )}
        {active && idea.id.startsWith("pack:") && (
          <Text style={styles.meta}>
            Sharing installed pack content is not available here yet.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

interface Shape {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  turn?: number;
  look?: "light" | "ring" | "lightRing";
}
const canvas = { width: 220, height: 96 };
const dot = (x: number, y: number, size: number, look?: Shape["look"]) => ({
  x,
  y,
  w: size,
  h: size,
  r: size / 2,
  look,
});
/** Original geometric artwork, one composition per topic, drawn with views. */
const motifs: Record<Idea["topic"], readonly Shape[]> = {
  Attention: [
    dot(66, 4, 88, "ring"),
    dot(82, 20, 56, "ring"),
    dot(98, 36, 24, "light"),
    { x: 8, y: 47, w: 46, h: 3 },
    { x: 166, y: 47, w: 46, h: 3 },
  ],
  Learning: [
    { x: 34, y: 66, w: 30, h: 22, r: 6 },
    { x: 74, y: 50, w: 30, h: 38, r: 6, look: "light" },
    { x: 114, y: 34, w: 30, h: 54, r: 6 },
    { x: 154, y: 18, w: 30, h: 70, r: 6, look: "light" },
    dot(40, 22, 16),
  ],
  Decisions: [
    { x: 106, y: 48, w: 8, h: 44, r: 4 },
    { x: 68, y: 30, w: 52, h: 8, r: 4, turn: 35 },
    { x: 100, y: 30, w: 52, h: 8, r: 4, turn: -35 },
    dot(52, 4, 28, "light"),
    dot(140, 4, 28, "ring"),
  ],
  Science: [
    { x: 54, y: 30, w: 112, h: 36, r: 56, turn: 28, look: "ring" },
    { x: 54, y: 30, w: 112, h: 36, r: 56, turn: -28, look: "ring" },
    dot(97, 35, 26, "light"),
    dot(166, 14, 12),
    dot(40, 68, 12),
  ],
  History: [
    { x: 44, y: 20, w: 34, h: 62, r: 17, look: "ring" },
    { x: 93, y: 8, w: 34, h: 74, r: 17, look: "light" },
    { x: 142, y: 20, w: 34, h: 62, r: 17, look: "ring" },
    { x: 28, y: 82, w: 164, h: 6, r: 3 },
  ],
  Technology: [
    { x: 50, y: 12, w: 30, h: 30, r: 7 },
    { x: 95, y: 12, w: 30, h: 30, r: 7, look: "ring" },
    { x: 140, y: 12, w: 30, h: 30, r: 7, look: "light" },
    { x: 50, y: 54, w: 30, h: 30, r: 7, look: "light" },
    { x: 95, y: 54, w: 30, h: 30, r: 7 },
    { x: 140, y: 54, w: 30, h: 30, r: 7, look: "ring" },
    { x: 80, y: 25, w: 15, h: 4 },
    { x: 125, y: 67, w: 15, h: 4 },
  ],
  Philosophy: [
    dot(80, 6, 60, "light"),
    { x: 24, y: 50, w: 172, h: 6, r: 3 },
    { x: 52, y: 66, w: 116, h: 4, r: 2 },
    { x: 78, y: 80, w: 64, h: 4, r: 2 },
  ],
  Creativity: [
    dot(46, 18, 60, "light"),
    { x: 90, y: 24, w: 50, h: 50, r: 8, turn: 24, look: "ring" },
    { x: 134, y: 10, w: 40, h: 68, r: 20, turn: -30 },
    dot(180, 68, 14, "light"),
    dot(24, 72, 10),
  ],
};

function Motif({
  topic,
  accent,
  compact,
}: {
  topic: Idea["topic"];
  accent: string;
  compact: boolean;
}) {
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.art,
        { backgroundColor: accent },
        compact && styles.artCompact,
      ]}
    >
      <View style={[canvas, compact && styles.canvasCompact]}>
        {motifs[topic].map((shape, position) => (
          <View
            key={position}
            style={[
              {
                position: "absolute",
                left: shape.x,
                top: shape.y,
                width: shape.w,
                height: shape.h,
                borderRadius: shape.r ?? 0,
                transform: [{ rotate: `${shape.turn ?? 0}deg` }],
              },
              shape.look === "ring" || shape.look === "lightRing"
                ? styles.ring
                : styles.solid,
              shape.look === "light" && styles.light,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

function Chip({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text maxFontSizeMultiplier={chromeScale} style={styles.chipText}>
        {label}
      </Text>
    </Pressable>
  );
}

function DockButton({
  label,
  text = label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  text?: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        styles.dockButton,
        primary && styles.primary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        maxFontSizeMultiplier={chromeScale}
        style={[styles.dockText, primary && styles.primaryText]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

const column = { width: "100%", maxWidth: 720, alignSelf: "center" } as const;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: feedColors.night },
  announcement: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
  },
  header: {
    ...column,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    columnGap: 12,
    rowGap: 4,
  },
  wordmark: {
    color: feedColors.text,
    fontFamily: serif,
    fontSize: 26,
    fontWeight: "700",
  },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  nav: { flexDirection: "row", flexWrap: "wrap", columnGap: 2 },
  tools: { width: "100%", justifyContent: "space-between" },
  link: {
    color: feedColors.soft,
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  counter: { color: feedColors.soft, fontSize: 13, fontWeight: "600" },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: feedColors.line,
  },
  chipText: { color: feedColors.text, fontSize: 13, fontWeight: "600" },
  status: { ...column, paddingHorizontal: 16, paddingTop: 8 },
  viewport: { flex: 1, minHeight: 120 },
  page: { ...column, paddingHorizontal: 12, paddingVertical: 8 },
  card: {
    flex: 1,
    backgroundColor: feedColors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: feedColors.line,
  },
  art: {
    height: 112,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  artCompact: { height: 52 },
  canvasCompact: { transform: [{ scale: 0.5 }] },
  solid: { backgroundColor: feedColors.night },
  ring: { borderWidth: 3, borderColor: feedColors.night },
  light: { backgroundColor: feedColors.text },
  cardText: { padding: 20, gap: 10 },
  recap: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 12 },
  count: { color: feedColors.text, fontFamily: serif, fontSize: 22 },
  recapActions: { gap: 10, paddingTop: 8 },
  preview: { gap: 6, paddingVertical: 8 },
  explain: { gap: 6, paddingTop: 4 },
  eyebrow: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  meta: { color: feedColors.soft, fontSize: 13, lineHeight: 19 },
  title: {
    color: feedColors.text,
    fontFamily: serif,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
  },
  hook: { fontFamily: serif, fontSize: 19, lineHeight: 27 },
  body: { color: feedColors.text, fontSize: 17, lineHeight: 26 },
  takeaway: { borderStartWidth: 3, paddingStart: 12, gap: 4 },
  attribution: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    columnGap: 16,
    borderTopWidth: 1,
    borderTopColor: feedColors.line,
  },
  source: {
    color: feedColors.text,
    fontSize: 14,
    fontWeight: "700",
    paddingVertical: 13,
  },
  dock: { backgroundColor: colors.paper },
  messages: { ...column, paddingHorizontal: 12 },
  message: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingTop: 10,
  },
  messageAction: { flexDirection: "row", minWidth: 84 },
  notice: { flexShrink: 1, color: colors.ink, fontSize: 14, lineHeight: 20 },
  problem: {
    flexShrink: 1,
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  controls: { ...column, padding: 10, gap: 8 },
  controlsWide: { maxWidth: 960, flexDirection: "row" },
  controlRow: { flexGrow: 1, flexDirection: "row", gap: 8 },
  control: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  dockButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: colors.soft,
  },
  primary: { backgroundColor: colors.accent },
  dockText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  primaryText: { color: feedColors.night },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
});
