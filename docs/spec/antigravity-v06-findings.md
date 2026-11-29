## Independent Assessment: Learning-Loop Coherence at `f41bc9f` (v0.6)

From static source inspection of `C:/Users/cdrac/code/noodlepip` at commit `f41bc9fad8c7b3637703545652d11dc0f48018df`, Noodlepip's **engineering and trust invariants are unusually strong**: `LibraryStore` write-before-publish semantics, the two-key recovery journal, schema validation/migration, foreground playback leasing (`playback-owner.ts`), and allowlisted previewed sharing (`idea-sharing.ts`) all enforce honest local-first behavior.

**However, the user-facing learning loop does not yet feel coherent as a Deepstash alternative or microlearning scroll replacement.** In source, v0.6 reads like three stitched-together eras—v0.3 standalone essays, v0.4/v0.5 dark swipe feed + 3-card multimedia pilot, and v0.6 persistent tabs + source overviews—with visible seams across card interactions, discovery ranking, cross-screen continuity, and honest progress.

---

## Prioritized Findings

_Evidence-level legend used below:_

- **Static source inspection (unexecuted):** directly verified in `f41bc9f` source; not executed in a browser or device during this read-only review.
- **Reported prior validation (not rerun):** stated in [validation.md](C:/Users/cdrac/code/noodlepip/docs/validation.md); not independently re-executed here.
- **Publisher evidence (unverified runtime):** recorded in [deepstash-parity-evidence-2026-11-29.md](C:/Users/cdrac/code/noodlepip/docs/spec/deepstash-parity-evidence-2026-11-29.md).

### P1 — Mounted `<Tabs>` keeps a stale `SwipeFeed` session after "Reset recommendations" or Backup Replace

