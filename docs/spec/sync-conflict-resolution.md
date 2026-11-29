# Sync conflict resolution: proposal

S235; baseline `fbd1871`. Design only: no code, schema, stored state, keys, accounts, services or dependencies. Open choices are labelled OPEN-n. No owner approval is recorded.

## Current behavior

`mergeLibraries` (`src/domain/backup.ts`) is a manual, current-preferring merge. It is not a CRDT: reflections concatenate in argument order, `import-N` suffixes depend on order, and a review tie keeps the current row. Deleted collections return when an older backup is merged. This proposal does not change that merge.

The parser (`src/domain/library.ts`) enforces timestamp, step and attempt bounds, including: `dueAt > lastReviewedAt` when `lastReviewedAt` is set, and `attempts = 0` exactly when `lastReviewedAt` is null. There is no fixed interval ladder. Edited personal ideas and legacy schedules can have any due time after the last review. Grading "again" sets the next due one day out, not the prior interval.

## Operations and receipts

Each mutation is an operation `{replica, seq, ctx, lamport}`, where `ctx` is the version vector at creation, ordered by [Lamport's happened-before relation](https://lamport.azurewebsites.net/pubs/time-clocks.pdf). Identity is `(replica, seq)`; reapplying is a no-op.

A fresh enrollment gets a new replica ID and starts its own sequence. It never reuses a cloned backup writer's `seq`.

A receipt means the peer authenticated the operation, validated it, and stored it durably. An HTTP 200 alone is not a receipt. Receipts allow queue pruning and garbage collection; they do not create a global order.

## Deterministic IDs

- New collections get `c-` plus the creating operation ID; `pocket` keeps its permanent ID.
- Name collisions get a display suffix derived from the collection ID. Stored names are not rewritten.
- A personal-idea fork's ID derives from its origin ID and forking operation ID.

## Collections

The observed-remove membership rule below is **our proposal**, not verified against a published section.

- Membership: a removal deletes only the membership tags it has observed. A concurrent add survives.
- Collection delete writes a tombstone. A concurrent add into a deleted collection is **OPEN-1**: drop it, or resurrect the collection.
- Rename is a last-writer-wins register by collection ID, ordered by operation identity. The losing name stays in history.
- Reorder uses a per-item position key; the key scheme and its bound are **OPEN-2**.
- Removing a membership never deletes the idea. Editing an idea never restores a removed membership.

## Dated learning

`learnedAt` is the minimum over an idea's causal learning events. Minimum is commutative, associative and idempotent. Clock trust is **OPEN-3**.

## Private ideas and reflections

- If one version descends from another, the descendant wins without a fork.
- Concurrent versions are kept as forks with separate IDs. No last-writer-wins, and no concatenation of incompatible text.
- A concurrent delete and edit keeps the edit as a fork.
- Reflections are annotations keyed by idea and revision, not fields of the schedule row. Adopting `reflectionRevision` is **OPEN-4**.

## Schedule projection

The projection holds `dueAt`, `lastReviewedAt`, `attempts` and the step for the next grade. Reflections are stored separately, so a reflection merge cannot alter a schedule. Grades are never replayed serially: replaying one device's grade on another's would double-promote the step.

**Preservation.** Every unique causal grade is retained. Concurrent grades produce nondominated branches, and none is discarded by a wall-clock winner.

**Primary.** One branch is shown as primary, chosen deterministically from logical operation identity (not wall-clock time). The others stay retained.

**Attempts.** Attempts are kept per branch, not as one global total. The aggregate policy is **OPEN-5**.

Worked examples, from base `B0 = {attempts 0, last null, due 0}` created by `markRead` on day 0:

1. **Compatible.** The phone grades "remembered" on day 5, giving `P = {attempts 1, last d5, due d6}`. The desktop has only `B0`, an ancestor of `P`. Result: `P`. Nothing is derived beyond the grade.
2. **Concurrent.** The phone grades on day 5 (`P`). An offline laptop grades on day 6 from `B0` (`L = {attempts 1, last d6, due d7}`). Neither descends from the other. Both branches are retained; the primary is chosen by operation identity. The day-5 grade is not hidden, and no global attempts total is written.
3. **Stale.** The desktop row is `B0` (due 0), and the phone row is `P`. Since `B0` is an ancestor of `P`, the result is `P`. A minimum-`dueAt` merge would instead give due 0 with last d5. That is invalid and resurrects completed work.

Legacy rows have no causal context. Each is a single branch of unknown position, kept beside causal branches rather than merged into them.

## Garbage collection and stale peers

A tombstone or branch may be collected only after a durable snapshot exists and every active replica has receipted it, or after an explicit revocation or absence horizon **H** (**OPEN-6**).

A stale peer returning from beyond H is quarantined, its content exportable, and never merged silently. Storage budgets are **OPEN-7**; overflow blocks the write visibly.

## Literature and limits

- Lamport, "Time, Clocks, and the Ordering of Events in a Distributed System" ([PDF](https://lamport.azurewebsites.net/pubs/time-clocks.pdf)). General logical ordering.
- Shapiro, Preguiça, Baquero and Zawirski, "Conflict-free Replicated Data Types" ([INRIA RR-7687](https://www.lip6.fr/Marc.Shapiro/papers/RR-7687.pdf)). General strong-eventual-consistency conditions.

These are background sources, not proof that this app converges. Operations are ciphertext under [sync-encryption-spec](sync-encryption-spec.md); rollback protection needs the authenticated version protocol described there.

## Open choices

- **OPEN-1** Concurrent add into a deleted collection: drop, or resurrect.
- **OPEN-2** Reorder key scheme and bound.
- **OPEN-3** `learnedAt` clock policy: trust device time, or clamp to receipt time.
- **OPEN-4** Adopt `reflectionRevision` on schema 7.
- **OPEN-5** Aggregate attempts policy across branches.
- **OPEN-6** Absence horizon H and revocation rule.
- **OPEN-7** Storage budgets.

No owner decision on any item is recorded here.
