import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { allIdeas, isPersonalIdea } from "../../domain/personal-ideas";
import { formatCount } from "../../domain/i18n-plural";
import { addCollection } from "../../domain/library";
import type { Library } from "../../domain/library";
import {
  createCollectionFromSelection,
  deleteCollection,
  moveCollection,
  moveSavedIdea,
  renameCollection,
  collectionDescriptionLimit,
  collectionPinLimit,
  orderedCollections,
  setCollectionDescription,
  toggleCollectionPin,
} from "../../domain/collections";
import {
  addIdeasToCollection,
  duplicateCollection,
  makeCollectionId,
  moveIdeasBetweenCollections,
  removeIdeasFromCollection,
  selectFilteredIdeas,
  selectionSummary,
  suggestDuplicateName,
  toggleIdeaSelection,
} from "../../domain/bulk-collections";
import { Button, IdeaCard, LibraryStatus } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { colors, ui } from "../../ui/theme";
import LearningStatus from "../../ui/learning-status";
import { Link, usePreventRemove } from "expo-router";
import { selectionState } from "../../ui/selection-state";
import { normalizeSearch } from "../../domain/catalog-search";
import {
  captureRemovalUndo,
  restoreRemovalUndo,
  RemovalUndoUnavailable,
  type RemovalUndo,
} from "../../domain/collection-undo";
import { stories, storyForIdea } from "../../domain/stories";
import { usePacks } from "../../ui/pack-context";

