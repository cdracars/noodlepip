import { Link } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ideaTopics } from "../../domain/catalog";
import {
  cardLengthBands,
  groupMatchesBySource,
  normalizeSearch,
  searchCatalog,
  type CatalogSearchOptions,
  type SearchKind,
  type SearchMatch,
} from "../../domain/catalog-search";
import { stories, type Story } from "../../domain/stories";
import { videos } from "../../domain/videos";
import { activities } from "../../domain/activities";
import { Button, IdeaCard, LibraryStatus } from "../../ui/components";
import LearningStatus from "../../ui/learning-status";
import { useLibrary } from "../../ui/library-context";
import { selectionState } from "../../ui/selection-state";
import { colors, ui } from "../../ui/theme";

const topics = ["All ideas", ...ideaTopics] as const;
const shelves: readonly { kind: Story["kind"]; title: string }[] = [
  { kind: "book", title: "From books" },
  { kind: "article", title: "From articles" },
  { kind: "original", title: "Noodlepip original series" },
];
const readingFace = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia, serif",
});

const PAGE_SIZE = 12;
const savedExploreState = {
  query: "",
  visibleCount: PAGE_SIZE,
  groupMode: "flat" as "flat" | "source",
};

export default function Explore() {
  const { library, phase } = useLibrary();
  const [topic, setTopic] = useState<(typeof topics)[number]>("All ideas");
  const [query, setQuery] = useState(savedExploreState.query);
  const [visibleCount, setVisibleCount] = useState(
    savedExploreState.visibleCount,
  );
  const [groupMode, setGroupMode] = useState<"flat" | "source">(
    savedExploreState.groupMode,
  );
  const [controlsOpen, setControlsOpen] = useState(false);
  const [kind, setKind] = useState<SearchKind>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [learning, setLearning] =
    useState<NonNullable<CatalogSearchOptions["learning"]>>("all");
  const [availability, setAvailability] =
    useState<NonNullable<CatalogSearchOptions["availability"]>>("all");
  const [length, setLength] =
    useState<NonNullable<CatalogSearchOptions["length"]>>("all");
  const [sort, setSort] =
    useState<NonNullable<CatalogSearchOptions["sort"]>>("relevance");
  const [includeHidden, setIncludeHidden] = useState(false);
  const needle = normalizeSearch(query);
  const results = searchCatalog(library, {
    query,
    topic,
    kind,
    savedOnly,
    learning,
    availability,
    length,
    sort,
    includeHidden,
  });
  const filtered = results.ideas;
  const found = results.stories;
  const hasFilters =
    query.length > 0 ||
    topic !== "All ideas" ||
    kind !== "all" ||
    savedOnly ||
    learning !== "all" ||
    availability !== "all" ||
    length !== "all" ||
    sort !== "relevance" ||
    includeHidden;

  function handleQueryChange(text: string) {
    setQuery(text);
    setVisibleCount(PAGE_SIZE);
    savedExploreState.query = text;
    savedExploreState.visibleCount = PAGE_SIZE;
  }

  function handleShowMore() {
    setVisibleCount((prev) => {
      const next = prev + PAGE_SIZE;
      savedExploreState.visibleCount = next;
      return next;
    });
  }

  function handleGroupModeChange(mode: "flat" | "source") {
    setGroupMode(mode);
    savedExploreState.groupMode = mode;
  }

  function clearFilters() {
    handleQueryChange("");
    setTopic("All ideas");
    setKind("all");
    setSavedOnly(false);
    setLearning("all");
    setAvailability("all");
    setLength("all");
    setSort("relevance");
    setIncludeHidden(false);
    setVisibleCount(PAGE_SIZE);
    savedExploreState.visibleCount = PAGE_SIZE;
  }
  const continuing = stories
    .filter(
      (story) =>
        story.ideaIds.includes(library.discovery.storyPositions[story.id]) &&
        (includeHidden ||
          !library.preferences.hiddenTopics.includes(story.topic)),
    )
    .slice(0, 3);
  const displayedMatches = filtered.slice(0, visibleCount);
  const sortingByYear = sort === "oldest" || sort === "newest";
  const resultShelves = sortingByYear
    ? [
        {
          title: "Documented source years",
          entries: found.filter(
            ({ story }) => story.publicationYear !== undefined,
          ),
        },
        {
          title: "Unknown source year",
          entries: found.filter(
            ({ story }) => story.publicationYear === undefined,
          ),
        },
      ]
    : shelves.map((shelf) => ({
        ...shelf,
        entries: found.filter(({ story }) => story.kind === shelf.kind),
      }));
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <View style={ui.row}>
          <Link href="/settings" style={[ui.chip, styles.navLink]}>
            Learning settings
          </Link>
        </View>
        <View style={styles.hero}>
          <Text style={ui.eyebrow}>Explore</Text>
          <Text accessibilityRole="header" style={[ui.title, styles.serif]}>
            Pick a thread.{"\n"}Follow it through.
          </Text>
          <Text style={ui.body}>
            Short card stories from books, articles and our own series, each
            with its source.
          </Text>
        </View>
        <LibraryStatus />
        {phase === "ready" && continuing.length > 0 && !hasFilters && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Continue reading
            </Text>
            <Text style={ui.muted}>
              Your saved place, separate from cards marked learned.
            </Text>
            {continuing.map((story) => (
              <Link
                key={story.id}
                href={{
                  pathname: "/story",
                  params: {
                    id: story.id,
                    idea: library.discovery.storyPositions[story.id],
                  },
                }}
                accessibilityLabel={`Continue: ${story.title}`}
                style={[ui.body, styles.details]}
              >
                {story.title} →
              </Link>
            ))}
          </View>
        )}
        <View style={ui.row}>
          <Link
            href="/watch"
            accessibilityLabel="Watch video lessons"
            style={[ui.chip, { minHeight: 48, color: colors.ink }]}
          >
            Watch · {videos.length} videos →
          </Link>
          <Link
            href="/activity"
            accessibilityLabel="Try interactive lessons"
            style={[ui.chip, { minHeight: 48, color: colors.ink }]}
          >
            Try · {activities.length} mini labs →
          </Link>
        </View>
        <TextInput
          accessibilityLabel="Search ideas"
          placeholder="Title, author, topic or phrase"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={handleQueryChange}
          style={ui.input}
          autoCorrect={false}
        />
        <Text style={ui.muted}>
          Search tips: “exact phrase”, -word leaves a word out, and author:,
          title: or source: before a word limits the search to that field.
        </Text>
        {results.syntaxError && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={ui.body}
          >
            {results.syntaxError.message}
          </Text>
        )}
        <View style={ui.row}>
          <Button
            label={
              controlsOpen ? "Hide filter and sort controls" : "Filter and sort"
            }
            onPress={() => setControlsOpen(!controlsOpen)}
          />
          {hasFilters && (
            <Button label="Clear filters" onPress={clearFilters} />
          )}
        </View>
        {controlsOpen && (
          <View style={ui.card}>
            <ChoiceGroup
              label="Source kind"
              value={kind}
              onChoose={setKind}
              choices={[
                ["all", "All sources"],
                ["book", "Books"],
                ["article", "Articles"],
                ["original", "Original series"],
                ["personal", "Personal writing"],
              ]}
            />
            <Toggle
              label="Saved ideas only"
              selected={savedOnly}
              onPress={() => setSavedOnly(!savedOnly)}
            />
            <ChoiceGroup
              label="Learning state"
              value={learning}
              onChoose={setLearning}
              choices={[
                ["all", "Any learning state"],
                ["learned", "Learned only"],
                ["unlearned", "Unlearned only"],
              ]}
            />
            <ChoiceGroup
              label="Companion format"
              value={availability}
              onChoose={setAvailability}
              choices={[
                ["all", "Any format"],
                ["watch", "With video"],
                ["try", "With interactive"],
              ]}
            />
            <ChoiceGroup
              label="Card length"
              value={length}
              onChoose={setLength}
              choices={[
                ["all", "Any length"],
                ...cardLengthBands.map(
                  (range) => [range.band, range.label] as const,
                ),
              ]}
            />
            <ChoiceGroup
              label="Sort results"
              value={sort}
              onChoose={setSort}
              choices={[
                ["relevance", "Relevance"],
                ["title", "Title A to Z"],
                ["shortest", "Shortest first"],
                ["oldest", "Oldest source first"],
                ["newest", "Newest source first"],
              ]}
            />
            <ChoiceGroup
              label="Idea grouping"
              value={groupMode}
              onChoose={handleGroupModeChange}
              choices={[
                ["flat", "Flat list"],
                ["source", "Group by source"],
              ]}
            />
            <Toggle
              label="Include hidden topics"
              selected={includeHidden}
              onPress={() => setIncludeHidden(!includeHidden)}
            />
            <Text style={ui.muted}>
              Hidden topics stay out of discovery unless you include them here.
              Search filters never change your learning or saved ideas.
            </Text>
          </View>
        )}
        <View style={ui.row}>
          {topics.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              {...selectionState(topic === item)}
              onPress={() => setTopic(item)}
              style={[ui.chip, topic === item && ui.chipActive]}
            >
              <Text
                style={[ui.chipText, topic === item && { color: colors.paper }]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityLiveRegion="polite" style={ui.eyebrow}>
          {found.length} {found.length === 1 ? "story" : "stories"} on the
          shelves
        </Text>
        {sortingByYear && (
          <Text style={ui.muted}>
            Source publication years, not deck creation dates. Unknown years
            come last. Translation and edition dates are labelled. This sort is
            for this session.
          </Text>
        )}
        {resultShelves.map((shelf) => {
          const entries = shelf.entries;
          if (entries.length === 0) return null;
          return (
            <View key={shelf.title} style={styles.shelf}>
              <Text accessibilityRole="header" style={ui.heading}>
                {shelf.title}
              </Text>
              <View style={styles.grid}>
                {entries.map(({ story, cards, matchedCard }) => {
                  const savedId =
                    phase === "ready"
                      ? library.discovery.storyPositions[story.id]
                      : undefined;
                  const position = cards.findIndex(
                    (item) => item.id === savedId,
                  );
                  const action = matchedCard
                    ? "Read matching card"
                    : position >= 0
                      ? "Resume story"
                      : "Open story";
                  return (
                    <View key={story.id} style={styles.cover}>
                      <View
                        aria-hidden
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        style={[styles.band, { backgroundColor: story.accent }]}
                      />
                      <View style={styles.coverText}>
                        <Text style={ui.eyebrow}>{story.topic}</Text>
                        <Text
                          accessibilityRole="header"
                          style={[ui.heading, styles.serif]}
                        >
                          {story.title}
                        </Text>
                        <Text style={ui.muted}>By {story.author}</Text>
                        {sortingByYear && <SourceYear story={story} />}
                        <Text style={ui.body}>{story.subtitle}</Text>
                        <Text style={ui.muted}>
                          {cards.length} {cards.length === 1 ? "card" : "cards"}
                          {position >= 0
                            ? ` · Your place: card ${position + 1}`
                            : ""}
                        </Text>
                        <Text style={ui.muted}>
                          {
                            cards.filter((card) =>
                              library.readIds.includes(card.id),
                            ).length
                          }{" "}
                          learned
                          {videos.some((video) =>
                            story.ideaIds.includes(video.ideaId),
                          )
                            ? " · Watch"
                            : ""}
                          {activities.some((activity) =>
                            story.ideaIds.includes(activity.ideaId),
                          )
                            ? " · Try"
                            : ""}
                        </Text>
                        {matchedCard && (
                          <Text style={ui.muted}>
                            Found in the card “{matchedCard.title}”
                          </Text>
                        )}
                        <Link
                          href={{
                            pathname: "/story",
                            params: {
                              id: story.id,
                              ...(matchedCard ? { idea: matchedCard.id } : {}),
                            },
                          }}
                          accessibilityLabel={`${action}: ${matchedCard?.title ?? story.title}`}
                          style={[ui.chip, ui.chipActive, styles.open]}
                        >
                          {action} →
                        </Link>
                        <Link
                          href={{
                            pathname: "/source",
                            params: { id: story.id },
                          }}
                          accessibilityLabel={`Source details: ${story.title}`}
                          style={[ui.body, styles.details]}
                        >
                          Source details and contents →
                        </Link>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
        {found.length === 0 && !results.syntaxError && (
          <Text style={ui.body}>
            No stories match. Try a different word or topic.
          </Text>
        )}
        <Text accessibilityRole="header" style={ui.heading}>
          Single ideas
        </Text>
        <View style={ui.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flat list"
            {...selectionState(groupMode === "flat")}
            onPress={() => handleGroupModeChange("flat")}
            style={[ui.chip, groupMode === "flat" && ui.chipActive]}
          >
            <Text
              style={[
                ui.chipText,
                groupMode === "flat" && { color: colors.paper },
              ]}
            >
              {groupMode === "flat" ? "✓ " : ""}Flat list
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Group by source"
            {...selectionState(groupMode === "source")}
            onPress={() => handleGroupModeChange("source")}
            style={[ui.chip, groupMode === "source" && ui.chipActive]}
          >
            <Text
              style={[
                ui.chipText,
                groupMode === "source" && { color: colors.paper },
              ]}
            >
              {groupMode === "source" ? "✓ " : ""}Group by source
            </Text>
          </Pressable>
        </View>
        <Text accessibilityLiveRegion="polite" style={ui.eyebrow}>
          {filtered.length} little {filtered.length === 1 ? "idea" : "ideas"} ·
          No rush
        </Text>
        {results.description && (
          <Text style={ui.muted}>{results.description}</Text>
        )}
        {groupMode === "flat"
          ? displayedMatches.map((match, index) => (
              <View key={match.idea.id} style={styles.result}>
                {sortingByYear &&
                  match.story?.publicationYear === undefined &&
                  (index === 0 ||
                    displayedMatches[index - 1].story?.publicationYear !==
                      undefined) && (
                    <Text accessibilityRole="header" style={ui.heading}>
                      Unknown source year
                    </Text>
                  )}
                {sortingByYear && <SourceYear story={match.story} />}
                {needle && match.matchedIn.length > 0 && (
                  <Text style={ui.muted}>{matchDescription(match)}</Text>
                )}
                {match.excerpt && (
                  <Text
                    accessibilityLabel={match.excerpt.text}
                    style={[ui.body, styles.excerpt]}
                  >
                    “{match.excerpt.prefix}
                    <Text style={styles.highlight}>{match.excerpt.match}</Text>
                    {match.excerpt.suffix}”
                  </Text>
                )}
                <Text style={ui.muted}>
                  {match.words} words{match.hasWatch ? " · Watch" : ""}
                  {match.hasTry ? " · Try" : ""}
                </Text>
                <IdeaCard idea={match.idea} index={index} />
              </View>
            ))
          : groupMatchesBySource(displayedMatches).map(
              (group, index, groups) => (
                <View key={group.sourceId} style={styles.shelf}>
                  {sortingByYear &&
                    group.story?.publicationYear === undefined &&
                    (index === 0 ||
                      groups[index - 1].story?.publicationYear !==
                        undefined) && (
                      <Text accessibilityRole="header" style={ui.heading}>
                        Unknown source year
                      </Text>
                    )}
                  <View style={styles.groupHeader}>
                    <Text accessibilityRole="header" style={ui.heading}>
                      {group.sourceTitle}
                    </Text>
                    {group.sourceAuthor && (
                      <Text style={ui.muted}>By {group.sourceAuthor}</Text>
                    )}
                    {sortingByYear && <SourceYear story={group.story} />}
                    {group.isPersonal && (
                      <Text style={ui.muted}>Your private writing</Text>
                    )}
                  </View>
                  {group.ideas.map((match, index) => (
                    <View key={match.idea.id} style={styles.result}>
                      {needle && match.matchedIn.length > 0 && (
                        <Text style={ui.muted}>{matchDescription(match)}</Text>
                      )}
                      {match.excerpt && (
                        <Text
                          accessibilityLabel={match.excerpt.text}
                          style={[ui.body, styles.excerpt]}
                        >
                          “{match.excerpt.prefix}
                          <Text style={styles.highlight}>
                            {match.excerpt.match}
                          </Text>
                          {match.excerpt.suffix}”
                        </Text>
                      )}
                      <Text style={ui.muted}>
                        {match.words} words{match.hasWatch ? " · Watch" : ""}
                        {match.hasTry ? " · Try" : ""}
                      </Text>
                      <IdeaCard idea={match.idea} index={index} />
                    </View>
                  ))}
                </View>
              ),
            )}
        {filtered.length > visibleCount && (
          <Button label="Show more" onPress={handleShowMore} />
        )}
        {filtered.length === 0 &&
          !results.syntaxError &&
          results.suggestions &&
          results.suggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              <Text style={ui.body}>
                No ideas match “{query}”. Did you mean:
              </Text>
              <View style={ui.row}>
                {results.suggestions.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    accessibilityRole="button"
                    accessibilityLabel={`Search for ${suggestion}`}
                    onPress={() => handleQueryChange(suggestion)}
                    style={[ui.chip, ui.chipActive]}
                  >
                    <Text style={[ui.chipText, { color: colors.paper }]}>
                      {suggestion}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        {filtered.length === 0 &&
          !results.syntaxError &&
          (!results.suggestions || results.suggestions.length === 0) && (
            <Text style={ui.body}>
              No ideas match these filters. Try a different word or topic, or
              clear filters to start again.
            </Text>
          )}
        <LearningStatus />
        <View style={styles.shelf}>
          <Text style={ui.eyebrow}>Your private writing</Text>
          <View style={ui.row}>
            <Link href="/write" style={[ui.chip, styles.navLink]}>
              Write an idea +
            </Link>
            <Link href="/personal" style={[ui.chip, styles.navLink]}>
              Your ideas →
            </Link>
          </View>
        </View>
        <Text style={ui.muted}>
          No account. Your pocket stays on this device.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SourceYear({ story }: { story?: Story }) {
  if (story?.publicationYear === undefined)
    return (
      <Text style={ui.muted}>
        Source year unknown
        {story?.kind === "original"
          ? " · Original series has no source publication year"
          : ""}
      </Text>
    );
  return (
    <View>
      <Text style={ui.muted}>
        {story.publicationYear} · {story.publicationYearBasis}
      </Text>
      {story.publicationYearEvidenceUrl && (
        <Link
          href={story.publicationYearEvidenceUrl}
          style={[ui.body, styles.details]}
        >
          Publication year evidence
        </Link>
      )}
    </View>
  );
}

function matchDescription(match: SearchMatch): string {
  const labels = match.matchedIn.map((field) =>
    field === "author"
      ? `author: ${match.story?.author ?? ""}`
      : field === "source"
        ? `source: ${match.story?.title ?? ""}`
        : field === "body"
          ? "card text"
          : field,
  );
  return `Matched ${labels.join(" · ")}`;
}

function Toggle({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...selectionState(selected)}
      onPress={onPress}
      style={[ui.chip, selected && ui.chipActive]}
    >
      <Text style={[ui.chipText, selected && { color: colors.paper }]}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}

function ChoiceGroup<T extends string>({
  label,
  choices,
  value,
  onChoose,
}: {
  label: string;
  choices: readonly (readonly [T, string])[];
  value: T;
  onChoose: (value: T) => void;
}) {
  return (
    <View style={styles.result}>
      <Text style={ui.eyebrow}>{label}</Text>
      <View style={ui.row}>
        {choices.map(([id, title]) => (
          <Toggle
            key={id}
            label={title}
            selected={value === id}
            onPress={() => onChoose(id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { gap: 8 },
  navLink: { ...StyleSheet.flatten(ui.chipText), alignSelf: "flex-start" },
  hero: {
    gap: 14,
    paddingBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },
  serif: { fontFamily: readingFace },
  shelf: { gap: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  cover: {
    flexGrow: 1,
    flexBasis: 260,
    maxWidth: "100%",
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: 12,
  },
  band: { height: 20 },
  coverText: { flexGrow: 1, padding: 20, gap: 10 },
  details: {
    minHeight: 44,
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
  open: {
    ...StyleSheet.flatten(ui.chipText),
    color: colors.paper,
    alignSelf: "flex-start",
    marginTop: "auto",
    overflow: "hidden",
  },
  excerpt: {
    color: colors.ink,
    backgroundColor: colors.card,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  highlight: {
    backgroundColor: colors.accent,
    color: colors.ink,
    fontWeight: "700",
  },
  suggestionBox: { gap: 10 },
  groupHeader: { gap: 4, paddingTop: 10 },
});
