# Final40 sync defaults for owner review

2026-11-30. **DESIGN PROPOSAL — no adoption or implementation authorization.**
Assignment baseline: `2794f37`, `work/final-40`, 200 outcomes, supplied by root;
not independently checked with Git. This document owns no task credit. It
supplements S231/S232/S233/S235/S236/S237; their blockers remain until root records
owner choices, reconciles the specifications and obtains the reviews below.

## Proposed decisions

Every row is a separable owner choice. Accepting the direction does not approve
dependencies, migration, hosting or production use.

| ID  | Proposed default                                             | Consequence / required approval                    |
| --- | ------------------------------------------------------------ | -------------------------------------------------- |
| D1  | Account-free, verified existing-device enrollment; MLS group | No server-assisted recovery; pairing review        |
| D2  | MLS suite `0x0001`; library-managed nonces and epochs        | New MLS dependency/bindings and security review    |
| D3  | RFC 9421 Ed25519 HTTP signatures plus scoped bearer          | New authentication/session specification           |
| D4  | Five-minute request identity; 30-day retained receipt        | Late unknown outcomes require reconciliation       |
| D5  | 90-day absence horizon; authenticated snapshot before GC     | Offline peers may require fresh enrollment         |
| D6  | Transactional library, outbox and MLS state                  | Storage migration; native SQLite/web IndexedDB     |
| D7  | Local application data stays plaintext; secrets isolated     | Explicit local privacy consent; key-storage review |
| D8  | Foreground delivery; bounded queues; freeze on ambiguity     | No background or loss-free delivery promise        |

## Membership, recovery and rollback

