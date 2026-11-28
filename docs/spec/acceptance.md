# Noodlepip acceptance checklist

Status: proposed. Read with the [product specification](../product-spec.md). These are intended behaviors, not completed tests. Stage labels refer to that specification. Each implementation change must cite its applicable IDs and record actual evidence against its commit.

## Product and reuse gates

| ID | Required proof | Stage |
| --- | --- | --- |
| G01 | Cody approves the spec or explicit amendments before more feature implementation. Silence does not approve it. | S0 |
| G02 | Every major subsystem has an upstream/revision/license/defect/reuse decision. Adapted code retains required notices. Independent code is labeled as such. | S1 onward |
| G03 | Review a phone-sized feed, source-story reader and session recap before building the full interface. Confirm they represent the chosen reference experience. | S1 |
| G04 | No imported content, illustration or recording lacks a provenance and permission record. A source link alone does not pass. | All releases |
| G05 | Approve the reference inventory and accepted unknowns before interface implementation. Label proposed gestures separately from observed reference behavior. | S0 |
| G06 | Approve representative book/article stories and the source mix before broader content production. | S1 |

## First-use and discovery journeys

| ID | Given and action | Expected result | Evidence |
| --- | --- | --- | --- |
| F01 | New install; start without signing in or selecting interests | A complete useful card appears within 30 seconds including onboarding. No empty library, authoring form or mandatory permission prompt blocks it. | Timed moderated phone task; automated skip journey |
| F02 | Choose at least three interests; inspect a ten-card diversity test window | Recommendations reflect actual choices, include exploration and satisfy diversity rules where inventory allows. The default session remains five cards. | Deterministic ranking tests plus UI journey |
| F03 | Read one card; swipe to next and previous | One card advances at a time; text and source remain readable; neither swipe marks learning, likes or saves. Back returns to the expected card. | Touch/device task and state assertions |
| F04 | Use Next/Previous with keyboard or screen reader | Equivalent navigation works without a swipe; focus and announcement identify the active card. | Keyboard test and VoiceOver task |
| F05 | Save the visible card | Save persists before success appears. Feed does not reorder. Reopen and retrieve it in My Stashes. | Real persistence/restart journey |
| F06 | Force the save write to fail; retry | Card and intended action remain available; no false saved state; retry saves once. | Fault injection |
| F07 | Choose Less like this, hide a topic, and reset recommendations | Feedback changes subsequent candidates; reasons use real inputs. Reset preserves saved collections and explains removed history. | Domain tests and UI journey |
| F08 | Consume all eligible cards | Explain exhaustion and offer another topic, review or replay. Do not relabel repeats as new or imply a live unlimited catalog. | Small-catalog fixture |
| F09 | End five-card session, background and reopen | Resume position is stable. Recap distinguishes viewed, saved and deliberately completed items. Continue is optional. | Device restart/resume and state tests |

## Sources, stories and content

| ID | Required behavior | Evidence |
| --- | --- | --- |
| C01 | Card teaches one idea with context; source and authorship are discoverable. A title or slogan alone fails editorial review. | Representative content review |
| C02 | Open source, consume its ordered story, leave and resume | Correct source identity, order, progress and resume point; individual and story save semantics are clear. |
| C03 | Search by topic, title, author and card text; open a result | Correct card/story opens and Back returns to the previous query/results. |
| C04 | Every card and asset passes source, license, attribution, revision and accessibility validation | Pack build report and editorial sign-off; no fabricated citation. |
| C05 | Preview has 30 reviewed cards/five topics/six stories, including two book stories and one article story; public launch meets its approved source mix and quantity bar | Count/source report and human quality sample; copied or trivial duplicates do not count. |
| C06 | Correct or retire an existing card | Saved item, notes, source context and review version remain understandable; no dangling references or silent reassignment. |
| C07 | Create/edit a private idea while a stale editor or recall draft exists | Preserve existing draft, collision and schedule protections. Do not publish it implicitly. |

## Learn and return

