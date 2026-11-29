# Noodlepip Experience Proposal: MIT Microlearning Alternative

Evidence update, 2026-11-29: the [new first-party review](deepstash-parity-evidence-2026-11-29.md) establishes publisher claims for optional quizzes and card flipping; older uncertainty below is historical. Cody also selected both original explainers and source videos. The [multimedia contract](multimedia-preview-contract.md) and [parity ledger](parity-ledger.md) record current scope and gaps.

**Status:** Draft specification for parent integration and user review  
**Scope:** Product experience, mobile IA, interactions, content bar, and trade-offs. Authorizes no code, catalog, or asset changes.

Parent integration note: the [product specification](../product-spec.md) is the canonical proposal. This appendix supplies research and design rationale. Its recommended defaults are 40 to 100 words per card, four to eight cards per story, a 30-card/five-topic learning preview with representative book/article stories, and a proposed 300-card/50-story/eight-topic public launch. Navigation and audio remain review decisions. No scope is approved by this appendix.

Noodlepip aims to become a credible, MIT-licensed Deepstash alternative and a 5-minute learning replacement for short-form social feeds like TikTok—built on audited MIT-compatible dependencies and original or rights-cleared content. This proposal replaces the earlier notes/reading utility with a discovery-to-recall mobile experience while preserving local-first durability and honest claims discipline.

---

## 1. Observable Deepstash Reference & Verification Boundaries

Evidence comes from official store listings and the earlier local audit dated 2026-11-28. Logged-out samples and legal-page findings below are inherited from that audit, not a new signed-in or installed-app walkthrough. This spec task did not access Deepstash.com programmatically.

