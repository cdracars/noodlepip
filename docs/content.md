# Content provenance

## Card-image font

Settings now exposes the complete bundled font notice through **Card-image font license**. The readable text is copied unchanged from the existing OFL notice, and an artifact test checks it against that notice and the font's exact digest. Cody explicitly approved this existing font under OFL 1.1 for card-image rendering on 2026-11-30; the [exact use record](atkinson-font-rights-record.md) binds the approval to its digest and stated use. No other asset or public release is approved.

**Approved S158 bundling rule, 2026-11-30:** no new third-party image, font or recording is bundled without its verified license, attribution, jurisdiction and date-read record and Cody's approval. Use the [rights-record template](asset-rights-record-template.md). The pre-existing approved font retains its separate license and notice; no new third-party asset is added by this task. Unverified future assets remain excluded.

The card-image implementation bundles unmodified Atkinson Hyperlegible Regular from the official Google Fonts repository under SIL Open Font License 1.1, with its full notice. [Third-party notices](../THIRD_PARTY_NOTICES.md#atkinson-hyperlegible-regular) records the exact asset hash and source. Browser rendering loads this local font rather than a remote font service. Unsupported glyphs produce an explicit text-equivalent fallback; this does not claim universal script coverage or native rendering acceptance. The font is separately licensed from the app's original MIT content.

## First-release rights-review scope

**Owner decision, 2026-11-29:** Cody selected **United States only for the first release** in response to the S108/D4 territory question. Apply United States rules when researching public-domain claims for that release. This is a review/distribution scope decision, not a work-level clearance or a legal conclusion about any candidate.

The existing inclusion rule remains conservative: bundle Noodlepip's original expression or material with a separately verified compatible license/United States public-domain basis for the exact work and edition. An unverified external work remains link-only; a link does not grant copying rights. Record translations, introductions, illustrations and other edition layers separately. Repository MIT licensing does not relicense those layers.

For pack publication, the builder/release process must reject unverified external material rather than infer rights from a title, source URL, checksum or a declared license field. The current development generator validates structure and byte integrity; it does **not** implement a rights-clearance gate. S200 publication and per-source approval remain open. This decision adds no third-party text or assets and clears no Release C/D candidate.

The decision covers neither the UK/EU nor worldwide public-domain claims. It adds no geofencing, store-region restriction or proof that downloads are inaccessible elsewhere. A broader release needs a new rights review and an explicit distribution decision. Publication itself remains separately gated.

## Bundled editorial provenance

Version 0.22 contains **166 cards in 32 stories** in the development catalog: 36 practical original essays and 130 source-backed cards. The 26 sourced stories have **130 authored comprehension checks**; the six practical original series retain reflection prompts. Counts describe content, not measured learning outcomes. The frozen version 0.18 phone preview retains its prior catalog.

[Release D provenance](release-d-provenance.md) links the approved revised James sample, [technology evidence](release-d-technology-evidence.md), [learning evidence](release-d-learning-evidence.md) and a fresh [25-pair primary-source pass](release-d-second-pass.md). Original everyday examples are distinguished from historical arguments. The source pass is AI-assisted, not expert sign-off or an effectiveness study. Bush and Berners-Lee source copyrights are retained; no source passages, scans, images, OCR files or publisher notices are bundled. The MIT grant covers only Noodlepip original expression. This development integration neither clears distribution nor changes THIRD_PARTY_NOTICES.md.

[Release C provenance](release-c-provenance.md) records the approved five-work mix, exact editions, 25 original cards/checks, claim maps and independent AI-assisted source pass. S098 permits development integration before expert sign-off; it does not approve public distribution. The Poincare undated-impression identity assumption and named expert/publication steps remain explicit. The dated James wording correction is included in the catalog correction seed and invalidates no reviews. No source passages or assets were added.

The new fifty cards and fifty checks are original, AI-assisted editorial writing. [Release A provenance](release-a-provenance.md) covers five decks on seasons, tides, groundwater, plate tectonics, and weather/climate. [Release B provenance](release-b-provenance.md) covers the Wright Flyer, Federalist No. 51, Dewey, Poe and web architecture. Those records identify primary sources, dates, rights boundaries, corrections and review limits. The MIT grant covers Noodlepip's original expression; linked sources and translations retain their own rights. No source images or passages are bundled in these releases. Automated coverage and answer checks do not establish factual accuracy or instructional effectiveness; independent review was selective, and subject-expert and real-reader review remain open.

Version 0.7 introduced the first thirty original authored comprehension checks and takeaways for six sourced stories. Their authorship, citations, source-rights limits and editorial verification boundary are recorded in [check content](check-content.md).

All 36 essays and reflection prompts in `src/domain/catalog.ts` (12 original starter essays plus 24 appended essays, distributed evenly with 12 each in Attention, Learning and Decisions) were newly authored with AI assistance for Noodlepip on 2026-11-28 and are distributed under this repository's MIT license. They are practical reflection prompts with everyday examples and boundary conditions—not quotes, extracted book summaries, scientific or neuroscience efficacy claims, or medical, financial or legal advice.

The preview adds 30 original source-backed cards in six book/article stories; see [their source and editorial review record](discovery-content.md). No Deepstash content, Stash data, Sparks code or unlicensed clone material is bundled. An isolated Stash lesson retry mechanism has been adapted under MIT with its pinned notice in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). The Expo starter and dependencies retain their own notices.

For future material, record author, source URL, retrieval date, exact license, attribution requirements, changes and applicable jurisdiction for public-domain claims. Starter material must be compatible with MIT redistribution. Public availability is not evidence of redistribution permission.

## Structured provenance and link tooling

`src/domain/content-provenance.ts` validates a read-only evidence record with author, editorial author, credential-free HTTPS source, real retrieval date, explicit license scope, attribution, changes and jurisdiction note. Missing fields produce named errors; a syntactically complete record does not establish truth or rights.

Run `node scripts/audit-content-provenance.mjs` to regenerate [the structured-evidence gap inventory](provenance-gaps.json). The existing runtime objects are not full evidence records: narrative provenance remains in this document and the linked release/media records. The inventory deliberately reports those migration gaps instead of filling unknowns or calling the content cleared. No private library is read.

`node scripts/check-source-links.mjs --output docs/source-link-report.json` manually checks distinct bundled citation URLs with a generic client identifier and saves only status, final URL, time and errors. It is outside `npm run check`, stores no page body, and excludes Deepstash access. Link availability is not a license grant or factual validation. Review site terms before running against additional sources. `--fixture --output .expo/link-fixture.json` verifies 200, 404, redirect, failure isolation and continuation using loopback endpoints without requesting publisher sites.
