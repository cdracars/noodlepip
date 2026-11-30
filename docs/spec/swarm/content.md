# content task criteria

Generated from the authoritative JSON and progress; update those sources and run render. These are work items, including research and verification, rather than a count of new independent features.

## S081

**Typed provenance record and validator**

Add a pure validator in src/domain/content-provenance.ts for one provenance record per card, check, story and asset: author, editorial author, source URL, retrieval date, exact license, attribution, changes and jurisdiction note. It returns named field errors and never mutates content.

- A record missing source URL, retrieval date or license returns a named field error without throwing on unknown input.
- Running the validator over the existing discovery, release-A and release-B records returns a gap list rather than passing silently.

State: complete. Seam: rules. Effort: small. Batch: pipe-validation.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/content-provenance.ts`, `src/domain/content-provenance.test.ts`, `scripts/audit-content-provenance.mjs`, `docs/provenance-gaps.json`, `docs/content.md`.

Specification references: C04, G04, C01.

## S082

**Pack validation for duplicate, dangling and misordered records**

A pure function in src/domain/content-pack-validation.ts reports structured issues for duplicate card, story and check IDs, checks pointing to unknown ideas, story-order gaps and cards outside any story. Validation is read-only.

- Each issue code has a fixture that fails with that code and no other.
- The current catalog (116 cards, 22 stories, 80 checks) returns zero issues, asserted in a test rather than by hand.
- Validation never changes the bundled data it reads.

State: complete. Seam: rules. Effort: medium. Batch: pipe-validation.

Dependencies: [S081](content.md#s081).

Gate: none recorded.

Candidate ownership: `src/domain/content-pack-validation.ts`, `src/domain/content-pack-validation.test.ts`.

Specification references: C04, C05.

## S083

**Provenance gate wired into the check script**

Add scripts/check-content-provenance.mjs that fails when a bundled lesson video, poster, caption file or external source URL has no provenance record from content-provenance.ts, and add it to the npm check script beside the existing steps.

- A fixture with one video entry lacking its record fails and names that entry ID.
- The real entries in src/domain/videos.ts and src/ui/video-assets.ts pass.
- npm run check runs the new step and leaves the existing typecheck, lint, test and backlog steps unchanged.

State: complete. Seam: rules. Effort: small. Batch: pipe-validation.

Dependencies: [S081](content.md#s081), [S082](content.md#s082).

Gate: none recorded.

Candidate ownership: `src/domain/media-provenance.ts`, `src/domain/media-provenance.test.ts`, `scripts/check-content-provenance.mjs`, `package.json`.

Specification references: G04, R01.

## S084

**Source link checker with a dated report**

Add scripts/check-source-links.mjs. It fetches each cited source URL with a generic client identifier and writes status, final URL and retrieval date to a generated report. It stores no page body. It is run by hand and kept out of npm run check.

- Fixture URLs returning 200, 404 and a redirect are reported with those statuses and the final URL.
- The report contains no page content and no user-identifying header.
- A network failure is recorded for that URL only and the other URLs are still checked.

State: complete. Seam: research. Effort: small. Batch: pipe-tools.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `scripts/check-source-links.mjs`, `docs/content.md`.

Specification references: C04, G04.

## S085

**Content report against the preview and launch bars**

Add scripts/content-report.mjs. It counts cards, stories, topics, story kinds, sourced versus original items and checks, then compares them with the preview bar (30 cards, five topics, six stories, two book stories, one article story) and the proposed launch bar (300 cards, 50 stories, eight topics, at least 20 cards per topic, 30 identifiable-source stories, 15 book-based).

- A fixture reproduces the current counts, and the output shows each count beside the bar it is compared with.
- The preview bar reads as met, and the launch bar reads as unmet with an exact shortfall for each item.
- A --json option emits the same numbers for later automated tracking.

State: complete. Seam: rules. Effort: small. Batch: pipe-validation.

Dependencies: [S082](content.md#s082).

Gate: none recorded.

Candidate ownership: `scripts/content-report.mjs`, `src/domain/content-pack-validation.ts`, `src/domain/content-pack-validation.test.ts`.

Specification references: C05, D7.

## S086

**Subject-expert review protocol and sign-off fields**

Draft docs/content-review-protocol.md covering which subject each review covers, what a reviewer signs (source facts, explanations, distractors), how disagreement and corrections are recorded, and how the review is labeled. Add optional reviewer role, review date and scope fields to the provenance record. No reviewer names are entered. This task covers the protocol and optional record fields only, which may be implemented before expert appointment. Named sign-off, outreach and payment remain separately gated.

- The protocol separates source-fact checks, editorial application and expert sign-off.
- The new provenance fields are optional and covered by validator tests.
- The protocol states that agent review is never recorded as expert sign-off.

State: complete. Seam: research. Effort: small. Batch: pipe-review.

Dependencies: [S081](content.md#s081).

Gate: none recorded.

Candidate ownership: `docs/content-review-protocol.md`, `src/domain/content-provenance.ts`.

Specification references: C01, C04, G04.

## S087

**Correction register and review-invalidation rule**

Define src/domain/corrections.ts: a register entry holds ID, date, affected card and check IDs, change type (wording, factual, source, retirement), reviewer role and an invalidation flag. A factual or source change marks affected checks and reflections for review. A wording-only fix does not.

- A factual change flags each affected check for review and leaves unaffected checks untouched.
- A wording-only correction changes text without invalidating any review.
- An entry naming an unknown card ID is rejected with a named error.

State: complete. Seam: rules. Effort: medium. Batch: corrections-rules.

Dependencies: [S081](content.md#s081).

Gate: none recorded.

Candidate ownership: `src/domain/corrections.ts`, `src/domain/corrections.test.ts`, `docs/corrections.md`.

Specification references: C06, L04, C04.

## S088

**Retired-card tombstones in the library**

Retiring a card writes a tombstone with ID, title, reason and optional replacement ID. Saved references, collections and reflections keep resolving to an honest retired state, and every byte outside the changed entry is preserved.

- A library that saved a retired card opens that item as retired, with its collection membership intact.
- A failed tombstone write publishes no change and retries safely under fault injection.
- The schema change follows the migration rule in docs/architecture.md and has existing-data tests.

State: gated:decision. Seam: store. Effort: medium. Batch: corrections-store.

Dependencies: [S087](content.md#s087).

Gate: Approve retirement, missing-content and review-reconnection semantics before changing portable state; preserve saved text/references and old backups..

Candidate ownership: `src/domain/corrections.ts`, `src/domain/library.ts`, `src/domain/library.test.ts`, `src/domain/collections.ts`.

Specification references: C06, D02, D03.

## S089

**Revision IDs for bundled cards**

Give each bundled card, check and story a revision identifier that a correction increments. Personal reflections and recall reviews record the revision they were written against. Existing libraries retain an unknown revision until verified without changing any date, reflection or schedule.

- Cards have stable revision identities, and reflections retain the identity and original text snapshot required by the accepted bounded archive contract.
- Migration, backup/merge, missing-revision and size/failure paths preserve existing bytes and never silently reassign a reflection to updated text.

State: gated:decision. Seam: store. Effort: medium. Batch: corrections-store.

Dependencies: [S088](content.md#s088), [S146](content.md#s146).

Gate: Accept the bounded revision archive and migration/backup contract before adding immutable historical snapshots to portable state..

Candidate ownership: `src/domain/library.ts`, `src/domain/migration-v5.test.ts`, `src/domain/catalog.ts`, `src/domain/personal-ideas.ts`.

Specification references: C06, C07, D01, D02.

## S090

**Stale-revision reflection journey**

When a reflection's card has moved to a newer revision, show an honest earlier-text state with the old and current text, and offer keep, copy or discard. Nothing is reattached silently and no review date changes.

- Opening an affected reflection shows both revisions and exactly the three explicit actions.
- Choosing keep leaves the reflection on its original revision after reopening the app.
- Dismissing the warning changes no review date or schedule.

State: dependency. Seam: journey. Effort: medium. Batch: corrections-ui.

Dependencies: [S089](content.md#s089).

Gate: none recorded.

Candidate ownership: `tests/personal.spec.ts`, `tests/continuity.spec.ts`, `src/app/personal.tsx`, `src/ui/card-interaction.tsx`.

Specification references: L04, C06, C07.

## S091

**Research: philosophy and creativity source candidates**

Compile 12 to 15 candidate primary works in philosophy and creativity with edition, translation status, public-domain basis by jurisdiction, URL check result and fit to a book or article story. Record a work as verified only after its cited passage is read. Mark everything else unverified in docs/release-c-sources.md.

- Each candidate has a URL check from the S084 method or is marked unchecked.
- Modern translations and anthologies are excluded or flagged as not usable.
- No candidate is recorded as verified from search snippets alone.

State: complete. Seam: research. Effort: medium. Batch: rel-c-sources.

Dependencies: [S084](content.md#s084).

Gate: none recorded.

Candidate ownership: `docs/release-c-sources.md`.

Specification references: C04, C05, G06.

## S092

**Decision: approve the Release C source mix**

Cody approves which candidate works become stories, the topic and kind mix, and the representative five-card sample. No Release C drafting beyond the sample starts until this decision is recorded.

- A named Release C source list records its intended topics, primary-source editions and verification plan.
- The source mix is explicitly accepted before sample drafting; representative sample approval is a separate gate before bulk drafting.

State: complete. Seam: research. Effort: small. Batch: rel-c-sources.

Dependencies: [S091](content.md#s091).

Gate: Cody approved the five-work mix and James sample drafting on 2026-11-30, then separately approved the finished James sample as the model for broader drafting. Publication remains separate..

Candidate ownership: `docs/release-c-sources.md`.

Specification references: D3, G06, C05.

## S093

**Release C sample story with a fact map**

Draft one approved five-card story in src/domain/release-c.ts with a per-card fact map. Each claim records its primary-source location and whether it is a source fact or an editorial application. The sample is reviewed before the rest of Release C is written.

- Every card's claim-map entry points to one of the approved works.
- The story passes the S081 provenance validator with no missing fields.
- Card text is original paraphrase, and any quotation is short.

State: complete. Seam: rules. Effort: medium. Batch: rel-c-content.

Dependencies: [S092](content.md#s092).

Gate: none recorded.

Candidate ownership: `src/domain/release-c.ts`, `docs/release-c-provenance.md`.

Specification references: C01, C02, C04.

## S094

**Release C philosophy and essay stories**

Draft the approved Bacon, James and Emerson stories (fifteen cards, fifteen checks) as non-runtime Release C data with claim maps, topic tags, story order, takeaways and one original reflection prompt per card. This includes the already approved five James cards.

- The fifteen cards and fifteen checks pass S082 with no order or dangling-reference issues.
- Each check explanation cites the card's primary source or declares itself editorial.
- Card bodies are compared against the existing catalog for duplicate sentences, and any match is fixed.

State: complete. Seam: rules. Effort: medium. Batch: rel-c-content.

Dependencies: [S093](content.md#s093), [S082](content.md#s082).

Gate: Cody approved the finished James sample on 2026-11-30 as the model for drafting the approved five-work mix. Per-edition source review, expert review and publication remain separate..

Candidate ownership: `src/domain/release-c.ts`, `docs/release-c-provenance.md`.

Specification references: C01, C04, L01.

## S095

**Release C creativity stories**

Add the two approved creativity stories (ten cards, ten checks) to src/domain/release-c.ts using the same claim-map, takeaway and reflection rules as the philosophy stories.

- The ten cards and ten checks pass S082 with no order or dangling-reference issues.
- Each check explanation cites the card's primary source or declares itself editorial.
- The Release C provenance file lists every new card with its claim-map row.

State: complete. Seam: rules. Effort: medium. Batch: rel-c-content.

Dependencies: [S094](content.md#s094), [S082](content.md#s082).

Gate: none recorded.

Candidate ownership: `src/domain/release-c.ts`, `docs/release-c-provenance.md`.

Specification references: C01, C04, L01.

## S096

**Release C factual second pass**

Check every Release C claim against its primary-source text on the retrieval date. Record the location and result (supported, corrected or removed) for each. Corrections go through the S087 register, not silent edits, and the pass states what was not read, such as translations or scans.

- Every card has a second-pass row with its location and result.
- Each correction has a register entry from docs/corrections.md.
- The pass lists unread sources and states that it is not expert sign-off.

State: complete. Seam: research. Effort: medium. Batch: rel-c-review.

Dependencies: [S094](content.md#s094), [S095](content.md#s095).

Gate: none recorded.

Candidate ownership: `docs/release-c-provenance.md`, `docs/corrections.md`.

Specification references: C04, C05.

## S097

**Release C subject-expert review**

Named subject experts review the Release C philosophy and creativity claims, explanations and distractors under the S086 protocol. Their sign-off, disagreements and resulting edits are recorded in the provenance file and the correction register.

- Each reviewed card records reviewer role, date and scope.
- Disagreements are logged in the correction register, not left in comments.
- Cards without expert sign-off are labeled as not expert-reviewed in the provenance file.

State: gated:decision. Seam: research. Effort: medium. Batch: rel-c-review.

Dependencies: [S096](content.md#s096), [S086](content.md#s086).

Gate: Needs named subject experts and Cody's approval of outreach and any payment. No reviewer names or sign-offs can be invented or inferred..

Candidate ownership: `docs/release-c-provenance.md`, `docs/corrections.md`.

Specification references: C05, C01, G04.

## S098

**Release C integration into the catalog**

Wire the Release C stories, cards and checks into the shared catalog, story list and checks export. Existing card, story and check IDs stay unchanged. Extend release-integration tests with the new totals. Integration can proceed before expert review, which gates only release sign-off.

- All existing card, story and check IDs are unchanged after the wiring, asserted by a test.
- IDs are unique across the whole catalog according to the S082 validator.
- The integration test asserts the new totals from the data, not from hand-typed numbers.

State: complete. Seam: rules. Effort: medium. Batch: rel-c-integration.

Dependencies: [S096](content.md#s096), [S082](content.md#s082).

Gate: none recorded.

Candidate ownership: `src/domain/stories.ts`, `src/domain/checks.ts`, `src/domain/catalog.ts`, `src/domain/release-integration.test.ts`.

Specification references: C02, C05, D2.

## S099

**Release C reader journey**

Browser journey: a reader finds a Release C story in Explore, opens it at its first card, completes it, answers its check, and after reload resumes at the exact card. Back from the story returns to the same Explore query.

- The journey runs in the existing release browser suite without a new fixture server.
- Back from the story restores the same Explore query and results.
- After reload, resume opens the exact card in the story.

State: complete. Seam: journey. Effort: small. Batch: rel-c-integration.

Dependencies: [S098](content.md#s098).

Gate: none recorded.

Candidate ownership: `tests/releases.spec.ts`, `tests/explore-search.spec.ts`, `tests/story-navigation.spec.ts`.

Specification references: C02, C03, L01.

## S100

**Research: technology, learning and attention source candidates**

Identify candidate primary works or articles in technology, learning and attention. Each has a URL check, a public-domain or openly licensed basis by jurisdiction, and a fit to a book or article story. Include at least two identifiable book candidates. Record unverified candidates as unverified in docs/release-d-sources.md.

- Each candidate has a URL check from the S084 method or is marked unchecked.
- Candidates are checked for usable terms, and government or open-license claims cite the page that states them.
- No candidate is recorded as verified from search snippets alone.

State: complete. Seam: research. Effort: medium. Batch: rel-d-sources.

Dependencies: [S084](content.md#s084).

Gate: none recorded.

Candidate ownership: `docs/release-d-sources.md`.

Specification references: C04, C05, G06.

## S101

**Decision: approve the Release D source mix**

Cody approves the technology, learning and attention candidates that become stories, the topic and kind mix, and the representative sample. Drafting beyond the sample waits for this record.

- A named Release D source list records its intended topics, primary-source editions and verification plan.
- The source mix is explicitly accepted before sample drafting; representative sample approval is a separate gate before bulk drafting.

State: gated:decision. Seam: research. Effort: small. Batch: rel-d-sources.

Dependencies: [S100](content.md#s100).

Gate: D3 and G06: source mix and representative samples need Cody's approval before content beyond the preview is drafted..

Candidate ownership: `docs/release-d-sources.md`.

Specification references: D3, G06, C05.

## S102

**Release D sample story with a fact map**

Draft one approved five-card story in src/domain/release-d.ts with a per-card fact map that separates source facts from editorial applications. The sample is reviewed before the rest of Release D is written.

- Every card's claim-map entry points to one approved work.
- The story passes the S081 provenance validator with no missing fields.
- Card text is original paraphrase, and any quotation is short.

State: dependency. Seam: rules. Effort: medium. Batch: rel-d-content.

Dependencies: [S101](content.md#s101).

Gate: none recorded.

Candidate ownership: `src/domain/release-d.ts`, `docs/release-d-provenance.md`.

Specification references: C01, C02, C04.

## S103

**Remaining approved Release D stories**

Add the remaining approved technology, learning and attention stories with their checks, claim-map rows, takeaways and reflection prompts. Keep each sourced card paired with one check.

- All new cards and checks pass S082 with no order or dangling-reference issues.
- Each check explanation cites its card's source or declares itself editorial.
- The Release D provenance file has one claim-map row for every new card.

State: gated:decision. Seam: rules. Effort: medium. Batch: rel-d-content.

Dependencies: [S102](content.md#s102), [S082](content.md#s082).

Gate: Approve the representative sample produced by the prerequisite task before broader drafting; source-list approval alone does not approve sample quality..

Candidate ownership: `src/domain/release-d.ts`, `docs/release-d-provenance.md`.

Specification references: C01, C04, L01.

## S104

**Release D factual second pass**

Check every Release D claim against its primary-source text on the retrieval date. Record the location and result for each card. Corrections go through the S087 register, and the pass lists unread sources such as translations or scans.

- Every card has a second-pass row with its location and result.
- Each correction has a register entry in docs/corrections.md.
- The pass states that it is not expert sign-off.

State: dependency. Seam: research. Effort: medium. Batch: rel-d-review.

Dependencies: [S103](content.md#s103).

Gate: none recorded.

Candidate ownership: `docs/release-d-provenance.md`, `docs/corrections.md`.

Specification references: C04, C05.

## S105

**Release D integration and provenance record**

Wire Release D into the catalog without changing existing IDs. Update the counts and provenance links in docs/content.md, and confirm no third-party text, image or notice is bundled, so THIRD_PARTY_NOTICES.md stays as it is.

- Existing card, story and check IDs are unchanged, asserted by the release-integration test.
- The content report from S085 shows the new totals.
- docs/content.md links each Release D provenance file and states what was not verified.

State: dependency. Seam: rules. Effort: medium. Batch: rel-d-integration.

Dependencies: [S104](content.md#s104), [S098](content.md#s098).

Gate: none recorded.

Candidate ownership: `src/domain/stories.ts`, `src/domain/checks.ts`, `src/domain/catalog.ts`, `src/domain/release-integration.test.ts`, `docs/content.md`.

Specification references: C02, C04, G04.

## S106

**Decision: interim editorial target and cadence**

Cody sets a realistic interim target between the 30-card preview bar and the proposed 300-card launch bar, with a release cadence and the reviewers available. The target is recorded as a dated amendment for root reconciliation of the product spec.

- The decision names numeric interim targets for cards, stories and topics.
- It states which launch-bar items remain open and which are deferred.
- The record is dated and passed to root for the product spec.

State: gated:decision. Seam: research. Effort: small. Batch: launch-bar.

Dependencies: [S085](content.md#s085).

Gate: D7: launch quantity and editorial capacity are Cody's decisions. The product spec leaves them open..

Candidate ownership: `docs/product-spec.md`.

Specification references: D7, C05.

## S107

**Research: book-based story candidates**

Identify book-based story candidates that would move the catalog toward the 15 book-based stories bar. For each, record the public-domain basis by jurisdiction, the edition to be read, and whether it fits the approved mix. Authoring is not part of this task.

- Each candidate has an edition and a primary-text location or is marked unread.
- Candidates that need a jurisdiction-specific decision are flagged, not decided.
- The list is kept in the source files for Releases C and D.

State: dependency. Seam: research. Effort: medium. Batch: launch-bar.

Dependencies: [S106](content.md#s106).

Gate: none recorded.

Candidate ownership: `docs/release-c-sources.md`, `docs/release-d-sources.md`.

Specification references: C05, G06.

## S108

**Decision: jurisdiction for public-domain claims**

Cody chooses which jurisdiction's public-domain rules govern the starter pack, and whether the pack bundles only text under those rules or links out. The choice is written into the provenance rules in docs/content.md.

- The decision names the governing jurisdiction and what it does not cover.
- docs/content.md states the rule the pack builder will enforce.
- The decision is dated.

State: complete. Seam: research. Effort: small. Batch: launch-bar.

Dependencies: none.

Gate: Owner territory decision recorded 2026-11-29: United States only for first release. Existing verified-compatible/link-only inclusion rule remains; source clearance and publication stay separate..

Candidate ownership: `docs/content.md`, `docs/product-spec.md`.

Specification references: D4, C04, G04.

## S109

**Distinct art for the practical-essay topics**

Replace the generic book fallback in src/ui/story-art.tsx for Attention, Learning and Decisions with three distinct original art kinds, so the six practical original series stop sharing book artwork. Move the topic-to-kind resolver into src/domain/story-art-kind.ts so it can be tested.

- A unit test maps all eight topic values to an explicit art kind and fails on the current default fallback.
- Each new kind exposes a text equivalent for S110.
- A mapping snapshot shows the science, history, technology, philosophy and creativity kinds unchanged.

State: complete. Seam: rules. Effort: medium. Batch: visuals-art.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/ui/story-art.tsx`, `src/domain/story-art-kind.ts`, `src/domain/story-art-kind.test.ts`, `tests/story-art.spec.ts`.

