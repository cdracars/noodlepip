import { useReaderTheme, ReaderSurface } from "../ui/reader-surface";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { learnIdea } from "../domain/discovery";
import { normalizeSearch } from "../domain/catalog-search";
import { Button, IdeaCard, LibraryStatus, SaveButton } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import {
  ReaderControls,
  readerTextStyle,
  useReaderSize,
} from "../ui/reader-controls";
import { ShareIdeaButton } from "../ui/share-idea-button";
import {
  makePersonalId,
  libraryHasIdea,
  removePersonalIdea,
  samePersonalContent,
  savePersonalIdea,
  type PersonalIdea,
} from "../domain/personal-ideas";
import type { Library } from "../domain/library";
import { selectionState } from "../ui/selection-state";
import { PersonalDeckReader } from "../ui/personal-deck-reader";
import { PersonalDeckControls } from "../ui/personal-deck-controls";

export default function Personal() {
  const { id, collection } = useLocalSearchParams<{
    id?: string | string[];
    collection?: string | string[];
  }>();
  const { library } = useLibrary();
  const selectedId = Array.isArray(id) ? id[0] : id;
  const collectionId = Array.isArray(collection) ? collection[0] : collection;
  return (
    <ReaderSurface
      value={
        selectedId || collectionId ? library.preferences.readerSurface : null
      }
    >
      {collectionId ? (
        <PersonalDeckReader key={collectionId} collectionId={collectionId} />
      ) : (
        <PersonalContent />
      )}
    </ReaderSurface>
  );
}

