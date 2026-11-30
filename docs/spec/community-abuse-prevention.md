# Community abuse prevention proposal (S239)

Baseline `e90113d`; researched 2026-11-29. Design only: no service, limiter, proof-of-work, identity or dependency is implemented. D6 still gates backend and recurring-cost commitments. All numerical defaults below are proposals, not accepted operating policy.

## Bounds before content inspection

Propose at most **50 cards** and **500,000 UTF-8 bytes of authored text per deck** (decimal 500 KB). This matches the shared-link card count in [link sharing](link-collection-sharing.md); the byte unit needs owner adoption.

Count every string value in the proposed public-deck content section, including deck/card titles, bodies, prompts, attribution, source labels and URLs. Reject unknown fields and duplicate IDs. Validate Unicode scalar values, normalize line endings to LF and normalize each value to NFC for counting. Preserve the submitted display text unless the author confirms a normalized preview. U+00E9 counts as two UTF-8 bytes; U+0065 followed by U+0301 also counts as two after NFC. [RFC3629](https://www.rfc-editor.org/rfc/rfc3629.html) excludes surrogate code points; [UAX15](https://www.unicode.org/reports/tr15/) defines normalization. A future wire schema must enumerate these fields exactly.

The authored-text budget alone cannot bound a request. Separately propose a **1,048,576-byte uncompressed HTTP body cap**, applied while streaming before JSON parsing, with compressed requests refused initially. Bound headers, nesting, metadata and string lengths; reject oversized bodies even when Content-Length is absent or false. Text limits apply after decoding and do not replace this transport cap. Do not import arbitrary HTML or attachments through this endpoint.

These controls apply to explicitly public submissions. Private encrypted sync payloads remain separate; a server cannot run plaintext content heuristics on ciphertext without changing that privacy boundary.

## Admission and identity

Propose **one accepted publish per rolling ten minutes** and **ten per rolling 24 hours** per verified publishing key. Authenticate possession; merely supplying an ID is insufficient. Reserve quota and commit admission together to prevent concurrent bypass; specify whether rejected attempts consume a separate cheap request budget. Return 429 and bounded Retry-After for a limit response. [RFC6585 section 4](https://www.rfc-editor.org/rfc/rfc6585.html#section-4) defines 429; [RFC9110 section 10.2.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3) defines Retry-After.

Free replacement keys undermine device quotas. Douceur's [Sybil analysis](https://www.microsoft.com/en-us/research/wp-content/uploads/2002/01/IPTPS2002.pdf) motivates treating identity multiplicity as a separate threat. Short-lived network counters and operator-wide request/concurrency/storage budgets may contain costs, but shared networks cause false positives and attackers can distribute requests. Exact thresholds require load and accessibility testing. No quota guarantees a human publisher.

Use a publishing key separate from reporting credentials as a proposed separation of identifiers, not a promise of unlinkability. The operator may still correlate content, addresses and timing. Key enrollment, retention, appeals and recovery need explicit policy.

## Optional costs

Start with no proof-of-work, server admission limits and staffed moderation. Evaluate a per-submission puzzle only if measured abuse justifies its battery, latency and accessibility cost. [Hashcash](http://www.hashcash.org/papers/hashcash.pdf) supplies background, not an adopted protocol. Greater attacker hardware or expenditure increases throughput; puzzles do not provide an absolute bound.

Any future challenge needs resource and payload binding, expiry, unpredictable issuance, replay prevention, bounded verification and issuance rate limits. An expensive verification function can itself become a denial-of-service path. Choose no algorithm or difficulty before mobile benchmarks and protocol review.

Privacy Pass is another research option, not automatic anonymous rate limiting. Its [architecture, RFC9576](https://www.rfc-editor.org/rfc/rfc9576.html), separates issuance and redemption and makes privacy deployment-dependent. An issuance policy, trust assumptions, anti-replay spending state and issuer availability would still be required. No issuer is selected or approved.

## Heuristics and appeal

For duplicate comparison, propose a versioned normalized representation with explicit field names and boundaries, serialized as a canonical structured value before hashing. Never concatenate unframed fields: different title/body splits must not collide by construction. Distinguish byte-identical content from case-folded or whitespace-normalized similarity. Normalization version and hash choice remain open.

Repeated content within a deck may prompt correction before submission; cross-deck matches, shingle overlap, repeated characters and templated short text create review signals only. No similarity threshold is adopted without a labelled sample. Legitimate translations, quotations and quiz variants can trigger flags. Signals do not establish infringement, truth or effort and never automatically remove a published deck.

Notify the author and provide an appeal to an independent reviewer. The seven-business-day window in [S238](community-moderation-spec.md) remains a staffing proposal. Retain enough bounded evidence for appeal, then apply a stated deletion schedule. Hashes and scores are not automatically anonymous: predictable text can be guessed, and submissions remain associated with request metadata. Do not send private writing to a remote classifier.

## Open decisions and validation

Decide operator scope, exact wire fields/units, key enrollment, budgets, retry accounting, evidence retention and appeal staffing. Before implementation, test Unicode and JSON-escape cases, forged lengths, request concurrency, replay, rotating keys, legitimate duplicate content and low-power devices. No anti-spam effectiveness or operating-capacity result is established here.
