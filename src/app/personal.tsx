import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { learnIdea } from "../domain/discovery";
import { normalizeSearch } from "../domain/catalog-search";
import { Button, IdeaCard, LibraryStatus, SaveButton } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";
import {
  ReaderControls,
  readerTextStyle,
  useReaderSize,
} from "../ui/reader-controls";
import { ShareIdeaButton } from "../ui/share-idea-button";

export default function Personal() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { library, phase, store } = useLibrary();
  const reader = useReaderSize();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const selectedId = Array.isArray(id) ? id[0] : id;
  const idea = library.personalIdeas.find((item) => item.id === selectedId);
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  const matches = library.personalIdeas.filter((item) => {
    const text = normalizeSearch(`${item.title} ${item.body} ${item.topic}`);
    return tokens.every((token) => text.includes(token));
  });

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
        {phase !== "ready" && !idea ? (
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
              <ShareIdeaButton key={idea.id} idea={idea} />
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
            <Text style={ui.muted}>
              Private to this device. Your writing is not published or
              automatically licensed under MIT. Include it in a backup to keep a
              copy elsewhere.
            </Text>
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
              matches.map((item) => <IdeaCard key={item.id} idea={item} />)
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
