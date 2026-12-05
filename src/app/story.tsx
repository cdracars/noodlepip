import { useReaderTheme, ReaderSurface } from "../ui/reader-surface";
import {
  Link,
  useLocalSearchParams,
  useRouter,
  type ExternalPathString,
} from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type Idea } from "../domain/catalog";
import { learnIdea, setStoryPosition } from "../domain/discovery";
import {
  saveStoryToPocket,
  rememberStoryReferences,
} from "../domain/source-progress";
import { type Story } from "../domain/stories";
import { Button, LibraryStatus, SaveButton } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { useStoryAudio } from "../ui/audio-queue-context";
import { colors, ui } from "../ui/theme";
import { StoryCheck } from "../ui/story-check";
import { ListenButton } from "../ui/listen-button";
import { FollowAlongText } from "../ui/follow-along-text";
import type { SpeechRange } from "../domain/speech-boundary";
import {
  ReaderControls,
  readerTextStyle,
  useReaderSize,
} from "../ui/reader-controls";
import { StoryContents } from "../ui/story-contents";
import {
  ReadingRulerControls,
  ReadingRulerViewport,
  useReadingRuler,
} from "../ui/reading-ruler";
import { StoryArt } from "../ui/story-art";
import { SnowDiagram } from "../ui/snow-diagram";
import { WebbDiagram } from "../ui/webb-diagram";
import { ShareIdeaButton } from "../ui/share-idea-button";
import { ReaderWakeControl } from "../ui/reader-wake-control";
import { CardInteraction } from "../ui/card-interaction";
import { videosForIdea } from "../domain/videos";
import { activityForIdea } from "../domain/activities";
import { usePacks } from "../ui/pack-context";
import { ContentFeedback } from "../ui/content-feedback";
import { shareableSourceUrl } from "../domain/idea-sharing";
import { useLayoutDirection } from "../ui/layout-direction";

const readingFace = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia, serif",
});
const kindLabels: Record<Story["kind"], string> = {
  book: "Book",
  article: "Article",
  original: "Noodlepip original",
};

function isWebAddress(url: string): url is ExternalPathString {
  return url.startsWith("https://");
}

function forwardLabel(label: string, direction: "ltr" | "rtl") {
  return direction === "rtl" ? `← ${label}` : `${label} →`;
}

export default function StoryReaderRoute() {
  const { library } = useLibrary();
  return (
    <ReaderSurface value={library.preferences.readerSurface}>
      <StoryRoute />
    </ReaderSurface>
  );
}

function StoryRoute() {
  const { ui, styles } = useReaderTheme(baseStyles);
  const direction = useLayoutDirection();
  const {
    id,
    idea,
    audio: audioParam,
  } = useLocalSearchParams<{
    id?: string | string[];
    idea?: string | string[];
    audio?: string | string[];
  }>();
  const router = useRouter();
  const handleReturn = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/explore");
    }
  }, [router]);
  const { phase } = useLibrary();
  const { catalog } = usePacks();
  // Once opened, the reader stays on screen through failed reads or reloads.
  const [opened, setOpened] = useState(false);
  if (!opened && phase !== "loading") setOpened(true);
  // The static export has no query string, so its first render must not use it.
  if (!opened && phase === "loading")
    return (
      <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
        <View style={ui.content}>
          <LibraryStatus />
        </View>
      </SafeAreaView>
    );
  const selectedId = Array.isArray(id) ? id[0] : id;
  const story = selectedId ? catalog?.findStory(selectedId) : undefined;
  const cards = story
    ? story.ideaIds.flatMap((ideaId) => {
        const idea = catalog?.findIdea(ideaId);
        return idea ? [idea] : [];
      })
    : [];
  if (!story || cards.length === 0)
    return (
      <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
        <ScrollView contentContainerStyle={ui.content}>
          <Text accessibilityRole="header" style={ui.heading}>
            {selectedId
              ? "That story is not in this version."
              : "Choose a story to read."}
          </Text>
          <LibraryStatus />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Return"
            onPress={handleReturn}
            style={[ui.chip, styles.navLink]}
          >
            <Text style={ui.chipText}>Return</Text>
          </Pressable>
          <Link href="/explore" dismissTo style={[ui.chip, styles.navLink]}>
            {forwardLabel("Explore stories", direction)}
          </Link>
          <Link href="/" dismissTo style={[ui.chip, styles.navLink]}>
            {direction === "rtl" ? "Back to feed →" : "← Back to feed"}
          </Link>
        </ScrollView>
      </SafeAreaView>
    );
  const requestedIdea = Array.isArray(idea) ? idea[0] : idea;
  const entryIdeaId = cards.some((card) => card.id === requestedIdea)
    ? requestedIdea
    : undefined;
  return (
    <Reader
      key={story.id}
      story={story}
      cards={cards}
      entryIdeaId={entryIdeaId}
      followAudio={
        (Array.isArray(audioParam) ? audioParam[0] : audioParam) === "1"
      }
    />
  );
}

