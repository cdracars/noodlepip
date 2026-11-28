# Discovery preview content provenance and factual review

This document records provenance, licensing boundaries, primary source verification, and editorial review notes for the 30 microlearning cards and 6 five-card stories in `src/domain/discovery-content.ts`.

## Scope and preview status

- **Milestone**: First testable learning preview (S1/S2 preview slice), not the full public-launch catalog bar (300 cards / 50 stories / 8 topics in `docs/product-spec.md`).
- **Volume**: 30 original English editorial cards grouped into 6 coherent 5-card stories across 5 topics (`Science` x2, `Philosophy` x1, `Technology` x1, `History` x1, `Creativity` x1), comprising 3 identifiable books (`kind: 'book'`) and 3 primary articles/essays (`kind: 'article'`).
- **Exclusions**: No Deepstash content, no Stash/Sparks/clone datasets or assets, no full book text, no third-party cover art or illustrations, and no modern copyrighted translations are copied or bundled.

## Authorship and license boundary

- **Editorial authorship**: All 30 card titles, bodies, reflection prompts, story subtitles, and story summaries in `src/domain/discovery-content.ts` were newly authored in original English with AI assistance for Noodlepip on **2026-11-28**.
- **MIT license scope**: The repository's MIT license grant covers **only Noodlepip's original editorial text** in `src/domain/discovery-content.ts` and this documentation. It does **not** relicense or override the terms of any linked underlying source, archival scan, website, or third-party translation.
- **No protected text copied**: Every card independently paraphrases verified facts, historical accounts, scientific specifications, or philosophical concepts in original phrasing. External links point readers to primary sources without bundling source text or media.

## Source catalog, verification dates, and licensing notes

All source URLs were checked live via HTTP GET on **2026-11-28** (returning HTTP `200`) and reviewed directly against primary text or official specifications.

