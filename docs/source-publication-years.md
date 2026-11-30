# Source publication order

S036 implements the owner's approved [publication policy](spec/next-local-decisions.md#6-publication-order-s036).
Explore offers Oldest source first and Newest source first. Both put sources with
unknown years last, under an explicit heading. Equal years and unknowns use title,
then stable ID. Single ideas use their card title and ID; story shelves use story
title and ID. Existing query, kind, topic, saved, learning, companion and hidden-topic
filters still apply. Group by source retains source identity. Sorting changes no
saved ideas, learning records or portable library settings; reload resets the sort.

The optional bundled fields are `publicationYear` (integer 1–9999),
`publicationYearBasis` and `publicationYearEvidenceUrl`. The four populated records
live in `src/domain/source-publication-years.ts` and join the existing story objects
without changing their IDs, card membership or order. No source passages or images
are bundled. Years and evidence links appear in Explore while publication sorting
is selected.

## Verified records and limits

Evidence checked 2026-11-30. Existing visual title-page research is retained in
[Release C provenance](release-c-provenance.md), [Emerson evidence](release-c-emerson-evidence.md)
and [the edition review](release-c-us-term-review.md#edition-facts-and-application).
This metadata adds no publication or expert-review approval.

| Represented source                                           | Year and basis                                                                                                                                                                                               | Primary evidence                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Emerson, Self-Reliance                                       | 1841, first English publication in Essays                                                                                                                                                                    | [Title page](https://archive.org/download/emersonralessays00emerrich/page/n8/mode/1up); [copyright page](https://archive.org/download/emersonralessays00emerrich/page/n9/mode/1up). Fresh ordinary GET of the item's OCR returned 200 and confirmed MDCCCXLI and the 1841 entry.            |
| Bacon, Novum Organum Book I, represented English translation | 1858, translation **edition year**, Spedding/Ellis/Heath volume IV. Earlier publication of this translation is unverified; initial translator identity is unresolved. This is not the Latin original's date. | [Inspected volume title page](https://archive.org/download/worksfrancisbac05heatgoog/page/n8.jpg), recorded visually in the edition review. Fresh OCR GET returned 200 and confirms the translation volume, but its title-page OCR omits the printed year; the visual record supplies 1858. |
| James, Pragmatism Lecture II                                 | 1907, first English publication, documented by the represented 1922 impression's history                                                                                                                     | [Copyright/impression page](https://archive.org/download/pragmatismnewnam00jame/page/n7/mode/1up). Fresh OCR GET returned 200 and explicitly records the first edition in June 1907, followed by later impressions.                                                                         |
| Wallas, The Art of Thought Chapter IV                        | 1926, first English publication                                                                                                                                                                              | [Publication verso](https://archive.org/download/theartofthought/page/n1.jpg). Fresh [OCR GET](https://archive.org/download/theartofthought/The%20art%20of%20thought_djvu.txt) returned 200 and identifies MCMXXVI as first publication.                                                    |

The web-reader could not open the Archive OCR endpoints; ordinary unauthenticated
GET requests supplied the fresh text checks above. Wallas's OCR filename was taken
from the item's metadata after the guessed filename returned 404. Previously
recorded visual evidence remains the basis where stated.

Poincare remains unknown: the represented Maitland translation scan is an undated
impression with a documented textual-identity assumption. A date for another
impression is insufficient. Every other bundled book/article remains unknown in
this bounded pass because no represented-source publication date has been verified
here. Original Noodlepip series and private writing have no source publication year.
Author lifetimes, deck creation, web update dates and an earlier original-language
work never supply a missing represented translation date.

## Validation

`src/domain/source-publication-years.test.ts` exercises the public `searchCatalog`
boundary: literal four-work chronological order, reversed dated order with unknowns
still last, card-title/ID ties, private writing, composed filters and unchanged
library bytes. The initial oldest-first test failed with original series first,
then passed after the sort and metadata were implemented. Supplemental checks
verify the shared comparator's other existing consequences.

`tests/source-year-sort.spec.ts` exercises the actual Explore controls and shelves.
Root observed its missing Oldest source first control failure before UI wiring.
Integrated browser/export and repository checks are coordinated by root separately.
