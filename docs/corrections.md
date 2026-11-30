# Correction register

Status: **rules implemented; two recorded wording entries (Release C and Release D) in the development catalog.** `seedCorrections` includes the exact-ID, dated editorial record below. The earlier candidate records still lack sufficient evidence. No correction-history UI or human-review claim is added.

Implementation: `src/domain/corrections.ts`, tested by 18 public-rule tests (`node --test src/domain/corrections.test.ts`).

## Entry shape

| Field               | Rule                                                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | Stable, starts with `corr-`, lowercase words and hyphens. Must not be reused; these rules enforce uniqueness only within the supplied register.    |
| `date`              | Real calendar date, `YYYY-MM-DD`.                                                                                                                  |
| `cardIds`           | One or more catalog card IDs, no duplicates.                                                                                                       |
| `checkIds`          | Check IDs, no duplicates. Each check must belong to a listed card.                                                                                 |
| `changeType`        | `wording`, `factual`, `source` or `retirement`.                                                                                                    |
| `reviewerRole`      | `author`, `editor`, `subject-expert` or `source-checker`. A role names a reviewer's function; it does not assert that a human reviewed the change. |
| `invalidatesReview` | Must be `true` for `factual` and `source`, and `false` for `wording` and `retirement`. A mismatch is rejected.                                     |

Unknown fields are rejected, so a misspelled key cannot pass silently.

## Review effect

- **Factual or source:** every listed check becomes a review flag, and every non-blank reflection on an affected card becomes a review flag. A factual or source entry must list **every** check on its affected cards, so none can be left unflagged by omission.
- **Wording:** changes text only. It produces no review flags.
- **Retirement:** recorded, with no review flags in this rule set. What retirement means for saved references and reflections is a separate decision (S088).

Flags are derived on read. Reflections, grades, learned state and schedules are never written by these rules.

## Public interface

```ts
import { ideas } from "./catalog.ts";
import { checks } from "./checks.ts";
import {
  buildCorrectionRegister,
  correctionReport,
  reviewFlagsFor,
  seedCorrections,
} from "./corrections.ts";

const catalog = { cards: ideas, checks }; // structural snapshot; no store access
const register = buildCorrectionRegister(seedCorrections, catalog); // throws CorrectionError
const flags = reviewFlagsFor(register, library.reviews); // reads ideaId + reflection
const history = correctionReport(register, catalog, {
  cardId,
  changeType,
  from,
  to,
});
// history.status: "unpopulated" | "recorded"; history.entries: newest first, ties by id
```

- `parseCorrectionEntry(input, catalog)` parses one unknown value and throws `CorrectionError`.
- `buildCorrectionRegister(inputs, catalog)` parses all entries and rejects duplicate IDs.
- `reviewFlagsFor(register, reflections)` returns `{ kind, id, correctionId, changeType }` rows.
- `correctionReport(register, catalog, query)` validates the query and returns sorted rows. The UI should show history only when `status === "recorded"`.

`CorrectionError.code` is one of: `malformed-entry`, `unexpected-field`, `invalid-id`, `duplicate-entry-id`, `invalid-date`, `unknown-change-type`, `unknown-reviewer-role`, `empty-card-list`, `duplicate-reference`, `unknown-card`, `unknown-check`, `check-card-mismatch`, `check-not-listed`, `invalidation-mismatch`, `invalid-query`.

## Source evidence for seed entries

Each candidate was checked against the repository's own records. None met all three requirements (exact affected IDs, a date and a reviewer role).

1. **Wright second pass** (`docs/release-b-provenance.md`, "Claim support and second-pass factual review (2026-11-29)"). The card `discovery-b-wright-december-flights` (check `check-b-wright-december-flights`) records that a second-pass correction removed the uncited verb "stalled". The section is dated 2026-11-29, but the correction is not dated separately, and the reviewer is not named. Whether removing an uncited verb is a factual or wording change is not decided in the record. **Not established.**
2. **Release A test-surveillance claim** (`docs/release-a-provenance.md`, row `plates-earthquakes`). The row says "Independent review corrected the test-surveillance claim." The slug corresponds to `discovery-a-plates-earthquakes`, which exists. The row gives no date. The reviewer is not identified, and the document's section "Check review and open limits" says independent human editorial review "remain[s] open." **Reviewer identity and change date not established.** Independent AI review and pending independent human review are different claims.
3. **Discovery editorial corrections** (`docs/discovery-content.md`, "Independent editorial corrections before preview"). This section names the Shelley, Epictetus, Darwin, Snow and Webb cards by topic rather than by ID. It gives no date and names no reviewer. **Not established; the affected IDs are not exact.**

To populate the register, a future correction needs: the exact card and check IDs as they appear in source, the date the change was made, the reviewer's role as recorded by whoever reviewed it, and a change type decided against the rules above. A record that only describes an edit in prose does not qualify.

## Recorded Release C correction history

### Release C wording correction, 2026-11-30

`releaseCCorrections` in `src/domain/release-c-corrections.ts` (re-exported by `release-c.ts`) records:

```json
{
  "id": "corr-release-c-james-method-option",
  "date": "2026-11-30",
  "cardIds": ["discovery-c-james-method-before-verdict"],
  "checkIds": ["check-c-james-method-before-verdict"],
  "changeType": "wording",
  "reviewerRole": "editor",
  "invalidatesReview": false
}
```

The fresh [S096 source review](release-c-second-pass.md) found an ambiguous
wrong option: using a shared method to choose a shared answer could describe a
reasonable next action. Root replaced option c with “Take agreement on the
method as agreement on a schedule” and aligned its rationale: agreement on
inquiry does not settle the schedule or priorities. Key a, the approved card
body and James's source claim are unchanged. Role `editor` identifies root's
AI-assisted editorial function; no human or expert credential is asserted.

The entry is included in `seedCorrections` when its card and check join the development catalog under S098. Tests validate it through both the isolated Release C snapshot and the public catalog register, and confirm it creates no review flags. The data module avoids coupling the correction rules to the full editorial assembly. An empty supplied register still returns `unpopulated`.

## Limits

- It does not establish factual accuracy, source rights or editorial review of any card.
- It does not make `wording` corrections change content at runtime. Those edits are made in source and described here.
- `invalidatesReview` records the editorial consequence of a change. It does not check that the change was actually reviewed.
- Date validation is structural. It does not reject a future date, because the rules take no clock.
- Retirement semantics belong to S088, which is gated on a decision.

## Integration notes for the owning root

- `seedCorrections` is the current catalog entry point. Unintegrated future releases must use an explicit draft catalog until their IDs are available. Rules do not read the store or any file.
- A future correction-history UI can call `correctionReport` and render `status` as shown. S088 is the separate, decision-gated retired-card/tombstone task; this module does not implement it.
- Review flags are for editorial and reader notices. Wiring them into the check or reflection UI is a separate integration step.

## Release D locator clarification — 2026-11-30

`corr-release-d-bush-link-locator` affects card `discovery-d-bush-connect-notes` and check `check-d-bush-connect-notes`. Change type: `wording`; reviewer role: `source-checker` (a fresh Codex AI comparison, not a human appointment); `invalidatesReview: false`. The same Bush work and URL remain. The citation and claim-map wording now names sections 6–7: association and the proposed memex in section 6, explicit item linking at the opening of section 7. No historical claim, card body, option, key or explanation changed. The seed register includes this exact-ID entry for the development catalog.
