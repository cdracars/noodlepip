# Privacy-Preserving Public-Deck Link Format Proposal

- **Task ID**: S234
- **Area**: sync-prerequisites / platform-sync-crypto
- **Specification References**: S01, D05, D6
- **Repository Baseline**: `ff33eff`
- **Verification Date**: November 29, 2026
- **Status**: Format Proposal and Test Vectors (Design specification only; no runtime link handler or dependency changes)

---

The authority in every example is a reserved `.invalid` placeholder. No domain ownership or canonical app authority is established. A real verified authority and native association setup are prerequisites to runtime links.

## 1. Scope & Core Privacy Invariant

Noodlepip's data architecture distinguishes public bundled editorial catalog content (`src/domain/catalog.ts`) from private user data (`Library` in `src/domain/library.ts`). Private user data includes:

- Spaced-repetition reviews and personal reflections (`Review.reflection`).
- Privately authored personal ideas (`PersonalIdea`, prefixed with `personal-`).
- Custom user-named collections (`Collection.name`).
- Learning history events, daily study targets, and reading exposure timestamps.

Per requirement **S01** ("Share an idea after writing a private reflection | Preview includes only selected public content and required attribution; private reflection is absent. Cancelling share reports no publication") and **D05** (strict network/privacy boundaries), any public deck sharing mechanism must enforce the following **Zero-Leakage Invariant**:

> **Zero-Leakage Invariant**: Public-deck links MUST ONLY encode immutable identifiers of public, verified catalog ideas. By default, links CANNOT contain personal writing, reflections, usernames, device identifiers, timestamps, or custom collection names.

This document proposes a bounded, client-evaluated link encoding format, defines parser boundaries and error states, and provides deterministic test vectors. **No runtime routing or deep-linking code is added to `src/domain/idea-sharing.ts` or application routes by this specification.**

---

## 2. Comparison of Bounded Encoding Options

```
Option A: Path-Based URI (e.g., https://noodlepip.example.invalid/deck/id1,id2)
[Browser / App] === HTTP GET /deck/id1,id2 ===> [Web Server / CDN Logs]
* Privacy Flaw: An origin or TLS-terminating CDN may log path identifiers; DNS alone does not reveal the path.

Option B: Query Parameter URI (e.g., https://noodlepip.example.invalid/deck?ids=id1,id2)
[Browser / App] === HTTP GET /deck?ids=id1,id2 ===> [Web Server / CDN Logs]
* Privacy Flaw: Path and query reach the origin and any terminating proxy; HTTPS protects them in transit from ordinary network observers.

Option C: Fragment-Based URI (RFC 3986 Section 3.5) (e.g., https://noodlepip.example.invalid/deck#v1:ids=id1,id2)
[Browser / App] === HTTP GET /deck (Fragment NOT sent!) ===> [Web Server]
       |
       +---> [Client-Side JS Reads window.location.hash locally]
* Privacy Advantage: Fragments are excluded from the HTTP target by URI processing. Scripts, extensions, history, clipboard tools and any recipient of the full link may still read or forward them.
```

### 2.1 Technical Evaluation of Link Encoding Schemes

| Architecture                                              | Transport Exposure                                                         | Scalability & Compatibility                                                              | Catalog Skew Resilience                                                              | Recommendation                               |
| :-------------------------------------------------------- | :------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- | :------------------------------------------- |
| **1. Path Segments** (`/deck/id1,id2`)                    | **High**: Server/CDN logs every card read.                                 | Standard HTTP GET; clean URLs.                                                           | Low; requires server route rewrites.                                                 | Rejected (violates privacy).                 |
| **2. Query Parameters** (`?ids=id1,id2`)                  | **High**: Full card list transmitted to server.                            | Universal web support.                                                                   | Moderate; easy to parse.                                                             | Rejected (violates privacy).                 |
| **3. Fragment Identifier** (`#v1:ids=id1,id2`)            | Not in HTTP target; client scripts/history/recipients can still expose it. | Browser parsing is defined; native link delivery and association require device testing. | High; resolved against local installed catalog.                                      | **Recommended** for standard public sharing. |
| **4. Compressed Bitset in Fragment** (`#v1:b64=<bitset>`) | Not in HTTP target; same client-side exposure.                             | Extremely compact for large sets.                                                        | **Fragile**: Any catalog additions or index re-orderings break all historical links. | Rejected (catalog evolves over time).        |

