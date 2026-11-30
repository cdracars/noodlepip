import {
  Link,
  useLocalSearchParams,
  type ExternalPathString,
} from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { activities } from "../domain/activities";
import { type Story } from "../domain/stories";
import {
  saveStoryToPocket,
  sourceProgress,
  rememberStoryReferences,
} from "../domain/source-progress";
import { videos } from "../domain/videos";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { ShareSourceButton } from "../ui/share-idea-button";
import { StoryArt } from "../ui/story-art";
import { colors, ui } from "../ui/theme";
import { shareableSourceUrl } from "../domain/idea-sharing";
import { usePacks } from "../ui/pack-context";

function sourceLink(value: string): ExternalPathString | null {
  try {
    const url = shareableSourceUrl(value);
    return url ? (url as ExternalPathString) : null;
  } catch {
    return null;
  }
}

export default function SourceRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  const { catalog } = usePacks();
  const [opened, setOpened] = useState(false);
  if (!opened && phase !== "loading") setOpened(true);
  const selected = Array.isArray(id) ? id[0] : id;
  const story = selected ? catalog?.findStory(selected) : undefined;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, styles.content]}
      >
        <View style={ui.row}>
          <Link href="/explore" dismissTo style={[ui.body, styles.link]}>
            Explore sources →
          </Link>
          <Link href="/pocket" style={[ui.body, styles.link]}>
            Your pocket →
          </Link>
        </View>
        <LibraryStatus />
        {opened &&
          (story ? (
            <SourceDetails key={story.id} story={story} />
          ) : (
            <View style={ui.card}>
              <Text accessibilityRole="header" style={ui.heading}>
                Source not found.
              </Text>
              <Text style={ui.body}>
                This source is not in the current catalog. Explore the bundled
                books, articles and original series instead.
              </Text>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function SourceDetails({ story }: { story: Story }) {
  const { library, phase, store } = useLibrary();
  const { catalog, host } = usePacks();
  const packContext = catalog?.cardContext(story.ideaIds[0]);
  const externalPack = story.id.startsWith("pack:");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const progress = sourceProgress(story, library, catalog ?? undefined);
  const cards = story.ideaIds.flatMap((id) => {
    const card = catalog?.findIdea(id);
    return card ? [card] : [];
  });
  const pocket = library.collections.find((item) => item.id === "pocket");
  const allSaved = story.ideaIds.every((id) => pocket?.ideaIds.includes(id));
  const position = progress.resumeIdeaId
    ? story.ideaIds.indexOf(progress.resumeIdeaId)
    : -1;
  const relatedVideos = videos.filter((video) =>
    story.ideaIds.includes(video.ideaId),
  );
  const relatedActivities = activities.filter((activity) =>
    story.ideaIds.includes(activity.ideaId),
  );
  const external = sourceLink(story.sourceUrl);
  const kind =
    story.kind === "book"
      ? "Book"
      : story.kind === "article"
        ? "Article or essay"
        : "Original series";
  async function save() {
    if (busy || phase !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      await store.update(
        (state) => {
          const current = host.getSnapshot();
          if (
            current.phase !== "ready" ||
            !current.catalog ||
            current.catalog !== catalog
          )
            throw new Error(
              "This content changed. Reopen the current source before saving.",
            );
          const prepared = rememberStoryReferences(
            state,
            story,
            current.catalog,
            current.installed?.packs.map((file) => ({
              packId: file.manifest.packId,
              version: file.manifest.version,
              digest: file.releaseDigest,
            })) ?? [],
          );
          return saveStoryToPocket(prepared, story, current.catalog);
        },
        story.id.startsWith("pack:") ? host.prepare : undefined,
      );
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not save this story.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <View style={styles.hero}>
        <Text style={ui.eyebrow}>
          {kind} · {story.topic}
        </Text>
        <Text accessibilityRole="header" style={[ui.title, styles.title]}>
          {story.title}
        </Text>
        <Text style={ui.heading}>By {story.author}</Text>
        <Text style={ui.body}>{story.subtitle}</Text>
        <StoryArt topic={story.topic} accent={story.accent} />
        <Text style={ui.muted}>
          Original Noodlepip illustration, not the source cover art.
        </Text>
        <Text style={ui.body}>{story.summary}</Text>
      </View>
      <View style={[ui.card, styles.card]}>
        <Text accessibilityRole="header" style={ui.heading}>
          Your way through
        </Text>
        {phase === "ready" ? (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.body}>
              {progress.learned} of {progress.total} cards learned ·{" "}
              {progress.saved} saved
            </Text>
            <Text style={ui.muted}>
              Learned means you chose Mark learned. Opening or saving a card
              does not complete it.
            </Text>
            <Text style={ui.muted}>
              Saved counts include every collection. The save button adds this
              whole story to {pocket?.name ?? "your pocket"}.
            </Text>
            {position >= 0 && (
              <Text style={ui.muted}>
                Your place: card {position + 1} of {progress.total}. A saved
                place is not a completion score.
              </Text>
            )}
          </>
        ) : (
          <Text style={ui.muted}>
            The bundled cards are readable. Open your library to see progress
            and save this story.
          </Text>
        )}
        <Link
          href={{
            pathname: "/story",
            params: {
              id: story.id,
              ...(phase === "ready" && progress.resumeIdeaId
                ? { idea: progress.resumeIdeaId }
                : {}),
            },
          }}
          accessibilityLabel={`${phase === "ready" && position >= 0 ? "Resume" : "Start"} reading ${story.title}`}
          style={[ui.chip, ui.chipActive, styles.primaryLink]}
        >
          {phase === "ready" && position >= 0
            ? "Resume reading"
            : "Start reading"}{" "}
          →
        </Link>
        <Button
          label={
            allSaved
              ? `Story saved in ${pocket?.name ?? "your pocket"}`
              : `Save story to ${pocket?.name ?? "your pocket"}`
          }
          disabled={busy || phase !== "ready" || allSaved}
          onPress={() => void save()}
        />
        {!story.id.startsWith("pack:") &&
          catalog?.checks.some((check) =>
            story.ideaIds.includes(check.ideaId),
          ) && (
            <Link
              href={{ pathname: "/practice", params: { id: story.id } }}
              style={[ui.body, styles.link]}
            >
              Practice with checks
            </Link>
          )}
        {error && (
          <View style={ui.error}>
            <Text accessibilityRole="alert" style={ui.body}>
              {error} The last save did not finish. Your story stays here.
            </Text>
            {phase === "error" ? (
              <Button
                label="Reload library"
                onPress={() => void store.load()}
              />
            ) : (
              <Button
                label="Retry saving story"
                disabled={busy || phase !== "ready"}
                onPress={() => void save()}
              />
            )}
          </View>
        )}
      </View>
      <View style={[ui.card, styles.card]}>
        <Text accessibilityRole="header" style={ui.heading}>
          Inside this story
        </Text>
        {cards.map((card, index) => (
          <View key={card.id} style={styles.contentsRow}>
            <Text style={ui.eyebrow}>
              Card {index + 1}
              {phase === "ready" && library.readIds.includes(card.id)
                ? " · Learned"
                : ""}
            </Text>
            <Link
              href={{
                pathname: "/story",
                params: { id: story.id, idea: card.id },
              }}
              accessibilityLabel={`Read card ${index + 1}: ${card.title}`}
              style={[ui.body, styles.link]}
            >
              {card.title} →
            </Link>
          </View>
        ))}
      </View>
      <View style={[ui.card, styles.card]}>
        <Text accessibilityRole="header" style={ui.heading}>
          Share the overview
        </Text>
        <Text style={ui.muted}>
          Preview one attributed summary of this source and its card titles
          instead of sharing a single card.
        </Text>
        {externalPack ? (
          <Text style={ui.muted}>
            Sharing installed pack content is not available here yet.
          </Text>
        ) : (
          <ShareSourceButton story={story} />
        )}
      </View>
      {(relatedVideos.length > 0 || relatedActivities.length > 0) && (
        <View style={[ui.card, styles.card]}>
          <Text accessibilityRole="header" style={ui.heading}>
            Watch it. Try it.
          </Text>
          {relatedVideos.map((video) => (
            <View key={video.id} style={styles.contentsRow}>
              <Text style={ui.muted}>
                {video.kind === "original"
                  ? "Original explainer · bundled"
                  : "Publisher video · loads online on tap"}
              </Text>
              <Link
                href={{ pathname: "/watch", params: { id: video.id } }}
                style={[ui.body, styles.link]}
              >
                Watch: {video.title} →
              </Link>
            </View>
          ))}
          {relatedActivities.map((activity) => (
            <Link
              key={activity.id}
              href={{ pathname: "/activity", params: { id: activity.id } }}
              style={[ui.body, styles.link]}
            >
              Try: {activity.title} →
            </Link>
          ))}
        </View>
      )}
      <View style={[ui.card, styles.card]}>
        <Text accessibilityRole="header" style={ui.heading}>
          About the source
        </Text>
        <Text style={ui.body}>
          {externalPack
            ? `${packContext?.packTitle ?? story.title} declares ${packContext?.license ?? "its license"}. ${packContext?.attribution.label ?? ""} Integrity checking does not establish publisher authority or reuse rights.`
            : story.kind === "original"
              ? "This is an original, AI-assisted Noodlepip editorial series. Its text and our illustration are available under MIT."
              : "These are original, AI-assisted Noodlepip learning cards about the linked source, not excerpts or the complete work. Our editorial text and illustration are MIT licensed; that does not relicense the source, its translations or publisher videos."}
        </Text>
        {external ? (
          <>
            <Link
              href={external}
              target="_blank"
              rel="noopener noreferrer"
              style={[ui.body, styles.link]}
            >
              {story.kind === "original"
                ? "Editorial provenance"
                : "Read the source"}{" "}
              ↗ (external website, needs internet)
            </Link>
            <Text selectable style={ui.muted}>
              {story.sourceUrl}
            </Text>
          </>
        ) : (
          <Text style={ui.muted}>No usable source link is available.</Text>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  hero: { gap: 14 },
  title: { fontSize: 32, lineHeight: 39 },
  card: { padding: 18, gap: 14 },
  link: { minHeight: 44, paddingVertical: 10, textDecorationLine: "underline" },
  primaryLink: {
    color: colors.paper,
    fontWeight: "700",
    fontSize: 16,
    overflow: "hidden",
  },
  contentsRow: { gap: 2 },
});
