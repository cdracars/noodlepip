# Remaining product work and swarm dispatch

Baseline: Noodlepip 0.8 at `74d965e`. This backlog decomposes the remaining [product specification](../../product-spec.md) and [parity ledger](../parity-ledger.md). The earlier [100-outcome milestone](../hundred-item-push.md) remains completed historical evidence; these are new S001–S240 tasks, not recycled completion credit.

Read the [task index](tasks.md) first, then retrieve only the selected assignment with `node scripts/swarm-backlog.mjs brief Snnn`. Full criteria live in three authoritative files: [product](product-tasks.json), [content](content-tasks.json) and [platform](platform-tasks.json). [Progress](progress.json) records verified completion separately. A task is a cohesive outcome with its own acceptance checks, rather than one agent per checkbox or test assertion.

Readable criteria views are generated for [product tasks](product.md), [content and interactive tasks](content.md) and [platform tasks](platform.md). They include research, verification and decision work as well as implementation; 240 work items does not mean 240 new features. Definitions can be amended or split when a prerequisite resolves an unknown.

## Execution contract

1. Root checks the current source and prerequisite evidence, then assigns a bounded wave of independent tasks. `node scripts/swarm-backlog.mjs wave 6` proposes a wave excluding recorded dependencies, gates, shared batches and overlapping candidate file paths. It does not launch agents, infer permission, or resolve semantic overlap between differently named files. Root checks those before dispatch.
2. Each assignment receives one ID, its outcome, acceptance criteria, exclusive files, upstream interfaces and verification seam. Root records its owner in `progress.json` under `claimed` before dispatch, retains the launch receipt, and clears the claim only after collecting or cancelling the work through its owning tool. A prerequisite that is missing returns the task to planning. Shared schema, catalog assembly, navigation and persistence changes have one integration owner; downstream tasks wait for that interface. Independent research can run while implementation waits.
3. Use Claude Haiku or Gemini Flash for narrow, well-defined tasks after provider availability is checked. Use an available stronger model for architecture, persistence, integration and independent review. Use native ChatGPT delegation for same-provider tasks. Follow the current tool's concurrency limits and completion instructions. Hundreds of queued tasks are drained in waves; hundreds of writers do not edit the same tree at once.
4. Test behavioral changes through the three agreed interfaces: public discovery/learning rules, LibraryStore save/restore, and real app journeys. Work one failing behavior to green at a time. Physical-device checks require the actual device. Source inspection, a JS export and browser emulation each get their own evidence labels.
5. Owner handoff states files, red/green commands and results, unresolved objections and limits. Root integrates, runs the affected whole journeys and required checks/exports, then records actual completion evidence. Root commits and pushes maintained work before calling the batch complete. The task list itself never proves feature delivery.

The candidate file lists identify likely ownership, not permission to edit every file at once. Refresh them before launch. Root owns the manifest/index/progress files while owners implement assigned code. Only root runs coordinated exports and browser servers. Code changes are small vertical slices; test cases travel with the feature instead of being counted as separate feature delivery.

## Gates and readiness

`ready` means no recorded unfinished dependency or gate. It remains a planning judgment to confirm against current source. `dependency` means an earlier task must finish. Decision, device, signing, rights and hosting gates retain their reasons in each task. Choosing a model does not clear a gate.

After an actual decision or rights/device prerequisite is established, root records its source in progress/evidence and amends the task's gate before claiming implementation. A safe research proposal can proceed without authorizing the later backend, payment or publication it examines. A branch choice authorizes only its selected branch, not every dependent option.

Engineering and research within the existing local-first preview can proceed. Paid services, accounts/hosted community, publishing, copied assets, public-launch quantity commitments and signed distribution retain their existing product/permission requirements. Design work may prepare a concrete result for a later decision. A publicly visible repository or a source URL is not a new license grant.

This is a decomposition of the remaining vision, not a claim that all optional capabilities have implementation approval or that it exhausts unknown competitor behavior. Content truth, usefulness and device usability still require appropriate review. New gaps can amend the backlog without manufacturing tasks to preserve a count.

## Commands

Run from the repository root:

```powershell
node scripts/swarm-backlog.mjs check
node scripts/swarm-backlog.mjs wave 6
node scripts/swarm-backlog.mjs brief S001
node scripts/swarm-backlog.mjs render
```

The structural check validates IDs, field shape, dependency references/cycles and completion evidence presence. It cannot establish factual correctness, independence of tasks, source rights, usability or native acceptance. Render updates the human-readable index from the authoritative task files and progress; maintain task details there rather than editing the generated table.

## First-wave evidence and review

S022, S052 and S071 are implemented. The coordinated run passes 154 domain tests and 128 Chromium journeys, TypeScript, zero-warning ESLint and web/iOS/Android JavaScript exports. Their recorded red/green observations and limits are in progress.json. This is browser/export evidence, not physical-device acceptance.