---

## 3. Proposed Canonical Link Specification

### 3.1 Authority and Scheme

- **Canonical Web Origin**: `https://noodlepip.example.invalid/deck`
- **Native Custom Scheme (Optional Fallback)**: `noodlepip://deck`
- **Fragment Identifier Prefix**: `#v1:ids=`

### 3.2 Grammatical Definition (ABNF / Regex)

```abnf
noodlepip-link   = base-uri "#" fragment-payload
base-uri         = "https://noodlepip.example.invalid/deck"
fragment-payload = "v1:ids=" idea-id *( "," idea-id )
idea-id          = 1*80( ALPHA / DIGIT / "-" )
```

Strict character constraints:

- Each `idea-id` MUST match: `^[a-z0-9]+(?:-[a-z0-9]+)*$`
- Maximum length per `idea-id`: **80 characters** (consistent with `validId` in `src/domain/personal-ideas.ts`).
- Prohibited ID prefix: Any ID starting with `personal-` is **strictly rejected**.
- Maximum ideas per deck: **50 ideas** (enforces bounded UI rendering and memory budget).
- Maximum total URI length: **2,048 UTF-8 bytes** (proposed application guard, not a proven universal platform limit).

---

## 4. Parser Validation Boundaries & Missing-Revision Behavior

When an incoming link is received by the application:

```mermaid
flowchart TD
    ReceiveLink["Incoming Link Received<br/>(URL Fragment)"] --> ValidateLength{"Length <= 2048 chars<br/>and Prefix matches #v1:ids=?"}
    ValidateLength -- No --> RejectMalformed["Reject Malformed Link<br/>(Show error message; no action)"]
    ValidateLength -- Yes --> ParseIDs["Split by comma & validate<br/>character regex"]
    ParseIDs --> CheckPersonal{"Any ID starts with 'personal-'<br/>or contains invalid chars?"}
    CheckPersonal -- Yes --> RejectPersonal["Reject: Forbidden ID type<br/>(Personal ideas cannot be linked)"]
    CheckPersonal -- No --> CheckBounds{"Total IDs <= 50<br/>and unique?"}
    CheckBounds -- No --> RejectBounds["Reject: Exceeds 50 card limit"]
    CheckBounds -- Yes --> CatalogLookup["Resolve IDs against<br/>Local Catalog (catalog.ts)"]
    CatalogLookup --> CatalogCheck{"All IDs present in<br/>local installed catalog?"}
    CatalogCheck -- All Found --> ShowFullPreview["Render Deck Preview Modal<br/>(All cards resolved)"]
    CatalogCheck -- Some Missing --> ShowPartialPreview["Render Partial Deck Preview Modal<br/>(Show available cards + list missing IDs)"]
```

### 4.1 Missing-Revision Handling (Catalog Version Skew)

Because Noodlepip is offline-first, a recipient may run an older application version or lack an optional content pack containing newer idea IDs:

1. **Graceful Partial Preview**: Available IDs are resolved against `src/domain/catalog.ts` and rendered normally.
2. **Missing Card Indicator**: Unrecognized IDs are grouped into an informational section:
   > _"1 card in this deck is not available in your installed catalog edition (`future-idea-id`). Update Noodlepip or check content packs to view it."_
3. **No Silent Drops**: The UI explicitly names unavailable cards so users understand why the received deck differs from the sender's.
4. **No Crashes**: Unrecognized IDs never trigger unhandled exceptions.

### 4.2 Non-Destructive User Preview Workflow

A shared link **never modifies user data automatically**:

- **Zero Auto-Import**: Opening a link does NOT write to `AsyncStorage`, does NOT mark ideas as read, and does NOT add cards to the spaced-repetition review queue.
- **Preview Modal**: Displays deck card count, topics, and full text previews.
- **Explicit User Options**:
  - `Save Cards to Pocket`: Adds the resolved catalog IDs into the user's built-in `pocket` collection.
  - `Read Now`: Opens an ephemeral deck reading session without modifying persistence.
  - `Dismiss`: Closes modal with zero state mutation.

---

## 5. Explicit Per-Share Opt-Ins & Privacy Boundaries

To prevent accidental data leakage:

1. **No User Notes or Reflections**: Reflections entered in `Review.reflection` are never exportable via deck links.
2. **No Custom Collection Names**: The link format contains only card IDs; user-invented collection names (e.g., "My Therapy Notes") are excluded.
3. **Personal Ideas Barrier**: If a user attempts to share a deck containing an idea created in `src/domain/personal-ideas.ts`, the link generator refuses and displays the existing error established in `src/domain/idea-sharing.ts`:
   > _"Give permission before sharing this personal idea."_
   > Personal ideas can only be shared as plain text/export snapshots via the existing OS Share Sheet after explicit modal consent, never via public catalog links.

---

## 6. Concrete Test Vectors

The following test vectors define expected parser behavior:

### Vector 1: Single Valid Catalog Idea

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=leave-a-door-open`
- **Expected Status**: Valid
- **Parsed IDs**: `["leave-a-door-open"]`
- **Resolution**: Resolved to "Leave tomorrow a door open" (Topic: Attention).

### Vector 2: Multi-Card Valid Deck (3 Ideas)

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=leave-a-door-open,one-tab-experiment,friction-budget`
- **Expected Status**: Valid
- **Parsed IDs**: `["leave-a-door-open", "one-tab-experiment", "friction-budget"]`
- **Resolution**: All 3 resolved to catalog cards.

### Vector 3: Maximum Boundary Valid Deck (50 Cards)

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=card-01,card-02,...,card-50` (50 comma-separated valid slugs, total length < 2,048 chars).
- **Expected Status**: Valid
- **Parsed Count**: Exactly 50 IDs.

### Vector 4: Catalog Skew (Mixed Valid and Unknown ID)

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=leave-a-door-open,quantum-computing-future-pack`
- **Expected Status**: Valid with Partial Availability Warning
- **Resolved IDs**: `["leave-a-door-open"]` (Title rendered)
- **Missing IDs**: `["quantum-computing-future-pack"]` (Flagged as unavailable in current catalog).

### Vector 5: Negative Security Vector — Attempted Personal Idea Injection

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=leave-a-door-open,personal-private-journal-123`
- **Expected Status**: **REJECTED (Validation Error)**
- **Failure Reason**: ID `personal-private-journal-123` violates the catalog-only security constraint (`personal-*` prefix forbidden).

### Vector 6: Negative Boundary Vector — Exceeded Card Limit

- **Input URL**: 51 comma-separated valid IDs.
- **Expected Status**: **REJECTED (Validation Error)**
- **Failure Reason**: Deck exceeds maximum allowable limit of 50 cards.

### Vector 7: Negative Privacy Vector — Smuggled Query Parameters & Reflections

- **Input URL**: `https://noodlepip.example.invalid/deck?notes=My%20Private%20Thought#v1:ids=leave-a-door-open`
- **Expected Status**: **SANITIZED / REJECTED**
- **Parser Rule**: Any query parameters on `/deck` are ignored or cause the link to be rejected; only the fragment payload is inspected.

### Vector 8: Negative Syntax Vector — Path Traversal & Invalid Characters

- **Input URL**: `https://noodlepip.example.invalid/deck#v1:ids=leave-a-door-open,../../etc/passwd,%3Cscript%3E`
- **Expected Status**: **REJECTED (Syntax Error)**
- **Failure Reason**: Non-alphanumeric characters fail regex `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
