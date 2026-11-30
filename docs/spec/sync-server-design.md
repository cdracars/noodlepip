# Sync API framing: partial proposal (S236)

Baseline `e90113d`; root reconciliation 2026-11-29. The [OpenAPI 3.1 file](sync-server-api.yaml) is a bounded transport sketch, **not a complete implementable protocol**. All operations carry `x-implementation-blocked`. No server, account, keys, dependency or client schema is created. S236 stays partial; S237 is not unlocked.

## Scope and privacy

A future single-host service could retain encrypted causal operations and forward them to authorized devices. Encryption, origin authentication and membership would need a separately adopted protocol. The operator sees group/device identifiers, causal metadata, operation kind, size, addresses and timing. Clear routing fields are proposals, not an approved leakage budget. A hostile server may omit, replay or equivocate; its head tag and receipts do not solve client anti-rollback or prove convergence.

The four paths contain `/v1` exactly once. The example server domain is reserved and nonexistent. Pairing returns a not-implemented response while its protocol is unresolved; a public transport endpoint grants no enrollment authority. The protected operations require both proposed session and signature credentials in one OpenAPI security requirement. Neither a header's presence nor enrollment alone establishes scope permission. Account deletion requires separate authority. Signature canonicalization, group binding, freshness, membership and revocation remain blockers.

## Bounded framing

Propose push bodies of at most 1,048,576 uncompressed UTF-8 bytes and 50 operations; pairing/deletion bodies at most 4,096 bytes. Refuse compressed requests initially, enforce streaming limits before JSON parsing independently of Content-Length, and bound headers and nesting. These are engineering defaults, not measured capacity.

Each ciphertext has at most 65,536 decoded bytes including its authentication tag, not 65,536 plaintext bytes. URL-safe Base64 text bounds do not replace canonical decoding and decoded-length validation. Nonce and authenticator fields are opaque placeholders; their limits select no construction or nonce-reuse policy. Group, epoch, origin, sequence, context, kind, nonce and ciphertext all need authenticated binding before use.

Propose at most 32 causal-vector entries and ASCII identifiers of at most 64 characters. This peer bound needs an enrollment/retirement policy. Counters travel as canonical decimal strings, avoiding JavaScript rounding; enforce SQLite's signed 64-bit ceiling separately. Epochs are bounded safe integers. No skip marker is allowed: S237's crashed-intent sequence gap remains unresolved, so an implementation cannot invent an abort operation.

## Conditional mutations and retries

Push and the proposed POST deletion action require one exact strong If-Match tag. Wildcard is refused; missing preconditions return 428 and mismatches 412. The tag must bind group and epoch and never repeat after deletion or recreation. Deletion uses POST with defined JSON content rather than assuming interoperable DELETE-body semantics. The confirmation phrase is intent only, never authorization.

After authentication and permission checks, look up the retained request ID before evaluating a new head precondition. An identical committed retry returns its original receipt even after the head advanced. Bind the ID to principal, group, method, path, precondition and request fingerprint. Changed reuse returns 409. Also compare the original authenticated envelope for each `(group, replica, seq)`; a unique database constraint alone cannot distinguish a valid retry from identity collision. New operations follow the accepted writer sequence; a batch commits wholly or not at all.

Receipt identity, exact canonical digest bytes, expiry and retired-account retry authorization remain unresolved. Never execute an expired or unverifiable deletion as a fresh request. A retained receipt attests operator action; it does not prove physical erasure, peer delivery, plaintext validity or client convergence. Backup/log retention is a separate disclosed policy.

## Pull pagination

Pages are bounded by both 100 operations and 1,048,576 encoded response bytes, so a page can contain fewer than the requested limit. The next cursor is the last returned server sequence, not the global head; an empty page preserves the input cursor. A stale/pruned epoch returns 410 and requires a future authenticated snapshot protocol.

Do not use the group head as a paginated representation's HTTP cache validator. The draft therefore omits conditional 304 responses and returns private pages with `Cache-Control: no-store`. If the head is 100 but the first page ends at 20, the next request must consume 21 onward even if the head remains 100. The returned head tag is a future mutation precondition, not a reason to skip backlog.

## Single-host feasibility and limits

SQLite WAL permits concurrent readers with a single writer, subject to busy handling and filesystem constraints. A future transaction must atomically compare the head and commit operations, group head, fingerprints and retained receipts. Use a scope-qualified identity such as `(group, principal, method, path, requestId)`, not a globally unique request string alone. Define the cursor sequence consistently; a per-group counter is distinct from an AUTOINCREMENT value shared across groups.

This is a feasibility sketch, not a database implementation or durability result. Configure and test transaction mode, synchronous policy, crash recovery, disk-full behavior and backups. Retiring content cannot remove the anti-replay/membership state needed to prevent stale resurrection. No distributed-consensus, Byzantine-resilience, throughput or failover guarantee is made.

## Review and remaining work

Root corrected duplicated path prefixes, alternative bearer-only security, optional mutation preconditions, ambiguous head fields, unsafe retry wording, unsupported skip records, unbounded counters, 3.0-style nullable syntax and page/head caching. Draft RateLimit claims were replaced by explicitly application-specific advisory headers. Retry-After remains standard; Idempotency-Key framing is proposed, not an assertion of finalized standard adoption.

Remaining prerequisites are S231 crypto/nonce policy, S232 authenticated enrollment and anti-rollback, S233 permissions/receipt-retention/recovery, S235 snapshot/epoch rules and S237 local commit/sequence handling. Before completion, specify canonical signed bytes, replay and expiry traces, deleted-scope retries, authenticated snapshots and crash-safe transaction tests. YAML parsing and local-reference checks establish structure only, not OpenAPI conformance, protocol safety or implementation feasibility.

Primary references directly consulted: [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.0.html), [RFC9110](https://www.rfc-editor.org/rfc/rfc9110.html) sections 8.8.3, 9.3.5 and 13.1.1, [RFC6585](https://www.rfc-editor.org/rfc/rfc6585.html) sections 3-4, and [SQLite WAL](https://www.sqlite.org/wal.html). No draft expiry date is treated as its publication date.
