import { encodeEditorialIdentity } from "./editorial-revisions.ts";
import type { Library } from "./library.ts";
import type { PackFile } from "./pack-file.ts";
import type { LibraryStore } from "./storage.ts";
import {
  mergePackVersionReferences,
  mergeRetiredCardReferences,
  parseExternalCardReferences,
} from "./pack-references.ts";

/** Portable display metadata only. The caller supplies a freshly confirmed
 * installed release; this function cannot establish public retirement authority.
 * Unknown identities and replacements are never added to the private library.
 */
export function rememberPackRetirements(
  library: Library,
  file: PackFile,
): Library {
  const known = new Set(
    parseExternalCardReferences(library.externalCards).map((row) => row.id),
  );
  const incoming = file.tombstones.flatMap((row) => {
    if (row.kind !== "card") return [];
    const ideaId = encodeEditorialIdentity({
      packId: file.manifest.packId,
      kind: "card",
      itemId: row.itemId,
    });
    return known.has(ideaId)
      ? [
          {
            ideaId,
            title: row.title,
            reason: row.reason,
            retirementRevision: row.retirementRevision,
            replacement: row.replacement,
          },
        ]
      : [];
  });
  if (!incoming.length) return library;
  const retiredCards = mergeRetiredCardReferences(
    library.retiredCards,
    incoming,
  );
  const packVersions = mergePackVersionReferences(library.packVersions, [
    {
      packId: file.manifest.packId,
      version: file.manifest.version,
      digest: file.releaseDigest,
    },
  ]);
  return JSON.stringify(retiredCards) ===
    JSON.stringify(library.retiredCards) &&
    JSON.stringify(packVersions) === JSON.stringify(library.packVersions)
    ? library
    : { ...library, retiredCards, packVersions };
}

/** Two separate commits: public installation must already be confirmed. Fresh
 * preparation and the private stale-byte guard run inside the Library queue.
 */
export async function recordPackRetirementsToStore(
  store: LibraryStore,
  expected: PackFile,
  getConfirmed: (packId: string) => PackFile | undefined,
  prepare?: () => Promise<void>,
): Promise<void> {
  const { packId, version } = expected.manifest;
  const digest = expected.releaseDigest;
  await store.update((library) => {
    const confirmed = getConfirmed(packId);
    if (
      !confirmed ||
      confirmed.manifest.packId !== packId ||
      confirmed.manifest.version !== version ||
      confirmed.releaseDigest !== digest
    )
      throw new Error(
        "The confirmed installed release changed. Reopen its current file before recording private retirement metadata.",
      );
    return rememberPackRetirements(library, confirmed);
  }, prepare);
}
