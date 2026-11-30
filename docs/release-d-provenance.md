# Release D provenance and James attention sample

**Development integration, 2026-11-30:** all five approved stories now have 25 cards, 25 checks, 25 located claim-map rows and 55 complete provenance records. The [technology](release-d-technology-evidence.md) and [learning](release-d-learning-evidence.md) records identify exact source layers. A fresh [independent AI pass](release-d-second-pass.md) compared all 25 card/check pairs; no substantive factual or key defect was found. The Bush connect-notes locator now names sections 6–7, recorded as a wording clarification in [the correction register](corrections.md). Expert review, empirical effectiveness and publication remain open.

**Owner approval, 2026-11-30:** Cody approved the revised sample after requesting clearer language and everyday examples. The other four selected stories may now be drafted. Independent factual review, expert sign-off and publication remain separate.

Prepared 2026-11-30 for owner review. The owner selected the Bush, Berners-Lee, Ebbinghaus, Thorndike and James mix and authorized this first five-card James sample. **Cody approved the revised sample on 2026-11-30.** The other four stories may now be drafted using its clearer language and everyday examples. This file records a draft and its research, not integration or publication approval.

The sample is [release-d.ts](../src/domain/release-d.ts). Its six stable exports are `releaseDSampleIdeas`, `releaseDSampleStory`, `releaseDSampleChecks`, `releaseDSampleClaimMap`, `releaseDSampleProvenance` and `releaseDSampleStatus`. The five original cards form `story-release-d-james-attention`, in Attention. The sample and four completed companion stories are imported by the development catalog; the frozen phone preview is unchanged. No source assets or other authors' drafts were added.

## Exact edition and retrieval

The source is William James, _The Principles of Psychology_, volume I, chapter XI, Attention, New York: Henry Holt and Company, 1890. Research was retrieved on 2026-11-30. James is the English source author; there is no translator. Selected historical arguments are paraphrased in new English prose. The invented school, homework, phone, party-budget and rainforest-project examples, suggested actions, reflection prompts and checks are Noodlepip's original AI-assisted writing.