**Standard guarantees.** RFC 9420 specifies authenticated MLS group evolution
and application-message protection. RFC 9750 explains that credential
authentication and infrastructure policy remain application responsibilities;
neither document authenticates Noodlepip's user by itself.
([MLS protocol](https://www.rfc-editor.org/rfc/rfc9420.html),
[MLS architecture](https://www.rfc-editor.org/rfc/rfc9750.html), read 2026-11-30.)

**Our proposal.** First device creates the trust anchor; every later enrollment
requires an existing administrator's explicit approval. On the intended devices,
scan the full credential/KeyPackage fingerprint and compare the resulting group
epoch authenticator. Use MLS Add/Commit/Welcome, single-use KeyPackages and a
ten-minute pending invitation; a QR image conveys verified material, not an
invented key-exchange protocol. Do not offer a short typed-code fallback until a
reviewed PAKE profile exists. Bind a separate HTTP public key and unique writer
incarnation to each approved credential in authenticated group state.
Mirror service permissions through administrator-signed enrollment/role events
binding the MLS commit digest; peers verify both views. Exact event encoding and
atomic transition with the delivery log remain integration blockers.

Propose at most five active devices. Administrators enroll/revoke devices and
retire the whole sync scope; writers change content and export locally held
plaintext. Every client enforces these roles. Initial device is administrator;
role changes need an existing administrator. No managed account or escrow in
this version. Losing all trusted devices loses sync decryption and deletion
authority; ordinary user-held library exports remain separate recovery copies.
Owner acceptance of that loss policy is essential.

Persist the accepted epoch, transcript/epoch authenticator, roster, snapshot
digest and applied operation frontier together. Reject older epochs, changed
history at an already accepted identity, or snapshots behind that frontier.
Membership commits serialize against the current head; competing commits require
explicit refetch and reconstruction. Compare authenticated checkpoints between
devices during pairing/reconnection; disagreement freezes sync.

This detects rollback relative to retained trusted state. It cannot establish
freshness after every trusted copy is rolled back, or detect every server split
view. Propose fresh enrollment after restore/reinstall, never restoration of a
live writer identity. An owner requiring stronger hostile-server freshness must
approve an independent witness/transparency design; this proposal supplies no
such guarantee.

## Cipher, nonce state and actual platform fit

Propose suite `0x0001`: X25519, HKDF-SHA256, AES-128-GCM and Ed25519. Use MLS
PrivateMessage and its specified key schedule, nonce derivation and reuse guard;
never construct a parallel group-wide AES counter scheme. MLS requires
persistent sender-generation state. Its generation is distinct from the
application's operation sequence. Retrying sends the identical stored MLS bytes.
([RFC 9420 §§6.3, 9, 17.1](https://www.rfc-editor.org/rfc/rfc9420.html), read
2026-11-30.)

Persist updated sending/receiving MLS state atomically with outgoing bytes or
incoming effects. Failed/unknown persistence discards the in-memory MLS instance
and reloads committed state before further encryption. No packet, log or callback
may expose speculative ciphertext. Old-epoch pending operations become
quarantined export material: retire that writer incarnation and require reviewed
fresh enrollment before sending new operations. This deliberately favors
revocation over transparent offline replay; the owner must accept the friction.

Installed `expo-crypto` **58.0.9** actually exports AES-GCM, caller-supplied nonce
bytes, AAD and SHA-256: see `node_modules/expo-crypto/src/aes/{index.ts,aes.types.ts}`
and `src/Crypto.ts`. It does not supply MLS or the full suite. Its synchronous
`getRandomBytes` contains a development `Math.random` fallback; exclude that
path from security material. SDK documentation confirms AES support, correcting
any assumption that Expo only hashes.
([Expo Crypto 58](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/), read
2026-11-30.)

OpenMLS is a concrete evaluation candidate, not a selected dependency. Its
source lists suite support and SQLite/WASM facilities, but iOS, Android and WASM
targets are built without upstream runtime testing. No Expo-compatible binding,
shared transaction integration, audit suitability or license/dependency approval
is established here.
([OpenMLS source](https://github.com/openmls/openmls), read 2026-11-30.)

## Canonical authentication and retry identity

Propose RFC 9421 `ed25519` signatures using a dedicated HTTP key. Cover
`@method`, `@target-uri`, `authorization`, group, epoch and protocol-version
headers; mutations additionally cover exact `if-match`, `idempotency-key`,
`content-type` and `content-digest`. Reject duplicate critical headers, unexpected
queries, encoded path aliases and unapproved origins. Verify the external HTTPS
target before proxy rewriting. Require `created`, `expires`, `keyid`, `alg` and
a fresh signature nonce, with five-minute validity and 60-second clock tolerance.
([RFC 9421](https://www.rfc-editor.org/rfc/rfc9421.html), read 2026-11-30.)

Use SHA-256 Content-Digest over exact uncompressed UTF-8 body bytes. Propose
RFC 8785 JCS for envelope/receipt objects; reject duplicate JSON keys, invalid
Unicode and unknown fields before use. MLS authenticated data binds protocol
version, group, epoch, writer, sequence, context, Lamport value and operation kind;
decrypted content repeats these fields and must match. The server checks the
outer HTTP signature; peers verify the MLS sender and these bindings.
([RFC 9530](https://www.rfc-editor.org/rfc/rfc9530.html),
[RFC 8785, Informational](https://www.rfc-editor.org/rfc/rfc8785.html), read
2026-11-30.)

Separate stable request identity from renewable transport signatures. Immutable
request fields include ID, issue/expiry times, principal, group, epoch, method,
target, precondition and action payload; store their JCS SHA-256 fingerprint.
Put identity metadata inside signed content; generate 256-bit random request IDs
when flushing, not when creating offline operations.
After authentication, identical retained retries return the original receipt
before head comparison; changed reuse returns 409. Refresh bearer/signature
without changing identity. New execution after identity expiry is forbidden.

Propose 15-minute scoped bearers obtained through a one-use signed server
challenge. Enrollment/login/challenge wire contracts are missing from S236 and
must be added before completeness. Credential presence alone grants no scope.

## Receipts, expiry and deletion

Propose immutable receipts containing protocol version, receipt/request IDs,
request fingerprint, principal, group/epoch, operation identities and envelope
digests, committed head/cursor, outcome, commit time and retention deadline.
Retain 30 days. Use detached JWS over canonical receipt bytes, protected
`alg=Ed25519`, `kid` and protocol-specific `typ`, a pinned operator key and
reviewed rotation. RFC 9864 replaces polymorphic `EdDSA` with `Ed25519`
([JWS Appendix F](https://www.rfc-editor.org/rfc/rfc7515.html#appendix-F),
[RFC 9864](https://www.rfc-editor.org/rfc/rfc9864.html), read 2026-11-30).
An HTTP signature protects transport separately. No receipt claims peer delivery,
plaintext validation, physical erasure or compliance.

For a retired scope, retain only retry-verification keys, permission-at-retirement
and fingerprints/receipts for that window. Its receipt-only authorization accepts
a fresh device signature without a live bearer, solely to retrieve an identical
committed result. This is an explicit exception requiring OpenAPI changes. After
expiry, return 410 without disclosure or mutation. Fresh request identity is
required for any new delete, together with current authority/head/confirmation.
Never recycle group IDs. An expired unknown push is reconciled by operation
identity/digest against authenticated state; it is never blindly regenerated.

Propose immediate live retirement, backups expiring within 30 days and operational
logs within seven days. These are operator policy proposals requiring hosting
approval, not observed retention or legal conclusions.

## Horizons, bounds and snapshots

Propose H = 90 days since an acknowledged authenticated checkpoint, measured by
the operator. Passing H expires upload eligibility; retirement must also become
authenticated group state before collection. Collect tombstones only after a
durable authenticated snapshot and acknowledgements from every remaining active
replica. No administrator available means no collection. Server timestamps alone
cannot authorize peers to forget deletion history.

A current administrator produces a snapshot manifest binding schema, roster,
epoch authenticator, complete causal frontier, tombstones and chunk digests.
Transfer snapshot chunks through current-epoch MLS messages. Receivers verify all
chunks and atomically install only a nonregressing snapshot. Stale devices keep
local content for reviewed export; fresh enrollment obtains this snapshot.
Manifest encoding, new-member bootstrap and compaction correctness still require
worked traces and review.

Keep S236's 1 MiB request, 50-operation push, 100-operation/1 MiB pull limits;
cap the **entire decoded MLS message** at 65,536 bytes, plaintext at 49,152 bytes.
Reject oversize operations before local commit; snapshot chunks fit the same cap.
Use canonical unpadded base64url and byte limits before parsing. Propose 32 vector
entries, identifiers ≤64 ASCII characters, nesting ≤16 and headers ≤16 KiB.
Re-enrollment history exceeding the vector bound requires checkpoint compaction,
never silent truncation.

Application sequences, Lamport clocks and cursors are canonical decimal strings
in `[0, 9007199254740991]`, checked before conversion; increments at maximum fail.
Epochs use integers `[0, 2147483647]` even though MLS encodes uint64. Never coerce
arbitrary MLS uint64 to JavaScript Number. Generations remain library-owned uint32;
propose rotation before 65,536 messages per sender/epoch, subject to expert AEAD
budget review. Ratchet lookahead/skipped-key storage cap at 1,024; exceeding it
requires checkpoint recovery rather than unbounded derivation.

## Atomic local commit and feasibility

Propose one transactional module owning **every** mutating path: edits, grades,
restore, recovery, remote apply, reset and content reconciliation. Allocate
application sequence, validate resulting library, insert immutable outbox bytes,
update MLS state and save the library in one transaction. Publish only after
commit. Receipt persistence precedes transactional pruning. No-op mutations
allocate nothing. Crash before commit leaves neither effect nor sequence; crash
after commit resends existing bytes. Unknown commit outcome triggers transaction-ID
lookup on reopen. Missing/corrupt rows freeze writes; no inferred abort or skip.
This replaces S237's two-key intent scheme and resolves OPEN-1/2 by proposal.

Native default: approved Expo SQLite migration; web: IndexedDB transactions,
since Expo's exclusive transaction method is unavailable on web. IndexedDB 3.0
is currently a Working Draft, not a durability promise. Async crypto must finish
before opening an IndexedDB write transaction; a stored revision check rejects
stale prepared output. SDK SQLite also warns ordinary async transactions can
capture unrelated queries.
([Expo SQLite 58](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/),
[IndexedDB](https://www.w3.org/TR/IndexedDB/), read 2026-11-30.)

For the lightweight server, propose local-disk SQLite WAL, `synchronous=FULL`,
`BEGIN IMMEDIATE`, bounded busy retries and one transaction for head comparison,
per-group cursor, unique writer/sequence, fingerprints and receipts. WAL still has
one writer; filesystem durability and capacity need qualification. Require SQLite
3.51.3 or a documented WAL-reset-fix backport before WAL use.
([SQLite WAL](https://www.sqlite.org/wal.html),
[synchronous](https://www.sqlite.org/pragma.html#pragma_synchronous), read
2026-11-30.)

Propose outbox cap: 1,000 operations or 8 MiB, whichever first. Full means visible
mutation refusal; reading/export remain available. OPEN-3 default is plaintext
local application data, including recovery material; no local encryption claim.
Protect MLS/signing secrets separately: native wrapping key in SecureStore and
authenticated encrypted state in the transaction; web key policy needs explicit
review. SecureStore has no web target and is not a cross-store transaction
([SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), read 2026-11-30).
Propose 128 MiB ciphertext per server group and 16 MiB additional client sync
state; overflow blocks growth, never silently collects history. Benchmark all caps.

## What still blocks completion

Owner adoption, dependency/binding qualification, secret-storage profile and
existing-data migration approval are mandatory. Root must integrate exact pairing,
challenge, signature, receipt-only retry, snapshot and incarnation-retirement
contracts. Before implementation, independent expert/security review must examine
credential bootstrap, split views, rollback, restored/cloned writers, nonce-state
atomicity, revocation and expiry. Prove crash/lost-receipt traces and establish
convergence/compaction invariants; S235's remaining merge choices are not decided
here. Fault injection, native lifecycle, multi-tab races, quota, disk-full and
backup-restore qualification remain future evidence. No builds, tests or runtime
acceptance were performed for this document.
