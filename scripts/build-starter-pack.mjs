#!/usr/bin/env node
// Builds the bundled, text-only starter ContentPack from the live domain arrays.
// Output is deterministic: object keys are sorted, arrays keep catalog order, and
// the manifest's size and SHA-256 describe the exact payload.json bytes.
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ideas, starterIdeas } from "../src/domain/catalog.ts";
import { checks } from "../src/domain/checks.ts";
import { parseCompatibleContentPack } from "../src/domain/content-pack-payload.ts";
import { parsePackFile } from "../src/domain/pack-file.ts";
import { stories } from "../src/domain/stories.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packVersion = "1.0.0";
const packLicense = "MIT";
const contentSource =
  "https://github.com/cdracars/noodlepip/blob/main/docs/content.md";

/** Recursively sorts object keys so the same data always serializes to the same bytes. */
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key])]),
    );
  }
  return value;
}

const args = process.argv.slice(2);
const originalsOnly = args[0] === "--originals-only";
if (originalsOnly) args.shift();
if (
  args.length !== 0 &&
  !(args.length === 2 && args[0] === "--out" && args[1].trim().length > 0)
) {
  console.error(
    "Usage: node scripts/build-starter-pack.mjs [--originals-only] [--out <directory>]",
  );
  process.exit(1);
}
const outDir =
  args.length === 2
    ? resolve(args[1])
    : join(root, ".expo", originalsOnly ? "originals-only-pack" : "starter-pack");

const packId = originalsOnly ? "noodlepip-originals" : "noodlepip-starter";
const packTitle = originalsOnly
  ? "Noodlepip Originals"
  : "Noodlepip starter pack";
const packDescription = originalsOnly
  ? "Six original series and 36 practical reads for local rights review."
  : "Bundled text-only starter cards, stories and checks.";
const packCards = originalsOnly ? starterIdeas : ideas;
const packStories = originalsOnly
  ? stories.filter((story) => story.kind === "original")
  : stories;
const packChecks = originalsOnly ? [] : checks;

if (originalsOnly) {
  const storyCardIds = packStories.flatMap((story) => story.ideaIds);
  const originalCardIds = new Set(starterIdeas.map((card) => card.id));
  if (
    packStories.length !== 6 ||
    packStories.some(
      (story) =>
        story.author !== "Noodlepip Editorial" || story.sourceUrl !== contentSource,
    ) ||
    starterIdeas.length !== 36 ||
    storyCardIds.length !== 36 ||
    new Set(storyCardIds).size !== 36 ||
    storyCardIds.some((id) => !originalCardIds.has(id))
  ) {
    throw new Error(
      "The originals-only candidate must match the six documented first-party stories and their 36 practical reads.",
    );
  }
}

const appVersion = JSON.parse(
  await readFile(join(root, "package.json"), "utf8"),
).version;

const payloadText = `${JSON.stringify(
  canonical({
    formatVersion: 1,
    cards: packCards,
    stories: packStories,
    checks: packChecks,
    media: [],
  }),
  null,
  2,
)}\n`;
const payloadBytes = Buffer.from(payloadText, "utf8");
const sha256 = createHash("sha256").update(payloadBytes).digest("hex");
const manifest = {
  packId,
  version: packVersion,
  title: packTitle,
  description: packDescription,
  sizeBytes: payloadBytes.length,
  sha256,
  license: packLicense,
  cardCount: packCards.length,
  minAppVersion: appVersion,
  language: "en",
};

// Throws a named error before any output is created or overwritten. The payload
// is judged as decoded from the exact bytes that are hashed and written.
parseCompatibleContentPack(
  manifest,
  JSON.parse(payloadBytes.toString("utf8")),
  appVersion,
);

let localPackText;
let localPackLicense;
if (originalsOnly) {
  localPackLicense = await readFile(join(root, "LICENSE"));
  const localPack = {
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest,
    payloadText,
    language: "en",
    attribution: { label: "Noodlepip Editorial", url: contentSource },
    revisions: [
      ...packCards.map(({ id }) => ({ kind: "card", itemId: id, revision: 1 })),
      ...packStories.map(({ id }) => ({ kind: "story", itemId: id, revision: 1 })),
    ],
    tombstones: [],
  };
  localPackText = `${JSON.stringify(canonical(localPack), null, 2)}\n`;
  await parsePackFile(localPackText, appVersion, async (bytes) =>
    createHash("sha256").update(bytes).digest("hex"),
  );
}

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, "payload.json"), payloadBytes);
await writeFile(
  join(outDir, "manifest.json"),
  `${JSON.stringify(canonical(manifest), null, 2)}\n`,
);
if (localPackText && localPackLicense) {
  await writeFile(join(outDir, "noodlepip-originals.json"), localPackText);
  await writeFile(join(outDir, "LICENSE"), localPackLicense);
}
console.log(
  `Starter pack ${packId} ${packVersion}: ${packCards.length} cards, ${packStories.length} stories, ${packChecks.length} checks, ${payloadBytes.length} bytes, sha256 ${sha256}`,
);
