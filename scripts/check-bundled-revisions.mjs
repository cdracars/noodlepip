import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { ideas } from "../src/domain/catalog.ts";
import { checks } from "../src/domain/checks.ts";
import { stories } from "../src/domain/stories.ts";
import { createEditorialContent } from "../src/domain/editorial-content.ts";
import { openEditorialArchive } from "../src/domain/editorial-revisions.ts";

const path = new URL(
  "../src/domain/bundled-editorial-index.json",
  import.meta.url,
);
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--initialize"))
  throw new Error(
    "Usage: node scripts/check-bundled-revisions.mjs [--initialize]",
  );
const sha256 = async (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
let raw;
try {
  raw = await readFile(path, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (raw === undefined) {
  if (args[0] !== "--initialize")
    throw new Error("The committed bundled revision index is missing.");
  const declarations = [
    ...ideas.map((card) => ({ kind: "card", itemId: card.id, revision: 1 })),
    ...stories.map((story) => ({
      kind: "story",
      itemId: story.id,
      revision: 1,
    })),
    ...checks.map((check) => ({
      kind: "check",
      itemId: check.id,
      revision: 1,
    })),
  ];
  const entries = await createEditorialContent(
    { formatVersion: 1, cards: ideas, stories, checks, media: [] },
    "noodlepip-starter",
    declarations,
    sha256,
  );
  const index = {
    entries,
    current: entries.map(({ identity, revision, digest }) => ({
      identity,
      revision,
      digest,
    })),
    retainedIndex: [],
  };
  await openEditorialArchive(index, sha256);
  await writeFile(path, JSON.stringify(index, null, 2) + "\n", { flag: "wx" });
  console.log(
    `Initialized ${entries.length} exact editorial snapshots. Legacy private associations remain unknown.`,
  );
} else {
  if (args.length)
    throw new Error(
      "Initialization cannot overwrite an existing revision index.",
    );
  const index = JSON.parse(raw);
  const archive = await openEditorialArchive(index, sha256);
  const declarations = index.current.map((row) => ({
    kind: row.identity.kind,
    itemId: row.identity.itemId,
    revision: row.revision,
  }));
  const current = await createEditorialContent(
    { formatVersion: 1, cards: ideas, stories, checks, media: [] },
    "noodlepip-starter",
    declarations,
    sha256,
  );
  for (const entry of current) {
    const { identity, revision, digest } = entry;
    const found = archive.lookup({ identity, revision, digest });
    if (found.status !== "available" || found.entry.text !== entry.text)
      throw new Error(
        "Bundled editorial bytes changed under an indexed revision. Preserve the prior snapshot and record an explicit increased revision before release.",
      );
  }
  console.log(
    JSON.stringify({
      gate: "exact-bundled-editorial-revisions",
      items: current.length,
      historicalBytes: archive.historicalBytes,
    }),
  );
}