const savedIdeaForms = {
  one: "{count} saved idea",
  other: "{count} saved ideas",
};
const selectedIdeaForms = {
  one: "{count} selected idea",
  other: "{count} selected ideas",
};
const restoredIdeaForms = {
  one: "{count} idea",
  other: "{count} ideas",
};
export default function Pocket() {
  const { library, phase, store, baselineRevision } = useLibrary();
  const { catalog } = usePacks();
  const currentStories = catalog?.stories ?? stories;
  const currentStoryForIdea = (id: string) =>
    catalog ? catalog.storyForIdea(id) : storyForIdea(id);
  const [selected, setSelected] = useState("pocket");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [membershipsOpen, setMembershipsOpen] = useState<string[]>([]);
  const [selectionCollection, setSelectionCollection] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [viewOrder, setViewOrder] = useState<"manual" | "title">("manual");
  const [learningView, setLearningView] = useState<
    "all" | "learned" | "unlearned"
  >("all");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState<{
    id: string;
    name: string;
    baselineRevision: number;
    original: string;
    text: string;
  } | null>(null);
  const [leavingDescription, setLeavingDescription] = useState(false);
  const descriptionDirty =
    descriptionDraft !== null &&
    descriptionDraft.text !== descriptionDraft.original;
  function confirmDescriptionDiscard(proceed: () => void) {
    if (!descriptionDirty) {
      proceed();
    } else if (Platform.OS === "web") {
      if (window.confirm("Discard your unsaved collection description?"))
        proceed();
    } else {
      Alert.alert(
        "Discard unsaved description?",
        "Your saved collection description will stay as it was.",
        [
          { text: "Keep writing", style: "cancel" },
          { text: "Discard", style: "destructive", onPress: proceed },
        ],
      );
    }
  }
  usePreventRemove(
    (descriptionDirty || (!!descriptionDraft && busy)) && !leavingDescription,
    ({ repeat }) => {
      if (busy) return;
      confirmDescriptionDiscard(() => {
        setLeavingDescription(true);
        repeat();
      });
    },
  );
  useEffect(() => {
    if (!descriptionDirty || Platform.OS !== "web") return;
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [descriptionDirty]);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [duplicating, setDuplicating] = useState<{
    id: string;
    name: string;
    newId: string;
  } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [manageError, setManageError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [bulkTargetId, setBulkTargetId] = useState<string | null>(null);
  const [confirmBulkRemove, setConfirmBulkRemove] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkNotice, setBulkNotice] = useState("");
  const [undo, setUndo] = useState<RemovalUndo | null>(null);
  const [undoNotice, setUndoNotice] = useState("");
  const [undoError, setUndoError] = useState<string | null>(null);
  const [seenBaseline, setSeenBaseline] = useState(baselineRevision);

  if (seenBaseline !== baselineRevision) {
    setSeenBaseline(baselineRevision);
    setUndo(null);
    setUndoNotice("");
    setUndoError(null);
    setBulkMode(false);
    setBulkSelectedIds([]);
    setBulkTargetId(null);
    setConfirmBulkRemove(false);
    setBulkError(null);
    setBulkNotice("");
    setEditing(null);
    setDuplicating(null);
    setDeleting(null);
    setManageError(null);
    setNotice("");
    setSourceFilter("all");
    setMembershipsOpen([]);
    setSelectionCollection(null);
  }

  const collection =
    library.collections.find((item) => item.id === selected) ??
    library.collections[0];
  const readingStories = currentStories.flatMap((story) => {
    const position = story.ideaIds.indexOf(
      library.discovery.storyPositions[story.id],
    );
    return position < 0 ? [] : [{ story, position }];
  });
  const collectionPosition = library.collections.findIndex(
    (item) => item.id === collection.id,
  );
  const pocketName =
    library.collections.find((item) => item.id === "pocket")?.name ??
    "My pocket";
  const knownIdeas = new Map(
    allIdeas(library, catalog?.ideas).map((idea) => [idea.id, idea]),
  );
  const unavailableSaved = library.externalCards.filter(
    (row) => collection.ideaIds.includes(row.id) && !knownIdeas.has(row.id),
  );
  const savedIdeas = collection.ideaIds.flatMap((id) => {
    const idea = knownIdeas.get(id);
    return idea ? [idea] : [];
  });
  function sourceOf(idea: (typeof savedIdeas)[number]) {
    const story = currentStoryForIdea(idea.id);
    return story
      ? { id: story.id, title: story.title }
      : {
          id: isPersonalIdea(idea) ? "personal" : "standalone",
          title: isPersonalIdea(idea) ? "Your writing" : "Independent ideas",
        };
  }
  const sourceOptions = [
    ...new Map(
      savedIdeas.map((idea) => {
        const source = sourceOf(idea);
        return [source.id, source] as const;
      }),
    ).values(),
  ];
  const effectiveSource = sourceOptions.some((item) => item.id === sourceFilter)
    ? sourceFilter
    : "all";
  const needle = query.trim().toLocaleLowerCase();
  const learnedIds = new Set(library.readIds);
  const learnedSavedCount = new Set(
    savedIdeas.filter((idea) => learnedIds.has(idea.id)).map((idea) => idea.id),
  ).size;
  const nextUnlearnedSaved = savedIdeas.find(
    (idea) => !learnedIds.has(idea.id),
  );
  const nextSaved = nextUnlearnedSaved ?? savedIdeas[0];
  const nextSavedStory =
    nextSaved && !isPersonalIdea(nextSaved)
      ? currentStoryForIdea(nextSaved.id)
      : undefined;
  const matchingIdeas = savedIdeas.filter((idea) => {
    if (effectiveSource !== "all" && sourceOf(idea).id !== effectiveSource)
      return false;
    if (learningView === "learned" && !learnedIds.has(idea.id)) return false;
    if (learningView === "unlearned" && learnedIds.has(idea.id)) return false;
    const story = currentStoryForIdea(idea.id);
    return `${idea.title} ${idea.body} ${idea.topic} ${story?.title ?? ""} ${story?.author ?? ""}`
      .toLocaleLowerCase()
      .includes(needle);
  });
  if (viewOrder === "title")
    matchingIdeas.sort(
      (a, b) =>
        normalizeSearch(a.title).localeCompare(
          normalizeSearch(b.title),
          "en",
        ) || a.id.localeCompare(b.id, "en"),
    );
  const savedIdeaIds = savedIdeas.map((idea) => idea.id);
  const matchingIdeaIds = matchingIdeas.map((idea) => idea.id);
  const selection = selectionSummary(
    bulkSelectedIds,
    matchingIdeaIds,
    savedIdeaIds,
  );
  const selectedSet = new Set(selection.selectedIds);
  const outsideViewLabel =
    learningView === "all" && effectiveSource === "all" ? "search" : "filters";
  const otherCollections = library.collections.filter(
    (item) => item.id !== collection.id,
  );
  const effectiveTarget =
    otherCollections.find((item) => item.id === bulkTargetId) ?? null;

  function resetBulkState() {
    setBulkMode(false);
    setBulkSelectedIds([]);
    setBulkTargetId(null);
    setConfirmBulkRemove(false);
    setBulkError(null);
    setBulkNotice("");
    setSelectionCollection(null);
  }

  async function create() {
    setBusy(true);
    setError(null);
    setManageError(null);
    setBulkError(null);
    const id = makeCollectionId(library.collections.map((item) => item.id));
    try {
      await store.update((state) => addCollection(state, name, id));
      setName("");
      setSelected(id);
      setEditing(null);
      setDuplicating(null);
      setDeleting(null);
      setNotice("");
      resetBulkState();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not create that collection. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function manage(
    change: (state: Library) => Library,
    success: () => void,
    message: string,
  ) {
    setBusy(true);
    setError(null);
    setManageError(null);
    setBulkError(null);
    setNotice("");
    try {
      await store.update(change);
      success();
      setNotice(message);
    } catch (problem) {
      setManageError(
        problem instanceof Error
          ? problem.message
          : "Could not save that change. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function runBulk(
    change: (state: Library) => Library,
    success: () => void,
    message: string,
  ) {
    setBusy(true);
    setError(null);
    setManageError(null);
    setBulkError(null);
    setBulkNotice("");
    try {
      await store.update(change);
      success();
      setBulkNotice(message);
    } catch (problem) {
      setBulkError(
        problem instanceof Error
          ? problem.message
          : "Could not save that change. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  // The token is kept across collection-view changes; it names its own target.
  const undoCollection = undo
    ? (library.collections.find((item) => item.id === undo.collectionId) ??
      null)
    : null;
  function rememberRemoval(removal: RemovalUndo) {
    setUndo(removal);
    setUndoNotice("");
    setUndoError(null);
  }
  async function undoRemoval() {
    const pending = undo;
    const target = undoCollection;
    if (!pending || !target) return;
    setBusy(true);
    setUndoError(null);
    setUndoNotice("");
    const outcome: { restored: string[] } = { restored: [] };
    try {
      await store.update((state) => {
        const result = restoreRemovalUndo(
          state,
          pending,
          store.getSnapshot().baselineRevision,
        );
        outcome.restored = result.restoredIds;
        return result.library;
      });
      setUndo(null);
      setUndoNotice(
        outcome.restored.length === 0
          ? `Those ideas are already saved in ${target.name}.`
          : `Restored ${formatCount(outcome.restored.length, restoredIdeaForms)} to ${target.name}.`,
      );
    } catch (problem) {
      if (problem instanceof RemovalUndoUnavailable) setUndo(null);
      setUndoError(
        problem instanceof Error
          ? problem.message
          : "Could not undo that removal. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function select(id: string) {
    if (descriptionDirty && id !== selected) {
      confirmDescriptionDiscard(() => {
        setDescriptionDraft(null);
        selectCollection(id);
      });
      return;
    }
    selectCollection(id);
  }
  function selectCollection(id: string) {
    if (id !== selected) {
      resetBulkState();
      setSourceFilter("all");
      setMembershipsOpen([]);
    }
    setSelected(id);
    setEditing(null);
    setDuplicating(null);
    setDeleting(null);
    setManageError(null);
    setNotice("");
  }
  const unavailableError = manageError ?? bulkError;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, styles.content]}
      >
        <Text style={ui.eyebrow}>Good thoughts, kept close</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Your pocket.
        </Text>
        <Text style={ui.body}>
          A home for the ideas you want to come back to.
        </Text>
        <LibraryStatus />
        {unavailableError && phase !== "ready" && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {unavailableError}
          </Text>
        )}
        <View style={ui.row}>
          <Link href="/explore" style={[ui.chip, styles.navLink]}>
            Discover ideas →
          </Link>
          <Link href="/settings" style={[ui.chip, styles.navLink]}>
            Your learning and interests →
          </Link>
        </View>
        <LearningStatus />
        {descriptionDraft && (
          <View style={[ui.card, styles.management]}>
            <Text accessibilityRole="header" style={ui.heading}>
              Description draft for {descriptionDraft.name}
            </Text>
            {descriptionDraft.baselineRevision !== baselineRevision && (
              <Text style={ui.muted}>
                Your library was replaced or reloaded. Copy your draft before
                canceling editing and opening the current collection.
              </Text>
            )}
            <TextInput
              accessibilityLabel="Collection description"
              multiline
              value={descriptionDraft.text}
              editable={!busy}
              onChangeText={(text) =>
                setDescriptionDraft({ ...descriptionDraft, text })
              }
              style={ui.input}
            />
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              {descriptionDraft.text.length} / {collectionDescriptionLimit}{" "}
              characters. Kept in your local library and backups; excluded from
              public card and source sharing.
            </Text>
            {descriptionDraft.text.length > collectionDescriptionLimit && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                Shorten the description to {collectionDescriptionLimit}{" "}
                characters before saving. Your draft is kept in full.
              </Text>
            )}
            <Button
              label="Save collection description"
              disabled={
                busy ||
                phase !== "ready" ||
                descriptionDraft.text.length > collectionDescriptionLimit
              }
              onPress={() => {
                const draft = descriptionDraft;
                void manage(
                  (state) => {
                    if (
                      store.getSnapshot().baselineRevision !==
                      draft.baselineRevision
                    )
                      throw new Error(
                        "Your library changed since you opened this description. Your draft is kept; copy it before canceling editing and opening the current collection.",
                      );
                    if (
                      state.collections.find((item) => item.id === draft.id)
                        ?.description !== draft.original
                    )
                      throw new Error(
                        "This collection description changed. Your draft is kept; cancel editing to load the saved description.",
                      );
                    return setCollectionDescription(
                      state,
                      draft.id,
                      draft.text,
                    );
                  },
                  () => setDescriptionDraft(null),
                  "Collection description saved.",
                );
              }}
            />
            <Button
              label="Cancel collection description"
              disabled={busy}
              onPress={() =>
                confirmDescriptionDiscard(() => {
                  setDescriptionDraft(null);
                  setManageError(null);
                })
              }
            />
          </View>
        )}
        {phase === "ready" && (
          <>
            {readingStories.length > 0 && (
              <View style={styles.shelf}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {"Stories you're reading"}
                </Text>
                <Text style={ui.muted}>
                  Your last place, not a completion score.
                </Text>
                {readingStories.map(({ story, position }) => (
                  <View key={story.id} style={[ui.card, styles.story]}>
                    <Text style={ui.eyebrow}>
                      Card {position + 1} of {story.ideaIds.length} ·{" "}
                      {story.topic}
                    </Text>
                    <Text style={ui.heading}>{story.title}</Text>
                    <Text style={ui.muted}>{story.author}</Text>
                    <Link
                      href={{ pathname: "/story", params: { id: story.id } }}
                      accessibilityLabel={`Resume ${story.title}`}
                      style={[ui.body, styles.link]}
                    >
                      Resume story →
                    </Link>
                  </View>
                ))}
              </View>
            )}
            <View style={ui.card}>
              <Text style={ui.heading}>Make a little room</Text>
              <TextInput
                accessibilityLabel="New collection name"
                placeholder="Name a collection"
                placeholderTextColor={colors.muted}
                style={ui.input}
                value={name}
                onChangeText={setName}
                editable={!busy}
              />
              <Button
                label="Create collection +"
                disabled={busy || descriptionDirty || !name.trim()}
                onPress={() => {
                  void create();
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
            </View>
            <View testID="collection-list" style={ui.row}>
              {orderedCollections(library).map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  {...selectionState(collection.id === item.id)}
                  disabled={busy}
                  onPress={() => select(item.id)}
                  style={[ui.chip, collection.id === item.id && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      collection.id === item.id && { color: colors.paper },
                    ]}
                  >
                    {item.name} · {item.ideaIds.length}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={ui.eyebrow}>
              {collection.ideaIds.length} saved · {library.readIds.length} read
              overall
            </Text>
            <Text accessibilityRole="header" style={ui.heading}>
              {collection.name}
            </Text>
            {!!collection.description && (
              <Text style={ui.body}>{collection.description}</Text>
            )}
            <View style={[ui.card, styles.management]}>
              <Text accessibilityRole="header" style={ui.heading}>
                Arrange this collection
              </Text>
              {manageError && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  {manageError}
                </Text>
              )}
              <Text accessibilityLiveRegion="polite" style={ui.muted}>
                {notice}
              </Text>
              {collection.id !== "pocket" && (
                <>
                  <Text style={ui.muted}>
                    {library.preferences.pinnedCollectionIds.length} /{" "}
                    {collectionPinLimit} collections pinned. Pinned collections
                    appear after Pocket in your custom order.
                  </Text>
                  <Button
                    label={
                      library.preferences.pinnedCollectionIds.includes(
                        collection.id,
                      )
                        ? "Unpin collection"
                        : "Pin collection"
                    }
                    disabled={busy}
                    onPress={() => {
                      const pinned =
                        library.preferences.pinnedCollectionIds.includes(
                          collection.id,
                        );
                      void manage(
                        (state) => toggleCollectionPin(state, collection.id),
                        () => {},
                        pinned ? "Collection unpinned." : "Collection pinned.",
                      );
                    }}
                  />
                </>
              )}
              {!descriptionDraft && (
                <Button
                  label="Edit collection description"
                  disabled={busy}
                  onPress={() => {
                    setDescriptionDraft({
                      id: collection.id,
                      name: collection.name,
                      baselineRevision: store.getSnapshot().baselineRevision,
                      original: collection.description,
                      text: collection.description,
                    });
                    setLeavingDescription(false);
                    setManageError(null);
                    setNotice("");
                  }}
                />
              )}
              {editing?.id === collection.id ? (
                <>
                  <TextInput
                    accessibilityLabel="Collection name"
                    value={editing.name}
                    onChangeText={(value) =>
                      setEditing({ id: collection.id, name: value })
                    }
                    editable={!busy}
                    style={ui.input}
                  />
                  <Text style={ui.muted}>
                    Use 1 to 40 characters. Long names are kept for you to edit.
                  </Text>
                  <Button
                    label="Save collection name"
                    disabled={busy}
                    onPress={() => {
                      void manage(
                        (state) =>
                          renameCollection(state, collection.id, editing.name),
                        () => setEditing(null),
                        "Collection renamed.",
                      );
                    }}
                  />
                  <Button
                    label="Cancel rename"
                    disabled={busy}
                    onPress={() => {
                      setEditing(null);
                      setManageError(null);
                    }}
                  />
                </>
              ) : (
                <Button
                  label="Rename collection"
                  disabled={busy}
                  onPress={() => {
                    setEditing({ id: collection.id, name: collection.name });
                    setDuplicating(null);
                    setDeleting(null);
                    setManageError(null);
                  }}
                />
              )}
              {duplicating?.id === collection.id ? (
                <>
                  <TextInput
                    accessibilityLabel="Duplicate collection name"
                    value={duplicating.name}
                    onChangeText={(value) =>
                      setDuplicating({
                        id: collection.id,
                        name: value,
                        newId: duplicating.newId,
                      })
                    }
                    editable={!busy}
                    style={ui.input}
                  />
                  <Text style={ui.muted}>
                    Copies all{" "}
                    {formatCount(collection.ideaIds.length, savedIdeaForms)} in
                    order into a new collection. Use 1 to 40 characters.
                  </Text>
                  <Button
                    label="Save duplicate collection"
                    disabled={busy || descriptionDirty}
                    onPress={() => {
                      const nextId = duplicating.newId;
                      const nextName = duplicating.name;
                      void manage(
                        (state) =>
                          duplicateCollection(
                            state,
                            collection.id,
                            nextName,
                            nextId,
                          ),
                        () => {
                          setDuplicating(null);
                          setSelected(nextId);
                          resetBulkState();
                        },
                        "Collection duplicated.",
                      );
                    }}
                  />
                  <Button
                    label="Cancel duplicate"
                    disabled={busy}
                    onPress={() => {
                      setDuplicating(null);
                      setManageError(null);
                    }}
                  />
                </>
              ) : (
                <Button
                  label="Duplicate collection"
                  disabled={busy || descriptionDirty}
                  onPress={() => {
                    setDuplicating({
                      id: collection.id,
                      name: suggestDuplicateName(library, collection.name),
                      newId: makeCollectionId(
                        library.collections.map((item) => item.id),
                      ),
                    });
                    setEditing(null);
                    setDeleting(null);
                    setManageError(null);
                  }}
                />
              )}
              <View style={ui.row}>
                <Button
                  label="Move collection earlier"
                  disabled={busy || collectionPosition === 0}
                  onPress={() => {
                    void manage(
                      (state) => moveCollection(state, collection.id, "up"),
                      () => {},
                      "Collection moved earlier.",
                    );
                  }}
                />
                <Button
                  label="Move collection later"
                  disabled={
                    busy ||
                    collectionPosition === library.collections.length - 1
                  }
                  onPress={() => {
                    void manage(
                      (state) => moveCollection(state, collection.id, "down"),
                      () => {},
                      "Collection moved later.",
                    );
                  }}
                />
              </View>
              {collection.id === "pocket" ? (
                <Text style={ui.muted}>
                  Your pocket cannot be deleted. It keeps ideas safe when
                  another collection is removed.
                </Text>
              ) : deleting === collection.id ? (
                <View style={styles.management}>
                  <Text style={ui.body}>
                    Delete {collection.name}? All {collection.ideaIds.length}{" "}
                    saved ideas will be kept in {pocketName}. Your writing,
                    learned ideas and review dates stay as they are. The
                    collection name and order will be removed.
                  </Text>
                  <Button
                    label="Confirm delete collection"
                    disabled={busy || descriptionDirty}
                    onPress={() => {
                      void manage(
                        (state) => deleteCollection(state, collection.id),
                        () => {
                          setSelected("pocket");
                          setDeleting(null);
                          setEditing(null);
                          setDuplicating(null);
                          resetBulkState();
                        },
                        `Collection deleted. Its saved ideas are in ${pocketName}.`,
                      );
                    }}
                  />
                  <Button
                    label="Cancel deletion"
                    disabled={busy}
                    onPress={() => {
                      setDeleting(null);
                      setManageError(null);
                    }}
                  />
                </View>
              ) : (
                <Button
                  label="Delete collection"
                  disabled={busy || descriptionDirty}
                  onPress={() => {
                    setDeleting(collection.id);
                    setEditing(null);
                    setDuplicating(null);
                    setManageError(null);
                  }}
                />
              )}
            </View>
            <TextInput
              accessibilityLabel="Search saved ideas"
              placeholder="Search this collection by idea, topic or source"
              placeholderTextColor={colors.muted}
              style={ui.input}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            <Text style={ui.eyebrow}>Filter saved sources</Text>
            <View testID="saved-source-filters" style={ui.row}>
              {[{ id: "all", title: "All sources" }, ...sourceOptions].map(
                (source) => (
                  <Pressable
                    key={source.id}
                    accessibilityRole="button"
                    accessibilityLabel={
                      source.id === "all"
                        ? "All saved sources"
                        : `Saved source: ${source.title}`
                    }
                    {...selectionState(effectiveSource === source.id)}
                    onPress={() => setSourceFilter(source.id)}
                    style={[
                      ui.chip,
                      effectiveSource === source.id && ui.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        ui.chipText,
                        effectiveSource === source.id && {
                          color: colors.paper,
                        },
                      ]}
                    >
                      {source.title}
                    </Text>
                  </Pressable>
                ),
              )}
            </View>
            <Text style={ui.muted}>
              {learnedSavedCount} of {savedIdeas.length} saved ideas learned
            </Text>
            {nextSaved && (
              <View>
                <Link
                  href={
                    nextSavedStory
                      ? {
                          pathname: "/story",
                          params: { id: nextSavedStory.id, idea: nextSaved.id },
                        }
                      : {
                          pathname: isPersonalIdea(nextSaved)
                            ? "/personal"
                            : "/idea/[id]",
                          params: { id: nextSaved.id },
                        }
                  }
                  accessibilityLabel={`${nextUnlearnedSaved ? "Read next unlearned saved idea" : "Revisit first saved idea"}: ${nextSaved.title}`}
                  style={[ui.body, styles.link]}
                >
                  {nextUnlearnedSaved
                    ? "Read next unlearned saved idea"
                    : "All saved ideas learned · Revisit first saved idea"}
                  : {nextSaved.title}
                </Link>
                <Text style={ui.muted}>
                  Uses the full collection in manual order, regardless of view
                  filters.
                </Text>
              </View>
            )}
            <View style={ui.row}>
              {(
                [
                  ["all", "All saved ideas"],
                  ["learned", "Learned saved ideas"],
                  ["unlearned", "Not learned saved ideas"],
                ] as const
              ).map(([value, label]) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  {...selectionState(learningView === value)}
                  onPress={() => setLearningView(value)}
                  style={[ui.chip, learningView === value && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      learningView === value && { color: colors.paper },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {query.length > 0 && (
              <Button label="Clear saved search" onPress={() => setQuery("")} />
            )}
            <Text style={ui.muted}>
              View order only. Your manual order and bulk selection are kept.
              Reordering is available in Manual order with all ideas shown.
            </Text>
            <View style={ui.row}>
              {(["manual", "title"] as const).map((order) => (
                <Pressable
                  key={order}
                  accessibilityRole="button"
                  accessibilityLabel={
                    order === "manual" ? "Manual order" : "Sort by title"
                  }
                  {...selectionState(viewOrder === order)}
                  onPress={() => setViewOrder(order)}
                  style={[ui.chip, viewOrder === order && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      viewOrder === order && { color: colors.paper },
                    ]}
                  >
                    {order === "manual" ? "Manual order" : "Sort by title"}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              {matchingIdeas.length} of {savedIdeas.length} saved ideas
            </Text>
            <View style={styles.management}>
              {undoError && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  {undoError}
                </Text>
              )}
              <Text accessibilityLiveRegion="polite" style={ui.muted}>
                {undoNotice}
              </Text>
              {undo && undoCollection && (
                <>
                  <Text style={ui.muted}>
                    Last Library removal:{" "}
                    {formatCount(undo.ideas.length, restoredIdeaForms)} from{" "}
                    {undoCollection.name}. Undo puts it back there.
                  </Text>
                  <View style={ui.row}>
                    <Button
                      label="Undo removal"
                      disabled={busy}
                      onPress={() => {
                        void undoRemoval();
                      }}
                    />
                  </View>
                </>
              )}
            </View>
            {!bulkMode ? (
              <View style={ui.row}>
                <Button
                  label="Select ideas"
                  disabled={busy || savedIdeas.length === 0}
                  onPress={() => {
                    setBulkMode(true);
                    setBulkSelectedIds([]);
                    setBulkTargetId(null);
                    setConfirmBulkRemove(false);
                    setBulkError(null);
                    setBulkNotice("");
                  }}
                />
              </View>
            ) : (
              <View testID="bulk-actions" style={[ui.card, styles.management]}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Select saved ideas
                </Text>
                <Text accessibilityLiveRegion="polite" style={ui.body}>
                  {selection.totalSelected} selected
                  {selection.outsideFilterCount > 0
                    ? ` (${selection.outsideFilterCount} outside current ${outsideViewLabel})`
                    : ""}
                </Text>
                {bulkError && (
                  <Text
                    accessibilityRole="alert"
                    style={{ color: colors.danger }}
                  >
                    {bulkError}
                  </Text>
                )}
                <Text accessibilityLiveRegion="polite" style={ui.muted}>
                  {bulkNotice}
                </Text>
                <View style={ui.row}>
                  <Button
                    label="Select all shown"
                    disabled={
                      busy ||
                      matchingIdeas.length === 0 ||
                      selection.allVisibleSelected
                    }
                    onPress={() => {
                      setBulkSelectedIds((prev) =>
                        selectFilteredIdeas(
                          prev,
                          matchingIdeaIds,
                          savedIdeaIds,
                        ),
                      );
                      setConfirmBulkRemove(false);
                      setBulkError(null);
                      setBulkNotice("");
                    }}
                  />
                  <Button
                    label="Clear selection"
                    disabled={busy || selection.totalSelected === 0}
                    onPress={() => {
                      setBulkSelectedIds([]);
                      setConfirmBulkRemove(false);
                      setBulkError(null);
                      setBulkNotice("");
                    }}
                  />
                  <Button
                    label="Done selecting"
                    disabled={busy}
                    onPress={resetBulkState}
                  />
                </View>
                {selectionCollection ? (
                  <View style={styles.management}>
                    <Text style={ui.body}>
                      Create a collection with all {selection.totalSelected}{" "}
                      selected ideas, including selections outside the current
                      filters.
                    </Text>
                    <TextInput
                      accessibilityLabel="Selection collection name"
                      value={selectionCollection.name}
                      editable={!busy}
                      onChangeText={(value) =>
                        setSelectionCollection({
                          ...selectionCollection,
                          name: value,
                        })
                      }
                      style={ui.input}
                    />
                    <Button
                      label="Save selected collection"
                      disabled={
                        busy ||
                        descriptionDirty ||
                        selection.totalSelected === 0 ||
                        !selectionCollection.name.trim()
                      }
                      onPress={() => {
                        const draft = selectionCollection;
                        const chosen = selection.selectedIds;
                        void runBulk(
                          (state) =>
                            createCollectionFromSelection(
                              state,
                              collection.id,
                              chosen,
                              draft.name,
                              draft.id,
                            ),
                          () => {
                            setSelected(draft.id);
                            setSourceFilter("all");
                            resetBulkState();
                          },
                          "Collection created with your selected ideas.",
                        );
                      }}
                    />
                    <Button
                      label="Cancel selected collection"
                      disabled={busy}
                      onPress={() => setSelectionCollection(null)}
                    />
                  </View>
                ) : (
                  <Button
                    label="Create collection from selection"
                    disabled={busy || selection.totalSelected === 0}
                    onPress={() => {
                      setSelectionCollection({
                        id: makeCollectionId(
                          library.collections.map((item) => item.id),
                        ),
                        name: "",
                      });
                      setBulkError(null);
                      setBulkNotice("");
                    }}
                  />
                )}
                {otherCollections.length === 0 ? (
                  <Text style={ui.muted}>
                    Create another collection to add or move selected ideas.
                  </Text>
                ) : (
                  <View style={styles.management}>
                    <Text style={ui.eyebrow}>Target collection</Text>
                    <View testID="bulk-target-list" style={ui.row}>
                      {otherCollections.map((item) => (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Target collection: ${item.name}`}
                          {...selectionState(
                            effectiveTarget?.id === item.id,
                            busy,
                          )}
                          disabled={busy}
                          onPress={() => {
                            setBulkTargetId(item.id);
                            setConfirmBulkRemove(false);
                            setBulkError(null);
                          }}
                          style={[
                            ui.chip,
                            effectiveTarget?.id === item.id && ui.chipActive,
                          ]}
                        >
                          <Text
                            style={[
                              ui.chipText,
                              effectiveTarget?.id === item.id && {
                                color: colors.paper,
                              },
                            ]}
                          >
                            {item.name}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
                <View style={ui.row}>
                  <Button
                    label={
                      effectiveTarget
                        ? `Add to ${effectiveTarget.name}`
                        : "Add to collection"
                    }
                    disabled={
                      busy || selection.totalSelected === 0 || !effectiveTarget
                    }
                    onPress={() => {
                      if (!effectiveTarget || selection.totalSelected === 0)
                        return;
                      const target = effectiveTarget;
                      const chosen = selection.selectedIds;
                      const alreadyPresent = chosen.every((id) =>
                        target.ideaIds.includes(id),
                      );
                      void runBulk(
                        (state) =>
                          addIdeasToCollection(
                            state,
                            collection.id,
                            target.id,
                            chosen,
                          ),
                        () => {
                          setBulkSelectedIds([]);
                          setConfirmBulkRemove(false);
                        },
                        alreadyPresent
                          ? `Selected ideas are already in ${target.name}.`
                          : `Added ${formatCount(chosen.length, selectedIdeaForms)} to ${target.name}.`,
                      );
                    }}
                  />
                  <Button
                    label={
                      effectiveTarget
                        ? `Move to ${effectiveTarget.name}`
                        : "Move to collection"
                    }
                    disabled={
                      busy || selection.totalSelected === 0 || !effectiveTarget
                    }
                    onPress={() => {
                      if (!effectiveTarget || selection.totalSelected === 0)
                        return;
                      const target = effectiveTarget;
                      const chosen = selection.selectedIds;
                      void runBulk(
                        (state) =>
                          moveIdeasBetweenCollections(
                            state,
                            collection.id,
                            target.id,
                            chosen,
                          ),
                        () => {
                          setBulkSelectedIds([]);
                          setConfirmBulkRemove(false);
                        },
                        `Moved ${formatCount(chosen.length, selectedIdeaForms)} to ${target.name}.`,
                      );
                    }}
                  />
                </View>
                {confirmBulkRemove && selection.totalSelected > 0 ? (
                  <View style={styles.management}>
                    <Text style={ui.body}>
                      Remove{" "}
                      {formatCount(selection.totalSelected, selectedIdeaForms)}{" "}
                      from {collection.name}?
                      {selection.outsideFilterCount > 0
                        ? ` Includes ${selection.outsideFilterCount} outside your current ${outsideViewLabel}.`
                        : ""}{" "}
                      Your private writing, learned ideas, review dates and
                      other collections stay as they are.
                    </Text>
                    <Button
                      label="Confirm remove selected"
                      disabled={busy || selection.totalSelected === 0}
                      onPress={() => {
                        const chosen = selection.selectedIds;
                        if (chosen.length === 0) return;
                        let captured: RemovalUndo | undefined;
                        void runBulk(
                          (state) => {
                            captured = captureRemovalUndo(
                              state,
                              collection.id,
                              chosen,
                              store.getSnapshot().baselineRevision,
                            );
                            return removeIdeasFromCollection(
                              state,
                              collection.id,
                              chosen,
                            );
                          },
                          () => {
                            setBulkSelectedIds([]);
                            setConfirmBulkRemove(false);
                            setUndo(captured ?? null);
                            setUndoNotice("");
                            setUndoError(null);
                          },
                          `Removed ${formatCount(chosen.length, selectedIdeaForms)} from ${collection.name}.`,
                        );
                      }}
                    />
                    <Button
                      label="Cancel remove"
                      disabled={busy}
                      onPress={() => {
                        setConfirmBulkRemove(false);
                        setBulkError(null);
                      }}
                    />
                  </View>
                ) : (
                  <Button
                    label="Remove from collection"
                    disabled={busy || selection.totalSelected === 0}
                    onPress={() => {
                      setConfirmBulkRemove(true);
                      setBulkError(null);
                      setBulkNotice("");
                    }}
                  />
                )}
              </View>
            )}
            <View testID="saved-ideas" style={styles.management}>
              {matchingIdeas.map((idea) => {
                const position = collection.ideaIds.indexOf(idea.id);
                const isSelected = selectedSet.has(idea.id);
                return (
                  <View key={idea.id} style={styles.management}>
                    {bulkMode && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${idea.title}`}
                        {...selectionState(isSelected, busy)}
                        disabled={busy}
                        onPress={() => {
                          setBulkSelectedIds((prev) =>
                            toggleIdeaSelection(prev, idea.id, savedIdeaIds),
                          );
                          setConfirmBulkRemove(false);
                          setBulkError(null);
                          setBulkNotice("");
                        }}
                        style={[ui.chip, isSelected && ui.chipActive]}
                      >
                        <Text
                          style={[
                            ui.chipText,
                            isSelected && { color: colors.paper },
                          ]}
                        >
                          {isSelected
                            ? `✓ Selected · ${idea.title}`
                            : `Select · ${idea.title}`}
                        </Text>
                      </Pressable>
                    )}
                    <IdeaCard idea={idea} onRemoved={rememberRemoval} />
                    <Button
                      label={`Other collections: ${idea.title}`}
                      onPress={() =>
                        setMembershipsOpen((open) =>
                          open.includes(idea.id)
                            ? open.filter((id) => id !== idea.id)
                            : [...open, idea.id],
                        )
                      }
                    />
                    {membershipsOpen.includes(idea.id) && (
                      <Text
                        testID={`memberships-${idea.id}`}
                        accessibilityLiveRegion="polite"
                        style={ui.muted}
                      >
                        {(() => {
                          const names = [
                            ...new Map(
                              library.collections
                                .filter(
                                  (item) =>
                                    item.id !== collection.id &&
                                    item.ideaIds.includes(idea.id),
                                )
                                .map((item) => [item.id, item.name]),
                            ).values(),
                          ];
                          return names.length
                            ? `Also saved in: ${names.join(", ")}`
                            : "Not saved in another collection.";
                        })()}
                      </Text>
                    )}
                    <View style={ui.row}>
                      <OrderAction
                        label={`Move earlier: ${idea.title}`}
                        text="↑ Earlier"
                        disabled={
                          busy ||
                          !!needle ||
                          viewOrder !== "manual" ||
                          learningView !== "all" ||
                          effectiveSource !== "all" ||
                          position === 0
                        }
                        onPress={() => {
                          void manage(
                            (state) =>
                              moveSavedIdea(
                                state,
                                collection.id,
                                idea.id,
                                "up",
                              ),
                            () => {},
                            "Saved idea moved earlier.",
                          );
                        }}
                      />
                      <OrderAction
                        label={`Move later: ${idea.title}`}
                        text="↓ Later"
                        disabled={
                          busy ||
                          !!needle ||
                          viewOrder !== "manual" ||
                          learningView !== "all" ||
                          effectiveSource !== "all" ||
                          position === collection.ideaIds.length - 1
                        }
                        onPress={() => {
                          void manage(
                            (state) =>
                              moveSavedIdea(
                                state,
                                collection.id,
                                idea.id,
                                "down",
                              ),
                            () => {},
                            "Saved idea moved later.",
                          );
                        }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
            {unavailableSaved.length > 0 && (
              <View style={ui.card}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Unavailable saved content
                </Text>
                <Text style={ui.muted}>
                  These references and private notes are kept. Choose a
                  reference to reinstall its content or remove it from this
                  collection. Backup labels are unverified.
                </Text>
                {unavailableSaved.map((row) => (
                  <Link
                    key={row.id}
                    href={{ pathname: "/pack-card", params: { id: row.id } }}
                    accessibilityLabel={`Open unavailable saved idea: ${row.title}`}
                    style={ui.body}
                  >
                    {row.title} · {row.packTitle}
                  </Link>
                ))}
              </View>
            )}
            {savedIdeas.length > 0 && matchingIdeas.length === 0 && (
              <View style={[ui.card, styles.story]}>
                <Text style={ui.heading}>No saved ideas match.</Text>
                <Text style={ui.body}>
                  Try a title, source author, topic or phrase, or clear the
                  search to see everything in {collection.name}.
                </Text>
              </View>
            )}
            {collection.ideaIds.length === 0 && (
              <View style={ui.card}>
                <Text style={ui.heading}>Room for a good idea.</Text>
                <Text style={ui.body}>
                  Choose “Save idea” on any read to keep it here.
                </Text>
                <Link href="/explore" style={[ui.body, styles.link]}>
                  Find something to save →
                </Link>
              </View>
            )}
          </>
        )}
        <Text style={ui.muted}>
          Saved on this device. Export a backup to keep your pocket when moving
          devices or reinstalling.
        </Text>
        <View style={ui.row}>
          <Link href="/personal" style={[ui.body, styles.link]}>
            Your ideas →
          </Link>
          <Link href="/write" style={[ui.body, styles.link]}>
            Write an idea +
          </Link>
        </View>
        <Link href="/backups" style={[ui.body, styles.link]}>
          Manage backups →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

function OrderAction({
  label,
  text,
  onPress,
  disabled,
}: {
  label: string;
  text: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[ui.chip, { opacity: disabled ? 0.45 : 1 }]}
    >
      <Text style={ui.chipText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  management: { gap: 12 },
  shelf: { gap: 12 },
  navLink: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  story: { padding: 18, gap: 8 },
  link: { minHeight: 44, paddingVertical: 10, textDecorationLine: "underline" },
});