function PersonalContent() {
  const { colors, ui } = useReaderTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { library, phase, store } = useLibrary();
  const router = useRouter();
  const reader = useReaderSize();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [writingTopic, setWritingTopic] = useState("all");
  const [viewOrder, setViewOrder] = useState<"original" | "title" | "edited">(
    "original",
  );
  const [deleting, setDeleting] = useState<PersonalIdea | null>(null);
  const [copying, setCopying] = useState<{
    source: PersonalIdea;
    id: string;
    at: number;
  } | null>(null);
  const action = useRef(false);
  const selectedId = Array.isArray(id) ? id[0] : id;
  const [listOpened, setListOpened] = useState(false);
  if (!listOpened && !selectedId && phase === "ready") setListOpened(true);
  const currentId = useRef(selectedId);
  const [observedId, setObservedId] = useState(selectedId);
  useEffect(() => {
    currentId.current = selectedId;
  }, [selectedId]);
  if (observedId !== selectedId) {
    setObservedId(selectedId);
    setDeleting(null);
    setCopying(null);
    setError(null);
  }
  const idea = library.personalIdeas.find((item) => item.id === selectedId);
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  const matches = library.personalIdeas.filter((item) => {
    if (writingTopic !== "all" && item.topic !== writingTopic) return false;
    const text = normalizeSearch(`${item.title} ${item.body} ${item.topic}`);
    return tokens.every((token) => text.includes(token));
  });
  if (viewOrder === "title")
    matches.sort(
      (a, b) =>
        normalizeSearch(a.title).localeCompare(
          normalizeSearch(b.title),
          "en",
        ) || a.id.localeCompare(b.id, "en"),
    );
  if (viewOrder === "edited")
    matches.sort(
      (a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id, "en"),
    );
  const writingTopics = [
    ...new Set(library.personalIdeas.map((item) => item.topic)),
  ].sort((a, b) => a.localeCompare(b, "en"));

  function requireCurrent(state: Library, expected: PersonalIdea) {
    const latest = state.personalIdeas.find((item) => item.id === expected.id);
    if (
      !latest ||
      latest.originId !== expected.originId ||
      latest.createdAt !== expected.createdAt ||
      latest.updatedAt !== expected.updatedAt ||
      !samePersonalContent(latest, expected)
    )
      throw new Error(
        "This writing changed or was replaced. Cancel this action, review the current idea, and try again.",
      );
  }

  async function deleteWriting() {
    if (!deleting || action.current) return;
    const expected = deleting;
    action.current = true;
    setBusy(true);
    setError(null);
    try {
      await store.update((state) => {
        requireCurrent(state, expected);
        return removePersonalIdea(state, expected.id);
      });
      setDeleting(null);
      if (currentId.current === expected.id) router.replace("/personal");
    } catch (cause) {
      setError(
        `Could not delete your idea. ${cause instanceof Error ? cause.message : "Your writing and confirmation are still here to retry."}`,
      );
    } finally {
      action.current = false;
      setBusy(false);
    }
  }

  async function duplicateWriting() {
    if (!idea || action.current) return;
    const base = makePersonalId();
    let freshId = base;
    let suffix = 1;
    while (
      libraryHasIdea(library, freshId) ||
      library.personalIdeas.some((item) => item.originId === freshId)
    )
      freshId = `${base}-${suffix++}`;
    const intent =
      copying?.source.id === idea.id
        ? copying
        : {
            source: { ...idea },
            id: freshId,
            at: Date.now(),
          };
    setCopying(intent);
    action.current = true;
    setBusy(true);
    setError(null);
    try {
      await store.update((state) => {
        const existing = state.personalIdeas.find(
          (item) => item.id === intent.id,
        );
        if (
          existing &&
          existing.originId === intent.id &&
          existing.createdAt === intent.at &&
          samePersonalContent(existing, intent.source)
        )
          return state;
        requireCurrent(state, intent.source);
        return savePersonalIdea(
          state,
          intent.source,
          intent.id,
          intent.at,
          null,
        );
      });
      setCopying(null);
      if (currentId.current === intent.source.id)
        router.replace({ pathname: "/personal", params: { id: intent.id } });
    } catch (cause) {
      setError(
        `Could not duplicate your idea. ${cause instanceof Error ? cause.message : "Nothing has been replaced. Please retry."}`,
      );
    } finally {
      action.current = false;
      setBusy(false);
    }
  }

  async function finish() {
    if (!idea) return;
    setBusy(true);
    setError(null);
    try {
      await store.update((state) => learnIdea(state, idea.id, Date.now()));
    } catch {
      setError("Could not record your progress. Your idea is still here.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        {/* An open idea stays on screen while the library reloads. */}
        {phase !== "ready" && !idea && (selectedId || !listOpened) ? (
          <LibraryStatus />
        ) : selectedId ? (
          idea ? (
            <>
              <Text style={ui.eyebrow}>{idea.topic} / Your own words</Text>
              <Text accessibilityRole="header" style={ui.title}>
                {idea.title}
              </Text>
              <LibraryStatus />
              <ReaderControls reader={reader} />
              <Text
                selectable
                style={[
                  ui.body,
                  readerTextStyle(reader.size, {
                    fontSize: 21,
                    lineHeight: 35,
                  }),
                ]}
              >
                {idea.body}
              </Text>
              <View style={[ui.card, { backgroundColor: colors.soft }]}>
                <Text style={ui.eyebrow}>Let it sink in</Text>
                <Text
                  style={[
                    ui.heading,
                    readerTextStyle(reader.size, {
                      fontSize: 23,
                      lineHeight: 29,
                    }),
                  ]}
                >
                  {idea.prompt}
                </Text>
              </View>
              <SaveButton idea={idea} />
              {idea.sourceAttachment && (
                <View style={ui.card}>
                  <Text style={ui.eyebrow}>Source</Text>
                  {idea.sourceAttachment.label && (
                    <Text selectable style={ui.body}>
                      {idea.sourceAttachment.label}
                    </Text>
                  )}
                  <Text selectable style={ui.body}>
                    {idea.sourceAttachment.url}
                  </Text>
                </View>
              )}
              <ShareIdeaButton key={idea.id} idea={idea} />
              <Button
                label={copying ? "Retry duplicate" : "Duplicate as new writing"}
                disabled={busy || phase !== "ready" || deleting !== null}
                onPress={() => {
                  void duplicateWriting();
                }}
              />
              {copying && (
                <Button
                  label="Cancel duplicate"
                  disabled={busy}
                  onPress={() => {
                    setCopying(null);
                    setError(null);
                  }}
                />
              )}
              {deleting ? (
                <View style={ui.card}>
                  <Text style={ui.body}>
                    Delete {deleting.title}? This removes this writing from all
                    collections, its review and reflection, and its learning
                    history. Other ideas stay unchanged. Keep a backup if you
                    want to recover it later.
                  </Text>
                  <Button
                    label="Confirm delete idea"
                    disabled={busy || phase !== "ready"}
                    onPress={() => {
                      void deleteWriting();
                    }}
                  />
                  <Button
                    label="Cancel deletion"
                    disabled={busy}
                    onPress={() => {
                      setDeleting(null);
                      setError(null);
                    }}
                  />
                </View>
              ) : (
                <Button
                  label="Delete this idea"
                  disabled={busy || phase !== "ready" || copying !== null}
                  onPress={() => {
                    setDeleting({ ...idea });
                    setError(null);
                  }}
                />
              )}
              <Button
                label={
                  library.readIds.includes(idea.id) ? "Read ✓" : "Mark as read"
                }
                disabled={
                  busy || phase !== "ready" || library.readIds.includes(idea.id)
                }
                onPress={() => {
                  void finish();
                }}
              />
              {error && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  {error}
                </Text>
              )}
              {library.readIds.includes(idea.id) && (
                <Link href="/review" style={ui.body}>
                  Practice recalling your read ideas →
                </Link>
              )}
              {!!library.reviews.find((item) => item.ideaId === idea.id)
                ?.reflection && (
                <View style={ui.card}>
                  <Text style={ui.eyebrow}>Your last reflection</Text>
                  <Text style={ui.body}>
                    {
                      library.reviews.find((item) => item.ideaId === idea.id)
                        ?.reflection
                    }
                  </Text>
                </View>
              )}
              <Link
                href={{ pathname: "/write", params: { id: idea.id } }}
                style={ui.body}
              >
                Edit this idea →
              </Link>
              <Text style={ui.muted}>
                Your writing stays on this device. It is not published or
                automatically licensed under MIT.
              </Text>
              <Link href="/personal" style={ui.body}>
                All your ideas →
              </Link>
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={ui.heading}>
                That personal idea is not in this library.
              </Text>
              <Text style={ui.body}>It may belong to a different backup.</Text>
              <Link href="/personal" style={ui.body}>
                See your ideas →
              </Link>
            </>
          )
        ) : (
          <>
            <LibraryStatus />
            <Text style={ui.eyebrow}>Good thoughts deserve a pocket</Text>
            <Text accessibilityRole="header" style={ui.title}>
              Your own ideas
            </Text>
            <Text style={ui.body}>
              Keep something you noticed, learned, or want to try. Add a
              question to revisit it later.
            </Text>
            <Link href="/write" style={ui.body}>
              Write an idea +
            </Link>
            <Button
              label="Paste plain text"
              onPress={() =>
                router.push({ pathname: "/write", params: { import: "text" } })
              }
            />
            <Text style={ui.muted}>
              Private to this device. Your writing is not published or
              automatically licensed under MIT. Include it in a backup to keep a
              copy elsewhere.
            </Text>
            <PersonalDeckControls />
            {library.collections
              .filter((collection) =>
                collection.ideaIds.some((id) =>
                  library.personalIdeas.some((idea) => idea.id === id),
                ),
              )
              .map((collection) => (
                <Link
                  key={collection.id}
                  href={{
                    pathname: "/personal",
                    params: { collection: collection.id },
                  }}
                  style={ui.body}
                >
                  Read private collection: {collection.name}
                </Link>
              ))}
            {library.personalIdeas.length > 0 && (
              <>
                <TextInput
                  accessibilityLabel="Search your ideas"
                  placeholder="Title, text or topic"
                  placeholderTextColor={colors.muted}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  style={ui.input}
                />
                <Text accessibilityLiveRegion="polite" style={ui.muted}>
                  {matches.length} of {library.personalIdeas.length} private
                  ideas
                </Text>
                {query.length > 0 && (
                  <Button label="Clear search" onPress={() => setQuery("")} />
                )}
                <Text style={ui.eyebrow}>Writing view order</Text>
                <View style={ui.row}>
                  {(
                    [
                      ["original", "Original writing order"],
                      ["title", "Sort writing by title"],
                      ["edited", "Sort writing by last edit"],
                    ] as const
                  ).map(([value, label]) => (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      {...selectionState(viewOrder === value)}
                      onPress={() => setViewOrder(value)}
                      style={[ui.chip, viewOrder === value && ui.chipActive]}
                    >
                      <Text
                        style={[
                          ui.chipText,
                          viewOrder === value && { color: colors.paper },
                        ]}
                      >
                        {value === "original"
                          ? "Original order"
                          : value === "title"
                            ? "Title"
                            : "Last edited"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={ui.eyebrow}>Your writing topics</Text>
                <View style={ui.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="All writing topics"
                    {...selectionState(writingTopic === "all")}
                    onPress={() => setWritingTopic("all")}
                    style={[ui.chip, writingTopic === "all" && ui.chipActive]}
                  >
                    <Text
                      style={[
                        ui.chipText,
                        writingTopic === "all" && { color: colors.paper },
                      ]}
                    >
                      All topics
                    </Text>
                  </Pressable>
                  {writingTopics.map((topic) => {
                    const count = library.personalIdeas.filter(
                      (item) => item.topic === topic,
                    ).length;
                    return (
                      <Pressable
                        key={topic}
                        accessibilityRole="button"
                        accessibilityLabel={`Writing topic: ${topic} (${count})`}
                        {...selectionState(writingTopic === topic)}
                        onPress={() => setWritingTopic(topic)}
                        style={[
                          ui.chip,
                          writingTopic === topic && ui.chipActive,
                        ]}
                      >
                        <Text
                          style={[
                            ui.chipText,
                            writingTopic === topic && { color: colors.paper },
                          ]}
                        >
                          {topic} · {count}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {(query.length > 0 || writingTopic !== "all") && (
                  <Button
                    label="Clear writing filters"
                    onPress={() => {
                      setQuery("");
                      setWritingTopic("all");
                    }}
                  />
                )}
              </>
            )}
            {library.personalIdeas.length === 0 ? (
              <View style={ui.card}>
                <Text style={ui.heading}>Start with one useful thought.</Text>
                <Text style={ui.body}>
                  What would you like your future self to remember?
                </Text>
              </View>
            ) : matches.length === 0 ? (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  No matching ideas
                </Text>
                <Text style={ui.body}>
                  Try a different title, phrase or topic, or clear your search
                  to see all your writing.
                </Text>
              </View>
            ) : (
              <View testID="personal-ideas" style={{ gap: 16 }}>
                {matches.map((item) => (
                  <IdeaCard key={item.id} idea={item} />
                ))}
              </View>
            )}
            <Link href="/" style={ui.body}>
              Explore Noodlepip originals →
            </Link>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