- **Publisher description:** The [Apple listing](https://apps.apple.com/us/app/deepstash-smarter-every-day/id1445023295) and [Google Play listing](https://play.google.com/store/apps/details?id=com.deepstash&hl=en&gl=US) describe short visual ideas, topic recommendations, collections, creation/sharing and paid narration/offline access. Exact gesture behavior is not established by those descriptions.
- **Earlier source audit:** Logged-out book and collection samples supported connected multi-card content. Prior legal/privacy review described contributor and AI-related services. These findings do not establish current signed-in behavior.
- **Explicit Uncertainties:** Public scale claims conflict ("200,000+ ideas" on App Store vs. "25M+ Ideas" on web vs. 300 books / 145 collections in public sitemaps). Signed-in free limits, paywall frequency, audio quality, quiz/streak UX, live AI chatbot behavior, and deduplicated library size remain **unverified**.

---

## 2. Core Experience Shift vs. Earlier Notes App

Noodlepip's current slice (`src/app/index.tsx`) behaves like a static notes browser: hero header, search box, 3 fixed topic chips (`Attention`, `Learning`, `Decisions`), and a flat 36-essay list in one stack. That feels like a filing cabinet, not a 5-minute scroll replacement.

The proposed core experience centers on eight pillars:

1. **First-Launch Interest Choice:** One skippable sheet lets new readers pick ≥3 topics (from 10–12 domains) and an optional calm daily pace (default: 5 ideas/day), landing straight on Card 1—zero signup wall or tutorial carousel.
2. **Personalized "For You" Vertical Cards & Story Decks:** Home opens onto one focused vertical card at a time, mixing standalone takeaways and four to eight card **story decks** (thematic guides, public-domain syntheses, or essay series). On-device ranking (`src/domain/`) blends topic affinity, completions, saves, novelty decay, daily seeded rotation, and topic-repeat spacing.
3. **Bite-Sized Takeaways:** Every card delivers one atomic insight (~40 to 100 words): clear claim, concrete example, and practical boundary condition—avoiding both 9-word flashcards and walls of text.
4. **Source Context & Deeper Reads:** Cards show deck/source context and provenance (`Original`, `Public Domain`, `Personal`) with one-tap **Read full deck / Deeper context** without losing feed position.
5. **Save & Collections:** One tap saves to **Pocket**; a second tap or long-press opens a multi-collection bottom sheet with inline collection creation. Personal idea writing moves into **Library**, freeing the feed header.
6. **Learning Checks & Review:** Explicitly learned or deliberately queued cards enter Noodlepip's due-based spaced recall (`1, 3, 7, 14, 30, 60, 120` days) with own-words reflection before reveal, plus optional end-of-deck comprehension prompts.
7. **Search & Explore:** Dedicated **Explore** tab with topic shelves, 5-minute starter decks, provenance filters, and instant offline search across catalog and personal ideas.
8. **Continuation, Offline & Optional Audio:** Exact feed/deck continuation, saving, recall, and JSON backups work offline by default. Audio narration is scoped as a **Phase 2+ opt-in module** (device speech or rights-cleared local TTS), never blocking MVP.

---

## 3. Reference Parity vs. Proposed Improvements

| Area                 | Deepstash Reference Parity                                              | Noodlepip Proposal (Parity vs. Improvement)                                                                                                 |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Feed**             | Personalized idea recommendations                                       | **Parity:** On-device vertical cards + decks. **Improvement:** "Why this card" cue, editable topic weights, "Less like this."               |
| **Cards**            | Visual multi-paragraph cards with art                                   | **Parity:** 40 to 100 word visual cards. **Improvement:** Offline vector/typographic motifs with WCAG AA contrast.                          |
| **Collections**      | Named stashes + user ideas                                              | **Parity:** Multi-collection saves + personal ideas. **Improvement:** Portable JSON backup with Merge/Replace preview and recovery journal. |
| **Offline & Access** | Ad-free and offline behind Pro paywall                                  | **Improvement:** Zero ads, zero tracking, zero account, full offline native/PWA included.                                                   |
| **Recall & Habit**   | Quiz and spaced-review behavior not established by the checked listings | **Proposed improvement:** Calm pace and private own-words recall. No competitor parity claim.                                               |
| **Supply & Audio**   | Live editorial/UGC/AI catalog + Pro audio                               | **Honest Gap:** Bounded MIT/public-domain catalog first; audio and importable packs follow post-MVP.                                        |

---

## 4. Mobile IA, Card Anatomy & Interaction Model

### 4.1 Navigation (4-Tab Mobile IA)

Move from one stack to an Expo Router `(tabs)` bar:

- **For You:** Vertical card feed, compact pace chip (`2/5 today`), and topic-tuning trigger.
- **Explore:** Offline search, topic grid, curated decks, and "Continue deck" shelf.
- **Library:** Pocket, named collections, **Your Ideas**, and header access to **Settings & Backups**.
- **Review:** Due badge, explain-then-reveal recall queue, and calm progress summary.

**Deck Reader**, **Deeper Context**, **Collection Picker**, **Idea Composer**, and **Backups** open as sheets/stack routes while preserving tab state.

### 4.2 Card Anatomy

Fits a 390×844 viewport cleanly (scrolling internally only at large Dynamic Type):

1. **Meta Row:** Topic pill, deck position (`Card 2 of 5`), provenance badge.
2. **Visual Header:** Max ~24% height; offline SVG/geometric motif collapsing cleanly at large text sizes.
3. **Headline:** 1–2 plain lines stating the takeaway.
4. **Body:** 40 to 100 words in 2–3 short paragraphs (insight, concrete example, boundary condition).
5. **Context Strip:** Source title + ranking reason (`Because you picked Decisions`), opening **Deck / Deeper context**.
6. **Thumb Action Bar:** `Save` (collection sheet on repeat tap/long-press), `Deck`, `Not interested` (down-ranks + advances with Undo), `Share` (text + attribution), and hidden future `Listen` slot.

### 4.3 Hand Gestures & Accessible Alternatives

- **Gestures:** Vertical snap swipe advances/rewinds feed; horizontal swipe steps inside a Deck modal; upward drag or tap on Context opens Deeper Read.
- **Accessible Parity:** Every gesture has an explicit ≥44×44 pt control—`Previous`/`Next` steppers (always visible under VoiceOver/TalkBack, Switch Control, keyboard focus, or Reduce Motion, and subtly reachable otherwise). Reduce Motion replaces snap-paging with fade/scroll transitions. Web/iPad support `ArrowUp`/`ArrowDown`, `ArrowLeft`/`ArrowRight`, `S` (save), and `Enter` (context).

### 4.4 Session Behavior, Honest End States & Non-Punitive Progress

- **Daily Pace Complete:** Reaching the daily goal inserts a dismissible **Session Complete** card with four exits: _Review due cards_, _Read 5 more_, _Explore a deck_, or _Done for now_.
- **Honest Catalog End State:** Never silently recycle cards to mimic infinite scroll. When unseen cards in selected topics end, show **End of current topics** (_Add topics_, _Review saved ideas_, _Browse other shelves_, or _Write an idea_).
- **Non-Punitive Progress:** Show _days active this week_, _ideas read_, _ideas recalled_, and _decks finished_—never punitive streak resets, countdowns, or guilt nudges.

---

## 5. Launch Content Bar & Scope Priorities

Thirty-six cards across 3 topics exhaust in 7 days (72 cards last ~2 weeks).

- **Editorial Bar:** 40 to 100 words; concrete example + boundary condition; four to eight card decks where possible; no medical, financial, legal, or invented neuroscience claims; author, URL, retrieval date, and MIT-compatible license logged in `docs/content.md`.
- **S2 learning preview:** At least 30 reviewed cards across five topics, with the complete discovery, story, save, search, resume and review journey. This validates the experience before large-scale content production.
- **S3 public alternative:** Proposed minimum 300 reviewed cards, 50 stories and eight topics, plus listening, history, sharing, pack releases and device acceptance. The content target requires user review and an editorial capacity plan.
- **S4 and S5 expansion:** Optional self-hostable sync/community and measured improvement follow their own approved privacy, cost and acceptance designs.

---

## 6. Measurable Acceptance Journeys

1. **30-Second First Use:** Cold-launch online or offline → pick ≥3 topics in ≤10s → land on personalized Card 1 with no signup → advance to Card 2 and save 1 card to Pocket in ≤30s total; state survives restart.
2. **5-Minute Learning Replacement:** Open **For You** → read 5 cards across ≥2 topics/decks (no back-to-back topic repeats) → save ≥1 to a named collection → mark 1 **Not interested** (advances with Undo, lowers weight) → open 1 deck's context → optionally finish 1–2 due recall prompts → hit **Session Complete** in ~5 minutes.
3. **Accessible Non-Gesture Flow:** With VoiceOver/TalkBack or keyboard and Reduce Motion active, finish onboarding, advance 3 cards, open a deck, save to a collection, and complete 1 recall card with zero swipes.
4. **Offline & Recovery Flow:** In airplane mode (physical iPhone + installed HTTPS PWA), cold-open, finish 5 cards, export JSON backup, and verify malformed storage locks writes without overwriting bytes while preserving retry/recovery.

---

## 7. Challenged Assumptions & Trade-offs

- **Text/Image vs. Native Video:** Text + static visuals win on skimmability, offline footprint, accessibility, and MIT cost, but will **not** passively out-hook TikTok's audiovisual loop. Noodlepip must win on deliberate intent, sharp hooks, and instant launch.
- **Static Bundle vs. Ongoing Pipeline:** Deepstash's moat is continuous editorial/contributor/AI publishing. Static bundles run dry; pair staged releases with **importable open deck packs** and honest end states.
- **Sparse On-Device Personalization:** Without cloud collaborative filtering, local ranking has only topic picks, reads, saves, and skips. Small catalogs form filter bubbles unless bounded weights, novelty decay, daily exploration, and diversity caps are enforced.
- **Community & Backend Cost:** Hosted social feeds, accounts, and public stashes require moderation and recurring ops unsuitable for a zero-ops MIT app. Plan hosted community as a separately approved stage; use portable backups and reviewable static packs initially.
- **MIT Data & Asset Provenance:** An MIT code license never clears third-party book summaries, scraped covers, CC-NC works, or unattributed TTS MP3s (blockers in audited clones). Bundle only original MIT, jurisdiction-checked public-domain, or CC0/CC-BY assets.

---

## 8. Errors, Offline, Accessibility & Realistic Claims

- **Errors & Persistence:** Keep `docs/architecture.md` invariants: invalid reads lock mutations without overwriting bytes; failed writes retain drafts for retry; missing art falls back to typographic motifs; storage caps warn before failing.
- **Offline Honesty:** Native builds bundle core text/SVG offline; web exports precache via versioned service worker on dedicated HTTPS origins and warn that browser eviction requires periodic backups. Future audio/packs must declare download size and offline state.
- **Accessibility:** WCAG AA contrast, clip-free Dynamic Type, semantic headings/live regions, ≥44×44 pt targets, and full gesture/screen-reader/keyboard parity.
- **Realistic Claims:** Noodlepip does **not** yet match Deepstash's catalog scale, daily freshness, audio, or proven native polish. Neither this spec nor MVP releases may claim superiority or proven learning outcomes before real-reader studies, a larger rights-cleared catalog, and physical iPhone acceptance.
