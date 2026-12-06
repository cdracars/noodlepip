# Final 40 engineering checkpoint

Baseline: `2794f37`, 200 accepted engineering outcomes. Working version 0.27.0, branch `work/final-40`. This checkpoint does not approve a public release, content distribution or a signed app build.

## S213: actual image-export artifact policy

| Acceptance criterion                                    | Implemented behavior and evidence                                                                                                                                                                                                                                                                                                                                                | Limit                                                                                                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identify real consumers and supported controls          | Native card-image capture, web Canvas/Blob export and four bundled lesson posters were inspected. Installed view-shot base64 branches avoid its tmpfile path. No unused expo-image configuration was added.                                                                                                                                                                      | SDK source inspection is not native execution.                                                                                                     |
| Bound the actual consumer and verify supported eviction | One admitted operation per JS runtime. Native export retires one fixed app-owned file before capture; failed or unconfirmed cleanup blocks the next capture. Encoded PNG admission is capped at 8 MiB. Web download retires its exact object URL and link. Eighteen rule/adapter tests exercise real Node temporary files, Blob and object URLs with external SDK/DOM stand-ins. | Capture/bridge allocation occurs before admission. No decoded RAM, OS/browser cache or cross-process bound.                                        |
| Preserve bundled assets and separate decoded memory     | Asset bytes are unchanged from the baseline. Existing clip/poster and image browser journeys remain in the full regression suite.                                                                                                                                                                                                                                                | Physical memory, native share/cancel/force-close and historical SDK tmpfiles remain outside this evidence. S215 and phone release gates stay open. |

The native tests include exact-cap admission, one-byte-over refusal, partial-write cleanup/retry, repeated throwing/silent cleanup failures, inaccessible file metadata, fresh module import, unrelated-file preservation and concurrency. Fresh module import demonstrates fixed-file discovery across JS runtime replacement; it does not simulate OS process death.

Independent review found a real integration regression: changing preview choices before the original web Blob settled left Download disabled until manual Retry. A browser regression delayed the real Canvas Blob callback, changed modes three times, and failed on disabled Download. The UI now retains one active attempt and one replaceable latest callback. The same journey passes, exports the latest text-only selection, produces only two Blobs and preserves library bytes. Follow-up source review found no further scheduling defect. Global cross-instance admission refusal remains intentional.

## S142: approved groundwater pure model

Cody approved the groundwater branch on 2026-11-30 while retaining tides. The
pure `groundwaterModel` function implements relative pressure-head reduction
from the confined Thiem two-radius relation. Its assumed constant-head boundary
is 1,000 metres; defaults and supported bounds are editorial illustration
choices. Transmissivity is an explicit input. This is a model module, not a new
activity screen or a real-well prediction tool.

| Acceptance criterion                                                         | Evidence                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Higher withdrawal and closer position increase drawdown                      | Public rule tests compare three transmissivities and three interior distances; the independent default example gives 1.4658711977588557 metres.                                                                           |
| Aquifer properties are inputs with illustrative defaults and explicit limits | Transmissivity input, frozen illustrative defaults and exported model limits identify steady homogeneous/isotropic confined conditions and the assumed reference; no measured properties, safety or field forecast claim. |
| Negative pumping throws a named error                                        | `GroundwaterModelError` identifies invalid withdrawal. Further tests reject invalid transmissivity and distance even at zero pumping.                                                                                     |

Seven tests pass. Five observed RED/GREEN slices covered missing module,
unsupported withdrawal, invalid transmissivity, excluded radii and negative-zero
normalization. Monotonicity and additional worked checkpoints were
characterization checks, not claimed as separately observed RED cycles.
Independent source review of the final model found no concrete defects and
reran all seven tests, plus 90 finite/nonnegative bounded combinations. That
review used the [separate scientific evidence report](../spec/groundwater-model-evidence.md),
not a fresh independent retrieval of its sources. The report identifies directly
read primary derivations and inaccessible USGS PDF locators honestly.

The module has no runtime imports, UI registration, storage, remote calls or
catalog changes. Tides remains unchanged. Publication is not approved.

## S158: approved rights record and bundling rule

