import { Link } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Library } from "../domain/library";
import {
  samePersonalContent,
  type PersonalIdea,
} from "../domain/personal-ideas";
import { Button, LibraryStatus } from "./components";
import { useLibrary } from "./library-context";
import {
  ReaderControls,
  readerTextStyle,
  useReaderSize,
} from "./reader-controls";
import { useReaderTheme } from "./reader-surface";
import { ShareIdeaButton } from "./share-idea-button";

interface PrivateDeckSnapshot {
  baselineRevision: number;
  available: boolean;
  name: string;
  memberIds: string[];
  cards: PersonalIdea[];
}

function captureSession(
  library: Library,
  collectionId: string,
  baselineRevision: number,
): PrivateDeckSnapshot {
  const collection = library.collections.find(
    (item) => item.id === collectionId,
  );
  const cards = (collection?.ideaIds ?? []).flatMap((id) => {
    const idea = library.personalIdeas.find((item) => item.id === id);
    return idea
      ? [
          {
            ...idea,
            sourceAttachment: idea.sourceAttachment
              ? { ...idea.sourceAttachment }
              : null,
          },
        ]
      : [];
  });
  return {
    baselineRevision,
    available: !!collection,
    name: collection?.name ?? "Unavailable collection",
    memberIds: [...(collection?.ideaIds ?? [])],
    cards,
  };
}

function sessionMatches(
  session: PrivateDeckSnapshot,
  library: Library,
  collectionId: string,
): boolean {
  const collection = library.collections.find(
    (item) => item.id === collectionId,
  );
  if (!collection) return !session.available;
  if (
    collection.name !== session.name ||
    collection.ideaIds.length !== session.memberIds.length ||
    collection.ideaIds.some((id, index) => id !== session.memberIds[index])
  )
    return false;
  const personalIds = collection.ideaIds.filter((id) =>
    library.personalIdeas.some((idea) => idea.id === id),
  );
  if (
    personalIds.length !== session.cards.length ||
    personalIds.some((id, index) => id !== session.cards[index].id)
  )
    return false;
  return session.cards.every((expected) => {
    const latest = library.personalIdeas.find(
      (idea) => idea.id === expected.id,
    );
    return (
      latest &&
      latest.originId === expected.originId &&
      latest.createdAt === expected.createdAt &&
      latest.updatedAt === expected.updatedAt &&
      samePersonalContent(latest, expected)
    );
  });
}

const changedMessage =
  "This private collection changed. Reopen it to review the latest writing.";

export function PersonalDeckReader({ collectionId }: { collectionId: string }) {
  const { library, phase, baselineRevision, store } = useLibrary();
  const { ui, colors } = useReaderTheme();
  const reader = useReaderSize();
  const [session, setSession] = useState<PrivateDeckSnapshot | null>(null);
  const [index, setIndex] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const checking = useRef(false);
  if (!session && phase === "ready")
    setSession(captureSession(library, collectionId, baselineRevision));
  else if (
    session &&
    !stale &&
    phase === "ready" &&
    (session.baselineRevision !== baselineRevision ||
      !sessionMatches(session, library, collectionId))
  ) {
    setStale(true);
    setError(changedMessage);
  }

  // This is a read-then-check against the real Store, not cross-window CAS.
  // Keep the frozen reader and any open share preview mounted during the read.
  async function ensureCurrent(): Promise<boolean> {
    if (!session || stale || checking.current) return false;
    checking.current = true;
    setBusy(true);
    try {
      await store.reload();
      const latest = store.getSnapshot();
      if (latest.phase !== "ready") {
        setError(
          "Could not reload this collection. Your reading place and preview are still here. Try reopening it after stored data is available.",
        );
        return false;
      }
      if (
        latest.baselineRevision !== session.baselineRevision ||
        !sessionMatches(session, latest.library, collectionId)
      ) {
        setStale(true);
        setError(changedMessage);
        return false;
      }
      return true;
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }

  async function reopen() {
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    try {
      await store.reload();
      const latest = store.getSnapshot();
      if (latest.phase !== "ready") {
        setError(
          "Could not reload this collection. Your reading place and preview are still here. Try reopening it after stored data is available.",
        );
        return;
      }
      setSession(
        captureSession(latest.library, collectionId, latest.baselineRevision),
      );
      setIndex(0);
      setEpoch((value) => value + 1);
      setStale(false);
      setError("");
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }

  async function move(delta: number) {
    if (await ensureCurrent())
      setIndex((value) =>
        Math.max(0, Math.min(session!.cards.length - 1, value + delta)),
      );
  }

  if (!session) return <LibraryStatus />;
  const idea = session.cards[index];
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        <Text style={ui.eyebrow}>{session.name} / Private collection</Text>
        <LibraryStatus />
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={[ui.body, { color: colors.danger }]}
          >
            {error}
          </Text>
        )}
        {(stale || !!error) && (
          <Button
            label="Reopen private collection"
            disabled={busy}
            onPress={() => void reopen()}
          />
        )}
        {idea ? (
          <>
            <Text accessibilityRole="header" style={ui.title}>
              {idea.title}
            </Text>
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              Private idea {index + 1} of {session.cards.length}
            </Text>
            <ReaderControls reader={reader} />
            <Text
              selectable
              style={[
                ui.body,
                readerTextStyle(reader.size, { fontSize: 21, lineHeight: 35 }),
              ]}
            >
              {idea.body}
            </Text>
            <View style={ui.card}>
              <Text style={ui.eyebrow}>Let it sink in</Text>
              <Text style={ui.heading}>{idea.prompt}</Text>
            </View>
            <ShareIdeaButton
              key={`${epoch}:${idea.id}`}
              idea={idea}
              beforeAction={ensureCurrent}
            />
            <View style={ui.row}>
              <Button
                label="Previous private idea"
                disabled={index === 0 || stale || busy || phase !== "ready"}
                onPress={() => void move(-1)}
              />
              <Button
                label="Next private idea"
                disabled={
                  index === session.cards.length - 1 ||
                  stale ||
                  busy ||
                  phase !== "ready"
                }
                onPress={() => void move(1)}
              />
            </View>
            <Text style={ui.muted}>
              Paging changes only this reading session. It does not mark ideas
              learned or change their recall schedules.
            </Text>
          </>
        ) : (
          <>
            <Text accessibilityRole="header" style={ui.heading}>
              No personal ideas in this collection.
            </Text>
            <Text style={ui.body}>
              Only your own writing participates in this private reader.
            </Text>
          </>
        )}
        <Link href="/personal" style={ui.body}>
          All your ideas →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
