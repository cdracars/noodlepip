import { useReaderTheme, ReaderSurface } from "../../ui/reader-surface";
import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ideas } from "../../domain/catalog";
import { learnIdea } from "../../domain/discovery";
import { Button, LibraryStatus, SaveButton } from "../../ui/components";
import { useLibrary } from "../../ui/library-context";
import { storyForIdea } from "../../domain/stories";
import {
  ReaderControls,
  readerTextStyle,
  useReaderSize,
} from "../../ui/reader-controls";
import { ShareIdeaButton } from "../../ui/share-idea-button";

export function generateStaticParams() {
  return ideas.map((idea) => ({ id: idea.id }));
}

export default function Reader() {
  const { library } = useLibrary();
  return (
    <ReaderSurface value={library.preferences.readerSurface}>
      <ReaderContent />
    </ReaderSurface>
  );
}

function ReaderContent() {
  const { colors, ui } = useReaderTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const idea = ideas.find((item) => item.id === id);
  const { library, phase, store } = useLibrary();
  const reader = useReaderSize();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!idea)
    return (
      <View style={ui.content}>
        <Text style={ui.heading}>That idea wandered off.</Text>
        <Link href="/" style={ui.body}>
          Explore the ideas →
        </Link>
      </View>
    );
  const current = idea;
  const story = storyForIdea(idea.id);
  async function finish() {
    setBusy(true);
    setError(false);
    try {
      await store.update((state) => learnIdea(state, current.id, Date.now()));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        <Text style={ui.eyebrow}>{idea.topic} / A one-minute read</Text>
        <Text accessibilityRole="header" style={ui.title}>
          {idea.title}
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
        <View style={[ui.card, { backgroundColor: colors.soft }]}>
          <Text style={ui.eyebrow}>Let it sink in</Text>
          <Text
            style={[
              ui.heading,
              readerTextStyle(reader.size, { fontSize: 23, lineHeight: 29 }),
            ]}
          >
            {idea.prompt}
          </Text>
          <Text style={ui.muted}>
            Take a moment to answer in your own words.
          </Text>
        </View>
        <LibraryStatus />
        <SaveButton idea={idea} />
        <ShareIdeaButton key={idea.id} idea={idea} />
        <Button
          label={library.readIds.includes(idea.id) ? "Read ✓" : "Mark as read"}
          disabled={
            busy || phase !== "ready" || library.readIds.includes(idea.id)
          }
          onPress={() => {
            void finish();
          }}
        />
        {error && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            Could not record your progress. Please try again.
          </Text>
        )}
        {library.readIds.includes(idea.id) && (
          <Link href="/review" style={ui.body}>
            Practice recalling this and other read ideas →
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
        {story && (
          <Link
            href={{ pathname: "/story", params: { id: story.id } }}
            style={ui.body}
          >
            Read story: {story.title} · {story.author} →
          </Link>
        )}
        <Text style={ui.muted}>
          Original Noodlepip editorial · MIT licensed
        </Text>
        <Link href="/" style={ui.body}>
          Find another little idea →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