- **Evidence level:** Static source inspection (unexecuted).
- **Locations:** [src/app/(tabs)/_layout.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/_layout.tsx#L5-L34>), [src/app/(tabs)/index.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/index.tsx#L60-L95>), [src/app/settings.tsx](C:/Users/cdrac/code/noodlepip/src/app/settings.tsx#L314-L320), [src/ui/swipe-feed.tsx](C:/Users/cdrac/code/noodlepip/src/ui/swipe-feed.tsx#L103-L108)
- **Detail:** Persistent tabs keep `Home` mounted once visited. `Home` initializes `session` when `onboarded` is `true`, and renders `<SwipeFeed>` whenever `session` is non-null (`index.tsx:84-94`). It never clears `session` when `library.discovery.onboardingDone` flips back to `false` (via Settings → `"Reset recommendations"`, which explicitly promises `"Topic setup will be offered again"`, or via `/backups` Replace). Returning to the **For you** tab keeps showing the old frozen queue and stale `before` recap snapshot until a full reload/restart, and advancing a card immediately writes `recordExposure` back into the freshly reset library.

### P1 — No authored comprehension checks or interactive card loop outside 3 isolated labs

- **Evidence level:** Static source inspection (unexecuted) + Publisher evidence ([deepstash-parity-evidence-2026-11-29.md](C:/Users/cdrac/code/noodlepip/docs/spec/deepstash-parity-evidence-2026-11-29.md#L7) and [parity-ledger.md](C:/Users/cdrac/code/noodlepip/docs/spec/parity-ledger.md#L16)).
- **Locations:** [src/domain/catalog.ts](C:/Users/cdrac/code/noodlepip/src/domain/catalog.ts#L13-L19), [src/ui/story-check.tsx](C:/Users/cdrac/code/noodlepip/src/ui/story-check.tsx#L17-L20), [src/ui/story-check.tsx](C:/Users/cdrac/code/noodlepip/src/ui/story-check.tsx#L84-L173), [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L353-L359), [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L460-L491), [src/ui/learning-activity.tsx](C:/Users/cdrac/code/noodlepip/src/ui/learning-activity.tsx#L276-L288)
- **Detail:**
  - All 66 editorial cards only carry a free-text `prompt`; none has an authored comprehension check in domain data.
  - On `/story`, the per-card `"Optional question"` is passive static prose (`"Answer in your own head if you like"`).
  - `"Practice this story"` (`StoryCheck`) is only reachable on the final card of a story (`story.tsx:460-472`), is self-assessed free text only, and offers no path from finishing practice to explicitly marking cards learned.
  - The only 3 authored multiple-choice checks in the entire codebase are hardcoded inside JSX in `learning-activity.tsx` (`SelectionLab`, `RedshiftLab`, `ContrastLab`) and cannot be reused in stories, feed cards, or source overviews.

### P1 — Mixed-media discovery overrides user interests and hides 2 of the 3 labs from "For You"

- **Evidence level:** Static source inspection (unexecuted).
- **Locations:** [src/domain/feed.ts](C:/Users/cdrac/code/noodlepip/src/domain/feed.ts#L70-L101), [src/domain/activities.ts](C:/Users/cdrac/code/noodlepip/src/domain/activities.ts#L12-L44), [src/domain/videos.ts](C:/Users/cdrac/code/noodlepip/src/domain/videos.ts#L4-L185)
- **Detail:**
  - All 3 original clips, 3 source videos, and 3 labs attach to the **same 3 idea IDs** (2 in Science, 1 in Technology).
  - In `feed.ts:71-79`, `primaryPresentation` only returns `"try"` when `activity && (!hasVideo || activity.preferredInFeed)`. Because only `contrast-lab` sets `preferredInFeed: true`, **`selection-lab` and `redshift-lab` never appear as `"try"` cards in the default `"all"` feed**, and 63 of 66 cards are static read-only cards.
  - Worse, in `feed.ts:92-101`, the 5-card schedule (`["read", "watch", "try", "read", "read"]`) filters strictly by `primaryPresentation === wanted` _before_ scoring interests. If a new reader picks `Philosophy` and `History`, **Cards 2 and 3 of their very first 5-card session are still forced to Science and Technology** because those are the only `"watch"` and `"try"` cards in the catalog.

### P1 — Content, action, and chrome continuity breaks across screens

- **Evidence level:** Static source inspection (unexecuted).
- **Locations:** [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L226-L244), [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L305-L378), [src/ui/swipe-feed.tsx](C:/Users/cdrac/code/noodlepip/src/ui/swipe-feed.tsx#L260-L273), [src/ui/swipe-feed.tsx](C:/Users/cdrac/code/noodlepip/src/ui/swipe-feed.tsx#L696-L697), [src/ui/swipe-feed.tsx](C:/Users/cdrac/code/noodlepip/src/ui/swipe-feed.tsx#L782-L847), [src/ui/components.tsx](C:/Users/cdrac/code/noodlepip/src/ui/components.tsx#L129-L153), [src/app/idea/[id].tsx](C:/Users/cdrac/code/noodlepip/src/app/idea/[id].tsx#L45-L103), [src/app/settings.tsx](C:/Users/cdrac/code/noodlepip/src/app/settings.tsx#L406-L433), [src/app/(tabs)/explore.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/explore.tsx#L81-L88>), [src/app/(tabs)/pocket.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/pocket.tsx#L134-L144>)
- **Detail:**
  1. **Story reader drops videos and labs:** `/story` never links to `videosForIdea(card.id)` or `activityForIdea(card.id)`, even on the 3 multimedia ideas; learners must back out to `/source` to find them.
  2. **Original-series cards route to the legacy v0.3 reader:** `IdeaCard` (`components.tsx:129-153`) sends book/article cards to `/story?id=...&idea=...`, but sends the 36 original-series cards to `/idea/[id]`, which has no `ListenButton`, no `StoryArt`, says `"Mark as read"` instead of `"Mark learned"`, and links to `/story` without the `idea` query param. Similarly, `Settings` history rows (`settings.tsx:410`) open `/story` without `idea: id`.
  3. **Feed cards omit `/source` and `ShareIdeaButton`, while carrying dead `hook`/`takeaway` fields:** `swipe-feed.tsx:835-846` never links to the new `/source` overview and has no Share control (despite [product-spec.md](C:/Users/cdrac/code/noodlepip/docs/product-spec.md#L104)). Meanwhile `feed.ts:122-123` sets `hook = idea.title` and `takeaway = first sentence of body`, so `swipe-feed.tsx:697` (`idea.body.includes(entry.takeaway)`) and `782` (`entry.hook !== idea.title`) suppress both on every card.
  4. **Duplicate pre-Tabs chrome squeezes phone height & splits labels:** Persistent bottom `<Tabs>` (`For you / Explore / Library / Review`) coexist with legacy top links in `swipe-feed.tsx:260-273` (`Explore | Pocket | Review | Settings` stacked above format chips AND interest/refresh controls), `explore.tsx:81-88`, and `pocket.tsx:134-144`. Naming also drifts across `"Library"` / `"Your pocket"` / `"Pocket"` / `"My Stashes · Pocket"` and `"Learned"` / `"Read"`.
  5. **Duplicated story-save logic:** `story.tsx:226-244` manually reduces `toggleSaved` instead of reusing `saveStoryToPocket` from [src/domain/source-progress.ts](C:/Users/cdrac/code/noodlepip/src/domain/source-progress.ts#L19-L35).

### P2 — Recall and progress surfaces undercut honest learning signals

- **Evidence level:** Static source inspection (unexecuted).
- **Locations:** [src/app/(tabs)/review.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/review.tsx#L68-L108>), [src/app/(tabs)/review.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/review.tsx#L169-L231>), [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L318-L333), [src/domain/feed.ts](C:/Users/cdrac/code/noodlepip/src/domain/feed.ts#L51-L56), [src/app/(tabs)/explore.tsx](<C:/Users/cdrac/code/noodlepip/src/app/(tabs)/explore.tsx#L156-L249>)
- **Detail:**
  - **Generic recall prompt before reveal:** `review.tsx:68-70` always asks `"What is the key idea, and where could you use it?"` and hides the card's authored `idea.prompt` until _after_ reveal (`review.tsx:102`)—the opposite of `StoryCheck` (`story-check.tsx:96-98`). When 0 reviews are due, `review.tsx:223-225` shows only a timestamp, not which idea returns next.
  - **Story progress bar shows scroll index, not learned cards:** `story.tsx:324-333` fills segments by `position <= index` rather than `library.readIds.includes(item.id)`, while `Explore` story covers (`explore.tsx:188-193`) omit learned progress and Watch/Try availability and dump all 66 single cards below the covers.
  - **Already-learned cards tie with merely seen cards in `buildFeed`:** `feed.ts:51-56` gives both `0` unseen bonus, so refreshing a feed does not prefer seen-but-unlearned cards over already-learned ones. Also, `Settings` has no direct entry from `Explore` or `Review`.

### P3 — Lifecycle & modal-escape inconsistencies

- **Evidence level:** Static source inspection (unexecuted).
- **Locations:** [src/ui/listen-button.tsx](C:/Users/cdrac/code/noodlepip/src/ui/listen-button.tsx#L46-L48), [src/app/story.tsx](C:/Users/cdrac/code/noodlepip/src/app/story.tsx#L492-L496)
- **Detail:**
  - `ListenButton` only stops on `AppState === "background"`, whereas `LearningVideo` ([learning-video.tsx:88](C:/Users/cdrac/code/noodlepip/src/ui/learning-video.tsx#L88)) and `VoicePicker` ([voice-picker.tsx:73](C:/Users/cdrac/code/noodlepip/src/ui/voice-picker.tsx#L73)) stop on `state !== "active"` (catching iOS `"inactive"` transitions per [multimedia-preview-contract.md](C:/Users/cdrac/code/noodlepip/docs/spec/multimedia-preview-contract.md#L18)).
  - The `StoryCheck` `<Modal>` passes `onRequestClose={() => {}}` (`story.tsx:495`), silently ignoring Android Back / Escape instead of invoking the protected end-practice confirmation.

---

## Objections (Skeptical Pushback)

1. **Do not build another infrastructure-only milestone next.** Persistence, recovery journaling, tab persistence, collection CRUD, and share adapters are already well-tested. Building offline pack managers, accounts, sync, or book scanning next would add complexity around a core reading/checking experience that still feels flat on 63 of 66 cards.
2. **Do not invent Deepstash-claimed quiz mechanics or punitive scoring.** Publisher evidence ([deepstash-parity-evidence-2026-11-29.md](C:/Users/cdrac/code/noodlepip/docs/spec/deepstash-parity-evidence-2026-11-29.md#L7)) establishes only _optional_ quizzes that do not harm progress and card-flipping interactions—not exact grading or scheduling rules. Checks must stay optional, explainable, retryable, and strictly decoupled from the 24-hour spaced-review schedule (`L06`) and XP/streak gaming (`L05`).
3. **Avoid a `Library` v5 schema bump in this milestone—with an explicit tradeoff.** Keeping v0.7 on schema v4 avoids migration/journal-size risk while delivering authored checks (catalog metadata), card/story interactions, continuity, and discovery fixes. The explicit tradeoff: **dated daily learning history** and **persisted topic-level hiding (`F07`)** remain deferred to the next schema-v5 + content-pack milestone.
4. **Authored checks do not solve catalog depth.** Even with checks across the 12 stories, 66 cards / 3 videos / 3 labs remains a pilot—not the 300-card / 50-story public-launch bar in [product-spec.md](C:/Users/cdrac/code/noodlepip/docs/product-spec.md#L142). Editorial supply must advance separately alongside UX parity.
5. **Browser + JS-export green still means zero physical iPhone acceptance.** Every feed-viewport, tab-bar, VoiceOver, Dynamic Type, and audio/video change adds unverified native debt until run on an actual iPhone ([parity-ledger.md](C:/Users/cdrac/code/noodlepip/docs/spec/parity-ledger.md#L32)).

---

## Recommended Next Bounded Milestone (v0.7): Active Comprehension, Card Interaction & Learning-Loop Continuity

**Goal:** Make the existing 66-card / 12-story / mixed-media loop feel cohesive and genuinely active—one thumb, immediate grasp, optional authored check, seamless jump to source/media, honest progress—**with zero schema/storage migration (stays `Library` v4)**.

### Bounded Scope

1. **Authored comprehension checks & interactive card back (`L01`, `L05`, `L06`):**
   - Author reviewed, source-supported multiple-choice comprehension checks in a pure catalog module for all 6 sourced book/article stories (30 checks, 1 per card, unifying the 3 lab check concepts with no answer leakage or punitive scoring).
   - Add an accessible **Quick check / Key takeaway toggle** (card-flip equivalent without swipe conflict) on feed cards and story cards: reveals an authored concise takeaway and optional 1-question check with grounded explanation and retry, explicitly never marking the card learned or advancing recall dates.
   - Upgrade `StoryCheck` (reachable from both `/source` and any card in `/story`, not only the final card) to run authored checks through the existing MIT-derived retry queue ([src/domain/lesson.ts](C:/Users/cdrac/code/noodlepip/src/domain/lesson.ts)) alongside optional self-assessed reflection, and offer an explicit opt-in `"Mark practiced cards learned"` action at completion via `LibraryStore.update` + `learnIdea`.
   - Show each card's tailored `idea.prompt` _before_ reveal in `/review`, and name the next scheduled idea when the due queue is empty.
2. **Discovery & session continuity:**
   - Fix `Home` (`src/app/(tabs)/index.tsx`) to reset the mounted `SwipeFeed` session cleanly whenever `onboardingDone` becomes `false` (Reset recommendations) or a backup Replace changes the library baseline.
   - Fix `buildFeed` (`src/domain/feed.ts`) so chosen interests govern the opening cards instead of forcing off-interest Watch/Try cards into slots 2–3; deprioritize already-learned cards behind seen-but-unlearned cards; make all 3 labs discoverable via feed/story entry points.
3. **Cross-surface content continuity & phone viewport polish:**
   - Surface inline `Watch` / `Try` links inside `/story` when the active card has media/lab companions, and reuse `saveStoryToPocket`.
   - Unify card links across `Explore`, `Pocket`, and `Settings` so story-backed ideas open `/story?id=...&idea=...` directly; add `/source` link and `ShareIdeaButton` on `SwipeFeed` cards; remove redundant pre-Tabs nav bars from `For you`, `Explore`, and `Pocket` (keeping one reachable Settings link); unify `"Library"` and `"Learned"` labels.
   - Separate reading position from learned progress in `/story`'s progress bar and show `learned` + `Watch/Try` badges plus a `"Continue reading"` strip at the top of `Explore`.
   - Fix `ListenButton` to stop on `AppState !== "active"` and wire `StoryCheck` modal `onRequestClose` to the discard-confirmation flow.

### Minimal Public Interfaces (reusing existing seams)

- **New pure domain module:** `src/domain/checks.ts` (zero React/storage imports, matching `videos.ts` / `activities.ts`):
  - `export interface ComprehensionCheck { readonly id: string; readonly ideaId: string; readonly prompt: string; readonly options: readonly { readonly id: string; readonly label: string }[]; readonly correctOptionId: string; readonly explanation: string; readonly sourceLabel: string; readonly sourceUrl: string; }`
  - `export const checks: readonly ComprehensionCheck[]`
  - `export function checkForIdea(ideaId: string): ComprehensionCheck | undefined`
  - `export function checksForStory(storyId: string): readonly ComprehensionCheck[]`
  - `export function evaluateCheck(check: ComprehensionCheck, selectedOptionId: string): { correct: boolean; explanation: string }`
- **New shared UI component:** `src/ui/idea-check.tsx`:
  - `export function IdeaCheck({ check, dark?: boolean, onAnswered?: (correct: boolean) => void })`
- **Existing seams preserved unchanged:**
  - `buildFeed(library, options)` in [src/domain/feed.ts](C:/Users/cdrac/code/noodlepip/src/domain/feed.ts)
  - `learnIdea`, `recordExposure`, `setStoryPosition`, `resetDiscovery` in [src/domain/discovery.ts](C:/Users/cdrac/code/noodlepip/src/domain/discovery.ts)
  - `createLesson`, `answerLesson` in [src/domain/lesson.ts](C:/Users/cdrac/code/noodlepip/src/domain/lesson.ts)
  - `sourceProgress`, `saveStoryToPocket` in [src/domain/source-progress.ts](C:/Users/cdrac/code/noodlepip/src/domain/source-progress.ts)
  - `LibraryStore.load / update / restore / restoreRecovery` in [src/domain/storage.ts](C:/Users/cdrac/code/noodlepip/src/domain/storage.ts)

### Acceptance Journeys (on agreed seams)

1. **Domain rules (`checks.test.ts`, `feed.test.ts`, `learning.test.ts`):**
   - Every authored check maps to a real `ideaId`, has 3–4 unique options, valid `correctOptionId`, non-empty explanation, and valid HTTPS `sourceUrl`; `evaluateCheck` rejects unknown option IDs.
   - `buildFeed` with interests `["History", "Philosophy"]` does not force off-interest Science/Technology cards into slots 2–3; learned cards rank behind seen-but-unlearned cards; deterministic stability on saves is preserved.
   - `LibraryStore` tests verify explicit learning from practice uses the 24-hour first delay (`L06`), leaves existing due dates intact, and recovers cleanly from write failure + retry.
2. **Real-app browser journey — Card quick check & honest progress (390×844 & 320×740):**
   - Open For You → toggle quick check on a sourced card → submit wrong option (explanation shown, retryable) → submit right option → verify `Mark learned` stays unpressed and `/review` stays empty (`L01`, `L06`) → press `Mark learned` → reload → verify 24h schedule and card-specific `idea.prompt` visible _before_ reveal once due.
3. **Real-app browser journey — Story practice & failure/retry:**
   - Open `/source` → start authored `"Practice this story"` directly (not only card 5) → miss one item so `lesson.ts` requeues it → finish all items → verify schedule unchanged → trigger opt-in `"Mark learned"` under write fault → verify failure alert + unmarked state → clear fault → retry → reload and confirm persisted learned count on `/source` and `Explore`.
4. **Real-app browser journey — Mounted `<Tabs>` reset & backup restore:**
   - Complete onboarding → advance in For You → switch to Settings → confirm `"Reset recommendations"` → return to **For you** tab _without reloading_ → verify `<InterestChooser />` appears immediately and no stale exposure/recap is written. Repeat with `/backups` Replace of a fresh library.
5. **Real-app browser journey — Cross-surface continuity, viewport & offline:**
   - From For You, open `/source`, open Share preview (confirm private reflection excluded), open `/story` on a media-backed card and follow inline `Watch`/`Try` link, open Settings Recently Seen and verify exact-card entry, confirm no duplicate tab links or horizontal overflow at 320px/390px, verify Escape/Back on Practice modal triggers draft-discard confirmation, and complete an authored check after offline cold launch.

---

## Limits of This Review

- **Read-only static source review only:** No tests (`npm run check`, Playwright, or Expo exports), builds, dev servers, or browser inspections were executed. References to 104 domain tests, 72 browser journeys, and platform exports come from [docs/validation.md](C:/Users/cdrac/code/noodlepip/docs/validation.md) and were not independently rerun.
- **No rendered visual or runtime inspection:** Layout crowding, card scroll feel, focus traversal, and screen-reader announcements are inferred from JSX/styles/props in source, not observed in live screenshots or Chromium runs.
- **No physical iPhone / Android verification:** Touch paging, iOS safe areas, VoiceOver, Dynamic Type (200%), native `expo-video` / WebView embeds, `expo-speech` interruptions, native share-sheet dismissal, and airplane-mode installation remain completely unverified.
- **No Deepstash runtime inspection:** Deepstash behavior cited here is limited to previously recorded storefront publisher evidence in [docs/spec/deepstash-parity-evidence-2026-11-29.md](C:/Users/cdrac/code/noodlepip/docs/spec/deepstash-parity-evidence-2026-11-29.md); Deepstash.com was not accessed or scraped.