function Reader({
  story,
  cards,
  entryIdeaId,
  followAudio,
}: {
  story: Story;
  cards: readonly Idea[];
  entryIdeaId?: string;
  followAudio: boolean;
}) {
  const { colors, ui, styles } = useReaderTheme(baseStyles);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const direction = useLayoutDirection();
  const router = useRouter();
  const handleReturn = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/explore");
    }
  }, [router]);
  const { library, phase, store } = useLibrary();
  const audio = useStoryAudio();
  const { catalog, host } = usePacks();
  const stories = catalog?.stories ?? [];
  const scroll = useRef<ScrollViewInstance>(null);
  const ruler = useReadingRuler();
  const prose = useRef<ComponentRef<typeof View>>(null);
  const measuredCardId = useRef("");
  const measurement = useRef(0);
  const [textPosition, setTextPosition] = useState<{
    cardId: string;
    percent: number;
    end: boolean;
  } | null>(null);
  const cardTop = useRef(0);
  const activeSpan = useRef<ComponentRef<typeof Text>>(null);
  const manualFollowUntil = useRef(0);
  const followEpoch = useRef(0);
  const [reduceFollowMotion, setReduceFollowMotion] = useState(true);
  useEffect(() => {
    let active = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (reduced) => {
        changed = true;
        if (active) setReduceFollowMotion(reduced);
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (active && !changed) setReduceFollowMotion(reduced);
      })
      .catch(() => {
        /* Unknown preference keeps instant movement. */
      });
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  function suspendTextFollowing() {
    manualFollowUntil.current = Date.now() + 5000;
    followEpoch.current++;
  }
  const moving = useRef(false);
  // Null follows the saved place; a value is the card chosen on this screen.
  const [chosenId, setChosenId] = useState<string | null>(entryIdeaId ?? null);
  const [blockedId, setBlockedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [learnError, setLearnError] = useState<string | null>(null);
  const [storySaveError, setStorySaveError] = useState(false);
  const [practice, setPractice] = useState(false);
  const [practiceClose, setPracticeClose] = useState(0);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [spoken, setSpoken] = useState<{
    ideaId: string;
    range: SpeechRange | null;
  } | null>(null);
  const [contentsQuery, setContentsQuery] = useState("");
  const handledEntry = useRef<string | undefined>(undefined);
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const reader = useReaderSize();
  const [contents, setContents] = useState(false);
  const contentsOpener = useRef<ComponentRef<typeof Pressable>>(null);
  const contentsShown = useRef(false);
  // What a contents jump reached, or null when the sheet was just closed.
  const arrival = useRef<string | null>(null);

  const savedId = library.discovery.storyPositions[story.id];
  const resumeId = cards.some((card) => card.id === savedId)
    ? savedId
    : cards[0].id;
  const liveAudioId =
    audio.session?.storyId === story.id
      ? audio.session.queue.ids[audio.session.queue.index]
      : undefined;
  const found = cards.findIndex(
    (card) =>
      card.id ===
      (followAudio && liveAudioId ? liveAudioId : (chosenId ?? resumeId)),
  );
  const index = Math.max(0, found);
  const card = cards[index];
  const checking = checkingId === card.id;
  const measureTextPosition = useCallback(() => {
    if (checking) return;
    const ticket = ++measurement.current;
    const cardId = card.id;
    scroll.current?.measureInWindow((_x, viewportY, _width, viewportHeight) => {
      prose.current?.measureInWindow(
        (_proseX, proseY, _proseWidth, proseHeight) => {
          if (
            ticket !== measurement.current ||
            measuredCardId.current !== cardId ||
            ![viewportY, viewportHeight, proseY, proseHeight].every(
              Number.isFinite,
            ) ||
            viewportHeight <= 0 ||
            proseHeight <= 0
          )
            return;
          const viewportBottom = viewportY + viewportHeight;
          const end =
            proseY < viewportBottom &&
            proseY + proseHeight <= viewportBottom + 2;
          const percent = end
            ? 100
            : Math.max(
                0,
                Math.min(
                  99,
                  Math.floor(((viewportBottom - proseY) / proseHeight) * 100),
                ),
              );
          setTextPosition((previous) =>
            previous?.cardId === cardId &&
            previous.percent === percent &&
            previous.end === end
              ? previous
              : { cardId, percent, end },
          );
        },
      );
    });
  }, [card.id, checking]);
  useEffect(() => {
    measuredCardId.current = card.id;
    measureTextPosition();
  }, [card.id, measureTextPosition]);
  const activeRange =
    spoken?.ideaId === card.id && library.preferences.followAlongHighlight
      ? spoken.range
      : null;
  useEffect(() => {
    // Each highlight change, stop, card change or unmount invalidates older
    // measurements, so a late callback can never scroll for a retired word.
    let cancelled = false;
    const epoch = followEpoch.current;
    const stale = () =>
      cancelled ||
      epoch !== followEpoch.current ||
      Date.now() < manualFollowUntil.current;
    const span = activeSpan.current;
    if (
      stale() ||
      !activeRange ||
      !span ||
      typeof span.measureInWindow !== "function"
    )
      return;
    if (Platform.OS === "web" && typeof HTMLElement !== "undefined") {
      const viewport = scroll.current?.getNativeScrollRef();
      const content = scroll.current?.getInnerViewRef();
      if (
        span instanceof HTMLElement &&
        viewport instanceof HTMLElement &&
        content instanceof HTMLElement
      ) {
        // RN Web measureInWindow schedules callbacks on separate turns. During
        // smooth scrolling those positions can come from different frames and
        // overshoot the word. Read all three rectangles in this one turn.
        const wordBox = span.getBoundingClientRect();
        const viewportBox = viewport.getBoundingClientRect();
        const contentBox = content.getBoundingClientRect();
        if (
          !stale() &&
          [
            wordBox.top,
            wordBox.height,
            viewportBox.top,
            viewportBox.height,
            contentBox.top,
          ].every(Number.isFinite) &&
          wordBox.height > 0 &&
          viewportBox.height > 0 &&
          (wordBox.top < viewportBox.top || wordBox.bottom > viewportBox.bottom)
        ) {
          scroll.current?.scrollTo({
            y: Math.max(0, wordBox.top - contentBox.top - 16),
            animated: !reduceFollowMotion,
          });
        }
        return;
      }
    }
    span.measureInWindow((_x, spanY, _width, spanHeight) => {
      if (stale()) return;
      scroll.current?.measureInWindow((_vx, viewportY, _vw, viewportHeight) => {
        if (stale()) return;
        if (
          ![spanY, spanHeight, viewportY, viewportHeight].every(
            Number.isFinite,
          ) ||
          spanHeight <= 0 ||
          viewportHeight <= 0
        )
          return;
        const outside =
          spanY < viewportY || spanY + spanHeight > viewportY + viewportHeight;
        if (!outside) return;
        // Measure the content origin instead of using throttled scroll events:
        // a reader may have moved again before the event offset is delivered.
        const content = scroll.current?.getInnerViewRef();
        content?.measureInWindow((_cx, contentY) => {
          if (stale() || !Number.isFinite(contentY)) return;
          scroll.current?.scrollTo({
            y: Math.max(0, spanY - contentY - 16),
            animated: !reduceFollowMotion,
          });
        });
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeRange, reduceFollowMotion]);
  const currentTextPosition =
    textPosition?.cardId === card.id ? textPosition : null;
  const followedAudioId =
    audio.session?.storyId === story.id &&
    ["playing", "paused", "completed"].includes(audio.session.phase)
      ? audio.session.queue.ids[audio.session.queue.index]
      : undefined;
  const [lastFollowedAudioId, setLastFollowedAudioId] =
    useState(followedAudioId);
  if (followedAudioId !== lastFollowedAudioId) {
    setLastFollowedAudioId(followedAudioId);
    if (followedAudioId) {
      setChosenId(null);
      setBlockedId(null);
    }
  }
  const companion = videosForIdea(card.id).find(
    (item) => item.kind === "original",
  );
  const activity = activityForIdea(card.id);
  if (checkingId !== null && checkingId !== card.id) setCheckingId(null);
  const placeUnsaved = chosenId !== null && chosenId !== resumeId;
  const learned = library.readIds.includes(card.id);
  const pocket = library.collections.find((item) => item.id === "pocket");
  const wholeStorySaved = cards.every((item) =>
    pocket?.ideaIds.includes(item.id),
  );
  const learnedCount = cards.filter((item) =>
    library.readIds.includes(item.id),
  ).length;
  const minutes = Math.max(
    1,
    Math.ceil(
      cards.reduce(
        (sum, item) => sum + item.body.trim().split(/\s+/).length,
        0,
      ) / 200,
    ),
  );
  const check = catalog?.checkForIdea(card.id);
  const citationLabel =
    check?.sourceLabel ??
    (story.kind === "original" && !story.id.startsWith("pack:")
      ? "Original essay by Noodlepip Editorial"
      : `${story.title} by ${story.author}`);
  const rawCitationUrl = check?.sourceUrl ?? story.sourceUrl;
  const validCitationUrl = rawCitationUrl
    ? shareableSourceUrl(rawCitationUrl)
    : null;

  const related = (() => {
    const sameTopic = stories.filter(
      (item) => item.id !== story.id && item.topic === story.topic,
    );
    const sameKind = stories.filter(
      (item) =>
        item.id !== story.id &&
        item.topic !== story.topic &&
        item.kind === story.kind,
    );
    return [...sameTopic, ...sameKind].slice(0, 3);
  })();

  function relatedReason(item: Story, current: Story): string {
    if (item.topic === current.topic && item.kind === current.kind) {
      return `Shares topic (${current.topic}) and ${kindLabels[current.kind].toLowerCase()} format`;
    }
    if (item.topic === current.topic) {
      return `Shares topic: ${current.topic}`;
    }
    return `Shares format: ${kindLabels[item.kind]}`;
  }

  const show = useCallback(
    (targetId: string) => {
      setChosenId(targetId);
      setBlockedId(null);
      scroll.current?.scrollTo({ y: cardTop.current, animated: false });
      const position = cards.findIndex((item) => item.id === targetId);
      const announcement =
        position >= 0
          ? `Card ${position + 1} of ${cards.length}: ${cards[position].title}`
          : "";
      if (contentsShown.current) {
        // Focus and announcements wait until the sheet has gone.
        contentsShown.current = false;
        arrival.current = announcement;
        setContents(false);
        return;
      }
      if (Platform.OS === "web") setTimeout(() => heading.current?.focus(), 0);
      if (Platform.OS === "ios" && announcement)
        AccessibilityInfo.announceForAccessibility(announcement);
    },
    [cards],
  );
  function openContents() {
    contentsShown.current = true;
    arrival.current = null;
    setContents(true);
  }
  function closeContents() {
    contentsShown.current = false;
    setContents(false);
  }
  const contentsClosed = useCallback(() => {
    const target =
      arrival.current === null ? contentsOpener.current : heading.current;
    if (!target) return;
    if (Platform.OS === "web") {
      target.focus();
      return;
    }
    AccessibilityInfo.sendAccessibilityEvent(target, "focus");
    if (arrival.current)
      AccessibilityInfo.announceForAccessibilityWithOptions(arrival.current, {
        queue: true,
      });
  }, []);
  // Buttons stay enabled while saving so keyboard focus is not dropped.
  const exclusively = useCallback(async (action: () => Promise<void>) => {
    if (moving.current) return;
    moving.current = true;
    setBusy(true);
    try {
      await action();
    } finally {
      moving.current = false;
      setBusy(false);
    }
  }, []);
  const prepareMutation = useCallback(
    (state: typeof library, ideaId?: string) => {
      const current = host.getSnapshot();
      if (
        current.phase !== "ready" ||
        !current.catalog ||
        current.catalog !== catalog
      )
        throw new Error(
          "This content changed. Reopen the current story before saving.",
        );
      return rememberStoryReferences(
        state,
        story,
        current.catalog,
        current.installed?.packs.map((file) => ({
          packId: file.manifest.packId,
          version: file.manifest.version,
          digest: file.releaseDigest,
        })) ?? [],
        ideaId ? [ideaId] : story.ideaIds,
      );
    },
    [host, catalog, story],
  );
  const moveTo = useCallback(
    (targetId: string) => {
      if (audio.session?.storyId === story.id && targetId !== liveAudioId)
        audio.close();
      void exclusively(async () => {
        if (store.getSnapshot().phase !== "ready") await store.load();
        if (store.getSnapshot().phase !== "ready") {
          setBlockedId(targetId);
          return;
        }
        setBlockedId(null);
        try {
          await store.update(
            (state) =>
              setStoryPosition(
                prepareMutation(state, targetId),
                story.id,
                targetId,
                Date.now(),
                catalog ?? undefined,
              ),
            story.id.startsWith("pack:") ? host.prepare : undefined,
          );
          show(targetId);
        } catch {
          setBlockedId(targetId);
        }
      });
    },
    [
      exclusively,
      store,
      story.id,
      show,
      audio,
      liveAudioId,
      prepareMutation,
      catalog,
      host,
    ],
  );
  useEffect(() => {
    // A new explicit link may target this already-mounted story. Defer it while
    // practice is open so an unfinished answer is never replaced underneath it.
    if (followAudio && liveAudioId) {
      handledEntry.current = entryIdeaId;
      return;
    }
    if (practice || busy || handledEntry.current === entryIdeaId) return;
    handledEntry.current = entryIdeaId;
    if (entryIdeaId) moveTo(entryIdeaId);
  }, [entryIdeaId, practice, busy, moveTo, followAudio, liveAudioId]);
  function learn(ideaId: string) {
    void exclusively(async () => {
      setLearnError(null);
      try {
        await store.update(
          (state) =>
            learnIdea(
              prepareMutation(state, ideaId),
              ideaId,
              Date.now(),
              catalog ?? undefined,
            ),
          story.id.startsWith("pack:") ? host.prepare : undefined,
        );
      } catch {
        setLearnError(ideaId);
      }
    });
  }
  function saveStory() {
    void exclusively(async () => {
      setStorySaveError(false);
      try {
        await store.update(
          (state) =>
            saveStoryToPocket(
              prepareMutation(state),
              story,
              catalog ?? undefined,
            ),
          story.id.startsWith("pack:") ? host.prepare : undefined,
        );
      } catch {
        setStorySaveError(true);
      }
    });
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ReadingRulerViewport ruler={ruler}>
        <ScrollView
          ref={scroll}
          testID="story-reader-scroll"
          scrollEventThrottle={32}
          onScroll={measureTextPosition}
          onScrollBeginDrag={suspendTextFollowing}
          onTouchMove={suspendTextFollowing}
          {...(Platform.OS === "web"
            ? {
                onWheel: suspendTextFollowing,
                onPointerDown: (event: unknown) => {
                  if (!event || typeof event !== "object") return;
                  const target: unknown = Reflect.get(event, "target");
                  const currentTarget: unknown = Reflect.get(
                    event,
                    "currentTarget",
                  );
                  // Scrollbar tracks/thumbs target the scroller itself;
                  // nested controls retain their activation behavior.
                  if (target === currentTarget) suspendTextFollowing();
                },
                onKeyDownCapture: (event: unknown) => {
                  if (!event || typeof event !== "object") return;
                  const key: unknown = Reflect.get(event, "key");
                  const target: unknown = Reflect.get(event, "target");
                  if (typeof key !== "string") return;
                  if (
                    ![
                      "PageUp",
                      "PageDown",
                      "Home",
                      "End",
                      "ArrowUp",
                      "ArrowDown",
                      " ",
                    ].includes(key)
                  )
                    return;
                  // Space activates focused controls; it is scrolling intent only
                  // when the focused target is not an interactive control.
                  if (
                    key === " " &&
                    target instanceof Element &&
                    target.closest(
                      "button,a,input,textarea,select,[contenteditable=true]",
                    )
                  )
                    return;
                  suspendTextFollowing();
                },
              }
            : {})}
          onLayout={measureTextPosition}
          onContentSizeChange={measureTextPosition}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            ui.content,
            narrow && styles.narrowHorizontalPadding,
          ]}
        >
          <View style={ui.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Return"
              onPress={handleReturn}
              style={[ui.chip, styles.navLink]}
            >
              <Text style={ui.chipText}>Return</Text>
            </Pressable>
            <Link href="/" dismissTo style={[ui.chip, styles.navLink]}>
              {direction === "rtl" ? "Back to feed →" : "← Back to feed"}
            </Link>
            <Link href="/explore" dismissTo style={[ui.chip, styles.navLink]}>
              {forwardLabel("Explore stories", direction)}
            </Link>
          </View>
          <View style={styles.header}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.band, { backgroundColor: story.accent }]}
            />
            <Text style={ui.eyebrow}>
              {story.id.startsWith("pack:") && story.kind === "original"
                ? "Original series"
                : kindLabels[story.kind]}{" "}
              / {story.topic}
            </Text>
            <Text accessibilityRole="header" style={[ui.title, styles.serif]}>
              {story.title}
            </Text>
            <Text style={ui.body}>{story.subtitle}</Text>
            <Text style={ui.muted}>
              By {story.author} · {cards.length}{" "}
              {cards.length === 1 ? "card" : "cards"} · about {minutes}{" "}
              {minutes === 1 ? "minute" : "minutes"}
            </Text>
            <Text style={ui.body}>{story.summary}</Text>
            <Link
              href={{ pathname: "/source", params: { id: story.id } }}
              accessibilityLabel={`Source details: ${story.title}`}
              style={[ui.body, styles.sourceLink]}
            >
              {forwardLabel(
                "About this source · contents and progress",
                direction,
              )}
            </Link>
            <StoryArt topic={story.topic} accent={story.accent} compact />
            {isWebAddress(story.sourceUrl) && (
              <Link
                href={story.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                accessibilityLabel={`Open source for ${story.title} by ${story.author} (external website, needs internet)`}
                style={[ui.body, styles.sourceLink]}
              >
                Open source (external website, needs internet) ↗
              </Link>
            )}
            <Text selectable style={ui.muted}>
              {story.sourceUrl}
            </Text>
          </View>
          <LibraryStatus />
          <View
            onLayout={(event) => {
              cardTop.current = event.nativeEvent.layout.y;
            }}
            style={[styles.leaf, narrow && styles.narrowHorizontalPadding]}
          >
            <Text
              accessibilityLiveRegion="polite"
              accessibilityLabel={`Card ${index + 1} of ${cards.length}: ${card.title}`}
              style={ui.eyebrow}
            >
              Card {index + 1} of {cards.length}
            </Text>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              testID="story-learning-track"
              style={styles.track}
            >
              {cards.map((item) => (
                <View
                  key={item.id}
                  testID="story-learning-segment"
                  style={[
                    styles.segment,
                    library.readIds.includes(item.id) && {
                      backgroundColor: colors.ink,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={ui.muted}>
              {learnedCount} of {cards.length} cards learned. Reading position
              is shown above.
            </Text>
            <Text style={ui.muted}>
              {card.topic}
              {learned ? " · Learned" : ""}
            </Text>
            <Pressable
              ref={contentsOpener}
              accessibilityRole="button"
              accessibilityState={{ expanded: contents }}
              onPress={openContents}
              style={[ui.chip, styles.contents]}
            >
              <Text style={ui.chipText}>Story contents</Text>
            </Pressable>
            <ReaderControls reader={reader} />
            <ReaderWakeControl />
            <Text
              ref={heading}
              {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
              accessibilityRole="header"
              style={[ui.heading, styles.serif]}
            >
              {card.title}
            </Text>
            <CardInteraction
              key={`check-${card.id}`}
              idea={card}
              onChange={(value) => {
                if (value && audio.session?.storyId === story.id) audio.close();
                setCheckingId(value ? card.id : null);
              }}
            >
              <View
                key={`prose-${card.id}`}
                ref={prose}
                collapsable={false}
                onLayout={measureTextPosition}
                testID="story-card-prose"
              >
                <FollowAlongText
                  text={card.body}
                  range={spoken?.ideaId === card.id ? spoken.range : null}
                  enabled={library.preferences.followAlongHighlight}
                  activeRef={activeSpan}
                  style={[styles.reading, readerTextStyle(reader.size)]}
                />
              </View>
            </CardInteraction>
            {!checking && card.id === "discovery-snow-grand-experiment" && (
              <SnowDiagram />
            )}
            {!checking && card.id === "discovery-nasa-webb-redshift" && (
              <WebbDiagram />
            )}
            {!checking && !story.id.startsWith("pack:") && (
              <Button
                label="Listen to story"
                disabled={
                  phase !== "ready" ||
                  (audio.session?.storyId === story.id &&
                    ["preparing", "playing", "paused"].includes(
                      audio.session.phase,
                    ))
                }
                onPress={() => audio.startStory(story.id, card.id)}
              />
            )}
            {!checking && (
              <ListenButton
                key={`listen-${card.id}`}
                text={`${card.title}. ${card.body}`}
                onProgress={(range) => {
                  const prefixLength = card.title.length + 2;
                  const bodyRange =
                    range &&
                    range.start >= prefixLength &&
                    range.end <= prefixLength + card.body.length
                      ? {
                          start: range.start - prefixLength,
                          end: range.end - prefixLength,
                        }
                      : null;
                  setSpoken({ ideaId: card.id, range: bodyRange });
                }}
              />
            )}
            <View style={ui.row}>
              {companion && (
                <Link
                  href={{ pathname: "/watch", params: { id: companion.id } }}
                  style={[ui.body, styles.sourceLink]}
                >
                  Watch this idea
                </Link>
              )}
              {activity && (
                <Link
                  href={{ pathname: "/activity", params: { id: activity.id } }}
                  style={[ui.body, styles.sourceLink]}
                >
                  Try this idea
                </Link>
              )}
              {!story.id.startsWith("pack:") &&
                catalog?.checks.some((check) =>
                  story.ideaIds.includes(check.ideaId),
                ) && (
                  <Link
                    href={{ pathname: "/practice", params: { id: story.id } }}
                    style={[ui.body, styles.sourceLink]}
                  >
                    Practice with checks
                  </Link>
                )}
            </View>
            <ContentFeedback idea={card} />
            {story.id.startsWith("pack:") && (
              <Text style={ui.muted}>
                Listen reads this card. Whole-story audio and practice checks
                are not available for installed packs yet.
              </Text>
            )}
            <View style={styles.citationBox}>
              <Text style={ui.eyebrow}>Card source</Text>
              <Text selectable style={ui.body}>
                {citationLabel}
              </Text>
              {validCitationUrl ? (
                <Link
                  href={validCitationUrl as ExternalPathString}
                  target="_blank"
                  rel="noopener noreferrer"
                  accessibilityLabel={`Open card source for ${card.title} (external website, needs internet)`}
                  style={[ui.body, styles.sourceLink]}
                >
                  Open card source (external website, needs internet) ↗
                </Link>
              ) : rawCitationUrl ? (
                <Text style={ui.muted}>
                  Source link unavailable: {rawCitationUrl}
                </Text>
              ) : (
                <Text style={ui.muted}>Source link unavailable.</Text>
              )}
            </View>
            <View style={styles.question}>
              <Text style={ui.eyebrow}>Optional question</Text>
              <Text
                style={[
                  ui.body,
                  readerTextStyle(reader.size, {
                    fontSize: 17,
                    lineHeight: 27,
                  }),
                ]}
              >
                {card.prompt}
              </Text>
              <Text style={ui.muted}>
                Answer in your own head if you like. Nothing is graded or saved.
              </Text>
            </View>
            <SaveButton key={card.id} idea={card} />
            {!story.id.startsWith("pack:") && (
              <ShareIdeaButton key={`share-${card.id}`} idea={card} />
            )}
            {story.id.startsWith("pack:") && (
              <Text style={ui.muted}>
                Sharing installed pack content is not available here yet.
              </Text>
            )}
            <Button
              label={learned ? "Learned ✓" : "Mark learned"}
              disabled={learned || phase !== "ready"}
              onPress={() => learn(card.id)}
            />
            {learnError === card.id && !learned && (
              <Text accessibilityRole="alert" style={styles.danger}>
                Could not mark this card learned. It is still unmarked. Please
                try again.
              </Text>
            )}
            {learned && (
              <Link href="/review" style={[ui.body, styles.sourceLink]}>
                {forwardLabel("Go to recall practice", direction)}
              </Link>
            )}
          </View>
          {phase === "error" && (
            <View style={ui.error}>
              <Text style={ui.body}>
                Reload the library before retrying this save. Your current card
                stays here.
              </Text>
              <Button
                label="Reload library"
                onPress={() => {
                  void store.load().then(() => {
                    if (store.getSnapshot().phase === "ready") {
                      setLearnError(null);
                      setStorySaveError(false);
                    }
                  });
                }}
              />
            </View>
          )}
          {blockedId !== null && !contents && (
            <View style={ui.error}>
              <Text accessibilityRole="alert" style={ui.body}>
                Could not save your place. You are still on card {index + 1}.
              </Text>
              <Button
                label="Retry saving place"
                onPress={() => moveTo(blockedId)}
              />
              <Button
                label="Read on without saving"
                onPress={() => show(blockedId)}
              />
            </View>
          )}
          {placeUnsaved && blockedId === null && (
            <View style={ui.error}>
              <Text accessibilityLiveRegion="polite" style={ui.body}>
                Your place on this card is not saved.
              </Text>
              <Button
                label="Save my place"
                disabled={phase !== "ready"}
                onPress={() => moveTo(card.id)}
              />
            </View>
          )}
          <View style={ui.row}>
            <View style={styles.control}>
              <Button
                label="Previous card"
                disabled={index === 0}
                onPress={() => moveTo(cards[index - 1].id)}
              />
            </View>
            <View style={styles.control}>
              <Button
                label="Next card"
                disabled={index === cards.length - 1}
                onPress={() => moveTo(cards[index + 1].id)}
              />
            </View>
          </View>
          {busy && (
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              Saving…
            </Text>
          )}
          <Button
            label={
              wholeStorySaved
                ? `Whole story is in ${pocket?.name ?? "your pocket"} ✓`
                : `Save whole story to ${pocket?.name ?? "your pocket"}`
            }
            disabled={wholeStorySaved || phase !== "ready"}
            onPress={saveStory}
          />
          {storySaveError && !wholeStorySaved && (
            <Text accessibilityRole="alert" style={styles.danger}>
              Could not save the whole story. Please try again.
            </Text>
          )}
          {index === cards.length - 1 && (
            <View style={[ui.card, { backgroundColor: colors.soft }]}>
              <Text accessibilityRole="header" style={ui.heading}>
                You reached the last card.
              </Text>
              <Text style={ui.body}>
                {learnedCount} of {cards.length}{" "}
                {cards.length === 1 ? "card" : "cards"} marked learned.
              </Text>
              <Button
                label="Practice this story"
                onPress={() => {
                  if (audio.session?.storyId === story.id) audio.close();
                  setPractice(true);
                }}
              />
              {related.map((item) => (
                <View key={item.id} style={styles.relatedItem}>
                  <Link
                    href={{ pathname: "/story", params: { id: item.id } }}
                    replace
                    style={[ui.body, styles.sourceLink]}
                  >
                    {forwardLabel(`Related story: ${item.title}`, direction)}
                  </Link>
                  <Text style={ui.muted}>
                    Why recommended: {relatedReason(item, story)}
                  </Text>
                </View>
              ))}
              <Link
                href="/explore"
                dismissTo
                style={[ui.body, styles.sourceLink]}
              >
                {forwardLabel("Find another story", direction)}
              </Link>
            </View>
          )}
          <StoryContents
            open={contents}
            storyTitle={story.title}
            cards={cards}
            currentIndex={index}
            learnedIds={library.readIds}
            busy={busy}
            blocked={blockedId !== null}
            onJump={moveTo}
            onRetry={() => {
              if (blockedId !== null) moveTo(blockedId);
            }}
            onClose={closeContents}
            onClosed={contentsClosed}
            searchQuery={contentsQuery}
            onSearchQueryChange={setContentsQuery}
          />
          <Modal
            visible={practice}
            animationType={reduceFollowMotion ? "none" : "slide"}
            onRequestClose={() => setPracticeClose((request) => request + 1)}
          >
            <SafeAreaView style={ui.page}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={ui.content}
              >
                <StoryCheck
                  key={story.id}
                  ideas={cards}
                  closeRequest={practiceClose}
                  onClose={() => {
                    setPractice(false);
                    if (Platform.OS === "web")
                      setTimeout(() => heading.current?.focus(), 0);
                  }}
                />
              </ScrollView>
            </SafeAreaView>
          </Modal>
        </ScrollView>
      </ReadingRulerViewport>
      <ReadingRulerControls ruler={ruler} />
      {!checking && (
        <View style={styles.textPosition}>
          <Text testID="story-text-position" style={ui.muted}>
            {currentTextPosition
              ? currentTextPosition.end
                ? "Card text end reached"
                : `Card text: ${currentTextPosition.percent}% - More below`
              : "Measuring card text position"}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  textPosition: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  navLink: { ...StyleSheet.flatten(ui.chipText), alignSelf: "flex-start" },
  header: { gap: 12 },
  band: { height: 12, width: 96, borderRadius: 6 },
  serif: { fontFamily: readingFace },
  sourceLink: { paddingVertical: 10, textDecorationLine: "underline" },
  leaf: {
    padding: 18,
    gap: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: 12,
  },
  narrowHorizontalPadding: { paddingHorizontal: 12 },
  track: { flexDirection: "row", gap: 4 },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
  },
  contents: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.line,
  },
  reading: { fontFamily: readingFace, color: colors.ink },
  question: {
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  control: { flexGrow: 1, flexBasis: 175 },
  danger: { color: colors.danger, fontSize: 15, lineHeight: 22 },
  citationBox: {
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  relatedItem: {
    gap: 2,
  },
});
