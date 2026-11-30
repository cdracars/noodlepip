# Release C: James sample draft (S093)

This is one unpublished five-card Decisions story, prepared with AI assistance
on 2026-11-30 for owner review. The owner approved the Bacon / James / Poincare /
Wallas / Emerson source mix and drafting this James sample. That approval does
not establish finished-sample quality, authorize the remaining decks, clear other
editions, or authorize publication. No independent human, subject-expert or
real-reader review of this draft is recorded.

The sample lives in `src/domain/release-c.ts`. It exports draft data, a per-card
claim map and six complete S081 provenance records (one story, five cards).
It is not imported into runtime catalog, story or check assembly. It adds no
scheduled comprehension checks. No source passage or image is bundled.

## Exact source and retrieval

William James, _Pragmatism: A New Name for Some Old Ways of Thinking: Popular
Lectures on Philosophy_, **New Impression, Longmans, Green and Co., 1922**.
The title page gives 55 Fifth Avenue, New York, followed by London and other
publisher locations. The copyright page names William James and 1907, identifies
the first edition as June 1907 and ends its reprint list at September 1922.
These facts were read directly from the scanned images on 2026-11-30:

- [Title page image](https://archive.org/download/pragmatismnewnam00jame/page/n6/mode/1up).
- [Copyright and impression history image](https://archive.org/download/pragmatismnewnam00jame/page/n7/mode/1up).
- [Archive item](https://archive.org/details/pragmatismnewnam00jame),
  [metadata](https://archive.org/metadata/pragmatismnewnam00jame) and
  [OCR text](https://archive.org/download/pragmatismnewnam00jame/pragmatismnewnam00jame_djvu.txt).
- [Scan data](https://archive.org/download/pragmatismnewnam00jame/pragmatismnewnam00jame_scandata.xml)
  labels physical leaves 7 and 8 as title/copyright. The image endpoint's n6/n7
  indexing differs because an excluded leaf precedes them; image contents,
  rather than an assumed index, establish the identification.

The metadata date is 1907. It does **not** identify the scanned impression's
1922 date correctly. The metadata's US copyright-status label was observed but
is not the basis for this record's conclusion. The scan contributor is the
University of California Libraries; the item identifies MSN as scanning sponsor.

Ordinary unauthenticated Node `fetch` GETs returned 200 for metadata, scan data,
OCR and the inspected images, following Archive's normal redirects. The OCR
requests resolved to varying Archive storage hosts, including ia801504.us.archive.org
and dn760102.eu.archive.org. One intervening OCR request returned an HTTP 500;
a later ordinary request succeeded. No access-control workaround was used.
The web-reader tool could not open the Archive metadata, OCR or PDF; the direct
GET and image-inspection evidence is separate. Temporary JPEG inspection files
were outside the repository and are not app assets.

Freshly read primary text: Lecture II, printed pp. 43-74, including the opening
squirrel anecdote, practical-consequence method, theories as instruments,
absence of predetermined results, and the account of reconciling new experience
with older beliefs. The selected claim anchors below are within pp. 43-63.
This is a bounded reading, not a claim to have reviewed the whole book or to
settle James's broader theory of truth. OCR may contain errors; title/imprint
facts were cross-checked visually, while body passages were read in OCR.

## United States basis and edition layers

The [US Copyright Office's Circular 15A, printed p. 2](https://www.copyright.gov/circs/circ15a.pdf)
was fetched and read on 2026-11-30. Its rule places US-published works before
January 1, 1931 in the public domain. The inspected title/impression pages
identify this English-language work's 1922 New York impression. Applying that
rule to those observed edition facts supplies a United States public-domain
basis for James's Lecture II text. This is an editorial rights-research
assessment, not a legal expert's clearance or an owner publication decision.

| Layer                                                | Observed basis and handling                                                                                                                                                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| James's English Lecture II                           | Named author; inspected 1922 New York impression, copyright 1907. Original paraphrase of selected arguments only.                                                                                                                                      |
| Translation                                          | English source; no translation used or introduced.                                                                                                                                                                                                     |
| Introduction, editorial notes and other contributors | No modern introduction or later edition used. Contributor completeness across the entire physical volume is unverified; no such material is adapted. James's references to other thinkers are not used as separately verified claims about their work. |
| Scan, OCR, library marks, advertisements and images  | Used for source inspection only. No redistribution license for these digital or visual layers is asserted; none is bundled.                                                                                                                            |
| Noodlepip prose and prompts                          | Newly authored, AI-assisted editorial adaptation under repository MIT terms. Attribution to James is retained; MIT applies to this original expression only.                                                                                           |

The owner selected United States only for first-release rights review; see
[content policy](content.md#first-release-rights-review-scope). This record makes
no UK, EU or worldwide claim, supplies no territorial distribution enforcement,
and clears none of the other four selected works. Sample approval and
publication remain open.

## Per-card claim map

All source locations refer to the verified impression's **printed pages**, not
PDF offsets. The typed map in `release-c.ts` carries the same three distinctions
for each card: James's source argument, our editorial application and our limit.
Each card's reflection prompt is original editorial writing about its application.
The reading group is an invented continuing example; it is not a historical
event or an empirical study.

| Stable card ID                             | James's argument and primary location                                                                                                         | Original application and prompt focus                                                                                   | Editorial limit                                                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `discovery-c-james-define-the-dispute`     | Lecture II, pp. 43-45: the squirrel dispute receives different answers when the meaning of going around changes.                              | Two meanings of a reliable reading group; identify a term with different expectations.                                  | A clarified distinction does not choose the group's promise or values.                                                                                                  |
| `discovery-c-james-trace-consequences`     | Lecture II, pp. 45-46: interpret rival philosophical notions through their respective practical consequences.                                 | Compare hypothetical meeting plans by attendance, invitation timing and host absence; name a concrete difference.       | Imagined consequences require information before they can be treated as predictions.                                                                                    |
| `discovery-c-james-put-labels-to-work`     | Lecture II, pp. 52-53: philosophical names initiate further work; theories function as instruments.                                           | Give flexibility a next question or action, such as a backup host; reflect on a reassuring label.                       | A specific plan can fail; the source supplies no efficacy evidence for the invented arrangements.                                                                       |
| `discovery-c-james-method-before-verdict`  | Lecture II, pp. 51 and 54-55: the method begins without particular prescribed results and orients inquiry toward consequences.                | Hear differing scheduling priorities, including whose participation becomes difficult; distinguish method from verdict. | Consequence comparison does not itself rank values or guarantee fairness or agreement.                                                                                  |
| `discovery-c-james-revise-with-experience` | Lecture II, pp. 59-61, continued pp. 62-63: new opinion reconciles new experience with older beliefs, often conserving much of the old stock. | An invented shift-work discovery prompts reconsideration of a schedule and its assumptions.                             | A philosophical account of belief change is not a tested decision technique or a rule favoring minimal change. James also describes resistance to novelty at pp. 61-62. |

The draft presents attributed philosophical arguments, not scientific findings
about how people always think. It offers no measured learning, productivity or
decision-making benefit. It does not reduce James's truth theory to personal
convenience; the five cards focus on the listed arguments and explicit bounds.
All card prose is original paraphrase. No quoted source passages are included.

## Verification boundary

The scoped test file checks the draft's one-story/five-card ordering, stable IDs,
Decisions topic, 70-100-word card bounds, distinct reflection prompts, complete
per-card claim categories and six records through the existing S081 validator.
Passing structural checks cannot establish fidelity, rights, instructional value
or owner acceptance. No runtime integration, browser journey, device test,
platform export or full repository suite is part of this sample assignment.

Observed on 2026-11-30 against the shared working tree and existing installed
dependencies:

- `node --test src/domain/release-c.test.ts`: 3 tests passed, 0 failed.
  Node emitted the repository's module-type detection warning; no package
  configuration was changed.
- `node node_modules/eslint/bin/eslint.js src/domain/release-c.ts src/domain/release-c.test.ts --max-warnings 0`:
  passed with no output and exit 0.
- `node node_modules/typescript/bin/tsc --noEmit`: passed with no output and exit 0.
  This checks the repository's current TypeScript tree, including concurrent
  work; it does not isolate or approve other owners' changes.
- Scoped Prettier formatting was applied to the three sample files. The Node
  tests and scoped lint were rerun after formatting and passed.

No behavioral RED is claimed: this is a new isolated editorial draft with
structural contract tests. The root owner retains integration, final review,
repository backup and publication decisions. No Git operation was performed by
this sample author.
