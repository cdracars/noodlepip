#!/usr/bin/env node
// Builds the bundled, text-only starter ContentPack from the live domain arrays.
// Output is deterministic: object keys are sorted, arrays keep catalog order, and
// the manifest's size and SHA-256 describe the exact payload.json bytes.
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ideas } from "../src/domain/catalog.ts";
import { checks } from "../src/domain/checks.ts";
import { parseCompatibleContentPack } from "../src/domain/content-pack-payload.ts";
import { stories } from "../src/domain/stories.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packId = "noodlepip-starter";
const packVersion = "1.0.0";
const packTitle = "Noodlepip starter pack";
const packDescription = "Bundled text-only starter cards, stories and checks.";
const packLicense = "MIT";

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
if (
  args.length !== 0 &&
  !(args.length === 2 && args[0] === "--out" && args[1].trim().length > 0)
) {
  console.error(
    "Usage: node scripts/build-starter-pack.mjs [--out <directory>]",
  );
  process.exit(1);
}
const outDir =
  args.length === 2 ? resolve(args[1]) : join(root, ".expo", "starter-pack");

const appVersion = JSON.parse(
  await readFile(join(root, "package.json"), "utf8"),
).version;

const payloadText = `${JSON.stringify(
  canonical({ formatVersion: 1, cards: ideas, stories, checks, media: [] }),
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
  cardCount: ideas.length,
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

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, "payload.json"), payloadBytes);
await writeFile(
  join(outDir, "manifest.json"),
  `${JSON.stringify(canonical(manifest), null, 2)}\n`,
);
console.log(
  `Starter pack ${packId} ${packVersion}: ${ideas.length} cards, ${stories.length} stories, ${checks.length} checks, ${payloadBytes.length} bytes, sha256 ${sha256}`,
);
