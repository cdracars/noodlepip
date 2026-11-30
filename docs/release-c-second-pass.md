# Release C factual second pass (S096)

Fresh independent AI-assisted reading pass with Codex, 2026-11-30. This is not
human, subject-expert, legal or publication sign-off. The owner-approved James
sample supplies the adaptation model; owner approval of the five-work mix and
subsequent drafting does not substitute for this comparison.

**Coverage: all 25 cards and all 25 checks examined.** All 25 attributed source
arguments have located support in the freshly fetched primary text. Of the 25
card/check pairs, **24 are supported and one requires an assessment-wording
correction**: James's method-before-verdict distractor and its feedback do not
say the same thing. No pair is left unverified for lack of primary-text access.
Supported here means faithful within the stated selective scope, not proof of
the author's philosophy, educational efficacy or suitability for publication.

## Unresolved finding, ranked

### P2 — James's wrong option can describe a reasonable next action

Path: `src/domain/release-c-james-checks.ts`,
`check-c-james-method-before-verdict`, option c and `distractorRationales.c`.

The prompt asks what remains to be decided when people share a method but
prefer different schedules. The keyed answer a, agreeing on priorities, fits
the card. But option c says **Use a shared method to choose the shared answer**.
Using a method to arrive at a joint decision can also be a reasonable action;
the option does not assert that agreement already exists or that the method
guarantees a conclusion. Its feedback instead rejects the claim that sharing a
method ensures participants already share an answer. That stronger claim is
absent from the option. A reader can understand the card and still reasonably
object to being marked wrong for c.

Fresh primary comparison: James, Lecture II, printed p. 51 and pp. 54–55,
separates the method from prescribed results and describes an orientation
toward consequences. It does not prohibit employing the method while seeking a
shared decision. The group's priority problem is explicitly editorial, so it
cannot obtain a uniquely wrong c from an additional claim attributed to James.

**Precise recommended fix:** retain key a and replace c with **Take agreement
on the method as agreement on a schedule**. Replace its feedback with
**Agreement on a way to inquire does not settle which schedule or priorities
the members accept.** This makes the misconception being rejected explicit.
Re-read the three choices together after the change; root owns any cue audit
or structural validation. No automated test is necessary to establish this
semantic distinction.

No source file was edited. This is a check-option/feedback correction, not a
newly demonstrated historical error in James's argument. Root should carry it
into the correction record if S087 records assessment corrections; do not label
it an erroneous source quotation. No other factual/source correction requiring
an S087 entry was established by this pass.

## Retrieval and actual reading

Ordinary unauthenticated Node `fetch` HTTPS GETs fetched the following complete
OCR files afresh on 2026-11-30. Bacon, James, Poincare and Wallas returned HTTP
200 in the retained retrieval output. Emerson's file was fetched in the same
sequence, and a second fresh GET explicitly confirmed HTTP 200. No challenge,
authentication bypass or access-control workaround was attempted. Downloaded
readouts were kept under the Windows temporary directory, outside Git and the
repository. Fetching a whole file is not a claim to have read the whole book.

| Reference | Primary OCR fetched                                     | Body reading actually completed for this pass                                                                                                                                                                                                            |
| --------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B         | [Bacon, Works IV, Novum Organum][B]                     | Book I, aphorisms 38–68, corresponding to printed pp. 53–69, continuously through the concluding paragraph of 68.                                                                                                                                        |
| J         | [James, Pragmatism][J]                                  | Lecture II, printed pp. 43–63 continuously; adjoining opening lines of p. 64 were also displayed and read.                                                                                                                                               |
| P         | [Poincare, Science and Method, Maitland translation][P] | Complete Book I, chapter III, Mathematical Discovery, printed pp. 46–63, including the opening discussion of mathematical ability, all the recollections, selection hypothesis and closing qualification.                                                |
| W         | [Wallas, The Art of Thought][W]                         | Preface, printed p. 5; complete chapter IV, Stages of Control, printed pp. 79–107, through the transition to chapter V. The displayed opening of chapter V, pp. 108–110 and initial lines of 111, was also read but is not needed for any verdict below. |
| E         | [Emerson, Essays, Essay II, Self-Reliance][E]           | Printed pp. 37–61 continuously, including pp. 41–43 and 59–61 together rather than the family passage alone. Initial lines of p. 62 were also displayed and read. This is a partial essay reading.                                                       |

