# Recorded narration: rights and cost proposal

## Seasons pilot draft — 2026-12-04

Cody selected local synthetic narration recorded in advance for selected clips, with public repository and offline-app redistribution rights. Re-render the existing Seasons clip for the pilot after review, keep the other existing clips silent, and evaluate future clips individually. The [preview contract](multimedia-preview-contract.md#owner-direction--2026-12-04) records the decision. This script tracks the animation's existing five-second cues and keeps captions and a transcript available for the production edit.

| Time | Proposed spoken line |
| --- | --- |
| 0–5 s | Earth's axis points one way, tilted about twenty-three and a half degrees. |
| 5–10 s | In June, the north leans sunward. That's summer there. |
| 10–15 s | In December, the north leans away. That's winter there. |
| 15–20 s | One year is shown. Sizes and distances are not to scale. |

The technical facts and scope come from the [existing fact map](multimedia-preview-contract.md#fact-map-source-verified-2026-11-29). Do a timed read before changing captions or the animation. The approved 786,432-byte total cap leaves 111,491 bytes against the measured 674,941-byte asset set. An indicative 32 kbit/s mono track adds about 80,000 bytes before container overhead. Measure the final replacement rather than budgeting from bitrate alone.

The pilot uses Piper `en_US-ljspeech-medium`. [Model trainer Bryce Beattie](https://brycebeattie.com/files/tts/) lists this model as public domain. The [pinned model card](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/en/en_US/ljspeech/medium/MODEL_CARD) documents training from scratch on the [public-domain LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/). The downloaded [ONNX model](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx) matches upstream SHA-256 `6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22`. This basis supports locally synthesizing the project's original script and redistributing the resulting audio in the public repository and the offline app. The pilot will be labeled synthetic narration. The engine, model and raw production master stay out of the app bundle.

The local draft was synthesized with Piper 1.9.0. Each line starts 100 ms into its cue. Measured speech durations were 4.656, 4.016, 3.401 and 4.016 seconds. FFmpeg decoded both tracks of the resulting 20-second H.264/AAC clip. Its decoded peak was −1.5 dBFS. The 148,389-byte MP4 has SHA-256 `01d444d952b32a4cd7b99b0486af73431cf613e86b4255889197479ee67da16b`. Replacing the existing Seasons MP4, poster and captions with the draft would bring the measured total to 753,817 bytes, 32,615 below the cap. An extracted frame showed the updated captions and synthetic narration label. The draft is awaiting a listening decision before bundling.

## November 30 research

Research date: **2026-11-30**. Assignment baseline supplied by the parent: `2794f37`, branch `work/final-40`. Proposal only; no Git inspection or baseline verification was performed in this research assignment.

## Decision boundary

Cody selected **“Prepare a recorded-narration rights/cost proposal”** for S124, covering the question of four existing clips and future originals. This does not select a narrator, provider, recording mode or replacement scope. **All four existing clips stay silent. S124 remains open.** Its eventual decision must name the mode, recorded-rights basis and existing-versus-new scope, be dated, and be recorded in [the preview contract](multimedia-preview-contract.md).

S122's media-byte budget was explicitly deferred. The earlier 786,432-byte cap is not approved. Calculations below are planning estimates, not a replacement cap or permission to increase a bundle.

This work used repository text inspection and public primary-source reading only. No voice service was used; no recording, generation, audition, audio download, purchase, contact, dependency installation, media/runtime change, test, build, server or export occurred. This child did not launch another agent; it carried out the research role directly. No legal clearance is claimed.

## Existing material and estimated script size

Sources: [video records](../../src/domain/videos.ts), [generator](../../scripts/generate-lesson-videos.mjs), [media provenance](../media-provenance.md), [caption contract](multimedia-preview-contract.md), and [S124 criteria](swarm/content.md#s124).

The four original clips are documented as 20 seconds each, 540 by 960, 12 fps, without audio. The generator explicitly supplies `-an`, draws a “SILENT LESSON” footer, and derives burned captions and WebVTT from the transcript array. Existing publisher-video entries are separate, linked media; their audio or transcripts are not candidates for copying or revoicing here.

Counts below join each original clip's four caption strings with single spaces, then split on whitespace. They are reproducible text counts, not spoken-word measurements: `=`, hexadecimal colors, percentages and decimals need an approved pronunciation script.

| Clip / asset key                | Caption tokens | Joined characters, including spaces | Rate if spoken in 20 seconds | Approximate duration at an assumed 130–160 words/minute |
| ------------------------------- | -------------: | ----------------------------------: | ---------------------------: | ------------------------------------------------------: |
| Natural selection / `selection` |             48 |                                 316 |                      144/min |                                                 18–22 s |
| Infrared / `infrared`           |             48 |                                 331 |                      144/min |                                                 18–22 s |
| Contrast / `contrast`           |             63 |                                 353 |                      189/min |                                                 24–29 s |
| Seasons / `seasons`             |             50 |                                 274 |                      150/min |                                                 19–23 s |
| Total                           |            209 |                               1,274 |                            — |                                                 78–96 s |

The pace range is a planning assumption, not an accessibility standard. Numeric expansion and pauses can increase duration. Contrast particularly needs editorial attention: reading `#BBBBBB`, `#173F35`, `1.92`, `4.5` and “WCAG AA” naturally will not match the raw token count. Choose between shorter approved narration and a longer clip; do not silently speed speech up or drop the scientific/accessibility limits. No revised production script is approved by this proposal.

The repository records original, AI-assisted drawings, animation and editorial text under MIT, with supporting factual sources. That existing license record does not supply a new speaker's performance, recording or likeness permissions. Retain the original limitations: selection is illustrative; redshift is not a distance calculator; contrast does not establish overall accessibility; seasons is a one-year, not-to-scale drawing.

## Concrete options

### A. Original consenting adult human recording

Proposed route: a willing owner or commissioned adult narrator reads an approved original script in their natural voice. No imitation, cloning, model training or synthetic reuse is included.

**Rights prerequisite, not an existing agreement:** obtain a dated written grant from the speaker and recording/master owner permitting the exact performance to be recorded, edited, trimmed, normalized, synchronized with the animation, reproduced and distributed commercially in the app and approved offline bundles. Name the license, attribution, term, territory, payment and revision terms. Confirm any studio/agency or union obligations rather than assuming the speaker alone controls every right. Address pronunciation pickups and later re-recording fees. A free contribution still needs permission; volunteering is not a license.

For this open-source project, separately decide whether the master may be distributed in the public repository and whether recipients may modify and redistribute it under MIT or a different stated asset license. An app-only performance release does not establish that broader permission. Keep consent documents with personal details in private owner records; publish only the agreed credit and non-sensitive rights record.

**Cost:** unknown, with no quote requested or invented. An owner-recorded contribution might have zero cash talent fee if explicitly agreed; recording, editing and review still take time. A planning allowance of 1–3 person-hours for script review, recording, cleanup and one pickup round for four short clips is an internal estimate, not a market rate or offer. Total cash = agreed talent/studio fee + agreed editing/pickups + any equipment/tax expenses. Owner must set the spend ceiling before any engagement.

### B. Amazon Polly stock voice, rendered once for later offline playback

Commercial recorded TTS candidate only; no account or service call was made. A concrete candidate is the documented US-English adult stock voice `Joanna`, using **Standard or Neural**, with neutral delivery. AWS lists those engine/voice combinations in its [available voices table](https://docs.aws.amazon.com/polly/latest/dg/available-voices.html). This is a research candidate, not a voice-quality selection or local qualification. Custom/brand voices, cloning and impersonation are excluded.

AWS expressly describes storing generated MP3/OGG files for redistribution without an additional output-use charge on its [Polly product page](https://aws.amazon.com/polly/). Its [FAQ](https://aws.amazon.com/polly/faqs/) documents caching/replaying generated speech without extra synthesis charges. Those provisions support considering prerecorded app/offline distribution, rather than requiring a runtime voice service.

The exact contractual basis is [AWS Service Terms](https://aws.amazon.com/service-terms/) §50.2, which classifies AI-service output as Your Content and warns it may be nonunique, together with [AWS Customer Agreement](https://aws.amazon.com/agreement/) §§6.1–6.2: retained content rights and the customer's obligation to possess adequate rights and comply with acceptable-use rules. This is conditional service permission, not exclusive voice ownership or a guarantee of copyright protection. Do not label the AWS voice model/software MIT or claim ownership of its speaker identity. Preserve the account's applicable agreement and generation-date terms before a later authorized render.

Service Terms §§50.3–50.4 permit specified content use/storage for improvement, allow an opt-out, and place privacy/consent responsibilities on the customer. The product page's broad statement that submissions are not retained should not override the more qualified terms/FAQ. A later owner must review account controls before sending even original scripts; send no user writing or personal recordings.

Published USD synthesis pricing read on the research date: **Standard $4/million characters; Neural $16/million characters**, outside free allowances, from [Polly pricing](https://aws.amazon.com/polly/pricing/). At the 1,274-character caption proxy, one four-clip pass is about **$0.0051 Standard / $0.0204 Neural**; three full passes about **$0.0153 / $0.0612**. A single 274-character seasons pass is about **$0.0011 / $0.0044**. Formula: submitted billable characters × rate / 1,000,000. Spoken expansions and changed scripts alter these figures. Speech Marks are separately billable; they are not included. These estimates exclude tax, any minimum billing/account effects, storage, egress, editing and review. No free-tier eligibility or final bill is assumed.

For future clips, 1,000 submitted characters would cost about $0.004 Standard or $0.016 Neural per pass at these published rates. Price and voice availability must be checked again before authorization. Human listening and editing costs are unknown; tiny synthesis fees do not establish a tiny total production cost.

**Disclosure proposal:** visibly label the result “AI-generated narration — Amazon Polly” in its accessible media details and retain it in any approved media export metadata/credits. This is the project's proposed transparency rule, not a claim that the reviewed Polly pages impose this precise wording. Do not identify it as a human performance or a celebrity voice.

## Distribution and provenance requirements for either route

The [owner's first-release rights-review scope](../content.md#first-release-rights-review-scope) is **United States only**. It is not proof of geofencing, worldwide clearance or a narration-specific grant. The later permission record must state US commercial app distribution, term and continued offline playback, including copies already installed if the speaker relationship or service subscription ends. A public source repository can expose recordings worldwide: resolve that mismatch before committing masters or distributing narrated assets. No broader territory is inferred here.

App binaries, downloadable/offline packs, web caches, repository files, promotional clips and user-exported media are distinct distribution surfaces to enumerate. Current sharing/backups do not automatically authorize exporting a new audio/video asset. For any proposed media export, confirm reproduction, redistribution, editing and required notices through to recipients; otherwise leave that surface out of scope pending a separate decision. Merely exporting text or a link does not require inventing an audio-export feature.

Before recording or generation, create an exact per-asset record using the [existing rights-record template](../asset-rights-record-template.md) and [content provenance convention](../content.md):

- Stable lesson ID, approved script bytes/version and SHA256, originating caption revision, factual-source links and original-expression/license basis; write out every number/acronym as intended to be spoken.
- Human: speaker's agreed public credit, private consent reference/date, master owner, signed grant and agreed compensation. TTS: provider, engine, stock voice ID/language, generation date, exact input/SSML/settings, applicable terms/pricing references and account authorization evidence. Never include credentials.
- Original master and delivered file hashes, codec/sample rate/channels/bitrate/duration, edit history and script-to-audio mapping; retain generated-origin metadata if provided. No inference that an unavailable model can reproduce identical future bytes.
- Express permission scope for synchronization, edits, commercial copies, offline storage, territory, term, attribution, recipient reuse and repository redistribution; note any unresolved field as pending.

Later approved assets need provenance/notice updates before integration. Neither existing MIT notices nor a provider invoice alone complete this record. This proposal does not obtain consent or fill unobserved provenance fields.

## Added storage: explicit scenarios, no approved budget

The recorded baseline is **674,941 bytes** for twelve existing MP4/poster/VTT assets, per [media provenance](../media-provenance.md). It was not remeasured here. Audio payload estimate = duration seconds × nominal bits/second ÷ 8. Assume one mono track, one language, one delivery rendition, unchanged 80 seconds of video total, with no bundled production masters.

| Assumed compressed mono audio rate | One 20-second clip | Four clips / 80 seconds | Baseline + four audio payloads |
| ---------------------------------- | -----------------: | ----------------------: | -----------------------------: |
| 32 kbit/s                          |           80,000 B |               320,000 B |                      994,941 B |
| 48 kbit/s                          |          120,000 B |               480,000 B |                    1,154,941 B |
| 64 kbit/s                          |          160,000 B |               640,000 B |                    1,314,941 B |

For example, mono AAC-LC at 48 kHz in MP4 at 48–64 kbit/s is a possible later delivery encoding to evaluate, not an installed encoder, proven quality level or compatibility result. Rate-control variation, audio/container headers, timing tables and revised video are additional. Allowing an illustrative 1–10 kB per clip for overhead gives roughly **324–680 kB added** across the three scenarios; only measuring final files can establish the total. If natural delivery needs 96 seconds total, compressed payload becomes 384–768 kB before overhead and any extra video frames. Longer animations require a separate video-size estimate.

A mono 48 kHz, 16-bit PCM production master is 96,000 B/second: 1.92 MB per 20 seconds or 7.68 MB for four, before headers. Keep masters outside the app unless separately approved. Retaining silent and narrated MP4 variants adds another video payload too: the current four MP4s total 486,137 bytes, plus new audio/overhead, assuming unchanged encoded video. Separate audio plus a muxed copy duplicates the audio payload. Extra languages/renditions and backups multiply storage; no assumed approval follows from these estimates. S122 remains deferred.

## Proposed first experiment and bounded acceptance

Recommend **one private seasons narration candidate first**, after a separate owner authorization selects A or B, the exact script, rights evidence, authorized location, maximum spend and at most three takes/renders. No test is authorized or executed by this document. Use its four existing cues as the source; explicitly pronounce “23.5” and preserve the one-year/not-to-scale limits. Proposed target: a natural 20-second performance with no clipped words. If it needs more time or shorter text, stop for the script/storyboard decision rather than changing the production clip.

Acceptance for that later sample: the owner approves voice and pronunciation after listening; every approved script word and limitation is present; no unrelated identity is imitated; there is no clipping or unintelligible speech; cue/visual alignment is reviewed; caption/transcript differences are explicit; final bytes and exact provenance are recorded; the selected distribution grant and cost ceiling are satisfied. This accepts only a sample. It does not accept all four clips, native playback or public release.

Before later integration, plan caption and transcript alignment from the approved spoken script. Changed burned captions/footer/visual timing require generator edits and re-rendering; unchanged visuals might permit remuxing later, but would still require truthful footer labeling and checks. Existing legacy caption-rate exceptions remain recorded, not silently fixed. A subsequent implementation needs decoding/synchronization checks, captions and transcript access, one playback owner, no autoplay, navigation/background stop, offline acceptance and actual target-device review. None was run here.

## Owner decisions still required

1. Narration mode and exact voice/speaker; accept the rights basis or request further review. Neither candidate has been auditioned or cleared.
2. Consent/license terms for each surface, including public-repository reuse and the US-only first-release boundary; human attribution/payment or provider account/privacy approval.
3. Scope: only future clips, selected existing clips, or all four existing clips. The proposed seasons sample is not a production replacement decision.
4. Exact scripts, pronunciation, allowed timing changes, captions and revision policy; budget for human work, service spending and repeat renders.
5. Separate sample authorization, then a separate integration/publication decision after its evidence. A future S122 decision must set any media budget; this proposal supplies no default cap.

Research is complete for this proposal's bounded comparison. S124's full owner decision and S122 remain unresolved. No model was selected, tested or rejected for production; no model-testing catalog update or local voice-quality claim is implied. Parent owns integration, any later acceptance evidence and repository publication.
