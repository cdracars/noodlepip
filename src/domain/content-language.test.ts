import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { parsePackFile } from "./pack-file.ts";
import { parseContentPackManifest } from "./content-pack-types.ts";
import { buildLocalPackFixture } from "../../tests/fixtures/local-content-pack.ts";

const hash = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
test("manifest language is canonical metadata while untagged legacy manifests stay byte-shaped", async () => {
  const file = JSON.parse(buildLocalPackFixture());
  delete file.manifest.language;
  const legacy = parseContentPackManifest(file.manifest);
  assert.equal(Object.hasOwn(legacy, "language"), false);
  const legacyFile = await parsePackFile(JSON.stringify(file), "0.25.0", hash);
  assert.equal(
    legacyFile.releaseDigest,
    "34672c399318176f3eec4039b9e39516377d302af2848c244183a08a36fc1e63",
  );
  const tagged = parseContentPackManifest({
    ...file.manifest,
    language: "es-es",
  });
  assert.equal(tagged.language, "es-ES");
  const compatible = await parsePackFile(
    JSON.stringify({
      ...file,
      manifest: { ...file.manifest, language: "EN-us" },
      language: "en-US",
    }),
    "0.25.0",
    hash,
  );
  assert.equal(compatible.manifest.language, "en-US");
  await assert.rejects(
    parsePackFile(
      JSON.stringify({
        ...file,
        manifest: { ...file.manifest, language: "es" },
        language: "en",
      }),
      "0.25.0",
      hash,
    ),
  );
  for (const language of ["", "not_a_tag", "en-", "x-private", 42])
    assert.throws(() =>
      parseContentPackManifest({ ...file.manifest, language }),
    );
});
