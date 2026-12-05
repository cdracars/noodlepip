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

## Supporting work with no additional task credit

- Eighteen 320 × 640 browser checks cover 17 representative screens plus Story navigation, strict document width, representative control bounds and unchanged learning/review records. The strengthened Story check reproduced a 234px reading column, then passed after reducing horizontal padding below 360px. It requires at least 260px of prose and confirms that Previous and Next wrap onto separate, reachable rows. All 28 narrow-viewport, reading-position and follow-along Chromium journeys passed on the new web export. S208's S206 device dependency remains open.
- Remaining rights, encryption declaration, sync choices and device/signing evidence are linked from the [execution plan](../spec/road-to-240.md). The reader-study protocol remains a draft. No participants were recruited, publisher video or text pack cleared, sync protocol adopted, account created or build submitted.

## Verification receipts

Rule/type/lint/content checks and fresh web/iOS/Android JavaScript exports are recorded in [validation](../validation.md). The final normal and RTL browser results are recorded there after execution. Earlier interrupted or pre-fix runs are not substituted for the final candidate.

No physical device or simulator acceptance is established. The frozen v0.18 phone preview remains separate and unchanged. The remaining owner decisions, expert review, rights, hosting and signing gates retain their original requirements.