Cody explicitly approved the exact existing Atkinson Hyperlegible font under
OFL 1.1 for card-image rendering, with its complete license readable in
Settings, on 2026-11-30. The [approved use record](../atkinson-font-rights-record.md)
includes the exact digest, source, intended use, attribution, territory and
date-read evidence. The template includes those fields and a separate owner
disposition. [Content policy](../content.md#card-image-font) now states the
approved bundling rule: no new third-party asset without verified rights and
owner approval.

The contradictory literal zero-assets criterion was revised only after Cody
explicitly clarified that the font already existed and this task adds no new
third-party assets. Asset bytes are unchanged. The font/complete-notice artifact
test and actual Settings-to-license browser journey pass, including unchanged
private data. This completes the documented rights gate for this font/use, not
another asset, recorded narration, native rendering acceptance or public release.

## S160: approved no-host decision

Cody chose **“Choose no pack host for now; $0 ceiling”** on December 1, 2026.
The [product decision](../product-spec.md#14-decisions-for-review) and
[detailed record](../spec/final-40-decisions.md#separate-pack-hosting-decision-s160)
satisfy the three criteria: no host is selected; no pack host receives requests
or reader IP/header/pack-version data; the hosting ceiling is **$0**. Existing
explicit local-file preview/import continues. No live download origin, provider,
deployment, account or runtime change was added.

S160 expressly permits the “none” branch. This completes that decision outcome,
bringing the recorded total to **204/240**. It does not claim remote pack
delivery, content redistribution approval, public reading-link hosting or a
release. Those remain separate work and gates.

## S124: approved recorded narration for selected clips

Cody chose prerecorded local synthetic narration on December 4. The [multimedia contract](../spec/multimedia-preview-contract.md#owner-direction--2026-12-04) names the existing Seasons clip as the first pilot, keeps the other three existing clips silent, and leaves later clips to individual selection. The [pilot plan](../spec/recorded-narration-proposal.md#seasons-pilot-draft--2026-12-04) records the public-domain Piper model and dataset, upstream pin, and locally verified model hash. This completes the narration decision, bringing the ledger to **205/240**. Bundling and playback acceptance remain separate.

## S166: device-default narration fallback

When a nonempty voice list confirms the selected voice has disappeared, the reader sees a warning, narration uses the device default, and the corresponding session selection resets. A late browser voice list gets time to load. Empty inventories and disabled engines display actionable feedback without discarding the selection. The warning log uses a static message.

The integrated change passed 14 adapter and interruption tests, 25 Chromium journeys, and web, iOS and Android JavaScript exports. Native adapter tests use SDK stand-ins. This brings the ledger to **206/240**. Physical-device playback remains open.

## S122: lesson-media size budget

The [budget test](../../src/domain/lesson-media-budget.test.ts) reads the static Metro lesson map and totals its MP4, poster and WebVTT file sizes. It reports the 558,386-byte pilot baseline, the current 674,941-byte total and the approved 786,432-byte limit. A fixture at the limit plus one extra byte fails with the added caption filename. Both tests passed. This brings the ledger to **207/240**.

## S208: approved independent 320px browser layout

Cody approved counting the browser outcome independently. Twenty-one 320 × 640 browser checks cover all 20 app routes plus Story navigation. They verify document width, representative control bounds and unchanged learning and review records. The strengthened Story check reproduced a 234px reading column, then passed after reducing horizontal padding below 360px. It requires at least 260px of prose and confirms that Previous and Next wrap onto separate, reachable rows. The 21 narrow-viewport checks and 10 reading-position and follow-along journeys passed against the web export. The [full browser suite](https://github.com/cdracars/noodlepip/actions/runs/47460734063) also passed. This brings the ledger to **208/240**. S206 physical iPhone Dynamic Type remains open.

## S200: approved originals-only pack rights

On 2026-12-06 Cody approved the exact Noodlepip Originals 1.0.0 pack for manual offline redistribution, with its MIT notice under the existing U.S. scope and no-host policy. Rechecking the local file confirmed its documented payload and import SHA-256 values, 36 first-party reads, six original stories, 42 revision entries, and zero media or checks. Its included MIT license matches the repository license byte for byte. The [rights checklist](../content.md#originals-only-local-review-candidate) records the source links and attribution. This brings the ledger to **209/240**.

## Supporting work with no additional task credit

Card narration, story listening and voice previews show the same iPhone-only no-sound hint during attempted playback. The hint directs the reader to check Silent Mode and volume.

- Remaining rights, encryption declaration, sync choices and device/signing evidence are linked from the [execution plan](../spec/road-to-240.md). The reader-study protocol remains a draft. No participants were recruited, publisher video or text pack cleared, sync protocol adopted, account created or build submitted.

## Verification receipts

Rule/type/lint/content checks and fresh web/iOS/Android JavaScript exports are recorded in [validation](../validation.md). The final normal and RTL browser results are recorded there after execution. Earlier interrupted or pre-fix runs are not substituted for the final candidate.

No physical device or simulator acceptance is established. The frozen v0.18 phone preview remains separate and unchanged. The remaining owner decisions, expert review, rights, hosting and signing gates retain their original requirements.

## S128, S132 and S133: USGS groundwater embed

Cody approved the exact U.S. Geological Survey upload `3rSnf-u0bzc` on December 6 for an unchanged, credited, tap-to-load embed in the U.S. app catalog. The original guide uses three points corroborated by the exact upload’s preview frames. The listing uses the existing Watch route and links to the groundwater pumping idea in the existing groundwater story. The live metadata check matched the approved title and publisher. The structured catalog provenance covers the source without adding publisher bytes. The physical iPhone check remains S134. This brings the ledger to **212/240**. [Approval, terms and timing evidence](../spec/usgs-video-rights-followup.md)

## S177: foreground-only iPhone narration

On December 6, Cody confirmed that narration should stop when the iPhone locks or the app goes to the background. Source checks confirmed that card narration, story queues and voice previews stop on inactive app transitions. Expo config introspection showed no audio background mode. Two targeted Chromium tests verified queue shutdown with no automatic restart and voice-preview shutdown. This brings the engineering ledger to **213/240**. The physical Silent switch, lock and background checks remain S180, including a repeat after playing a bundled video to cover the shared audio session. [Approved behavior and phone test cases](../spec/lock-screen-audio-design.md#approved-iphone-behavior--december-6-2026)
