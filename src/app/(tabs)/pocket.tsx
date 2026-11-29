import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { allIdeas } from "../../domain/personal-ideas";
import { addCollection } from "../../domain/library";
import type { Library } from "../../domain/library";
import {
  deleteCollection,
  moveCollection,
  moveSavedIdea,
  renameCollection,
} from "../../domain/collections";
import { Button, IdeaCard, LibraryStatus } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { colors, ui } from "../../ui/theme";
import LearningStatus from "../../ui/learning-status";
import { Link } from "expo-router";
import { selectionState } from "../../ui/selection-state";
import { stories, storyForIdea } from "../../domain/stories";

export default function Pocket() {
  const { library, phase, store } = useLibrary();
  const [selected, setSelected] = useState("pocket");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [deleting, setDeleting] = useState<string | null>(null);
  const [manageError, setManageError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const collection =
    library.collections.find((item) => item.id === selected) ??
    library.collections[0];
  const readingStories = stories.flatMap((story) => {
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
  const knownIdeas = new Map(allIdeas(library).map((idea) => [idea.id, idea]));
  const savedIdeas = collection.ideaIds.flatMap((id) => {
    const idea = knownIdeas.get(id);
    return idea ? [idea] : [];
  });
  const needle = query.trim().toLocaleLowerCase();
  const matchingIdeas = savedIdeas.filter((idea) => {
    const story = storyForIdea(idea.id);
    return `${idea.title} ${idea.body} ${idea.topic} ${story?.title ?? ""} ${story?.author ?? ""}`
      .toLocaleLowerCase()
      .includes(needle);
  });
  async function create() {
    setBusy(true);
    setError(null);
    const id = `collection-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      await store.update((state) => addCollection(state, name, id));
      setName("");
      setSelected(id);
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
    setManageError(null);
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
  function select(id: string) {
    setSelected(id);
    setEditing(null);
    setDeleting(null);
    setManageError(null);
    setNotice("");
  }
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
        {manageError && phase !== "ready" && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {manageError}
          </Text>
        )}
        <View style={ui.row}>
          <Link href="/explore" style={[ui.chip, styles.navLink]}>
            Discover ideas →
          </Link>
          <Link href="/" style={[ui.chip, styles.navLink]}>
            Back to feed →
          </Link>
          <Link href="/settings" style={[ui.chip, styles.navLink]}>
            Your learning and interests →
          </Link>
        </View>
        <LearningStatus />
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
                disabled={busy || !name.trim()}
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
              {library.collections.map((item) => (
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
                    disabled={busy}
                    onPress={() => {
                      void manage(
                        (state) => deleteCollection(state, collection.id),
                        () => {
                          setSelected("pocket");
                          setDeleting(null);
                          setEditing(null);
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
                  disabled={busy}
                  onPress={() => {
                    setDeleting(collection.id);
                    setEditing(null);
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
            {query.length > 0 && (
              <Button label="Clear saved search" onPress={() => setQuery("")} />
            )}
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              {matchingIdeas.length} of {savedIdeas.length} saved ideas
            </Text>
            <View testID="saved-ideas" style={styles.management}>
              {matchingIdeas.map((idea) => {
                const position = collection.ideaIds.indexOf(idea.id);
                return (
                  <View key={idea.id} style={styles.management}>
                    <IdeaCard idea={idea} />
                    <View style={ui.row}>
                      <OrderAction
                        label={`Move earlier: ${idea.title}`}
                        text="↑ Earlier"
                        disabled={busy || !!needle || position === 0}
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