[B]: https://archive.org/download/worksfrancisbac05heatgoog/worksfrancisbac05heatgoog_djvu.txt
[J]: https://archive.org/download/pragmatismnewnam00jame/pragmatismnewnam00jame_djvu.txt
[P]: https://archive.org/download/sciencemethod00poinuoft/sciencemethod00poinuoft_djvu.txt
[W]: https://archive.org/download/theartofthought/The%20art%20of%20thought_djvu.txt
[E]: https://archive.org/download/emersonralessays00emerrich/emersonralessays00emerrich_djvu.txt

The retained successful responses followed normal Archive redirects to
`dn721607.ca.archive.org` (B), `dn790003.ca.archive.org` (J),
`dn720004.ca.archive.org` (P), `dn711305.ca.archive.org` (W), and
`dn790009.ca.archive.org` (E). These hosts describe retrieval, not new editions.

The comparison used the actual surrounding paragraphs, not search hits alone.
For example, Bacon's contrary-instance paragraph was read alongside his Tribe
definition; Poincare's remembered certainty was read alongside the later
warning of deceptive certainty; Wallas's four-stage opening was read alongside
overlap and intimation; Emerson's family statement was read alongside his
rejection of customary duties. Existing claim maps were leads for locating
those passages, not independent evidence for them.

The following repository material was read: root `AGENTS.md` and `README.md`,
the Home learning README, relevant archive-review lessons on bounded reading
and truncation, knowledge-scope rule, shared workflow/review prompt,
`docs/release-c-provenance.md`, and all four
`docs/release-c-{bacon,poincare,wallas,emerson}-evidence.md` files. James's
evidence is the provenance document; no separate James-evidence file was
present in the supplied file inventory. All six draft source modules listed
below were read, including every card body, prompt, source-argument map,
takeaway, option, key, explanation and both distractor rationales. The final
formatted card/check sections were reread after concurrent root cue tuning;
the keys below are those current source sections, not the earlier author
evidence tables' pre-tuning positions. The opening of the candidate-source
survey was encountered but its full table was not read or used as proof.

Not performed: full-book reading, full Emerson-essay reading, Latin/French
comparison, independent corroboration of autobiographical episodes, modern
psychology or efficacy review, body-page image collation, fresh title/copyright
image inspection, legal research, metadata verification, external expert or
reader review. OCR contains recognition errors, especially Bacon's page
numerals and Roman-number headings. Aphorism/chapter identity and the ordered
page sequence locate the passages; this pass does not certify every printed
character or bibliographical fact. The stated impression dates and prior
image inspections remain the originating evidence records' observations.

## Complete 25-row comparison

Locations below are printed-page/section locations in the linked primary OCR,
not PDF offsets. Each source column records the substance actually compared.
Each check column covers the keyed choice, the reason the other choices fail
in the question's context, and attribution/limits. All invented settings,
reflection prompts and practical suggestions remain editorial. A supported
row does not endorse its distractors or treat a hypothetical outcome as fact.

