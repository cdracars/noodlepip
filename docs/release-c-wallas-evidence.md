# Wallas staged draft evidence (S095)

Prepared 2026-11-30 for the approved Release C source selection. The owner
approved the finished James sample and further drafting on that date. This
Wallas draft has no separately recorded owner quality approval, independent
human review or subject-expert review. S095 integration waits for root S094;
publication and rights decisions remain separate. The assigned baseline is
`f2dc4fa` in `C:/Users/cdrac/code/noodlepip`. This pass writes only this file and
`src/domain/release-c-wallas.ts`; it performs no Git operations or runtime
catalog integration. The root owner retains repository backup responsibility.

## Exact edition and fresh reading

Directly fetched on **2026-11-30**, without credentials:

- [Internet Archive item](https://archive.org/details/theartofthought).
- [Item metadata](https://archive.org/metadata/theartofthought): creator Graham
  Wallas, title The art of thought, date 1926; description identifies London,
  Jonathan Cape. Its file list identifies the OCR, scan and scan-data files.
- [Complete OCR](https://archive.org/download/theartofthought/The%20art%20of%20thought_djvu.txt):
  the filename includes spaces and capitalized `The`. Retrieved successfully
  into temporary storage outside the repository. Web-reader access failed;
  a direct PowerShell HTTPS request succeeded. No shorter filename was used.
- [Title image, leaf 0](https://archive.org/download/theartofthought/page/n0.jpg):
  visually inspected. Names The Art of Thought, Graham Wallas, Jonathan Cape,
  Thirty Bedford Square, London.
- [Imprint verso, leaf 1](https://archive.org/download/theartofthought/page/n1.jpg):
  visually inspected. States first publication in 1926 (Roman numerals), made
  and printed in Great Britain by Butler & Tanner Ltd, Frome and London. A
  later Claremont library stamp is visible. That stamp is not US publication
  evidence. No copyright notice was observed on this leaf; this observation
  does not establish absence elsewhere or legal status.
- [Scan data](https://archive.org/download/theartofthought/The%20art%20of%20thought_scandata.xml):
  fetched to inspect initial leaf metadata; it does not establish rights.

Read afresh **before drafting**: the preface (printed p. 5), contents material,
and the complete Chapter IV, _Stages of Control_, **printed pp. 79–107** in the
OCR. Reading continued to the Chapter V heading to establish Chapter IV's end.
Printed page labels in the OCR locate passages; they are not PDF offsets.
Only the title and imprint scan images were visually inspected. The body text
was read through OCR, whose spacing, hyphenation and occasional character
recognition are imperfect. No verbatim passage depends on an uncertain OCR
character. The rest of the book, the works quoted by Wallas and contemporary
research on creativity were not reviewed. Wallas's reports of other thinkers
are used as parts of his argument, not independently verified biographies or
scientific findings.

## What the source supports

The draft goes beyond the chapter opening and the earlier candidate survey's
located synopsis. The preface describes Wallas's inquiry as drawing chiefly
on experience and reported accounts. The model is attributed to its author;
it is not presented as a measured, universal law of cognition.

| Card suffix               | Source argument and printed location                                                                                                                                                          | Editorial application                                                                                 | Explicit limit                                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `prepare-a-question`      | p. 80 names preparation as investigation; pp. 82–85 discuss education, systematic methods and a clearly posed question, especially p. 84.                                                     | An invented volunteer researches a suitcase and asks what a museum label should help visitors notice. | Facts do not themselves select a story; no measured benefit is claimed.                                                                 |
| `leave-an-interval`       | p. 86 distinguishes absence of conscious work on this problem from either other work or relaxation; pp. 87–90 develop relaxation and the continuing need for preparation/verification effort. | The same volunteer sets the prepared label aside for another task.                                    | No guaranteed insight or proof of unconscious problem solving; p. 94 and its footnote preserve differing interpretations of incubation. |
| `notice-an-emerging-idea` | p. 80 includes processes accompanying the idea's arrival; pp. 93–98 discuss the approach of illumination, with intimation defined on p. 97.                                                   | A possible opening emerges around the suitcase's worn handle.                                         | Felt significance does not document its history; verification remains a separate task (p. 81).                                          |
| `verify-the-connection`   | p. 81 describes testing validity and exact formulation in Wallas's discussion of Poincare; pp. 85–86 discuss conscious verification.                                                          | Check ownership records, draft the label and separate evidence from imagination.                      | An appealing interpretation may need revision; these checks do not settle the whole exhibition.                                         |
| `use-a-flexible-map`      | pp. 81–82 allow stages to overlap across and within problems and acknowledge poor fits with a problem/solution scheme; pp. 106–107 discuss variation with subject matter.                     | A historical gap sends the volunteer back to research; ask what kind of work is needed next.          | Reflective vocabulary, without a universal sequence or guarantee of success.                                                            |

The typed claim map gives each card all three categories: source argument,
editorial application and limit. Every reflection prompt, museum detail,
question, answer option and feedback passage is original editorial writing.
The museum is a continuous hypothetical example, with no claimed trial or
observed outcome. The model's conventional stage names and bibliographic
identifiers are retained; there are **no quoted source passages**. No poems,
illustrations, OCR files, scan images, library marks or later editorial material
are included in the content module.

Checks use three options each, with answer positions **a, b, c, a, b** (2/2/1).
Each includes a takeaway and separate feedback for both wrong options.
Explanations identify primary locations and label the museum application or
evidentiary caution as editorial. Structural validation does not establish
assessment quality or reader benefit.

## Rights and publication boundary

The first-release review scope is **United States only**. Direct primary
evidence here establishes a **London 1926 edition**, not a US publication.
No compatible US edition or other case-specific US publication basis was
established. That basis remains **unknown**, and this edition is **not cleared
for publication** by this record. A date before 1931 on a foreign imprint is
not used as an automatic US public-domain conclusion.

Internet Archive metadata contains a public-domain mark URL. This is recorded
as a metadata assertion, not substituted for case-specific rights evidence.
No worldwide public-domain status, UK clearance, creator consent, scan/OCR
redistribution permission or legal/expert review is asserted. No translation
was used. Contributor completeness across the entire volume was not checked;
the draft adapts only Wallas's selected argument, without reusing the poems or
other authors' expression quoted in his chapter.

Repository MIT terms apply to Noodlepip's newly authored expression, prompts
and checks only. Eleven S081 records cover one story, five cards and five
checks, preserving unknown source rights and the review limits. Those records
are evidence metadata, not a license grant or publication approval.

## Scoped verification

Observed 2026-11-30 using the existing installed dependencies and shared tree:

- Prettier formatted the assigned TypeScript file.
- A Node import inspection counted five cards, five checks, five claim-map
  entries and eleven provenance records. Card body word counts were
  **91, 93, 90, 96, 97**, within the 70–100 range. Answer positions were
  `a,b,c,a,b`; story ordering matched the five cards. Existing
  `validateProvenance` returned no errors for all eleven records. Node emitted
  the existing module-type detection warning; package configuration was not
  changed.
- Scoped ESLint:
  `node node_modules/eslint/bin/eslint.js src/domain/release-c-wallas.ts --max-warnings 0`
  passed with exit 0 and no output.
- `node node_modules/typescript/bin/tsc --noEmit` passed with exit 0 and no
  output against the current shared TypeScript tree. Concurrent changes are
  included in that check; it does not separately review or approve them.

No new test files, dependencies, platform exports, browser journeys, servers,
full suite, runtime integration or publication actions are part of this
assignment. The module uses type-only imports; exporting the staged constants
does not add them to the runtime catalog. Root integration must retain this
rights and review boundary.

## Root follow-up: US term assessment

The later [bounded US term review](release-c-us-term-review.md) supplies a foreign-publication term-expiration rationale rather than requiring a US imprint. The initial author uncertainty above is retained as historical evidence, not a conclusion that the work remains protected. Poincare retains an explicit textual-identity assumption for the undated scanned impression. This update does not change the observed scans, approve publication or clear modern edition layers.