The [Internet Archive copy `principlesofpsyc001jame`](https://archive.org/details/principlesofpsyc001jame) supplies the exact edition. Its [Commons scan mirror](<https://commons.wikimedia.org/wiki/File:Principles_of_Psychology_(1890)_v1.djvu>) links back to that identifier. The following underlying scanned images were directly fetched into memory and visually read, not inferred from catalog dates or search snippets:

| Evidence                        | Observed image                                                                                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title page                      | [DjVu image 9](<https://en.wikisource.org/wiki/Page:Principles_of_Psychology_(1890)_v1.djvu/9>): James, volume I, New York, Henry Holt and Company, 1890.                                                           |
| Copyright page                  | [DjVu image 10](<https://en.wikisource.org/wiki/Page:Principles_of_Psychology_(1890)_v1.djvu/10>): Henry Holt & Co., 1890; Robert Drummond, printer, New York. Library stamps and handwriting are not source prose. |
| Chapter opening                 | Image 422, printed p. 402: chapter XI and Attention headings, argument about sensory presence, experience and interest.                                                                                             |
| Definition                      | Images 423-424, printed pp. 403-404: distinct object or train of thought and withdrawal from alternatives.                                                                                                          |
| Varieties                       | Images 436-437, printed pp. 416-417: immediate/derived and passive/voluntary distinctions, associated interest.                                                                                                     |
| Voluntary attention             | Images 440-441, printed pp. 420-421: repeated efforts, passive interest, continuing topic and changing objects of thought.                                                                                          |
| Questions and educational limit | Images 442-444, printed pp. 422-424: James quotes Helmholtz, then extends the argument; p. 424 acknowledges the difficulty of giving practical educational directions.                                              |

Image numbers here are the Commons DjVu image numbers, verified against printed headers. Use those observed numbers rather than assuming that an Archive scandata leaf number always has the same offset. The scanned image URL pattern is `https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Principles_of_Psychology_%281890%29_v1.djvu/page422-960px-Principles_of_Psychology_%281890%29_v1.djvu.jpg`, replacing `422` for each image above. These remote images were inspected for evidence and are not bundled.

The [York chapter transcription](https://psychclassics.yorku.ca/James/Principles/prin11.htm) was directly browsed for locating passages and comparing context. The selected arguments were then checked against the 1890 scan images above. No York editorial layer, transcription file, annotation or layout is incorporated. These are bounded passage checks, not a complete reading or collation of the volume.

### Correction to the candidate survey's edition evidence

The earlier [candidate survey](release-d-sources.md) cites `PrinciplesOfPsychologyVol1` as evidence of an 1890 Holt imprint. Its [direct OCR](https://archive.org/download/PrinciplesOfPsychologyVol1/PrinciplesOfPsychologyVol1_djvu.txt) actually contains both 1890 and 1918 copyright lines and a later, partly illegible printing line. Its metadata reports 1918. That item does not establish the proposed exact 1890 edition. A second preliminary check of `theprinciplesofp01jameuoft` also exposed a 1918 copyright-evidence note despite 1890 catalog metadata.

The sample therefore uses the independently located `principlesofpsyc001jame` scan of the requested 1890 Holt edition, with its actual title and copyright images inspected. This changes the evidence copy, not the approved work or edition. Neither later copy is silently described as an 1890 printing. This correction is recorded here without rewriting the historical survey.

## United States review basis and scope

The observed title page places this English edition's publication in New York in 1890. The [US Copyright Office's Circular 15A, p. 2](https://www.copyright.gov/circs/circ15a.pdf), directly read on 2026-11-30, describes the maximum 95-year term for works already under statutory protection before 1978 and the public-domain status of US works published before 1931. Applying that rule to the observed 1890 US publication is the AI research basis for treating James's underlying English text in this edition as public domain in the United States. This is a documented inference, not a legal opinion or named expert sign-off.

The basis covers the historical James text used for these selected arguments. It does not claim rights in modern introductions, annotations, hosting software, transcriptions, web designs, images or other edition layers. None is bundled. MIT applies to Noodlepip's original adaptation and checks. A website's availability or public-domain label is not the basis for the conclusion.

The owner-selected first-release review scope is United States only. This research does not clear another territory or imply distribution restrictions have been implemented. It does not clear Bush, Berners-Lee, Ebbinghaus, Thorndike or any other work. Source selection, finished sample approval, later factual review, catalog integration and public distribution remain separate decisions.

## Editorial claim map and owner reading order

Read the five card bodies, prompts and checks in [release-d.ts](../src/domain/release-d.ts). The source table and exported claim map support the review, but the owner must judge the actual finished prose.

| Order and ID suffix       | Card                                    | Historical source | Editorial application and limit                                                                                                        |
| ------------------------- | --------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1, `selective-experience` | You don't notice everything around you  | pp. 402-403       | Classmates notice a play poster and a football. Asking a friend adds another view; a missed detail can still matter.                   |
| 2, `foreground-choice`    | Choose what gets your attention next    | pp. 403-404       | A pupil chooses a math step or a phone message. Moving the phone is an optional editorial action; an urgent message could matter more. |
| 3, `derived-interest`     | Find a reason to care about a dull task | pp. 416-417       | Party sums connect to having money for a game. A purpose does not make a task enjoyable.                                               |
| 4, `return-to-topic`      | Notice when you come back               | pp. 420-421       | A reader returns from thoughts of lunch and chooses a small reading step. Returning does not establish understanding.                  |
| 5, `new-question`         | Ask a new question about the same thing | pp. 422-424       | A rainforest group asks about food after listing animals. A new question does not guarantee interest or finish the work.               |

Every card has an explicit `source-argument`, `editorial-application` and `limit` entry with a printed-page locator. Each matching explained check has three options, one takeaway and feedback for each wrong answer. Correct answers in story order are b, a, c, a, b. Balance and formatting checks reduce mechanical cues; they do not establish instructional effectiveness or factual truth.

James's account is presented as historical theory. His p. 420 duration assertion is not adopted as a universal attention-span measurement. The draft also avoids repeating his clinical anecdotes, claims about genius and moral judgments as modern findings. On the final card, the idea of fresh questions is attributed to Helmholtz as James presents and endorses it, followed by James's own discussion of different aspects. The educational caveat on p. 424 remains source context in the claim map. No direct reading of Helmholtz's original work is claimed.

## Owner feedback and revision, 2026-11-30

The owner rejected the first finished sample and chose **Clearer language and everyday examples**. The work and exact 1890 edition remain approved for this sample. The initial station narrative and abstract wording did not meet the requested reading level. That rejection is a quality decision, not approval of any other draft.

The author marked the sample `owner-revision-requested` during revision, then rewrote all five bodies, titles and prompts for a reader around age twelve. The revised examples use classmates, homework, a phone message, a party budget and a rainforest poster. Sentences name concrete things and actions. Each body keeps one plain limit that belongs to its example. General historical status and research limits sit in the story overview and this provenance record rather than repeating clinical or legal language on every card. This is an editorial readability target, not a measured reading-age result or reader test.

All five takeaways, questions, choices, explanations and wrong-choice rationales now match the new examples. The source-argument, editorial-application and limit entries were revised to match, including clear attribution of optional actions to the editor. IDs, order, exact-edition citations and answer order b, a, c, a, b were retained. Body lengths remain 70-100 words.

The status is now `revised-awaiting-owner-sample-quality-approval`. The revision has not received owner quality approval. No other author's story may be drafted until that gate is resolved.

## Review record and remaining gates

Codex authored the sample and performed an **author self-check** against the images and passages listed above on 2026-11-30. Eleven structured S081 provenance records cover the story, five cards and five checks. Each records source author, editorial author, date, exact attribution, license scope, changes and jurisdiction basis. The optional reviewer fields use `ai-reviewer` and explicitly describe author self-check scope. No independent AI pass, named human review or subject-expert review is claimed.

Owner sample-quality approval was recorded on 2026-11-30 for the revised school-example version. A separately assigned factual pass, development integration and publication approval are not completed by this sample. The runtime catalog remains at its existing count.

## Verification

The agreed public seams are the exported sample passed to `validateContentPack`, structured evidence passed to `validateProvenance`, and checks passed to `auditCheckFormats`. The tests cover ordered references, five 70-100-word bodies, located three-part claim maps, eleven complete provenance records, explained checks, balanced keys and detectable formatting cues. They cannot verify historical truth, originality against all published writing, learning efficacy or owner approval.

The initial sample test failed because the draft module did not exist, then passed after authoring. A later format-audit test detected a uniquely long correct option and a uniquely qualified correct option. Both were rewritten without changing their intended answers; all three scoped tests then passed. Node emitted the repository's existing typeless-package warning. Root coordinates broader checks; no platform exports, browser tests, server, manifest changes or runtime integration were run in this authoring task.

Revision validation on 2026-11-30: the scoped format audit detected a uniquely long correct option in check 1; its wording was shortened without changing the answer. The revised sample passed the three public-seam tests and scoped ESLint. Root owns the coordinated broader checks and HTML preview regeneration. No new source retrieval was needed because the revision retains the already inspected source claims and exact edition.
