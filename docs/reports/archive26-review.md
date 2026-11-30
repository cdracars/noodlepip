# Archive/pack integration review

Reviewed 2026-11-30 against `3d1aabe8c71638d56fbd2967372bd4b4984e0720`, including WIP commit `9ab18f1` and the current working tree. This is a moving integration snapshot. The approved archive/pack decisions and S088–S090, S150, S183, S191–S199 and S229 supplied the specification boundary.

I read the Home learning guidance, application AGENTS.md and code-review skill. The parent's explicit no-subagent instruction overrides the skill's normal two-agent process; I assessed standards and specification directly. Only this report was written during review. No browser, exports, full suite, Git mutations or device work ran.

## Root reconciliation after the review

The two P2 findings below were reproduced and repaired. The history report has a real-catalog RED→GREEN regression; Settings/Library installed/missing navigation and existing history export passed a five-case browser check. Root also corrected the auxiliary Review lookups from P3. The complete check subsequently passed 841 Node cases. The review findings remain below as the original audit record, not unresolved current defects. Later backup-preview timing repair is recorded in [validation](../validation.md).

## Original findings

1. **P2 — Installed public pack learning disappears from the learning report.** `src/domain/history-export.ts:98–102` builds its public-title allowlist only from the bundled `ideas`. The Today preview has no DynamicCatalog argument. A public probe parsed the real local fixture with `parsePackFile`, opened it using `openDynamicCatalog`, and parsed a schema-11 Library containing one dated event for that available card. Result: `resolved: "available"`, one learning event, but report `ideas: []` for the exact UTC date. Include verified current catalog cards in the allowlist while continuing to exclude private ideas, absent-pack backup labels and reflections. The default bundle-only API can remain compatible.

2. **P2 — Settings history cannot open installed pack cards.** `src/app/settings.tsx:473` calls the static `findIdea(library, id)` in `IdeaEntry`. Installed qualified IDs therefore take the “An idea that is not in this version” branch and receive no reader link, even though the catalog resolves them. The dismissed section similarly uses the static lookup for its action label. Reproduce by reading/dismissing an installed card, then opening Settings history/dismissals. Use the current catalog, route available qualified IDs to their pack reader, and retain an explicitly unverified label plus placeholder link when missing. This finding is established by the resolver and deterministic source branch; I did not claim a browser run.

3. **P3 — Review's auxiliary labels still use the static lookup.** `src/app/(tabs)/review.tsx:879` and `:963` omit the current catalog when naming the next review and paused rows. An installed paused external card is labelled “Unavailable idea”; a next external review becomes “Your next idea”. The actual due queue and grading path use the catalog, so this is misleading navigation copy rather than data loss. Pass the available catalog to those label lookups.

The parent subsequently authorized separate bounded fixes for findings 1 and 2. Their verification belongs to that implementation handoff, not this review result.

Root also reports fixing the context-free grading guard after an actual RED and rerunning `revision-assessments` at 6/6. That is parent-reported correction evidence, distinct from the 108-suite snapshot I ran above.

## Checks and limits

The seven scoped suites `dynamic-catalog`, `editorial-content`, `pack-lifecycle`, `pack-references`, `revision-library`, `revision-assessments` and `content-preparation` passed **108/108**. Evidence: ignored `.expo/archive26-independent-review-tests.log`. The independent history-export public probe exited zero and produced the omission recorded above. No concrete failure was found in the inspected schema migration fences, reflection merge conflict rules, historical digest resolution, lifecycle retention/pruning order or queued Store preparation contract.

The Store preparation hook serializes verification with that Store's mutations; it does not make pack storage and Library storage one transaction, nor prevent another window from changing packs immediately after verification. Keep that limitation explicit. Browser notification messages carry a constant signal rather than private state. Read-only refresh preserves mounted controls; matching verified semantic snapshots reuse catalog identity and epoch.

## Remaining acceptance boundaries

- Native filesystem/device interruption, quota, power-loss and physical accessibility acceptance are not established by these Node suites or earlier JavaScript exports.
- Local file installation is the implemented lifecycle. No approved remote origin, automatic remote update discovery or redistribution approval is implied by S194/S198 UI.
- S229 source uses device-language preference and base-language matching with English fallback. Qualified human translation review remains separate; this review did not run its browser language-filter journeys.
- Whole-app checks, fresh exports, integrated browser regression and backup/push remain with root. This report awards no task count and makes no production, security, rights or device approval claim.