Specification references: G03, C01.

## S110

**Text equivalents and contrast for story art**

Give every story art kind a text equivalent derived from its story title and subject, and compute the contrast of any text drawn on the art with the existing contrastRatio function, moving it to a shared module if needed.

- Current art draws no text and remains decorative beside headings. A computed onMain/main mark contrast design guard is4.5:1; any future drawn normal text must meet its applicable text threshold.
- Each art kind exposes a label built from the story title and subject, not generic image wording.
- Adding a palette without the passing declared mark/accent contrast pair fails the design guard; this is not a claim of whole-image WCAG conformance.

State: complete. Seam: rules. Effort: small. Batch: visuals-art.

Dependencies: [S109](content.md#s109).

Gate: none recorded.

Candidate ownership: `src/ui/story-art.tsx`, `src/domain/story-art-kind.ts`, `src/domain/story-art-kind.test.ts`, `tests/story-art.spec.ts`.

Specification references: X02, C01.

## S111

**Prepare a subject illustration design brief**

Propose a concrete original visual treatment for source-specific explanatory diagrams, consistent with current branding and accessible equivalents.

- The brief includes one reviewable diagram sketch and source/fact mapping rather than a vague direction request.
- Explain which content is informative versus decorative and provide a text-equivalent plan.
- Root can select routine visual details within existing original-art scope; imported assets still require their actual rights.

State: complete. Seam: research. Effort: small. Batch: visuals-review.

Dependencies: [S109](content.md#s109).

Gate: none recorded.

Candidate ownership: `docs/spec/subject-illustration-brief.md`.

Specification references: G03, D2.

## S112

**Research: quantitative facts for subject diagrams**

Verify the figures subject diagrams would show: Snow's cholera case counts by water supply, Webb's wavelength coverage, and the tidal ratios already cited in Release A. Record each figure with its primary-text location and retrieval date. Figures not found in the primary text are listed as unverified and are not drawn.

- Each figure has a primary-text location and retrieval date, or is listed as unverified.
- No diagram is planned from an unverified figure.
- Snow's counts come from a public-domain edition read directly, not from a redrawn map.

State: complete. Seam: research. Effort: medium. Batch: visuals-subject.

Dependencies: [S084](content.md#s084).

Gate: none recorded.

Candidate ownership: `docs/subject-diagram-facts.md`.

Specification references: C04, C01.

## S113

**Original Snow case-distribution schematic**

Draw an original schematic for the Snow story from only the S112 verified counts. It is generated from data in code, so a changed count changes the drawing. It is not a copy or redraw of Snow's map, and it sits on the Snow story page with a text equivalent that lists every plotted count.

- The text equivalent lists every plotted count and matches the S112 facts table.
- The drawing is generated from data in src/domain/subject-diagrams.ts, not a pasted image.
- The story page fits 390 by 844 and 320 CSS pixel widths with no horizontal scroll.

State: complete. Seam: journey. Effort: medium. Batch: visuals-snow.

Dependencies: [S112](content.md#s112), [S111](content.md#s111).

Gate: none recorded.

Candidate ownership: `src/domain/snow-diagram.ts`, `src/ui/snow-diagram.tsx`, `tests/snow-diagram.spec.ts`.

Specification references: C01, X01, G02.

## S114

**Original Webb wavelength-band diagram**

Draw a band chart on the Webb infrared story that compares the observatory's approximate fact-sheet wavelength coverage with visible light. The caption cites the source and states what the chart omits, such as images, sensitivity and detector details. It is labeled as an approximate band chart, not a telescope image.

- Band edges match the verified S112 values, and the caption cites their source.
- The chart states what it does not show.
- Its text equivalent stays readable at 200 percent text size in a browser check.

State: complete. Seam: journey. Effort: medium. Batch: visuals-webb.

Dependencies: [S112](content.md#s112), [S111](content.md#s111).

Gate: none recorded.

Candidate ownership: `src/domain/webb-diagram.ts`, `src/ui/webb-diagram.tsx`, `tests/webb-diagram.spec.ts`.

Specification references: C01, C04, X01.

## S115

**Art coverage invariant for every story**

Add a domain test that every story resolves to an approved art kind. A non-book story cannot resolve to the book kind unless it has a declared subject mapping. Each new story from Releases C and D is covered automatically. This validates header-art coverage; subject-diagram factual and layout acceptance remains S113/S114.

- The test covers all current stories and fails for a story with no declared kind.
- A non-book story resolving to the book kind fails with its story ID named.
- Removing a subject mapping fails the test with that mapping's story ID named.

State: complete. Seam: rules. Effort: small. Batch: visuals-coverage.

Dependencies: [S109](content.md#s109).

Gate: none recorded.

Candidate ownership: `src/domain/story-art-kind.ts`, `src/domain/story-art-kind.test.ts`.

Specification references: C01, G03.

## S116

**Draft the fourth original explainer brief**

Prepare a concrete fourth original explainer proposal within the authorized Read/Watch/Try scope using a verified existing topic.

- The brief identifies a bounded learning objective, story/card link, proposed visual sequence and source-verification plan.
- Reuse the current original clip pipeline and accessible transcript/caption alternatives where suitable.
- Separate any new paid voice, third-party asset or hosting request from the local original-video proposal.

State: complete. Seam: research. Effort: small. Batch: video-explainer.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/multimedia-preview-contract.md`.

Specification references: D1, C01.

## S117

**Research: sources for the fourth explainer**

Gather primary sources for the selected explainer's claims, check their URLs with the S084 method, and separate source facts from the simplifications the animation makes.

- Each on-screen numeric claim cites a primary-source location.
- Each simplification is listed as a model limit.
- No third-party frame, music or narration is planned.

State: complete. Seam: research. Effort: small. Batch: video-explainer.

Dependencies: [S116](content.md#s116), [S084](content.md#s084).

Gate: none recorded.

Candidate ownership: `docs/spec/multimedia-preview-contract.md`.

Specification references: C04, C01.

## S118

**Storyboard and original captions for the fourth explainer**

Write the storyboard and original editorial caption cues for the fourth explainer in src/domain/videos.ts. Transcript text and cue timing come from one source, and the lesson links to an existing idea and story.

- Cue ranges are contiguous and end at the clip duration.
- Each caption is an original explanation, not a quotation from a source.
- The multimedia contract's count is amended in the same change.

State: complete. Seam: rules. Effort: medium. Batch: video-explainer.

Dependencies: [S117](content.md#s117).

Gate: none recorded.

Candidate ownership: `src/domain/videos.ts`, `src/domain/media-types.ts`, `docs/explainer-4-sources.md`.

Specification references: C01, C04.

## S119

**Caption rules: timing, overlap and transcript parity**

Add rules tests over the original lesson captions. They check for overlapping cues, a minimum display time, a reading-rate limit of 17 characters per second as a named and clearly proposed constant, and VTT text equal to the transcript for each original clip.

- The test reads each caption source and generated .vtt file, and fails on overlap or on drift from the transcript.
- The reading-rate limit is a named constant marked as a proposal, not a standard.
- Each current clip passes, or any exception names the cue and clip and is listed in docs/media-provenance.md.

State: complete. Seam: rules. Effort: small. Batch: video-tests.

Dependencies: [S118](content.md#s118), [S126](content.md#s126).

Gate: none recorded.

Candidate ownership: `src/domain/video-captions.ts`, `src/domain/video-captions.test.ts`, `assets/lessons/`.

Specification references: X02, G04.

## S120

**Generator scene for the fourth explainer**

Extend scripts/generate-lesson-videos.mjs so the fourth explainer renders from videos.ts timing and captions. It produces the MP4, poster and VTT at the pilot's 540 by 960 size and 12 fps.

- A fixture metadata set writes only the expected files and prints each SHA256.
- The generator fails when a caption cue falls outside the clip duration.
- No user-specific absolute path is added, and the FFmpeg path still comes from NOODLEPIP_FFMPEG or the first argument.

State: complete. Seam: rules. Effort: medium. Batch: video-generator.

Dependencies: [S118](content.md#s118), [S119](content.md#s119).

Gate: none recorded.

Candidate ownership: `scripts/generate-lesson-videos.mjs`, `src/domain/videos.ts`.

Specification references: C04, G04.

## S121

**Render the fourth explainer and record its provenance**

Render the fourth explainer with the generator, add its poster, captions and MP4 to assets/lessons/, and record the generator version, tool versions, font source and SHA256 hashes in docs/media-provenance.md.

- A null-output decode reports the expected frame count, 20 seconds at 12 fps, with no audio stream.
- docs/media-provenance.md lists the new hashes and the generator version.
- src/ui/video-assets.ts requires all three new files.

State: complete. Seam: rules. Effort: medium. Batch: video-generator.

Dependencies: [S120](content.md#s120).

Gate: none recorded.

Candidate ownership: `assets/lessons/`, `docs/media-provenance.md`, `src/ui/video-assets.ts`.

Specification references: G04, X02.

## S122

**Lesson media byte budget**

Add a test that sums the bundled lesson media (MP4, poster and captions) and fails when the total exceeds a named budget. The pilot baseline of 558,386 bytes for nine files is recorded, and the budget value is confirmed by Cody.

- The test reports the current total against the 558,386-byte pilot baseline.
- The budget is a named constant that cites the decision that set it.
- Adding a file that pushes the total over budget fails the test with that file named.

State: gated:decision. Seam: rules. Effort: small. Batch: video-tests.

Dependencies: [S121](content.md#s121).

Gate: Product spec section 11 sets download and storage budgets from the content and voice choice. Cody must confirm the number before the test enforces it..

Candidate ownership: `src/domain/videos.test.ts`, `src/ui/video-assets.ts`, `docs/media-provenance.md`.

Specification references: D4, D5.

## S123

**Native playback of the original clips on iPhone**

On the agreed iPhone in a signed build, play the three pilot clips and the fourth explainer from the lesson screen with captions on and off. Confirm playback advances, nothing autoplays, the poster shows, and the transcript stays reachable. Record device, OS, build ID and date in docs/validation.md.

- Playback advances in a signed release build, not in Expo Go or the browser.
- Captions toggle and the transcript remains reachable.
- Results are recorded in docs/validation.md with device model, OS, build ID and date.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S121](content.md#s121), [S151](content.md#s151).

Gate: Needs the agreed iPhone and a signed build (D8). Browser and export success do not replace this..

Candidate ownership: `docs/validation.md`.

Specification references: X02, R01.

## S124

**Decision: narration for lesson videos**

Cody decides whether lesson videos get narration, and if so whether they use device speech or recorded, licensed narration. The explainers stay silent until this decision is made.

- The decision names the mode, and its rights basis if recorded narration is chosen.
- It states whether existing clips are re-rendered or only new clips get narration.
- The decision is dated and recorded in docs/spec/multimedia-preview-contract.md.

State: gated:decision. Seam: research. Effort: small. Batch: video-explainer.

Dependencies: none.

Gate: D5: device speech and recorded narration differ in cost, rights and dependencies. No audio is added before this choice..

Candidate ownership: `docs/spec/multimedia-preview-contract.md`.

Specification references: D5, A01.

## S125

**Caption legibility journey at 320 px and 200 percent text**

Browser journey: at 320 CSS pixels and 200 percent text, each original clip and its transcript stay usable, with no horizontal page overflow and a keyboard-reachable order for the captions and transcript controls.

- No horizontal document overflow is detected at 320 CSS pixels.
- Captions and transcript are reachable in keyboard focus order.
- A failed clip load keeps the transcript and a retry control visible.

State: complete. Seam: journey. Effort: small. Batch: video-journeys.

Dependencies: [S121](content.md#s121).

Gate: none recorded.

Candidate ownership: `tests/video-legibility.spec.ts`, `src/ui/learning-video.web.tsx`.

Specification references: X01, D05.

## S126

**Cross-record invariants for lesson and source videos**

Create src/domain/videos.test.ts asserting cross-record rules: each lesson's ideaId exists and belongs to a story, each original clip maps to an asset key, each source entry has a YouTube ID and a viewing-guide kind, and no source entry is labeled as a full transcript.

- A fixture with a dangling ideaId fails and names the lesson ID.
- A source entry labeled as a full transcript fails unless a verified transcript source is recorded.
- The six current entries (three original, three source) pass.

State: complete. Seam: rules. Effort: small. Batch: video-tests.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/videos.ts`, `src/domain/videos.test.ts`, `src/domain/media-types.ts`, `src/ui/video-assets.ts`.

Specification references: C02, G04.

## S127

**Research: publisher-video candidates and embed terms**

Identify candidate publisher videos on subjects in the catalog. Record each publisher, title, the embed-permission basis, the YouTube oEmbed response captured on the check date, and the publisher's terms link. A candidate whose terms cannot be read is marked unverified and is not listed.

- Each candidate records an oEmbed response captured on the check date.
- No video, thumbnail or transcript is downloaded.
- Terms are cited by location and are not paraphrased as permission.

State: complete. Seam: research. Effort: medium. Batch: src-candidates.

Dependencies: [S084](content.md#s084).

Gate: none recorded.

Candidate ownership: `docs/source-video-candidates.md`.

Specification references: C04, G04.

## S128

**Rights gate: verified embed terms before listing**

Before a candidate is listed, its embed permission and publisher terms are verified and recorded per entry, and Cody approves the entry. Rights are not inferred from public availability.

- Each approved entry has a recorded terms location and the date it was read.
- Entries with unread or conflicting terms stay unlisted.
- No candidate is listed on the strength of its public YouTube page alone.

State: gated:rights. Seam: research. Effort: small. Batch: src-candidates.

Dependencies: [S127](content.md#s127).

Gate: Publisher video terms and embed permission must be verified per entry. Public availability is not a grant (product spec section 8). Cody approves the rights basis of each listed entry..

Candidate ownership: `docs/source-video-candidates.md`.

Specification references: G04, C04.

## S129

**Source-video health check script**

Add scripts/check-source-videos.mjs. It calls YouTube oEmbed for each listed source entry and compares the returned author and title with the recorded publisher. It reports drift, unavailable IDs and network errors. It is run by hand and kept out of npm run check.

- A fixture response with a different author is reported as drift.
- An unavailable ID is reported with its entry ID, and the other entries are still checked.
- No video, thumbnail or transcript is requested.

State: complete. Seam: research. Effort: small. Batch: src-tools.

Dependencies: [S084](content.md#s084), [S126](content.md#s126).

Gate: none recorded.

Candidate ownership: `scripts/check-source-videos.mjs`, `docs/source-video-health.md`.

Specification references: G04, C04.

## S130

**Verify consent resets across source-video navigation**

Extend the existing consent-first source-player journey to mounted feed/story navigation and return, without counting its already-passing initial-load guard as new delivery.

- Leaving an active source entry unmounts its embed; returning requires explicit loading again.
- A different source entry does not inherit permission or an iframe from the previous entry.
- Existing no-request-before-load and explicit-unload tests remain unchanged regression coverage.

State: complete. Seam: journey. Effort: small. Batch: video-journeys.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `tests/source-consent-navigation.spec.ts`.

Specification references: D5, X02.

## S131

**Failure journey for publisher embeds**

Detectable browser-offline or reported iframe errors preserve source and guide with explicit retry. Opaque online blocked or removed-video frames retain source, guide and manual retry without claiming automatic detection.

- Browser-offline loading mounts no publisher frame and shows source, guide and retry.
- One explicit retry creates one fresh frame; an opaque online failure keeps manual retry and source available.
- Going offline during an embed ends the frame and preserves the rest of the card. Native external-link behavior remains separately scoped.

State: complete. Seam: journey. Effort: small. Batch: video-journeys.

Dependencies: [S130](content.md#s130).

Gate: none recorded.

Candidate ownership: `src/ui/learning-video.web.tsx`, `tests/source-video-failure.spec.ts`.

Specification references: D5, X02.

## S132

**Original viewing guides for approved publisher videos**

Write an original viewing guide for each approved publisher video. The guide is labeled as a guide, lists timestamps worth watching, and quotes no more than a short phrase from the publisher.

- Each guide's transcriptKind is viewing-guide, and the on-screen label says guide, not transcript.
- Quotations are limited to short phrases.
- Each guide is checked against that entry's terms record from S128.

State: dependency. Seam: rules. Effort: small. Batch: src-entries.

Dependencies: [S128](content.md#s128).

Gate: none recorded.

Candidate ownership: `src/domain/videos.ts`, `docs/source-video-candidates.md`.

Specification references: C01, G04.

## S133

**List approved publisher videos in the catalog**

Add each approved publisher video to src/domain/videos.ts, linked to an existing idea and story, with publisher, title, license basis and guide. The multimedia contract and media provenance are updated to the new totals.

- Each new entry passes the S126 invariants and the S129 oEmbed check.
- Each source label names the publisher and says it is an external publisher video.
- No binary, thumbnail or transcript from the publisher is added.

State: dependency. Seam: rules. Effort: medium. Batch: src-entries.

Dependencies: [S132](content.md#s132), [S129](content.md#s129), [S126](content.md#s126).

Gate: none recorded.

Candidate ownership: `src/domain/videos.ts`, `docs/media-provenance.md`, `docs/spec/multimedia-preview-contract.md`.

Specification references: C02, G04.

## S134

**Device playback of listed publisher embeds**

On the agreed iPhone in a signed build, load each listed publisher embed after consent. Confirm playback starts only on tap, leaving the Watch screen stops playback, and the source link opens when the embed fails.

- Embed playback is observed on the physical device, not only in the browser.
- Leaving the screen stops playback and does not resume on return.
- The failure path opens the source link, recorded in docs/validation.md with device and date.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S133](content.md#s133), [S151](content.md#s151).

Gate: Needs a physical iPhone and a signed build (D8). Browser and network checks do not establish native embed behavior..

Candidate ownership: `docs/validation.md`.

Specification references: X02, D5.

## S135

**Generalize the learning-activity registry**

Change src/domain/activities.ts from one hard-coded union into a registry in which each activity declares its ID, linked idea, source label, model-limit text and input definitions. The three existing labs keep their IDs and behavior.

- A regression test shows the three existing lab IDs resolve to the same definitions as before.
- A duplicate activity ID fails registration with a named error.
- The registry adds no persistence and no learning side effects.

State: complete. Seam: rules. Effort: medium. Batch: labs-registry.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/activities.ts`, `src/domain/activities.test.ts`, `src/ui/learning-activity.tsx`.

Specification references: L02, G02.

## S136

**Invariants for every registered lab**

Add a test asserting that each registered lab has an existing linked idea, a source label, non-empty model limits and an authored check for its idea. It also asserts that using a lab never changes learned data in the library.

- A lab lacking model limits fails with its ID named.
- The learned-state test runs the public learning functions and confirms no change to learned data.
- The three existing labs pass.

State: complete. Seam: rules. Effort: small. Batch: labs-registry.

Dependencies: [S135](content.md#s135).

Gate: none recorded.

Candidate ownership: `src/domain/activities.ts`, `src/domain/activity-invariants.test.ts`.

Specification references: L02, G04.

## S137

**Seasons model: tilt, latitude and day**

Add a pure model in src/domain/seasons-model.ts that takes axial tilt, latitude and day of year and returns the solar noon altitude and day length. It states its limits: no atmosphere, no local terrain. Distance from the Sun is accepted as an input only to show it has no effect on the seasonal output.

- Equator at the equinox gives a noon altitude of about 90 degrees; zero tilt gives no seasonal variation.
- Changing the distance input leaves the seasonal output unchanged, matching the Space Place source's statement that distance is not the cause.
- Invalid latitude or tilt throws a named error.

State: complete. Seam: rules. Effort: medium. Batch: labs-seasons.

Dependencies: [S136](content.md#s136).

Gate: none recorded.

Candidate ownership: `src/domain/seasons-model.ts`, `src/domain/seasons-model.test.ts`.

Specification references: C01, C04.

## S138

**Seasons lab screen and authored check**

Register the seasons lab with a predict-then-change interface, a visible model-limit note, a readout of the altitude, and an authored check in release-A's seasons set that rejects distance as the cause. Reset discards lab state and leaves learned data unchanged.

- Predicting, changing the tilt and reading the result works by keyboard and at 320 CSS pixels.
- The check's explanation cites the source's distance statement.
- Reset clears lab state and the learned count is unchanged.

State: complete. Seam: journey. Effort: medium. Batch: labs-seasons.

Dependencies: [S137](content.md#s137), [S136](content.md#s136).

Gate: none recorded.

Candidate ownership: `src/domain/activities.ts`, `src/ui/learning-activity.tsx`, `tests/seasons-lab.spec.ts`.

Specification references: L01, X01.

## S139

**Decision: which lab comes next and how it is reviewed**

Cody chooses which of the tides, groundwater or sampling-variability labs to build next, and whether instructional review is required before each one ships.

- The decision names the chosen lab and the review depth for it.
- It states that a lab with no instructional review cannot claim learning value.
- The decision is dated and kept in docs/interactive-content.md.

State: complete. Seam: research. Effort: small. Batch: labs-decision.

Dependencies: [S138](content.md#s138).

Gate: none recorded.

Candidate ownership: `docs/interactive-content.md`.

Specification references: D3, C05.

## S140

**Tide model: Sun and Moon alignment**

Pure canonical Sun-Moon alignment model with a relative lunar-distance input and relative tide-generating index. Compare aligned new/full with right-angle quarter configurations; no invented day-count or coastal forecast.

- Aligned Sun and Moon give a larger range than right-angle alignment in the same case.
- Any ratio used is cited to its NOS source line and not invented.
- Invalid distance input throws a named error.

State: complete. Seam: rules. Effort: medium. Batch: labs-tides.

Dependencies: [S139](content.md#s139).

Gate: none recorded.

Candidate ownership: `src/domain/tide-model.ts`, `src/domain/tide-model.test.ts`.

Specification references: C04, C01.

## S141

**Tide lab screen and journey**

Register the tide lab on the S140 model, with a predict-then-change interface, model limits, a link to the Release A tides story, and a journey confirming that using it marks nothing learned.

- Predicting and changing alignment works by keyboard and at 320 CSS pixels.
- The lab links to the existing tides story and its source.
- Using the lab leaves the learned count unchanged.

State: complete. Seam: journey. Effort: medium. Batch: labs-tides.

Dependencies: [S140](content.md#s140), [S136](content.md#s136).

Gate: none recorded.

Candidate ownership: `src/domain/activities.ts`, `src/domain/tide-lesson.ts`, `src/ui/learning-activity.tsx`, `src/ui/tide-diagram.tsx`, `tests/tide-lab.spec.ts`.

Specification references: L01, L02.

## S142

**Groundwater pumping-cone model**

Add a pure model in src/domain/groundwater-model.ts for drawdown from a pumping well at a given distance, with pumping rate and aquifer properties as inputs. Default property values are labeled illustrative. The limits stated cover a uniform aquifer and steady conditions.

- Raising the pumping rate or moving closer to the well increases drawdown in each test case.
- Aquifer properties are inputs with illustrative defaults, not presented as measured values.
- A negative pumping rate throws a named error.

State: gated:decision. Seam: rules. Effort: medium. Batch: labs-groundwater.

Dependencies: [S139](content.md#s139), [S135](content.md#s135).

Gate: The next-lab selection must explicitly choose groundwater; completing the choice task for another lab does not authorize this branch..

Candidate ownership: `src/domain/groundwater-model.ts`, `src/domain/groundwater-model.test.ts`.

Specification references: C04, C01.

## S143

**Large-text option in the contrast lab**

Add a large-text option to the contrast lab. It applies the normal-text threshold of 4.5:1 and the large-text threshold of 3:1, with the large-text size definition checked against the WCAG 2.2 Understanding page on the date recorded before coding.

- A pair with a 3.0 to 4.5 ratio passes large text and fails normal text.
- The large-text size definition used is cited to the WCAG page with its read date.
- Existing tests for 21:1 and #777777 on white stay unchanged.

State: complete. Seam: rules. Effort: small. Batch: labs-contrast.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/activities.ts`, `src/domain/activities.test.ts`, `src/ui/learning-activity.tsx`, `tests/contrast-large-text.spec.ts`.

Specification references: X02, L01.

## S144

**Answer-leak audit rule for checks**

Add a rules test over every authored check that reports formatting leaks: the correct option is the only one that is longest, qualified, or ends with a period. The current result is written as a report, and any leak the rule flags is rewritten by a reviewed edit, not automatically.

- A constructed leak fixture fails and names the check ID and option ID.
- Current checks produce a written report, and no check is edited automatically.
- The rule's documentation says it does not detect semantic leaks.

State: complete. Seam: rules. Effort: medium. Batch: comprehension-rules.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/check-format-audit.ts`, `src/domain/check-format-audit.test.ts`, `docs/check-format-audit.md`.

Specification references: L01, C01.

## S145

**Report check cue distributions per deck**

Editorial reviewers can inspect per-deck answer-position and option-length cues instead of relying only on the existing aggregate assertions.

- A reproducible report identifies each deck, correct-slot distribution and longest/shortest correct-choice frequency.
- Flagged decks link to exact check IDs for human revision; the report never labels length balance as evidence of factual correctness.

State: complete. Seam: rules. Effort: small. Batch: comprehension-rules.

Dependencies: [S144](content.md#s144).

Gate: none recorded.

Candidate ownership: `scripts/report-check-cues.mjs`, `src/domain/check-cue-report.test.ts`, `docs/check-cue-distributions.md`.

Specification references: L01, C02.

## S146

**Specify a bounded immutable revision archive**

A concrete revision archive contract defines which original text remains available when saved reflections refer to an older card.

- The proposal defines stable revision identity, bounded old-text retention, portable backup/migration behavior and what happens at the storage cap.
- The proposal distinguishes a verified snapshot from a missing historical revision and preserves saved references without inventing old text.

State: complete. Seam: research. Effort: medium. Batch: revision-contract.

Dependencies: [S087](content.md#s087).

Gate: none recorded.

Candidate ownership: `docs/spec/revision-archive.md`, `docs/library-portability.md`.

Specification references: C04, L01.

## S147

**Distractor plausibility review by subject reviewers**

Subject experts or trained readers review the answer options for every sourced check. They record whether each distractor is plausible to a novice and whether the correct answer depends on wording. Agent judgment is recorded only as internal review.

- Each check's review row names its reviewer role, date and scope.
- Agent-only review is labeled internal, never expert sign-off.
- Checks flagged as implausible or wording-dependent are logged in the correction register.

State: gated:decision. Seam: research. Effort: medium. Batch: comprehension-review.

Dependencies: [S146](content.md#s146), [S086](content.md#s086).

Gate: Plausibility needs human subject review under the S086 protocol. Agent review cannot stand in for it..

Candidate ownership: `docs/check-content.md`.

Specification references: L01, C05.

## S148

**Voluntary reader comprehension protocol**

Draft a voluntary reader task: read one story, answer its check, then explain the takeaway a day later. Only consented, de-identified results are recorded. Recruitment and the consent wording are drafted but not run.

- The protocol states what is recorded, what is discarded and how consent is withdrawn.
- It names the success measures used: retrieval and explanation accuracy, not session length.
- Nothing is recruited or run until Cody approves.

State: gated:decision. Seam: research. Effort: medium. Batch: comprehension-review.

Dependencies: [S147](content.md#s147).

Gate: Running any reader study needs Cody's consent to recruit and an approved consent text (product spec section 13)..

Candidate ownership: `docs/reader-study-protocol.md`.

Specification references: C02, L01.

## S149

**Explain a wrong choice with authored rationale**

One pilot source check can explain the selected distractor with original reviewed rationale, beyond the existing common correct-answer explanation.

- A pilot check has reviewed, choice-specific rationale for each distractor and exposes the selected rationale only after submission.
- Checks without that optional metadata keep their current common explanation and accessible retry behavior.
- Trying a wrong choice or retrying leaves scheduled reviews and explicit learning unchanged.

State: complete. Seam: journey. Effort: medium. Batch: comprehension-journey.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/checks.ts`, `src/ui/idea-check.tsx`, `tests/check-rationale.spec.ts`.

Specification references: L02, L03.

## S150

**Preview a local content correction report**

A reader can prepare an editable correction report for an original catalog card, including its exact source/revision context before choosing whether to share it.

- Preview includes the selected public card identity, revision and citation plus only the reader-entered correction.
- Private reflections, collection names and learning history are excluded; opening or cancelling sends nothing.
- Oversized input is retained with validation; export/share is an explicit action through the existing share flow.

State: dependency. Seam: journey. Effort: medium. Batch: reader-feedback.

Dependencies: [S089](content.md#s089).

Gate: none recorded.

Candidate ownership: `src/ui/content-feedback.tsx`, `src/app/story.tsx`, `tests/content-feedback.spec.ts`.

Specification references: C01, C04.

## S151

**Prepare lesson-specific device acceptance fixture**

A deterministic lesson fixture makes native media acceptance reproducible across signed builds.

- Fixture identifies exact bundled clip revisions, captions, transcript and lab data without private library state.
- A documented local setup/reset reproduces the fixture without changing unrelated user data.

State: complete. Seam: research. Effort: small. Batch: device-acceptance.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/lesson-device-fixture.md`, `scripts/lesson-device-fixture.mjs`.

Specification references: R01, X02.

## S152

**Airplane-mode lesson playback on iPhone**

With airplane mode on, open a story, play each original clip, search and save from downloaded content, and restart the app. Record the results in docs/validation.md with device, build and date.

- Each original clip plays from the device's local copy with no network.
- Search and save work on downloaded content with no network.
- The app reopens offline after a restart, and results are recorded.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S151](content.md#s151).

Gate: Needs a physical iPhone running the S151 signed build (D8). Browser offline checks do not establish native behavior..

Candidate ownership: `docs/validation.md`.

Specification references: O01, X02.

## S153

**Background and interruption behavior for lesson media**

On iPhone, backgrounding stops any playing clip or lab audio without resuming on foreground. An incoming call or Siri interruption leaves no double playback. Lock-screen controls are absent or behave as documented.

- Backgrounding stops playback and foreground does not auto-resume.
- An interruption leaves one owner and no double playback.
- Results are recorded with device, OS and build.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S151](content.md#s151).

Gate: Needs a physical iPhone running the signed build (D8). Silent mode and lock-screen behavior need native acceptance..

Candidate ownership: `docs/validation.md`.

Specification references: A02, X02.

## S154

**VoiceOver on lesson media controls**

With VoiceOver on iPhone, the lesson's title, captions toggle, play control and transcript heading are read in a logical order, and the source or guide label is announced for publisher entries.

- Each media control has a spoken name and a state, and none is announced as an unlabeled button.
- The source or guide label is announced in order with the title.
- Results are recorded with device, OS and build.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S151](content.md#s151).

Gate: Needs VoiceOver on a physical iPhone running the signed build (D8). Browser emulation does not prove native behavior..

Candidate ownership: `docs/validation.md`.

Specification references: X02, C01.

## S155

**Largest Dynamic Type on lab and lesson text**

At the largest Dynamic Type size on iPhone, lab readouts, model-limit text, checks and the transcript reflow without clipped text, and the lab controls stay reachable.

- No lab readout or limit text is clipped at the largest size.
- Lab controls remain reachable without horizontal scroll.
- Results are recorded with device, OS and build.

State: gated:device. Seam: device. Effort: small. Batch: device-acceptance.

Dependencies: [S151](content.md#s151), [S138](content.md#s138).

Gate: Needs a physical iPhone running the signed build (D8). Dynamic Type behavior is not established by browser zoom..

Candidate ownership: `docs/validation.md`.

Specification references: X01, X02.

## S156

**Asset inventory and reference audit**

List every file under assets/ with the source that references it, its origin, its license record if any, and whether it ships in the app bundle. Expo starter images are marked with their starter origin. No file is deleted in this task.

- Each file has a referencing source path or is marked unreferenced.
- Expo starter files are identified with the license terms found in the project's own notices or the template files.
- The inventory is kept at docs/asset-inventory.md and deletes nothing.

State: complete. Seam: research. Effort: small. Batch: rights-assets.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/asset-inventory.md`.

Specification references: G04, C04.

## S157

**Remove unreferenced starter images**

Delete the assets the S156 audit marks unreferenced, and confirm the web export and lint still succeed. Each removal is listed in docs/asset-inventory.md.

- Source, runtime config, scripts and public assets have no remaining reference to a deleted path; the audit keeps historical path listings.
- Each deleted file is listed in docs/asset-inventory.md.
- The icon and splash paths in app.json still resolve.

State: complete. Seam: rules. Effort: small. Batch: rights-assets.

Dependencies: [S156](content.md#s156).

Gate: none recorded.

Candidate ownership: `assets/images/`, `assets/expo.icon/`, `docs/asset-inventory.md`.

Specification references: G04, R02.

## S158

**Rights gate for any third-party image or font**

Create a rights-record template for any third-party image, font or recording, and set the rule that none is bundled until its record exists. No third-party asset is added by this item.

- The template records license, attribution, jurisdiction and the date read.
- docs/content.md states the bundling rule.
- No third-party asset appears in the repository after this task.

State: gated:rights. Seam: research. Effort: small. Batch: rights-assets.

Dependencies: [S156](content.md#s156).

Gate: Asset rights: no third-party image, font or recording may be bundled until its license, attribution and jurisdiction record is verified and Cody approves it (product spec section 8)..

Candidate ownership: `docs/content.md`, `docs/asset-inventory.md`.

Specification references: G04, C04.

## S159

**Generator tool licenses for reproducibility**

Record the license terms and version of the FFmpeg build and the resvg package used to render lesson media. Build-stated license flags are taken from the tool's own output and are not guessed. State whether the generator is a development-only tool.

- The FFmpeg license flags come from the build's own output, with the output recorded.
- The resvg package license comes from its package metadata, with the version.
- THIRD_PARTY_NOTICES.md is updated only if a bundled file requires it.

State: complete. Seam: research. Effort: small. Batch: rights-assets.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/media-provenance.md`, `THIRD_PARTY_NOTICES.md`.

Specification references: G02, G04.

## S160

**Decision: hosting for downloadable content packs**

Cody chooses where versioned content packs would be hosted, if anywhere: none, static project hosting, or an external host. The decision states what data would be exposed and the cost ceiling, before any pack download is built.

- The decision names the host or states that none is chosen.
- It states what requests and data the host would receive.
- It states a cost ceiling, or that the cost is zero.

State: gated:hosting. Seam: research. Effort: small. Batch: hosting-decision.

Dependencies: [S085](content.md#s085).

Gate: Publishing packs is outward-facing and may carry recurring cost. The product defaults to no paid or hosted service (D6), so Cody must approve any host..

Candidate ownership: `docs/product-spec.md`.

Specification references: D6, O02.
