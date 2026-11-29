import { ideas } from "../src/domain/catalog.ts";
import { stories } from "../src/domain/stories.ts";
import { checks } from "../src/domain/checks.ts";
import { buildContentReport } from "../src/domain/content-pack-validation.ts";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--json")) {
  throw new Error("Usage: node scripts/content-report.mjs [--json]");
}
const report = buildContentReport({ cards: ideas, stories, checks });
if (args.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const { counts } = report;
  console.log(
    `Catalog: ${counts.cards} cards, ${counts.stories} stories, ${counts.checks} checks, ${counts.topics} topics.`,
  );
  console.log(
    `Story kinds: ${counts.sourceKinds.book} book, ${counts.sourceKinds.article} article, ${counts.sourceKinds.original} original.`,
  );
  console.log(
    `Cards: ${counts.sourcedCards} source-backed, ${counts.originalCards} original, ${counts.unassignedCards} unassigned.`,
  );
  for (const [name, bar] of [
    ["Preview inventory bar", report.preview],
    ["Proposed public-launch inventory bar", report.proposedLaunch],
  ]) {
    console.log(`\n${name}: ${bar.met ? "met" : "unmet"}`);
    for (const item of bar.criteria)
      console.log(
        `  ${item.metric}: ${item.actual} / ${item.target}; shortfall ${item.shortfall}`,
      );
  }
  console.log(`\nStructural issues: ${report.issues.length}`);
  for (const issue of report.issues)
    console.log(`  ${issue.code}: ${issue.message}`);
  console.log(
    "Inventory counts do not establish editorial review, source rights, learning outcomes, native acceptance or launch readiness.",
  );
}
