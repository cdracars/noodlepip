# Editorial revision module interface

Foundation for S088/S089/S183; these features remain incomplete. The only seam
under test is `src/domain/editorial-revisions.ts`, agreed for this assignment.

- `encodeEditorialIdentity(unknown): string` validates `{packId, kind, itemId}`.
  Starter identities retain bare item IDs; external identities use
  `pack:<packId>:<kind>:<itemId>`. Personal IDs/pack ownership are reserved.
- `decodeEditorialIdentity(unknown, starterKind): EditorialIdentity` requires an
  explicit kind for bare starter IDs, never infers an external owner.
- `sealEditorialRevision(unknown, sha256): Promise<EditorialRevision>` takes
  `{identity, revision, editorial}`. It snapshots all provided editorial fields
  as canonical JSON and hashes the exact UTF-8 bytes through a trusted caller.
- `openEditorialArchive(unknown, sha256): Promise<EditorialArchive>` takes
  `{entries, current, retainedIndex}`. Entries contain `{identity, revision,
digest, text}`; current and retainedIndex contain revision references
  `{identity, revision, digest}`. All three arrays are required. Every entry is
  rehashed; accepted entries and returned lookup results are immutable.
  `lookup(unknown)` returns `unknown` for null legacy association, otherwise
  `available` with the exact verified entry, `missing-revision`, or `mismatch`.
  `historicalBytes` counts UTF-8 historical text plus canonical retained-index
  bytes (including `[]`). Duplicate entry pairs reject even when identical;
  conflicts with retained digests reject. Eight distinct revisions per item,
  including current entries and retained index pairs, and 8 MiB historical bytes
  are hard limits. Current must resolve exactly; no version inference occurs.

Canonical JSON sorts object keys recursively (UTF-16 lexical order), preserves
array order and rejects accessors, symbol/non-enumerable properties, non-JSON
values, sparse/extended arrays, non-finite numbers, malformed Unicode, cycles
and non-plain objects. It does not mutate or freeze caller objects. This module
validates JSON structure and identities, not editorial semantics: callers must
first validate complete ContentPackPayload content, including citations, ordered
answers, story membership and referenced media digests, then supply every
editorial field. SHA-256 proves byte integrity, not publisher authority.

This pure module validates one supplied archive snapshot. A future serialized
installer/store must carry forward the full retained index after uninstall,
include retained version/digest ledger storage in the same device budget, retain
required history on updates, and commit placement before registry publication.
This module does not implement those lifecycle guarantees, persistence, Library
associations, retirement, registry states, rollback or UI. It never manufactures
original text for an unknown or missing association. Errors expose fixed named
codes without input text.