| Exact card ID                                     | Exact check ID                                | Located primary passage and comparison                                                                                                        | Check/rationale assessment, including current key                                                                                                                                                                                                                        | Result              |
| ------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| `discovery-c-bacon-tribe`                         | `check-c-bacon-tribe`                         | B, Book I, 41, 46, 52; pp. 54, 56, 58–59. General human error and selective treatment of contrary instances support the attribution.          | **a** examines both outcomes; b elaborates selected successes and c asks supporters about successes. Their feedback correctly identifies the omitted contrary cases. Garden comparison and lack of a causal finding remain explicit.                                     | supported           |
| `discovery-c-bacon-cave`                          | `check-c-bacon-cave`                          | B, 42 and 53–58; pp. 54, 59–60. Individual constitution, education, habits and attachment to a field are actually discussed.                  | **b** examines factors beyond the familiar account. Neither a's vote for inexperience nor c's reliance on duration examines support. Feedback is editorial and does not discredit expertise or establish watering as the cause.                                          | supported           |
| `discovery-c-bacon-marketplace`                   | `check-c-bacon-marketplace`                   | B, 43, 59–60; pp. 54–55, 60–62. Words obstruct understanding; definitions in natural inquiry still need recourse to instances.                | **c** examines observations. Retaining unexamined ratings (a) or adding terminology (b) leaves their meanings unsettled. Rationales appropriately apply the passage; no plant result follows from vocabulary.                                                            | supported           |
| `discovery-c-bacon-theatre`                       | `check-c-bacon-theatre`                       | B, 44, 61–64; pp. 55, 62–65. Received systems, faulty demonstration and narrow experimental foundations support the claim.                    | **a** asks about observational support; popularity (b) and neat arrangement (c) leave that question unanswered. Feedback preserves the handbook analogy and does not infer falsity merely from borrowing an account.                                                     | supported           |
| `discovery-c-bacon-supported-inquiry`             | `check-c-bacon-supported-inquiry`             | B, 67, pp. 68–69; framing at 38–40 and conclusion at 68. Dogmatism and despair are rejected in favor of assisted inquiry.                     | **b** names uncertainty and a relevant comparison. Surviving discussion (a) is not sufficient support; fallibility (c) does not justify abandoning inquiry. Further comparison is explicitly an editorial ending, with no certification or benefit claim.                | supported           |
| `discovery-c-james-define-the-dispute`            | `check-c-james-define-the-dispute`            | J, Lecture II, pp. 43–45. Compass positions and positions relative to the squirrel's front give different answers to the disputed expression. | **a** clarifies the two meanings. Familiar phrasing (b) and speaking order (c) do not. Feedback confines this to the invented reliability example and does not make definition choose a promise.                                                                         | supported           |
| `discovery-c-james-trace-consequences`            | `check-c-james-trace-consequences`            | J, pp. 45–46. Rival philosophical notions are interpreted through practical differences if either were true.                                  | **b** asks about practical changes. Category wording (a) and a host's preference (c) do not themselves compare consequences. Feedback acknowledges a preference can matter, and that imagined attendance outcomes need evidence.                                         | supported           |
| `discovery-c-james-put-labels-to-work`            | `check-c-james-put-labels-to-work`            | J, pp. 52–53. Names lead to further experiential work; theories serve as instruments rather than resting places.                              | **c** specifies work giving the label content. Letting a label explain the rest (a) or recycling it (b) does not. Explanation labels backup arrangements editorial and makes no claim they succeed.                                                                      | supported           |
| `discovery-c-james-method-before-verdict`         | `check-c-james-method-before-verdict`         | J, pp. 51, 54–55. Absence of prescribed results supports the card and source map. The group-priority distinction is editorial.                | Key **a** fits; b does not settle priorities. **c is ambiguous:** using a shared method to choose a shared answer need not mean an answer is already shared. Its rationale rejects that unstated stronger claim. See P2 finding and exact replacement above.             | correction-required |
| `discovery-c-james-revise-with-experience`        | `check-c-james-revise-with-experience`        | J, pp. 59–63. New experience strains existing opinion; reconciliation retains much, with resistance to novelty also discussed.                | **b** examines the challenged assumption. Keeping the timetable (a) or replacing everything (c) does not follow merely from the new fact. Feedback properly declines to turn his account into a minimal-change prescription.                                             | supported           |
| `discovery-c-poincare-follow-the-order`           | `check-c-poincare-follow-the-order`           | P, Book I, chapter III, pp. 48–50. Separate inferences can lose their meaning in a chain; order guides his memory.                            | **c** asks each step's role. Memorization starting order (a) and symbol frequency (b) miss the stated gap. Takeaway and explanation retain his account, not a tested memory benefit; the ability hierarchy is acknowledged without teaching it.                          | supported           |
| `discovery-c-poincare-choose-connections`         | `check-c-poincare-choose-connections`         | P, pp. 50–52, especially 51. Fruitful selection includes unsuspected relations; incongruity alone produces many barren pairings.              | **b** distinguishes illumination from novelty. Surprise (a) and familiarity (c) are not his criterion. Both rationales and explanation preserve fruitful distant connections without asserting classroom efficacy.                                                       | supported           |
| `discovery-c-poincare-effort-and-interruption`    | `check-c-poincare-effort-and-interruption`    | P, pp. 53–56. Travel/cliff-walk recollections and conscious work surround what he interprets as unconscious activity.                         | **a** preserves chronology without establishing the walk's cause. b asserts causation; c treats immediate failure as wasted preparation. Feedback attributes his interpretation and keeps the causal limit editorial.                                                    | supported           |
| `discovery-c-poincare-check-the-insight`          | `check-c-poincare-check-the-insight`          | P, p. 53, Coutances and return to Caen; p. 56, deceptive certainty detected by attempted demonstration.                                       | **b** verifies this claim. Automatically discarding intuition (a) or borrowing evidence from a past success (c) does not follow. The exact recollection/warning supports the explanation and both rationales.                                                            | supported           |
| `discovery-c-poincare-keep-the-hypothesis-open`   | `check-c-poincare-keep-the-hypothesis-open`   | P, pp. 58–60, aesthetic selection and possible failure; pp. 60–63, difficulties and final hypothetical qualification.                         | **c** distinguishes remembered experience from explanation. a equates appeal with proof; b removes verification from discovery. Feedback rejects both using located passages; no universal mechanism or beauty-as-correctness claim is introduced.                       | supported           |
| `discovery-c-wallas-prepare-a-question`           | `check-c-wallas-prepare-a-question`           | W, chapter IV, p. 80 and pp. 82–85, especially 84. Investigation, systematic examination and a clear question support the attribution.        | **c** frames inquiry with records and a goal; a sets the problem aside and b tests an already proposed opening. Their feedback distinguishes the illustrative stage roles, without claiming all real activities are exclusive stages.                                    | supported           |
| `discovery-c-wallas-leave-an-interval`            | `check-c-wallas-leave-an-interval`            | W, p. 86; context pp. 87–90 and contrasting interpretations at 94. Abstention from this problem differs from all-work relaxation.             | **a** classifies the shift to another task; an unfinished problem is not illumination (b), and shifting away is not itself verification (c). The explanation does not promise hidden work or a resulting solution.                                                       | supported           |
| `discovery-c-wallas-notice-an-emerging-idea`      | `check-c-wallas-notice-an-emerging-idea`      | W, p. 80 and pp. 93–98, especially 97; p. 81 on validity testing. Intimation occurs within illumination's wider process.                      | **b** separates approach from support. Vividness (a) does not document history; c reverses arrival and checking. Feedback labels the museum evidence caution editorial, rather than claiming Wallas verified the suitcase.                                               | supported           |
| `discovery-c-wallas-verify-the-connection`        | `check-c-wallas-verify-the-connection`        | W, p. 81 and pp. 85–86. Verification tests validity and exact form through conscious work, beyond inspiration.                                | **c** investigates conflicting evidence. Preserving a vivid unsupported claim (a) or leaving the conflict unexplored (b) bypasses verification. Museum revision is identified as application, not a historical Wallas case.                                              | supported           |
| `discovery-c-wallas-use-a-flexible-map`           | `check-c-wallas-use-a-flexible-map`           | W, pp. 81–82; variation at 106–107. Overlap within/across problems and poor problem-solution fits qualify the scheme.                         | **a** lets the research need guide action. Retrospectively renaming an earlier arrival (b) or imposing a fixed completion order (c) misses the distinction. The model remains historical reflective vocabulary, without a universal sequence or success guarantee.       | supported           |
| `discovery-c-emerson-hear-your-observation`       | `check-c-emerson-hear-your-observation`       | E, Essay II, pp. 37–39. Dismissed personal thoughts, their later recognition in others' work, and self-trust over imitation are present.      | **b** examines the observation. Past popularity (a) or approval (c) can bypass it. The modest requirement to examine legibility is expressly editorial; it is not attributed as Emerson's complete view of truth.                                                        | supported           |
| `discovery-c-emerson-show-the-work`               | `check-c-emerson-show-the-work`               | E, pp. 44–45. Work contrasts with conformity and affiliation-predicted argument.                                                              | **c** makes the proposal available. Borrowing standing (a) or substituting an established opinion (b) leaves the work unexamined. Feedback does not make reputation useless or the revision superior; public design assessment is the adaptation.                        | supported           |
| `discovery-c-emerson-reconsider-the-old-position` | `check-c-emerson-reconsider-the-old-position` | E, pp. 46–48. Past statements do not command present expression; his argument extends to present conviction despite contradiction.            | **a** reconsiders reasons. Mere past declaration (b) or novelty (c) does not justify the design. Feedback explicitly distinguishes the trial-print evidence from Emerson's broader position, avoiding an empirical-method rewrite.                                       | supported           |
| `discovery-c-emerson-recognize-the-argument`      | `check-c-emerson-recognize-the-argument`      | E, pp. 52–55. Intuition, shared origin with nature, divine intelligence and involuntary perception supply the philosophical grounding.        | **c** identifies the kind of support. Neither modern trials (a) nor institutional outcome comparison (b) describes this passage. The explanation neither claims efficacy nor dismisses philosophical value merely by naming its category.                                | supported           |
| `discovery-c-emerson-judgment-and-commitments`    | `check-c-emerson-judgment-and-commitments`    | E, pp. 59–61 with 41–43. His stated endeavor to support family in his own way coexists with rejection of customary claims.                    | **b** states the selective editorial distinction; custom as loyalty (a) and club approval as authority (c) do not. Card and explanation acknowledge harsher passages and leave the essay's duties unresolved. No general promise-keeping ethic is attributed to Emerson. | supported           |