| Story ID | Topic | Kind | Source work and author | Primary URL (checked 2026-11-28) | Underlying source status / terms |
| --- | --- | --- | --- | --- | --- |
| `story-darwin-origin-of-species` | Science | `book` | *On the Origin of Species* (1st ed., John Murray, Nov 1859) — Charles Darwin | `https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1` | 1859 text is in the public domain in the United States and UK (author died 1882). Darwin Online site framing/editorial apparatus carries its own site terms; we bundle none of its text or images and link only. |
| `story-epictetus-enchiridion` | Philosophy | `book` | *The Enchiridion* (c. 125 CE) — Epictetus (compiled by Arrian); verified via Elizabeth Carter's 1758 translation on MIT Internet Classics Archive and cross-checked with Perseus Digital Library (`Perseus:text:1999.01.0236:text=enc`, George Long 19th-c. translation) | `https://classics.mit.edu/Epictetus/epicench.html` | Ancient Greek text and 1758/19th-century translations are in the public domain in the United States. Modern copyrighted translations were deliberately avoided; all card text is newly written original paraphrase. |
| `story-w3c-accessibility-principles` | Technology | `article` | *Accessibility Principles* — W3C Web Accessibility Initiative (WAI) (cross-checked with WCAG 2.2 at `https://www.w3.org/TR/WCAG22/`) | `https://www.w3.org/WAI/fundamentals/accessibility-principles/` | Copyright W3C (W3C Document / Software License terms apply to W3C's text). We do not copy W3C prose; cards independently explain the POUR principles and ecosystem limits and link to W3C. |
| `story-nasa-webb-infrared` | Science | `article` | *James Webb Space Telescope Fact Sheet* (cross-checked with *Science Overview*, *Early Universe*, and *Webb's Mirrors* on `science.nasa.gov/mission/webb/`) — NASA | `https://science.nasa.gov/mission/webb/fact-sheet/` | U.S. federal government work (generally not subject to U.S. domestic copyright under 17 U.S.C. § 105; NASA media/trademark guidelines still apply to logos/third-party credits). All card prose is newly written original summary. |
| `story-snow-cholera-1854` | History | `book` | *On the Mode of Communication of Cholera* (2nd ed., London: John Churchill, 1855) — John Snow | `https://archive.org/details/b28985266` | 1855 book text is in the public domain in the United States and UK (author died 1858). Digitized archival copy hosted on Internet Archive (Wellcome Library scan); we link only and bundle no scan or map image. |
| `story-shelley-frankenstein-1831` | Creativity | `article` | *Introduction* to *Frankenstein; or, The Modern Prometheus* (Revised Edition, Colburn & Bentley, 1831) — Mary Shelley | `https://en.wikisource.org/wiki/Frankenstein,_or_the_Modern_Prometheus_(Revised_Edition,_1831)/Introduction` | 1831 English text is in the public domain in the United States and UK (author died 1851). Wikisource page apparatus uses CC BY-SA; we bundle no Wikisource markup or copied text and author original paraphrase only. |

## Claim support and second-pass factual review

Every card was checked in a second pass against its linked primary source on **2026-11-28**:

1. **Darwin — *On the Origin of Species* (1859, 1st ed., F373)**
   - `discovery-darwin-domestic-pigeons`: Chapter 1 (*Variation under Domestication*) discusses fancy pigeon breeds (fantails, pouters, tumblers) descending from the wild rock pigeon (*Columba livia*) via selection acting on existing variation.
   - `discovery-darwin-struggle-existence`: Chapter 3 (*Struggle for Existence*) cites Malthusian geometric increase, notes slow-breeding elephants as an illustrative upper bound, and highlights intense intraspecific competition.
   - `discovery-darwin-natural-selection`: Chapter 4 defines preservation of favorable variations. The card's no-planner explanation is editorial; it does not attribute the later metaphor disclaimer to the 1859 edition.
   - `discovery-darwin-divergence-tree`: Chapter 4 (*Divergence of Character*) links ecological specialization to greater total life supported in an area and presents the single branching diagram of common descent.
   - `discovery-darwin-theory-limits`: Chapter 6 (*Difficulties on Theory*, "Organs of extreme perfection and complication", including the eye) and Chapter 9 (*On the Imperfection of the Geological Record*) directly address gradations, fossil scarcity, and Darwin's candid acknowledgment that the laws of inheritance were not yet understood.

2. **Epictetus — *The Enchiridion* (compiled by Arrian)**
   - `discovery-epictetus-control-line`: Section 1 contrasts things in our power (opinion, pursuit, desire, aversion) with externals (body, property, reputation, office).
   - `discovery-epictetus-judgments-disturb`: Section 5 states that people are disturbed not by things themselves, but by the judgments/notions formed about them.
   - `discovery-epictetus-bathhouse-friction`: Section 4 uses going to the public bath (splashing, jostling, insults, theft) to illustrate pairing an external task with keeping one's composure.
   - `discovery-epictetus-assigned-role`: Section 17 compares life to an assigned role in a drama. The caveat about injustice is explicitly Noodlepip's editorial addition.
   - `discovery-epictetus-digest-principles`: Section 46 uses the analogy of sheep inwardly digesting grass to produce wool and milk rather than vomiting grass up to prove how much they ate.

3. **W3C WAI — *Accessibility Principles* (verified live 2026-11-28)**
   - `discovery-w3c-perceivable`: Perceivable principle — text alternatives for non-text content, captions/alternatives for multimedia, adaptable structure, distinguishable contrast/audio.
   - `discovery-w3c-operable`: Operable principle — keyboard availability, enough time, avoiding seizure-inducing flashing, navigable structure, multiple input modalities.
   - `discovery-w3c-understandable`: Understandable principle — readable language declarations, predictable appearance and operation, input assistance and error recovery.
   - `discovery-w3c-robust`: Robust principle — compatibility with current and future browsers and assistive technologies via semantic markup and valid structure.
   - `discovery-w3c-shared-chain`: The principles page describes interdependent content and tools. The supplementary introduction supports human evaluation; the checkout and image-description examples are editorial.

4. **NASA — *James Webb Space Telescope Fact Sheet* (verified live 2026-11-28)**
   - `discovery-nasa-webb-redshift`: Wavelength coverage `0.6 - 28.5 microns`, peering back over `13.5 billion years` to the first galaxies whose UV/visible light has been stretched into infrared by cosmic expansion.
   - `discovery-nasa-webb-dust`: Longer infrared wavelengths penetrate dense dust clouds where stars and planetary systems form; complements optical observatories such as Hubble.
   - `discovery-nasa-webb-gold-beryllium`: Primary mirror diameter `6.5 m`, `18` hexagonal folding segments of beryllium, clear aperture `25 m^2`, gold coating `100 x 10^-9 meters` (100 nm) totaling `48.25 g` of gold (compared by NASA to a `45.9 g` golf ball), launched on an `Ariane 5 ECA`.
   - `discovery-nasa-webb-sunshield`: Five-layer sunshield `21.197 m x 14.162 m` (SPF 1 million equivalent), Layer 1 max `383 K`, Layer 5 min `36 K`, telescope operating temperature under `50 K`.
   - `discovery-nasa-webb-l2-tradeoff`: Orbits Sun–Earth `L2` at `1.5 million km` from Earth (compared by NASA to Hubble at `560 km`), keeping Sun/Earth/Moon behind the sunshield while placing Webb beyond crewed servicing reach (Hubble had five astronaut servicing missions).

5. **John Snow — *On the Mode of Communication of Cholera* (2nd ed., 1855)**
   - `discovery-snow-miasma-challenge`: Contrasts prevailing miasma ("bad air") consensus with Snow's clinical observation that cholera initially attacks the alimentary canal rather than the lungs.
   - `discovery-snow-broad-street-cluster`: Late-August 1854 Soho outbreak house-to-house inquiry and spot map clustering fatalities around the Broad Street pump.
   - `discovery-snow-brewery-hampstead`: Brewery workers were reported not to use the street pump. The widow drank delivered pump water in Hampstead; her visiting niece drank it there and died after returning to Islington. The card avoids attributing an uncited given name to Snow's text.
   - `discovery-snow-grand-experiment`: 1855 South London water company comparison: Southwark and Vauxhall (`40,046` houses, `1,263` deaths, `315` per 10,000 houses) vs. Lambeth (`26,107` houses, `98` deaths, `37` per 10,000 houses).
   - `discovery-snow-pump-handle-limit`: Pump handle removed `September 8, 1854`; Snow explicitly noted cases were already falling rapidly as residents fled, and wide medical acceptance took more than a decade.

6. **Mary Shelley — *Introduction to Frankenstein* (1831 Edition)**
   - `discovery-shelley-rainy-constraint`: Wet summer of `1816` near Lake Geneva with Percy Shelley, Lord Byron, and John Polidori; reading German ghost stories translated into French; Byron's prompt that each write a ghost story.
   - `discovery-shelley-blank-mornings`: Shelley's repeated morning replies of "No" while seeking a frightening story that could rival those prompting the challenge. The card makes no claim that she rejected a specific first plot or stock genre.
   - `discovery-shelley-chaos-not-void`: Paraphrase of Shelley's principle that invention forms existing chaos rather than creating from a void, nourished by evening discussions of galvanism and Erasmus Darwin's reported vitality experiments.
   - `discovery-shelley-waking-dream`: Midnight waking vision of the pale student kneeling beside the assembled figure showing uneasy half-vital motion, and her test that what terrified her would terrify readers.
   - `discovery-shelley-short-to-novel`: Starting with the aim of a short tale before Percy Shelley encouraged expanding it into a novel, paired with the historiographical caveat that the 1831 introduction was composed fifteen years after the events.

## Known uncertainties and editorial caveats

- **Public-domain jurisdiction**: Historical public-domain notes above reflect U.S. and UK baselines for 19th-century and ancient works. Because Noodlepip bundles only newly authored original summaries and links out to external primary sources, redistribution of this file does not depend on reproducing third-party text.
- **Ancient text transmission (Epictetus)**: Epictetus did not write the *Enchiridion* himself; his student Arrian compiled it from his lectures (c. 125 CE), and English wording varies across translations. Card text focuses on stable structural concepts verified across both Elizabeth Carter (1758) and George Long (19th century).
- **Historical epidemiology denominator (John Snow)**: Snow's famous 1855 table reports mortality rates per `10,000 houses` (`315` vs. `37`), not per `10,000 residents`, because company supply records tracked houses rather than exact household headcounts. Our card accurately states "houses" rather than "people." Note also that the full OCR text download from Internet Archive's mirror timed out during automated fetching on 2026-11-28, while the Archive item page (`b28985266`) and metadata returned HTTP `200` and the exact 1855 figures (`40,046` / `1,263` / `315` and `26,107` / `98` / `37`, brewery ~70 workers, Susannah Eley, Sept 8 1854) were cross-verified against scholarly NIH/MSU/UCLA transcriptions of Snow's 1855 text.
- **Retrospective memoir bias (Mary Shelley)**: Literary historians note that Shelley's 1831 introduction was written fifteen years after 1816 and simplifies the 1816–1818 drafting and editing timeline; we state that limitation directly on card 5. Also note that Shelley refers to "volumes of ghost stories, translated from the German into French" without naming the title *Fantasmagoriana* in the 1831 essay itself, so our card follows her wording rather than inserting an unstated title.
- **Darwin edition specificity**: Our cards track the **1859 first edition** (`F373`), where Darwin does not yet use Herbert Spencer's phrase "survival of the fittest" (introduced in the 5th edition, 1869) and where Mendelian genetics was still unknown to him.
- **Live web source drift (W3C and NASA)**: Both W3C WAI and NASA Science maintain living web pages. Dates and figures reflect the live pages verified on **2026-11-28**; future content revisions should re-verify live URLs and figures before release builds.

## Independent editorial corrections before preview

A second review found unsupported embellishments in the Shelley cards and interpretations presented too closely as Epictetus's own position. Revised passages distinguish historical testimony, the ancient argument and Noodlepip's editorial applications. Shelley's reported Darwin experiments remain explicitly attributed hearsay; her initial attempt to dismiss the waking image is retained. The cards do not invent a deadline or fireside scene.

Additional primary support, checked 2026-11-28: W3C's [accessibility introduction](https://www.w3.org/WAI/fundamentals/accessibility-intro/) supports human evaluation alongside tools; its [decorative image guidance](https://www.w3.org/WAI/tutorials/images/decorative/) supports empty alt attributes for decorative HTML images; its [ARIA principles](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/) distinguish native control behavior from ARIA roles. The checkout and image-description examples are Noodlepip illustrations, not quoted source examples. These additions qualify the initial per-card notes above where they differ.

Science/history corrections: the 1859 Darwin cards no longer attribute the later natural-selection metaphor disclaimer to that edition, and they distinguish his vertebrate-eye difficulty from invertebrate examples. Snow's distant-water account distinguishes the widow in Hampstead from her niece's death after returning to Islington; the given name and claimed daily water delivery were removed. His comparison numbers are explicitly the first seven weeks of 1854, and the pump-handle card preserves his uncertainty about remaining contamination. These corrections replace the less precise initial notes above.

The Webb story now links to NASA's [full FAQ](https://science.nasa.gov/mission/webb/faqs-full/) for its physical explanations, with the [mirror description](https://science.nasa.gov/mission/webb/webbs-mirrors/) and [fact sheet](https://science.nasa.gov/mission/webb/fact-sheet/) as companion sources. Removed the unsupported gold-versus-aluminum comparison, clarified that 48.25 grams refers to the entire primary mirror, and avoided unsupported certainty about future servicing. These source pages were checked during review; no NASA artwork is bundled.
