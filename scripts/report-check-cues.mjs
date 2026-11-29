// Read-only report of comprehension-check answer-cue distributions.
// Usage: node scripts/report-check-cues.mjs [--json] [--fixture <file.json>]
// No network access, writes or content changes. Flagged cues are formatting
// heuristics for human review, not factual or learning validation.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { auditCheckFormats } from "../src/domain/check-format-audit.ts";

const SOURCE_FILES = [
  "src/domain/checks.ts",
  "src/domain/release-a.ts",
  "src/domain/release-b.ts",
  "src/domain/discovery-content.ts",
];
const CUES = ["unique-longest", "unique-qualifier", "unique-terminal-period"];
const EXTREME_KEYS = [
  "longestUnique",
  "longestTied",
  "shortestUnique",
  "shortestTied",
  "middle",
  "allEqual",
];
const LIMITS = [
  "Flagged cues come from auditCheckFormats: lexical and formatting heuristics for human review. They are not factual, semantic or learning validation, and an unflagged check may still leak its answer.",
  "Coverage: full = every idea in the story has a check; fragment = some but not all ideas have checks; none = no linked checks, including a story with no ideas.",
  "Longest and shortest compare trimmed code-point lengths of option labels. Ties are counted as tied; a check whose options all match in length counts only as allEqual.",
  "Percentages are null when their denominator is zero.",
  "Source lines are found by searching local source files for the check ID, the authored suffix or the idea ID; null means not located.",
  "Read-only. Node may print a MODULE_TYPELESS_PACKAGE_JSON notice on stderr when it imports the source .ts modules.",
];

class UsageError extends Error {}

