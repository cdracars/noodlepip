# Content review protocol

This protocol defines what a reviewer checks and how Noodlepip records the result. Cody chooses any subject experts and approves outreach, payment and named sign-off before those actions occur.

## Review scope

Each review names the subject, exact source edition and location, card and check IDs, revision or commit, and the claims examined. Separate the primary author's argument from Noodlepip's invented example, interpretation and limits. A source-fact review confirms what the source says. An editorial review checks clarity and answer choices. Subject-expert sign-off assesses the specified subject claims within the expert's recorded competence.

AI assistance must be labeled `ai-reviewer`. It is never recorded as subject-expert sign-off. An editor or source checker is not automatically a subject expert. A review of one claim, edition or subject does not cover other cards or the whole catalog.

## Review procedure

1. Freeze the candidate commit and list exact card/check IDs. Give the reviewer the source edition, passage locations, claim map and explanations, including incorrect-option rationales and lab limits.
2. Check each source claim against its passage. Record unsupported wording, omitted conditions and disagreements separately from style suggestions.
3. Check whether each question has one defensible keyed answer under its stated conditions. Examine every distractor and rationale. Flag answer-length or wording shortcuts for editorial correction.
4. Ask a subject expert to state the subject and claim boundaries they can assess. They may decline a claim or require another discipline. Do not infer approval from silence or a completed checklist.
5. Record findings with exact IDs, severity, proposed changes and reviewer rationale. Keep unresolved disagreements visible. Root records whether each finding was accepted, revised or deferred and why.
6. Return changed claims to the reviewer when their prior conclusion no longer applies. A sign-off references the exact reviewed commit and scope. Root records the disposition and a separate publication decision.

## Evidence fields

Structured provenance accepts three optional fields. Existing records can omit them without acquiring an implied review.

| Field          | Meaning                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `reviewerRole` | `ai-reviewer`, `editor`, `source-checker` or `subject-expert`. Validation does not verify credentials or identity. |
| `reviewDate`   | Real calendar date in `YYYY-MM-DD` form, independent of source retrieval.                                          |
| `reviewScope`  | Nonblank description of the subject, exact content IDs and reviewed claims or exclusions.                          |

The fields summarize a linked review report; they are not a signature system. Keep qualifications, consent, detailed findings and exact-commit sign-off in the approved review record. No person's name or private contact information is entered without authorization.

## Corrections and disagreements

An accepted correction records its affected card/check IDs, change date, reviewer function and change type through the correction register. A factual or source correction flags affected checks and reflections according to that register's rules. A wording-only correction creates no flags. Root decides the category explicitly and links the finding and disposition.

If reviewers disagree, record both reasons and source locations. The disputed claim remains unresolved until an authorized decision or revised wording resolves it. Prior approval remains limited to its recorded text and scope.

## Release decision

Root checks source/rights records, unresolved findings, authored-check coverage and implementation tests before requesting publication approval. Expert review, owner sample approval, code validation and public distribution are separate decisions. Sign-off does not prove improved learning; that needs an appropriately approved reader study.

S086 explicitly allows the protocol and optional fields before reviewers are chosen. S097, S147 and S148 retain their reviewer, outreach and study gates. This protocol appoints no expert and creates no contact or payment commitment.