## Interpretation and rights boundaries retained

Every card's author-argument attribution remains distinct from an invented
garden, reading group, geometry group, museum label or art club. The prompts
ask for reflection rather than reporting an intervention. Across all 25 pairs,
no measured benefit, established break-to-insight causation, universal brain
law or guarantee of sound judgment was found. Negative efficacy statements
mean these sources do not establish the invented exercise's effectiveness;
they are not claims to have surveyed all possible modern research.

This comparison also checked against flattening philosophical disagreements:
Bacon's historical categories are not validated modern diagnoses; James's
descriptive conservatism is not a rule to make the smallest revision;
Poincare's ability hierarchy and speculative mechanism are not teaching laws;
Wallas's own overlap and intimation qualify a four-box summary; Emerson's
divine basis and severe social judgments remain visible alongside the selective
modern applications. These are bounded adaptations, not complete accounts of
the works. The one ambiguous James option remains an objection despite
otherwise accurate attribution and any passing lexical cue heuristics.

**No rights clearance is supplied here.** The originating records leave the
exact London Bacon translation's US basis unknown and the London Wallas
edition's US basis unknown. Poincare's New York imprint plus metadata 1914
remains conditional, with printed date and US distribution unverified.
Root's previously inspected 1841 Boston Emerson and 1922 New York James images
are reported in their evidence records; this reviewer did not reinspect them
or make a publication decision. MIT covers original adaptation expression,
not all source-edition layers. No source quotations are reproduced in this
report; conventional names and titles identify the arguments. No permissions
or publication status is inferred from access to OCR.

