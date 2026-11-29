/** Read-only structural validation; this does not prove editorial truth or licensing. */
export interface ContentPackRecords {
  readonly cards: readonly { readonly id: string; readonly topic: string }[];
  readonly stories: readonly {
    readonly id: string;
    readonly kind: "book" | "article" | "original";
    readonly ideaIds: readonly string[];
  }[];
  readonly checks: readonly { readonly id: string; readonly ideaId: string }[];
}
export interface ContentIssue {
  readonly code:
    | "duplicate-card-id"
    | "duplicate-story-id"
    | "duplicate-check-id"
    | "dangling-check-idea"
    | "unknown-story-card"
    | "duplicate-story-card"
    | "orphan-card";
  readonly recordId: string;
  readonly relatedId?: string;
  readonly message: string;
}
export function validateContentPack(pack: ContentPackRecords): ContentIssue[] {
  const issues: ContentIssue[] = [];
  for (const [records, code] of [
    [pack.cards, "duplicate-card-id"],
    [pack.stories, "duplicate-story-id"],
    [pack.checks, "duplicate-check-id"],
  ] as const) {
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const record of records) {
      if (seen.has(record.id) && !reported.has(record.id)) {
        issues.push({
          code,
          recordId: record.id,
          message: `${record.id} occurs more than once.`,
        });
        reported.add(record.id);
      }
      seen.add(record.id);
    }
  }
  const cardIds = new Set(pack.cards.map((card) => card.id));
  for (const check of pack.checks)
    if (!cardIds.has(check.ideaId))
      issues.push({
        code: "dangling-check-idea",
        recordId: check.id,
        relatedId: check.ideaId,
        message: `${check.id} refers to unknown card ${check.ideaId}.`,
      });
  for (const story of pack.stories) {
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const id of story.ideaIds) {
      if (!cardIds.has(id))
        issues.push({
          code: "unknown-story-card",
          recordId: story.id,
          relatedId: id,
          message: `${story.id} has unknown card ${id} in its ordered list.`,
        });
      if (seen.has(id) && !reported.has(id)) {
        issues.push({
          code: "duplicate-story-card",
          recordId: story.id,
          relatedId: id,
          message: `${story.id} repeats card ${id} in its ordered list.`,
        });
        reported.add(id);
      }
      seen.add(id);
    }
  }
  const assigned = new Set(pack.stories.flatMap((story) => [...story.ideaIds]));
  for (const id of cardIds)
    if (!assigned.has(id))
      issues.push({
        code: "orphan-card",
        recordId: id,
        message: `${id} does not belong to a story.`,
      });
  return issues;
}

export interface ContentCriterion {
  readonly metric: string;
  readonly actual: number;
  readonly target: number;
  readonly shortfall: number;
  readonly met: boolean;
}
function criterion(
  metric: string,
  actual: number,
  target: number,
): ContentCriterion {
  return {
    metric,
    actual,
    target,
    shortfall: Math.max(0, target - actual),
    met: actual >= target,
  };
}

/** Declared source kind is inventory metadata, not proof of rights or editorial review. */
export function buildContentReport(pack: ContentPackRecords) {
  const topics = [...new Set(pack.cards.map((card) => card.topic))].sort();
  const topicsByCardCount = Object.fromEntries(
    topics.map((topic) => [
      topic,
      pack.cards.filter((card) => card.topic === topic).length,
    ]),
  );
  const sourceKinds = {
    book: pack.stories.filter((story) => story.kind === "book").length,
    article: pack.stories.filter((story) => story.kind === "article").length,
    original: pack.stories.filter((story) => story.kind === "original").length,
  };
  const sourcedIds = new Set(
    pack.stories
      .filter((story) => story.kind !== "original")
      .flatMap((story) => [...story.ideaIds]),
  );
  const originalIds = new Set(
    pack.stories
      .filter((story) => story.kind === "original")
      .flatMap((story) => [...story.ideaIds]),
  );
  // Classify each catalog record once; sourced membership takes precedence if a future pack overlaps.
  const counts = {
    cards: pack.cards.length,
    stories: pack.stories.length,
    checks: pack.checks.length,
    topics: topics.length,
    sourceKinds,
    sourcedCards: pack.cards.filter((card) => sourcedIds.has(card.id)).length,
    originalCards: pack.cards.filter(
      (card) => !sourcedIds.has(card.id) && originalIds.has(card.id),
    ).length,
    unassignedCards: pack.cards.filter(
      (card) => !sourcedIds.has(card.id) && !originalIds.has(card.id),
    ).length,
    topicsByCardCount,
  };
  const issues = validateContentPack(pack);
  const previewCriteria = [
    criterion("cards", counts.cards, 30),
    criterion("topics", counts.topics, 5),
    criterion("stories", counts.stories, 6),
    criterion("bookStories", sourceKinds.book, 2),
    criterion("articleStories", sourceKinds.article, 1),
  ];
  const launchCriteria = [
    criterion("cards", counts.cards, 300),
    criterion("stories", counts.stories, 50),
    criterion("topics", counts.topics, 8),
    criterion("sourcedStories", sourceKinds.book + sourceKinds.article, 30),
    criterion("bookStories", sourceKinds.book, 15),
    ...topics.map((topic) =>
      criterion(`topic:${topic}`, topicsByCardCount[topic], 20),
    ),
  ];
  return {
    counts,
    issues,
    preview: {
      met: issues.length === 0 && previewCriteria.every((item) => item.met),
      criteria: previewCriteria,
    },
    proposedLaunch: {
      met: issues.length === 0 && launchCriteria.every((item) => item.met),
      criteria: launchCriteria,
    },
  };
}
