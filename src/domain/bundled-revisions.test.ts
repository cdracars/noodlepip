import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import index from "./bundled-editorial-index.json" with { type: "json" };
import { ideas } from "./catalog.ts";
import { checks } from "./checks.ts";
import { stories } from "./stories.ts";
import {
  createEditorialContent,
  type EditorialRevisionDeclaration,
} from "./editorial-content.ts";
import { openEditorialArchive } from "./editorial-revisions.ts";

test("the committed bundle index preserves exact validated bytes for every shipped editorial identity", async () => {
  const sha256 = async (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  const declarations = index.current.map(
    (row): EditorialRevisionDeclaration => {
      const kind = row.identity.kind;
      if (kind !== "card" && kind !== "check" && kind !== "story")
        throw new Error("Invalid indexed kind.");
      return { kind, itemId: row.identity.itemId, revision: row.revision };
    },
  );
  const entries = await createEditorialContent(
    { formatVersion: 1, cards: ideas, stories, checks, media: [] },
    "noodlepip-starter",
    declarations,
    sha256,
  );
  assert.equal(entries.length, 328);
  const archive = await openEditorialArchive(index, sha256);
  for (const entry of entries) {
    const { identity, revision, digest } = entry;
    assert.deepEqual(archive.lookup({ identity, revision, digest }), {
      status: "available",
      entry,
    });
  }
  assert.equal(index.current.length, 328);
});