An independent read-only review of the product/content plan found duplicated existing invariants, semantic sample-approval cycles, unconditioned lab branches, a missing clipboard dependency and an old-text archive prerequisite. Root corrected those before accepting the queue. Root also revised platform proposals to distinguish actual device checks, measured performance from proposed budgets, supported SDK research from guessed APIs, and reviewable security/submission proposals from guarantees. The backlog still requires source/ownership review at dispatch; structural validation is deliberately narrower than design review.

## Version 0.10 delivery

The next Claude/Gemini/ChatGPT wave closes 19 more outcomes: discovery reasons/unseen/session previews, story search/citations/return context, private writing management and continuous foreground story listening. There are now 38 completed of 240 tasks. Root verified 180 domain tests, 179 Chromium journeys and web/iOS/Android JavaScript exports; see [validation](../../validation.md) for observed RED/GREEN and device limits. Generated readiness counts are in [the task index](tasks.md).

## Version 0.11 checkpoint

The next integrated Claude/Gemini/ChatGPT wave records **53 more completed outcomes, 91 of 240 total**. The generated [task index](tasks.md) is the authority for current readiness; the checkpoint has 30 ready tasks and 51 waiting on dependencies, alongside the explicit decision, device, rights, hosting and signing gates. These are cohesive outcomes, including research and foundations, not 91 independent product features or full parity.

Root verified 279 domain tests, 232 Chromium journeys against a fresh production web export, and successful iOS/Android JavaScript exports. The additional settled-feed journey verified alignment and caught a clipped narrow-screen control, now fixed. [Validation](../../validation.md#version-011-swarm-checkpoint) records the observed red/green cycles, integration corrections, controlled browser boundaries and native limits. New foundations do not imply working downloadable packs, text-following narration, translated UI or hosted sync.

S091 and S100 have partial candidate surveys in progress.json, not completion credit or cleared rights. Exact-edition/contributor/territorial evidence and source/sample decisions remain open. Root removed unsupported worldwide public-domain and CERN-document licensing claims. A structured provenance record, a source URL and passing validation never replace those decisions.

The checkpoint adds one original seasons clip and lab while the catalog stays at 116 cards, 22 stories and 80 checks. Scope and source rights remain per-task checks at dispatch. Continue with independent ready work in bounded waves; retain device, signing, paid-service and source-approval gates until their actual prerequisites are established.

## Version 0.12 delivery

Sixteen more outcomes bring the total to107/240. The wave adds original Snow/Webb story diagrams, single-card engine-boundary highlighting, stale recall draft copying, stronger editable-input boundaries and corrected card-flip expansion metadata. Existing public-card copying and publisher navigation consent were verified rather than duplicated. Manual metadata/device-fixture tools, check-format warnings, header-art coverage and offline EAS profile validation support delivery.

Root verified299 Node domain tests,278 Playwright tests (268 browser journeys and ten pure Webb-rule cases), type/lint/content/backlog checks and web/iOS/Android JavaScript exports. [Validation](../../validation.md#version-012-swarm-checkpoint) records corrections, sources and limits. Physical devices, signing, source/sample approvals and hosted scope remain separate. Missing-voice auto-substitution is decision-gated because it changes the established explicit voice choice.

## Version 0.15 checkpoint

The latest preview work records 127 of 240 outcomes. It adds public-only history
report previews, optional outgoing UTM omission, session-only recall limits and
reduced-motion sheets. Schema 6 and catalog/media counts are unchanged. The
starter generator and image-cache audit remain partial work, not installed packs
or verified cache eviction. See [validation](../../validation.md) for exact local
checks, corrected harness assumptions and native limits. Continue independent
work through the generated task index; completion totals include reviewed designs
and verification as well as product features.

## Versions 0.16 and 0.17

v0.16 records 130 outcomes and passed [exact-commit CI](https://github.com/cdracars/noodlepip/actions/runs/46328021175), including 393 Node tests, 328 Playwright cases and all three JavaScript exports. Its frozen build remains the phone preview while later work is verified. It adds Library removal undo and independent reflection editing.

v0.17 records 134 outcomes: the optional reading ruler, narration interruption contract, Release D source reconciliation and a remote deletion/export proposal. That total includes research/design; it is not a count of new product features. RTL stays partial and now depends on S223 because the app lacks a real locale/direction launch path. See [validation](../../validation.md) for the final checks and remaining limits.

## Version 0.18

v0.18 records 139 of 240 outcomes: source variety, plain-text draft import, the selected tides decision, its model and its screen. These represent three runtime features. Five labs are bundled; the 116 cards, 22 stories, 80 scheduled questions, schema 6 and dependencies are unchanged. The offline-sync queue proposal remains partial with unresolved commit, writer and representation contracts. See [validation](../../validation.md).

## Post-0.18 pack foundation

The reviewed starter payload contract and deterministic generator complete S184, bringing the record to 141 of 240. This is a development tool and parser, not installed content or publication approval. S236 and S237 remain partial; the phone remains on the frozen CI-verified v0.18 build.