## Reviewed working-tree identity and handoff

Repository/worktree: `C:/Users/cdrac/code/noodlepip`; branch `main`;
HEAD `f2dc4fa0556542900e7750f35eb785925337f0c1`. Review target was the current
uncommitted Release C draft, not that commit alone. The working tree already
contained unrelated and root-owned modifications/untracked paths. No Git state
was changed by this reviewer. SHA-256 identities recorded after rereading the
current card/check material:

| Module                                 | SHA-256                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| `src/domain/release-c.ts`              | `2B9D1FB56047BB757DEE09B4B709EB784DB54DA0E91746C542E9482857FF1382` |
| `src/domain/release-c-bacon.ts`        | `323F3EDADE51EFAD7CE6FBCF70F44B3919D84D3B7DFCF02CB723CEAB7712EF63` |
| `src/domain/release-c-james-checks.ts` | `DEEBDDFF567125ACB268C3CAA7C301836C341DF66676ABC50973DD91159A3EE5` |
| `src/domain/release-c-poincare.ts`     | `FD79B4C21BD76D34F53E76BC0B8E07B30BB91B8212723E52F1BF545C2EFE928C` |
| `src/domain/release-c-wallas.ts`       | `C21453195D8200C57B42AF89EAD7255EFC760DB2673A19AABF0379B2EFC97B49` |
| `src/domain/release-c-emerson.ts`      | `9370777D68D403D9E7BB4E3FFD2A01ADC5D0178B03A3CAED87795929D4DD8FA7` |

This reviewer authored only this new report. No source correction, runtime
integration, correction-register edit, test, dependency installation, server,
browser automation, export, commit or push was performed. Root owns the James
wording disposition, any follow-up comparison of a changed draft, S087 handling,
aggregate checks, backup and the separate S097/expert/publication gates. This
report is a completed bounded 25-row AI-assisted pass with one unresolved
assessment finding, not an unconditional release approval.

## Root disposition after this review, 2026-11-30

Root accepted and applied the precise option-c/rationale replacement above.
The answer remains a; the approved card body is unchanged. The staged wording
entry `corr-release-c-james-method-option` is recorded in
[the S087 correction record](corrections.md#staged-release-c-wording-correction-2026-11-30)
and `releaseCCorrections`, validated with the staged catalog by the public S087
parser. It does not invalidate reader reviews or activate the draft content.
Root reread the three options together and reran the structural/format checks.
This is root disposition of a small review finding, not a second delegated
review or expert sign-off. The original findings and reviewed hashes above are
retained; the check module's wording and subsequent provenance notes have changed.
