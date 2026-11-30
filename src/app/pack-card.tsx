import {
  Link,
  useLocalSearchParams,
  type ExternalPathString,
} from "expo-router";
import { Text, ScrollView, View } from "react-native";
import { useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePacks } from "../ui/pack-context";
import { useLibrary } from "../ui/library-context";
import { CardInteraction } from "../ui/card-interaction";
import { Button, LibraryStatus, SaveButton } from "../ui/components";
import { ui, colors } from "../ui/theme";
import { rememberPackCard } from "../domain/pack-references";
import { learnIdea } from "../domain/discovery";
import { removeIdeasFromCollection } from "../domain/bulk-collections";

function webAddress(value: string): value is ExternalPathString {
  return value.startsWith("https://");
}
export default function PackCard() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { phase, catalog, message, host } = usePacks();
  const { library, store, phase: libraryPhase } = useLibrary();
  const [learning, setLearning] = useState(false);
  const changing = useRef(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removal, setRemoval] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [removing, setRemoving] = useState(false);
  const [removalError, setRemovalError] = useState<string | null>(null);
  const [removalFeedback, setRemovalFeedback] = useState<string | null>(null);
  const resolution = id ? catalog?.resolveCard(id) : undefined;
  const context = id ? catalog?.cardContext(id) : undefined;
  const story = id ? catalog?.storyForIdea(id) : undefined;
  const label = library.externalCards.find((row) => row.id === id);
  const retainedReflection = library.reviews.find(
    (row) => row.ideaId === id,
  )?.reflection;
  const memberships = library.collections.filter(
    (collection) => !!id && collection.ideaIds.includes(id),
  );
  async function removeReference() {
    if (!id || !removal || changing.current) return;
    changing.current = true;
    setRemoving(true);
    setRemovalError(null);
    setRemovalFeedback(null);
    try {
      await store.update((state) => {
        const target = state.collections.find((item) => item.id === removal.id);
        if (!target || target.name !== removal.name)
          throw new Error(
            "The collection changed. Review it before removing this reference.",
          );
        return removeIdeasFromCollection(state, target.id, [id]);
      });
      setRemovalFeedback(`Removed from ${removal.name}.`);
      setRemoval(null);
    } catch {
      setRemovalError(
        "Removal could not be confirmed. Your note and recall data are kept. Retry, or reopen saved data if it changed elsewhere.",
      );
    } finally {
      changing.current = false;
      setRemoving(false);
    }
  }
  async function learn() {
    if (!id || !context || changing.current) return;
    changing.current = true;
    setLearning(true);
    setError(null);
    setFeedback(null);
    try {
      await store.update((state) => {
        const current = host.getSnapshot();
        const info = current.catalog?.cardContext(id);
        const idea = current.catalog?.findIdea(id);
        const release = current.installed?.packs.find(
          (file) => file.manifest.packId === info?.packId,
        );
        if (
          current.phase !== "ready" ||
          !current.catalog ||
          !info ||
          !idea ||
          !release ||
          info.reference.digest !== context.reference.digest
        )
          throw new Error(
            "This content changed. Reopen the current card before marking it learned.",
          );
        const prepared = rememberPackCard(
          state,
          { id, title: idea.title, packTitle: info.packTitle },
          {
            packId: info.packId,
            version: release.manifest.version,
            digest: release.releaseDigest,
          },
        );
        return learnIdea(prepared, id, Date.now(), current.catalog);
      }, host.prepare);
      setFeedback("Learned. Recall is scheduled.");
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Learning could not be confirmed. Reopen saved data before retrying.",
      );
    } finally {
      changing.current = false;
      setLearning(false);
    }
  }
  return (
    <SafeAreaView
      testID="pack-card-reader"
      edges={["bottom", "left", "right"]}
      style={ui.page}
    >
      <ScrollView contentContainerStyle={ui.content}>
        <Link href="/explore" dismissTo style={ui.body}>
          Back to Explore
        </Link>
        <LibraryStatus />
        {phase !== "ready" ? (
          <View style={ui.card}>
            <Text style={ui.body}>
              {message ?? "Opening verified content…"}
            </Text>
            {phase === "blocked" && (
              <Button
                label="Reopen pack storage"
                onPress={() => {
                  void host.refresh();
                }}
              />
            )}
          </View>
        ) : resolution?.status === "available" && context ? (
          <>
            <Text accessibilityRole="header" style={ui.title}>
              {resolution.idea.title}
            </Text>
            <Text style={ui.eyebrow}>{resolution.idea.topic}</Text>
            <CardInteraction
              key={resolution.reference.digest}
              idea={resolution.idea}
            >
              <Text selectable style={ui.body}>
                {resolution.idea.body}
              </Text>
            </CardInteraction>
            <SaveButton idea={resolution.idea} />
            {story && (
              <Link
                href={{
                  pathname: "/story",
                  params: { id: story.id, idea: resolution.idea.id },
                }}
                style={ui.body}
              >
                Read this pack story
              </Link>
            )}
            <Button
              label={
                id && library.readIds.includes(id)
                  ? "Learned · Recall scheduled"
                  : "Mark this idea learned"
              }
              disabled={
                learning ||
                libraryPhase !== "ready" ||
                (!!id && library.readIds.includes(id))
              }
              onPress={() => {
                void learn();
              }}
            />
            {feedback && (
              <Text accessibilityLiveRegion="polite" style={ui.muted}>
                {feedback}
              </Text>
            )}
            {error && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {error}
              </Text>
            )}
            <View style={ui.card}>
              <Text accessibilityRole="header" style={ui.heading}>
                About this pack
              </Text>
              <Text style={ui.body}>
                {context.packTitle} · {context.version}
              </Text>
              <Text selectable style={ui.muted}>
                {context.attribution.label}
              </Text>
              <Text style={ui.muted}>
                {context.license} declaration · {context.language}
              </Text>
              <Text style={ui.muted}>
                Card revision {context.reference.revision}. Integrity is
                checked; publisher authority and reuse rights are not
                established by this label.
              </Text>
              {webAddress(context.attribution.url) && (
                <Link href={context.attribution.url} style={ui.body}>
                  Read the attribution · needs internet
                </Link>
              )}
            </View>
          </>
        ) : (
          <View style={ui.card}>
            {resolution?.status === "not-installed" && (
              <Text accessibilityRole="header" style={ui.eyebrow}>
                Content not installed
              </Text>
            )}
            <Text accessibilityRole="header" style={ui.heading}>
              {label?.title ?? "This pack card is unavailable."}
            </Text>
            <Text style={ui.body}>
              {resolution?.status === "retired"
                ? resolution.tombstone.reason
                : resolution?.status === "not-installed"
                  ? "This pack is not installed on this device."
                  : "This item is missing from the available content."}
            </Text>
            <Text selectable style={ui.muted}>
              {label
                ? `${label.packTitle} · ${label.id} (unverified backup label)`
                : id}
            </Text>
            <Text style={ui.muted}>
              Saved references, private reflections and exact review dates are
              kept. No replacement card is selected for you.
            </Text>
            {!!retainedReflection?.trim() && (
              <View style={{ gap: 8 }}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Your retained reflection
                </Text>
                <Text selectable style={ui.body}>
                  {retainedReflection}
                </Text>
                <Text style={ui.muted}>
                  This is your writing. Original source text may be unavailable.
                </Text>
                <Link
                  href={{ pathname: "/reflection", params: { id } }}
                  style={ui.body}
                >
                  Edit retained reflection
                </Link>
              </View>
            )}
            <Link href="/packs" style={ui.body}>
              Choose a pack file to install or reinstall
            </Link>
            {memberships.map((collection) => (
              <Button
                key={collection.id}
                label={`Remove from ${collection.name}`}
                disabled={removing || libraryPhase !== "ready"}
                onPress={() => {
                  setRemoval({ id: collection.id, name: collection.name });
                  setRemovalError(null);
                  setRemovalFeedback(null);
                }}
              />
            ))}
            {removal && (
              <View style={{ gap: 8 }}>
                <Text style={ui.body}>
                  {`Remove this saved reference from ${removal.name} only? Your note, recall schedule and learning history will be kept.`}
                </Text>
                <Button
                  label={`Confirm remove from ${removal.name}`}
                  disabled={removing || libraryPhase !== "ready"}
                  onPress={() => void removeReference()}
                />
                <Button
                  label="Keep saved reference"
                  disabled={removing}
                  onPress={() => setRemoval(null)}
                />
              </View>
            )}
            {removalError && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {removalError}
              </Text>
            )}
            {removalFeedback && (
              <Text accessibilityLiveRegion="polite" style={ui.muted}>
                {removalFeedback}
              </Text>
            )}
          </View>
        )}
        {phase === "blocked" && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            Content changes are blocked until pack storage is reconciled.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
