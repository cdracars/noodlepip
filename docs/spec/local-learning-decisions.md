# Next local learning controls: decisions for review

Prepared 2026-11-29 for S041, S042 and S079. **All three policies approved by Cody on 2026-11-30; implemented in schema 7; coordinated validation passes (see docs/validation.md).** These are local features. They add no account, service or content-rights decision. The task briefs reserve the following behavior choices for Cody before portable state changes.

## Collection descriptions: S041

- Each collection can have a private description of up to 500 UTF-16 units, using the editor's existing character-count convention. Default is empty. Keep oversized drafts intact, show the count and block Save until corrected. Do not truncate.
- Existing collection matching during backup merge stays unchanged: the permanent Pocket matches its role, and other names match case-insensitively.
- If matching descriptions are identical, keep one. If only one is nonblank, keep it. If both are nonblank and different, reject the merge before writes and identify the collection. Keep both source libraries available so the user can choose/edit deliberately. Do not concatenate or silently overwrite private text.
- A newly imported collection keeps its description. Explicit Replace restores the selected backup. Descriptions are not included in ordinary public card/source sharing.

## Pinned collections: S042

- Allow up to three pinned collections other than the permanent Pocket. Pocket keeps its existing role and position and does not use one of the three slots.
- Pinned collections appear before unpinned collections. Both groups retain their existing relative custom order. Pinning does not rewrite collection order.
- Store unique valid collection IDs in `preferences.pinnedCollectionIds`, default `[]`. Deleting a collection removes its pin.
- Merge retains the current library's pin choices, including an empty list. Newly imported collections do not become pinned automatically. Explicit Replace restores the backup's pin choices. This follows current-preference retention rather than inventing a sync conflict model.

## Paused recall: S079

- A user can pause an existing recall item until they explicitly resume it. Store `Review.suspended`, default `false`. Pausing does not delete the idea, reflection or saves and does not create a grade or learning event.
- Paused items stay in backups and a visible paused-items list, but are excluded from due queues and their counts. Their schedules remain stored.
- On explicit resume, use the later of the saved due time and the current time. A future review keeps its date; an overdue review becomes due now. Keep step, attempts and last-reviewed time unchanged.
- During merge, if either matching review is paused, keep it paused. Preserve the existing schedule-row selection rule separately. This conservative rule can restore an older pause after a deliberate resume; the user can explicitly resume again after merge. Replace restores the chosen backup's suspension state.

## Shared implementation conditions

Use one coordinated portable-library migration for the approved subset, with one owner for parser, backup and Store changes. Proposed field shapes are `Collection.description: string`, `preferences.pinnedCollectionIds: string[]` and `Review.suspended: boolean`. Defaults must preserve old behavior.

Measure migration/canonicalization growth before setting the new size cap. Include near-limit old backups, compact numeric encodings, Unicode, invalid fields, stale drafts, merge/recovery and failed-write/retry cases. Keep old-format bounds explicit. A new feature must not silently drop old data to fit. Existing recovery-journal limits remain constraints; do not promise that all large restore combinations will fit.

For the full three-control option, measured canonical default growth is 17 units per collection description, 18 per review suspension flag and 25 for the empty pinned-ID preference. At today's bounds of 100 collections and 216 possible reviews, the maximum default delta is 5,613 UTF-16 units. A proposed canonical cap is therefore 540,736 + 5,613 = 546,349. Compute the review allowance from actual catalog size plus the 100-personal-idea limit, not a hardcoded catalog count. The current v6 parser already bounds canonical serialization as well as raw input. These figures cover default migration only; new description text still uses the shared total budget, and existing recovery-journal limits still apply. Verify this with actual migration tests before adopting it. A descriptions/pins-only approval needs a separately computed smaller delta.

Only report successful saves after the Store confirms persistence. Keep mounted drafts through failure. Do not interpret a thrown adapter write as proof that no physical bytes changed.

No schema number is reserved by this proposal. The unimplemented revision-archive proposal must be rebased if this migration uses the next number. Revision snapshots, tombstones, sync semantics and translation rollout are outside this approval.

Approval can cover all three controls or only descriptions and pins. Unselected work keeps its gate. Approval of these local policies does not approve unrelated hosted services or external content.