function parseArgs(argv) {
  const options = { json: false, fixture: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--fixture") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--"))
        throw new UsageError("--fixture needs a file path.");
      options.fixture = value;
      index += 1;
    } else {
      throw new UsageError(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function invalid(message) {
  throw new Error(`Invalid fixture: ${message}`);
}

function parseFixture(value) {
  if (!value || typeof value !== "object")
    invalid("top level must be an object.");
  if (!Array.isArray(value.stories)) invalid("stories must be an array.");
  if (!Array.isArray(value.checks)) invalid("checks must be an array.");
  const stories = value.stories.map((story, index) => {
    if (!story || typeof story.id !== "string")
      invalid(`story ${index} needs a string id.`);
    if (
      !Array.isArray(story.ideaIds) ||
      !story.ideaIds.every((id) => typeof id === "string")
    )
      invalid(`${story.id} ideaIds must be an array of strings.`);
    return {
      id: story.id,
      title: typeof story.title === "string" ? story.title : story.id,
      kind: typeof story.kind === "string" ? story.kind : "fixture",
      ideaIds: [...story.ideaIds],
    };
  });
  const checks = value.checks.map((check, index) => {
    if (
      !check ||
      typeof check.id !== "string" ||
      typeof check.ideaId !== "string" ||
      typeof check.correctOptionId !== "string" ||
      !Array.isArray(check.options)
    )
      invalid(`check ${index} needs id, ideaId, options and correctOptionId.`);
    const options = check.options.map((option) => {
      if (
        !option ||
        typeof option.id !== "string" ||
        typeof option.label !== "string"
      )
        invalid(`${check.id} has an option without a string id and label.`);
      return { id: option.id, label: option.label };
    });
    return {
      id: check.id,
      ideaId: check.ideaId,
      options,
      correctOptionId: check.correctOptionId,
    };
  });
  return {
    mode: "fixture",
    stories,
    checks,
    ideaCount: new Set(stories.flatMap((story) => story.ideaIds)).size,
  };
}

async function loadCatalog() {
  const { ideas } = await import("../src/domain/catalog.ts");
  const { stories } = await import("../src/domain/stories.ts");
  const { checks } = await import("../src/domain/checks.ts");
  return {
    mode: "catalog",
    stories: stories.map((story) => ({
      id: story.id,
      title: story.title,
      kind: story.kind,
      ideaIds: [...story.ideaIds],
    })),
    checks: checks.map((check) => ({
      id: check.id,
      ideaId: check.ideaId,
      options: check.options.map((option) => ({
        id: option.id,
        label: option.label,
      })),
      correctOptionId: check.correctOptionId,
    })),
    ideaCount: ideas.length,
  };
}

function codePoints(label) {
  return [...label.trim()].length;
}

function percent(part, whole) {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10;
}

function extremeKey(check) {
  const lengths = check.options.map((option) => codePoints(option.label));
  const keyed = check.options.find(
    (option) => option.id === check.correctOptionId,
  );
  const keyedLength = codePoints(keyed.label);
  const longest = Math.max(...lengths);
  const shortest = Math.min(...lengths);
  if (longest === shortest) return "allEqual";
  if (keyedLength === longest)
    return lengths.filter((length) => length === longest).length > 1
      ? "longestTied"
      : "longestUnique";
  if (keyedLength === shortest)
    return lengths.filter((length) => length === shortest).length > 1
      ? "shortestTied"
      : "shortestUnique";
  return "middle";
}

function slotCounts(checks, optionIds) {
  return Object.fromEntries(
    optionIds.map((id) => [
      id,
      checks.filter((check) => check.correctOptionId === id).length,
    ]),
  );
}

function storyReport(story, context) {
  const { checksByIdea, cuesByCheck, optionIds } = context;
  const linked = story.ideaIds.flatMap(
    (ideaId) => checksByIdea.get(ideaId) ?? [],
  );
  const checkedIdeas = story.ideaIds.filter(
    (ideaId) => (checksByIdea.get(ideaId) ?? []).length > 0,
  ).length;
  const ideaCount = story.ideaIds.length;
  const coverage =
    checkedIdeas === 0
      ? "none"
      : checkedIdeas === ideaCount
        ? "full"
        : "fragment";
  const extremes = Object.fromEntries(EXTREME_KEYS.map((key) => [key, 0]));
  for (const check of linked) extremes[extremeKey(check)] += 1;
  const flagged = linked
    .filter((check) => cuesByCheck.has(check.id))
    .map((check) => ({
      checkId: check.id,
      ideaId: check.ideaId,
      cues: CUES.filter((cue) => cuesByCheck.get(check.id).includes(cue)),
      source: null,
    }));
  return {
    id: story.id,
    title: story.title,
    kind: story.kind,
    ideaCount,
    checkedIdeas,
    checkCount: linked.length,
    coverage,
    coveragePercent: percent(checkedIdeas, ideaCount),
    slots: slotCounts(linked, optionIds),
    longest: { unique: extremes.longestUnique, tied: extremes.longestTied },
    shortest: { unique: extremes.shortestUnique, tied: extremes.shortestTied },
    middle: extremes.middle,
    allEqual: extremes.allEqual,
    flaggedChecks: flagged.length,
    flaggedPercent: percent(flagged.length, linked.length),
    cues: Object.fromEntries(
      CUES.map((cue) => [
        cue,
        flagged.filter((item) => item.cues.includes(cue)).length,
      ]),
    ),
    flagged,
  };
}

function coverageTotals(stories, coverage, optionIds) {
  const group = stories.filter((story) => story.coverage === coverage);
  return {
    stories: group.length,
    checks: group.reduce((sum, story) => sum + story.checkCount, 0),
    slots: Object.fromEntries(
      optionIds.map((id) => [
        id,
        group.reduce((sum, story) => sum + story.slots[id], 0),
      ]),
    ),
  };
}

function analyse(input) {
  // Throws on an unresolvable answer key, so a malformed check is never summarized.
  const audit = auditCheckFormats(input.checks);
  const cuesByCheck = new Map();
  for (const warning of audit.warnings)
    cuesByCheck.set(warning.checkId, [
      ...(cuesByCheck.get(warning.checkId) ?? []),
      warning.cue,
    ]);
  const optionIds = [
    ...new Set(
      input.checks.flatMap((check) => check.options.map((option) => option.id)),
    ),
  ].sort();
  const checksByIdea = new Map();
  for (const check of input.checks)
    checksByIdea.set(check.ideaId, [
      ...(checksByIdea.get(check.ideaId) ?? []),
      check,
    ]);
  const storyIdeaIds = new Set(input.stories.flatMap((story) => story.ideaIds));
  const stories = input.stories.map((story) =>
    storyReport(story, { checksByIdea, cuesByCheck, optionIds }),
  );
  const orphanCheckIds = input.checks
    .filter((check) => !storyIdeaIds.has(check.ideaId))
    .map((check) => check.id)
    .sort();
  return {
    mode: input.mode,
    totals: {
      stories: stories.length,
      ideas: input.ideaCount,
      checks: input.checks.length,
      fullStories: stories.filter((story) => story.coverage === "full").length,
      fragmentStories: stories.filter((story) => story.coverage === "fragment")
        .length,
      zeroCheckStories: stories.filter((story) => story.checkCount === 0)
        .length,
      orphanChecks: orphanCheckIds.length,
    },
    zeroCheckStoryIds: stories
      .filter((story) => story.checkCount === 0)
      .map((story) => story.id),
    orphanCheckIds,
    stories,
    byCoverage: Object.fromEntries(
      ["full", "fragment", "none"].map((coverage) => [
        coverage,
        coverageTotals(stories, coverage, optionIds),
      ]),
    ),
    limits: LIMITS,
  };
}

async function attachSources(report) {
  const flagged = report.stories.flatMap((story) => story.flagged);
  if (flagged.length === 0) return;
  const files = await Promise.all(
    SOURCE_FILES.map(async (file) => ({
      file,
      lines: (
        await readFile(new URL(`../${file}`, import.meta.url), "utf8")
      ).split(/\r?\n/),
    })),
  );
  const find = (needle) => {
    const quoted = `"${needle}"`;
    for (const { file, lines } of files) {
      const index = lines.findIndex((line) => line.includes(quoted));
      if (index >= 0) return { file, line: index + 1 };
    }
    return null;
  };
  // The idea ID is deliberately not searched: it also names the idea definition,
  // so it would point reviewers at the card rather than the check.
  for (const item of flagged) {
    const slug = item.ideaId.replace(/^discovery-(?:[ab]-)?/, "");
    item.source = find(item.checkId) ?? find(slug);
  }
}

function formatPercent(value) {
  return value === null ? "n/a" : `${value}%`;
}

function formatText(report) {
  const { totals } = report;
  const lines = [
    `Check cue distribution report (${report.mode} mode)`,
    `Stories ${totals.stories} | ideas ${totals.ideas} | checks ${totals.checks} | full ${totals.fullStories} | fragment ${totals.fragmentStories} | zero-check ${totals.zeroCheckStories} | orphan checks ${totals.orphanChecks}`,
    "",
    "Per story (keyed-slot counts; longest and shortest ties explicit):",
  ];
  for (const story of report.stories) {
    lines.push(
      `- ${story.id} [${story.kind}] ${story.coverage} checks ${story.checkCount}/${story.ideaCount} (${formatPercent(story.coveragePercent)})`,
    );
    lines.push(
      `    slots ${Object.entries(story.slots)
        .map(([id, count]) => `${id}=${count}`)
        .join(
          " ",
        )} | longest unique ${story.longest.unique}, tied ${story.longest.tied} | shortest unique ${story.shortest.unique}, tied ${story.shortest.tied} | all-equal ${story.allEqual}, middle ${story.middle}`,
    );
    lines.push(
      `    flagged ${story.flaggedChecks} (${formatPercent(story.flaggedPercent)}) | ${CUES.map((cue) => `${cue} ${story.cues[cue]}`).join(", ")}`,
    );
  }
  lines.push(
    "",
    `Zero-check stories (${report.zeroCheckStoryIds.length}): ${report.zeroCheckStoryIds.join(", ") || "none"}`,
  );
  if (report.orphanCheckIds.length)
    lines.push(`Orphan checks (no story): ${report.orphanCheckIds.join(", ")}`);
  lines.push("", "Flagged checks for human review:");
  const flagged = report.stories.flatMap((story) => story.flagged);
  if (flagged.length === 0) lines.push("- none");
  for (const item of flagged) {
    const where = item.source
      ? `${item.source.file}:${item.source.line}`
      : "source not located";
    lines.push(`- ${item.checkId} [${item.cues.join(", ")}] ${where}`);
  }
  lines.push("", "Limits:");
  for (const limit of report.limits) lines.push(`- ${limit}`);
  return `${lines.join("\n")}\n`;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    process.stderr.write(
      `${error.message}\nUsage: node scripts/report-check-cues.mjs [--json] [--fixture <file.json>]\n`,
    );
    process.exitCode = 2;
    return;
  }
  try {
    const input = options.fixture
      ? parseFixture(
          JSON.parse(await readFile(resolve(options.fixture), "utf8")),
        )
      : await loadCatalog();
    const report = analyse(input);
    if (input.mode === "catalog") await attachSources(report);
    process.stdout.write(
      options.json
        ? `${JSON.stringify(report, null, 2)}\n`
        : formatText(report),
    );
  } catch (error) {
    process.stderr.write(`report-check-cues: ${error.message}\n`);
    process.exitCode = 1;
  }
}

await main();
