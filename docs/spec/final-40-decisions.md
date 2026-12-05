# Final 40: owner decisions and evidence still needed

**Owner answers, 2026-12-04:** Cody approved the **786,432-byte (768 KiB)** bundled lesson-media cap for S122 and automatic fallback to the device-default voice for S166. When a saved voice disappears, warn the reader and reconcile the session voice choice. This supersedes the November 30 deferrals. For S124, Cody chose prerecorded local synthetic narration for selected clips and required a voice cleared for public repository and offline app distribution. The existing Seasons clip is the first pilot. The [recorded-narration plan](recorded-narration-proposal.md#seasons-pilot-draft--2026-12-04) documents the selected model and its rights basis.

**Subsequent owner answers, 2026-11-30:** groundwater pure-model work is approved while tides stays; prepare a recorded-narration rights/cost proposal only; defer the media budget. See the [dated contract amendment](multimedia-preview-contract.md#owner-direction--2026-11-30) and [finished narration proposal](recorded-narration-proposal.md). The original recommendations below remain proposals except for those explicitly resolved choices. No audio or service use is approved.

Prepared 2026-11-30 against `main` at `2794f3730b988227ca8c38b13d3237ab5c7786bc` (200/240 outcomes). **Every choice below is a proposal; no approval or completion is recorded here.** Exact S061/S097/S122/S124/S142/S147/S148/S166/S177/S217/S236 JSON briefs were read alongside the linked existing proposals. This packet changes no runtime, gate, progress or submission metadata. Approval to implement does not supply human review, signing, hosting or release acceptance.

## First three actionable decisions

1. **S124:** keep all four existing clips silent without re-rendering, and make new clips silent too, with captions/transcripts; or explicitly select device speech or recorded narration, specifying existing versus new clips separately. Recommend the silent choice for this development campaign.
2. **S122:** approve a **786,432-byte (768 KiB)** aggregate bundled lesson-media ceiling for the current silent catalog. Recommend this measured cap; implementation still needs the named constant and failure test. A narration or catalog expansion requires revisiting the cap.
3. **S142:** explicitly authorize groundwater as the next additional lab, preserving the already selected tides lab; or defer it. Recommend authorizing bounded model/source work with illustrative aquifer inputs, followed by a separate instructional review before integration.

These choices enable concrete engineering work without committing to reviewers, services or distribution. Record Cody's actual answer and date in the owning contracts before clearing any gate.

## Video choice and measured budget: S124/S122

[The multimedia contract](multimedia-preview-contract.md) leaves narration open. The approval must name one mode for **existing clips** and one for **new clips**: silent; device TTS; or recorded, licensed narration. Device TTS requires playback ownership, voice/network disclosure and timing acceptance. Recorded narration additionally needs a named rights basis and separately approved recording/licensing cost. No paid voice, performer or license is selected here. Silent approval means no existing re-render and no narration for new clips until superseded.

On 2026-11-30, read-only filesystem lengths were summed for every static `require` in [video-assets.ts](../../src/ui/video-assets.ts). All 12 mapped files exist:

| Files under `assets/lessons/` |   MP4 bytes |   PNG bytes | VTT bytes |       Total |
| ----------------------------- | ----------: | ----------: | --------: | ----------: |
| `selection.{mp4,png,vtt}`     |     186,466 |      49,369 |       456 |     236,291 |
| `infrared.{mp4,png,vtt}`      |     123,864 |      46,690 |       471 |     171,025 |
| `contrast.{mp4,png,vtt}`      |     105,141 |      45,436 |       493 |     151,070 |
| `seasons.{mp4,png,vtt}`       |      70,666 |      45,475 |       414 |     116,555 |
| **12 files**                  | **486,137** | **186,970** | **1,834** | **674,941** |

The first nine still total the task's **558,386-byte pilot baseline**. Seasons adds **116,555 bytes (20.87%)**. The proposed 786,432 ceiling leaves **111,491 bytes (16.52% of current bytes)** for bounded re-encoding/caption changes, while refusing unlimited growth. It is a policy proposal, not a measured download/cache allowance or permission for another clip. It covers mapped MP4/poster/caption bytes only, excluding publisher streams, fonts, app bundles and caches. Future tests must print baseline/current/cap and identify the offending added file when over budget. [Media provenance](../media-provenance.md) remains the rights/render record.

## Groundwater branch: S142

[Tides was explicitly selected](../interactive-content.md#next-lab-decision-tides-s139); S139 completion did not select groundwater. Proposed authorization is a pure illustrative steady/uniform-aquifer drawdown model with pumping rate, distance and aquifer properties as inputs. Tests must show increasing drawdown with pumping/closer distance and a named negative-rate error. Approval does not establish measured aquifer values or hydrological expertise. Source/model limitations and the S135 activity registry contract remain prerequisites; later screen integration retains its own tasks and acceptance.

## Human evidence and voluntary readers: S097/S147/S148

[The existing protocol](../content-review-protocol.md) supplies review procedure, not people. **S097 requires real subject experts** for Release C philosophy/creativity claims, explanations and distractors. **S147 permits subject experts or trained human readers** to assess every sourced check's novice plausibility and wording dependence. Freeze exact IDs/revisions, assign actual competence/scope and record real role/date/findings; route disagreements and flagged checks into corrections. Agent reviews remain internal. Unreviewed cards retain their explicit label.

Cody must choose whether to provide reviewers or separately authorize outreach, identify the permitted scope and approve any cost. No names, sign-offs, contacts or zero-cost availability are assumed. A shared review appointment can cover both tasks only when its actual scope meets both briefs.

**S148's deliverable is a draft protocol, not a conducted study.** Recommend authorizing a draft now, without recruiting: one story/check followed by a next-day takeaway explanation; score retrieval/explanation accuracy rather than time spent. Draft exactly what consented de-identified answers are retained, what identifiers/raw contact data are discarded, withdrawal mechanism and retention/deletion rules. These are unresolved protocol choices, not adopted budgets. S147 dependency still applies. Approving drafting cannot complete missing human review or authorize recruitment; Cody must approve the finished consent text and recruitment/run separately.

## Public links and voice substitution: S061/S166

### Separate pack-hosting decision: S160

**Approved by Cody, December 1, 2026:** “Choose no pack host for now; $0 ceiling.”
The decision is **no downloadable-pack host for now**, with a **$0 hosting cost ceiling**. Continue the existing explicit
local-file preview and import flow. Configure no approved live download origin;
do not publish the development pack or add an automatic remote request.

Under that choice there is no pack host to receive a reader's IP address,
requested pack/version, request time or HTTP headers. Existing unrelated
third-party features retain their own explicit-load behavior; this choice does
not make the whole app network-free. A locally generated pack is still a file,
not a hosted release, and its redistribution rights remain S200.

The alternative is a separately selected static project or external host. Before
using it, record its exact origin, operator, disclosed request/log metadata,
retention policy and cost ceiling, then obtain Cody's approval. No provider,
account, custom domain or recurring cost is selected here. Public reading-link
hosting (S061) is a separate choice; approving no pack host settles neither that
origin nor publication of app content.

This owner decision satisfies S160's explicit "none" branch. It
does not satisfy remote-download functionality, rights clearance or deployment.

**Owner decision, 2026-11-30:** Cody chose “Keep manual choice; defer S166.”
Keep the existing missing-saved-voice warning and explicit replacement choice;
do not automatically switch to the device default or rewrite the preference.
The automatic-fallback task remains deferred, with no completion credit.
This changes neither the speech service nor runtime behavior.

**S061 remains open:** no canonical host is approved. The choice must specify an owned HTTPS public origin plus inbound route/version behavior, supported destinations and online requirements. [S234's proposal](link-collection-sharing.md) recommends fragment IDs and explicitly uses an unowned `.invalid` authority; it implements no routing. Stable links may encode validated bundled source/card IDs only. Localhost or an unpublished preview does not satisfy an externally reusable stable public link, so it is not proposed as completion. Existing text/source attribution sharing can continue while origin selection, hosting spend and publication authorization remain separate.

**S166:** choose automatic device-default fallback or retain explicit recovery. Recommend retaining explicit recovery because substitution can change the speech service. That recommendation does **not** meet the task's automatic-fallback outcome; adopting it requires explicitly revising/deferring that outcome. If automatic fallback is chosen, approve warning plus default voice, session-choice reconciliation, failure only for zero voices/disabled synthesis, and readable disclosure. Neither choice certifies physical-device behavior.

## Native audio and declaration: S177/S217

**S177:** choose whether deliberate narration should sound through the Silent switch and continue on lock/background. [Audio-session research](audio-session-research.md) and [lock-screen design](lock-screen-audio-design.md) document unresolved ownership/lifetime behavior. Recommend a bounded implementation plan only after reviewing current Apple background-use guidance. Select the session mechanism/dependency separately; adding `UIBackgroundModes: audio` alone cannot establish narration behavior. Native build/signing and physical interruption/lock tests remain required. No account, cost or Apple acceptance is inferred.

**S217:** [the existing declaration proposal](../ios-encryption-declaration.md) conditionally proposes OS-provided encryption only and future `usesNonExemptEncryption: false`. Its source inventory covers an older v0.20 baseline, not the final native candidate. Recommend authorizing candidate reconciliation, then owner review of actual questionnaire/territories. Generated modules, native resolution/link graph, final Info.plist and exact build must support the answer before metadata changes. This packet reads that proposal; it does not independently reverify current Apple guidance or make a legal classification.

## Sync prerequisites before a complete API: S236

The four-path YAML and [design framing](sync-server-design.md) remain partial. Resolve each existing `x-unresolved-prerequisites` entry with a reviewed decision record:

- **enrollment/antirollback:** S232 PAKE versus passkey choice, authenticated directory and rollback defense;
- **cipherAlgorithm/authenticatedEnvelope:** S231 construction/nonce policy, origin authentication, associated data and canonical signed bytes;
- **receiptFormat/retryRetention:** receipt signature/identity, expiry, retired-scope authorization and expired-request reuse prevention;
- **tombstoneHorizon:** S233/S235 absence horizon and snapshot/epoch recovery;
- **clientCommit:** S237 sequence/crash and single-writer rules, including crashed-intent gaps without invented skip operations.

Request a reviewed protocol-choice package first; do not ask for blanket implementation approval. No cipher, enrollment option, peer limit, retention horizon or resource budget is selected here. Reconcile adopted choices across S231–S237, then complete payload/rate-limit/concurrency/error contracts and validate traces/OpenAPI conformance. Existing YAML parsing and resolved references prove structure only. S236 is unfinished; no service, account, keys or deployment is authorized.
