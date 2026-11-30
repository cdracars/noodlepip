# Emerson draft: source evidence and limits

Prepared by root with Codex on 2026-11-30. Owner approval covers the five-work mix,
the James sample quality and next drafting step. It does not approve publication.
The five Decisions cards, five checks, claim map and eleven S081 records are
isolated in `src/domain/release-c-emerson.ts` and absent from the runtime catalog.

## Exact edition

Ralph Waldo Emerson, _Essays_, James Munroe and Company, Boston, 1841.
“First Series” distinguishes the collection; the inspected title says _Essays_.
Ordinary unauthenticated GET requests returned HTTP 200 for:

- [Archive metadata](https://archive.org/metadata/emersonralessays00emerrich),
  reporting Boston, James Munroe and Co., 1841.
- [Title image n8](https://archive.org/download/emersonralessays00emerrich/page/n8/mode/1up),
  visually inspected: _Essays_, R. W. Emerson, Boston, James Munroe and Company,
  MDCCCXLI (1841).
- [Copyright image n9](https://archive.org/download/emersonralessays00emerrich/page/n9/mode/1up),
  visually inspected: 1841 entry by James Munroe & Co. in Massachusetts, followed
  by Boston printer Freeman and Bolles.
- [OCR](https://archive.org/download/emersonralessays00emerrich/emersonralessays00emerrich_djvu.txt),
  with the inspected request redirected normally to
  `https://dn790009.ca.archive.org/0/items/emersonralessays00emerrich/emersonralessays00emerrich_djvu.txt`.

The [Wikisource index](<https://en.wikisource.org/wiki/Index:Essays_(1841).djvu>)
links the same scan and identifies Essay II beginning at printed p. 35. Its
proofreading and transclusion warnings are retained as limits. The unversioned
[Wikisource essay](https://en.wikisource.org/wiki/Essays:_First_Series/Self-Reliance)
was read for comparison, not treated as proof that every word matches 1841.
There are textual differences: the 1841 OCR includes material not present in
that transcription. The draft uses the located 1841 passages. A University of
Virginia anthology result was found, but opening it returned 403; it is not
evidence for this draft.

## Bounded primary reading and claim/check map

Root freshly read the opening and surrounding passages at pp. 37-45, the
consistency argument at pp. 46-48, the intuition passage at pp. 52-55 and the
relations passage at pp. 59-61. Title/copyright were visually checked; body
locations were read in OCR, not exhaustively checked against page images.
This is not a full-book or full-essay scholarly review.

| Card/check suffix             | Primary location and argument                                    | Original application and boundary                                                                                                 |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `hear-your-observation`       | pp. 37-39: dismissed personal thoughts, imitation and self-trust | A club member notices poor poster legibility. Giving the observation a hearing does not prove it correct.                         |
| `show-the-work`               | pp. 44-45: conformity, affiliation and the person's work         | Bring a concrete poster proposal. This does not prove reputation irrelevant or the new design superior.                           |
| `reconsider-the-old-position` | pp. 46-48: attachment to past words and present conviction       | A trial print prompts reconsideration. Evidence-based revision is our application, not a complete account of Emerson's reasoning. |
| `recognize-the-argument`      | pp. 52-55: intuition, perception and a shared divine source      | Identify the religious/philosophical support for advice. No comparative experiment or efficacy claim is supplied.                 |
| `judgment-and-commitments`    | pp. 59-61, compared with harsher social rejection at pp. 41-43   | Distinguish a design approach from a promise. This is selective reflection, not a complete or reconciled Emersonian ethics.       |

The essay contains exclusionary generalizations, harsh social judgments and
other claims this draft does not adopt. The record does not sanitize the entire
essay into a modern evidence-based self-help method. No direct source quotation,
scan, handwritten annotation, transcription file or modern editorial note is
included in the app or draft module. The art club and trial print are invented.

## United States research basis

The [Copyright Office Circular 15A, p. 2](https://www.copyright.gov/circs/circ15a.pdf)
was previously read directly in the carried Release C research and again in the
James author's 2026-11-30 pass. It supplies the pre-1931 US-publication rule.
The newly inspected title/copyright pages establish an 1841 Boston impression
for this source. Applying that rule supplies a US public-domain research basis
for the original English essay in this edition. It does not clear modern notes,
other editions, worldwide distribution or publication of the lesson. No legal
expert sign-off is asserted. The repository MIT license covers original lesson
expression only.

## Verification still needed

Root records word bounds and structural/check-format validation in the aggregate
Release C tests/report. Those checks cannot prove fidelity, pedagogical quality
or rights. Independent factual second pass (S096), named expert review (S097),
any reader review and publication remain separate. No expert or learner has
reviewed these five cards by implication of the approved James sample.
