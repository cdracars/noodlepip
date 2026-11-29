# Content provenance

Version 0.8 bundles **116 cards in 22 stories**: 36 practical original essays, the earlier 30 source-backed cards and 50 new source-backed cards. The sixteen sourced stories have **80 authored comprehension checks**; the six practical original series retain reflection prompts. Counts describe the bundled catalog, not measured learning outcomes.

The new fifty cards and fifty checks are original, AI-assisted editorial writing. [Release A provenance](release-a-provenance.md) covers five decks on seasons, tides, groundwater, plate tectonics, and weather/climate. [Release B provenance](release-b-provenance.md) covers the Wright Flyer, Federalist No. 51, Dewey, Poe and web architecture. Those records identify primary sources, dates, rights boundaries, corrections and review limits. The MIT grant covers Noodlepip's original expression; linked sources and translations retain their own rights. No source images or passages are bundled in these releases. Automated coverage and answer checks do not establish factual accuracy or instructional effectiveness; independent review was selective, and subject-expert and real-reader review remain open.

Version 0.7 introduced the first thirty original authored comprehension checks and takeaways for six sourced stories. Their authorship, citations, source-rights limits and editorial verification boundary are recorded in [check content](check-content.md).

All 36 essays and reflection prompts in `src/domain/catalog.ts` (12 original starter essays plus 24 appended essays, distributed evenly with 12 each in Attention, Learning and Decisions) were newly authored with AI assistance for Noodlepip on 2026-11-28 and are distributed under this repository's MIT license. They are practical reflection prompts with everyday examples and boundary conditions—not quotes, extracted book summaries, scientific or neuroscience efficacy claims, or medical, financial or legal advice.

The preview adds 30 original source-backed cards in six book/article stories; see [their source and editorial review record](discovery-content.md). No Deepstash content, Stash data, Sparks code or unlicensed clone material is bundled. An isolated Stash lesson retry mechanism has been adapted under MIT with its pinned notice in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). The Expo starter and dependencies retain their own notices.

For future material, record author, source URL, retrieval date, exact license, attribution requirements, changes and applicable jurisdiction for public-domain claims. Starter material must be compatible with MIT redistribution. Public availability is not evidence of redistribution permission.

## Structured provenance and link tooling

`src/domain/content-provenance.ts` validates a read-only evidence record with author, editorial author, credential-free HTTPS source, real retrieval date, explicit license scope, attribution, changes and jurisdiction note. Missing fields produce named errors; a syntactically complete record does not establish truth or rights.

Run `node scripts/audit-content-provenance.mjs` to regenerate [the structured-evidence gap inventory](provenance-gaps.json). The existing runtime objects are not full evidence records: narrative provenance remains in this document and the linked release/media records. The inventory deliberately reports those migration gaps instead of filling unknowns or calling the content cleared. No private library is read.

`node scripts/check-source-links.mjs --output docs/source-link-report.json` manually checks distinct bundled citation URLs with a generic client identifier and saves only status, final URL, time and errors. It is outside `npm run check`, stores no page body, and excludes Deepstash access. Link availability is not a license grant or factual validation. Review site terms before running against additional sources. `--fixture --output .expo/link-fixture.json` verifies 200, 404, redirect, failure isolation and continuation using loopback endpoints without requesting publisher sites.