| ID | Required behavior | Evidence |
| --- | --- | --- |
| L01 | Complete a story and optionally answer an authored check | Explanation supports the correct answer; no answer leak or compulsory quiz between unrelated cards. |
| L02 | Mark learned or explicitly add to recall | Record that action separately from exposure/save and make its meaning visible. |
| L03 | Grade a due review, double-submit, then replay early | Persist one grade; later due date cannot be promoted early. Written reflection remains attached to correct content revision. |
| L04 | Change card content while its review draft is open | Retain old text and answer; reject stale grading; offer explicit copy/discard/reload. |
| L05 | Repeatedly complete a lesson | No duplicate progress or farmable XP event. No punitive streak-loss messages. |
| L06 | Learn an idea now and take an immediate practice check | Future newly learned ideas use the approved first delay, proposed at 24 hours; immediate practice cannot advance the schedule. Existing due dates survive migration. |

## Audio, offline and sharing

| ID | Required behavior | Evidence |
| --- | --- | --- |
| A01 | Play/pause, change speed and navigate narrated cards | Clear speech mode, synchronized card context and resume; unavailable voice gives an honest recovery action. |
| A02 | Lock phone, toggle silent mode, receive interruption and resume | Playback follows the selected policy; controls and position remain correct. | 
| O01 | Install/download starter pack; cold launch in airplane mode | Discover, open story, search downloaded content, save and review without network. |
| O02 | Interrupt/cancel an additional pack download | Previous valid content stays usable; partial files are not marked ready. Space and progress are visible. |
| O03 | Remove a downloaded pack that has saved items/notes | Explain consequences and preserve personal data and recoverable source references. |
| O04 | Export a backup offline; restore on another target with a missing referenced pack/revision | Preserve private content, progress and unresolved references. Show missing content honestly, pause affected reviews, and reconnect only the correct installed revision. Manifest-only restore does not promise absent content is readable. |
| S01 | Share an idea after writing a private reflection | Preview includes only selected public content and required attribution; private reflection is absent. Cancelling share reports no publication. |

## Data, accessibility and release

| ID | Required proof |
| --- | --- |
| D01 | Existing v1/v2/v3 fixtures, including near-cap Unicode/reflection libraries, migrate with stable identity and no automatic destructive rewrite. |
| D02 | New preference/history/version fields round-trip and merge under documented rules. Unknown schemas and invalid references preserve bytes and block destructive mutation. |
| D03 | Fail and retry each persistence boundary, including recovery and pack commit, through reopening. No false success or lost source copy. |
| D04 | Large catalog and bounded history do not inflate a single native storage row past the supported budget. Measure storage and memory rather than inferring from text counts. |
| D05 | Fresh profile works with network disabled; no telemetry, external AI or account upload occurs without the defined opt-in. |
| X01 | At small viewport, landscape and 200 percent text, content and controls remain reachable without horizontal document overflow or clipped lesson text. |
| X02 | VoiceOver/TalkBack, keyboard, contrast and reduced-motion journeys pass on agreed targets. Browser emulation does not prove native acceptance. |
| P01 | Measure first usable cached card against approved warm/cold targets on the agreed release device. Record device, build, data and method. |
| P02 | Complete a 100-card navigation session and document frame responsiveness, memory and recovery after backgrounding. |
| R01 | Appropriate type/lint/domain/UI checks, fresh web and native exports, actual device journeys, dependency/notices checks and content sign-off pass for release scope. |
| R02 | Commit and push source, content manifests and maintained tests. Link the exact verified revision. State untested behavior. |
| R03 | Publish a dated capability comparison. Separate publisher claims, observed competitor behavior, implemented features and proposed improvements. |

Optional sync/community need another accepted checklist covering identity, consent, conflict resolution, deletion, moderation and operating costs before implementation. Their presence in the vision is not permission to improvise a backend now.

## Stage coverage

No stage can pass by silently omitting its IDs. A changed allocation requires an explicit spec amendment. Later stages rerun affected earlier journeys.

| Stage | Required IDs |
| --- | --- |
| S0 | G01, G05 |
| S1 | G02, G03, G06; G04 for proposed samples |
| S2 | G02, G04; F01 through F09; C01 through C07 with C05 preview counts; L02, L03, L04, L06; O01, O04; D01 through D05 for implemented state; X01, X02; P01, P02; R01, R02 |
| S3 | All S2 IDs; C05 public-launch bar; L01, L05; A01, A02; O02, O03; S01; pack portions of D03/D04; R03 |
| S4 | Retain prior requirements; add and approve sync/community acceptance before implementation |
| S5 | Retain prior requirements; record comparative task results and claims under R03 |
