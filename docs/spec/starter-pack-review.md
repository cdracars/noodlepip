# Starter payload boundary review and root disposition

S184; AI-assisted read-only review of `b0ffd25..fcf0f61`, collected 2026-11-29. The reviewer exercised 49 scoped tests and public API probes; this is not a security audit or production approval. Root owns the corrections and coordinated evidence below.

## Findings and decisions

1. **Blank CLI output (observed defect):** `--out ""` resolved to the process working directory and created artifacts there. Root reproduced exit 0 in a disposable project copy, then required a nonblank argument. The regression verifies both empty and whitespace-only inputs produce usage and leave that directory unchanged. No repository-root artifacts were created by the repro.
2. **Shared-directory casing (portability policy):** `images/a.png` and `Images/b.png` did not overwrite one another, so this was not a present installer defect. Root adopted one exact spelling per shared directory for the unpublished format and observed RED/GREEN in both declaration orders. The earlier file/directory prefix-conflict regression still passes.
3. **Inherited citation edges:** the sharing helper accepted syntactically ambiguous authorities and some credential-like fragments/Unicode separators. Root tightened only the pack citation boundary: reject explicit userinfo/ports, malformed DNS labels, Unicode whitespace/NEL and known credential-key fragments. A named pack error replaces the input value. Ordinary section anchors and the entire bundled catalog remain valid. The sharing helper itself is unchanged; this is not general secret detection or DNS/reachability validation.

## Areas reviewed without higher-severity findings

- Detached records and nested lists; known/unknown accessor rejection without getter invocation; caught Proxy errors; field-only payload/compatibility error paths.
- Explicit text, array, path and media-declaration bounds; unsafe path segments, case-insensitive duplicates and reserved device names.
- Bounded SemVer ordering, including prereleases, numeric versus alphanumeric identifiers and ignored build metadata; app-too-old rejection before payload inspection.
- Validation of the exact decoded generated payload before any output creation or overwrite.

The tests are normally run from the repository root. The generator itself anchors source paths to its module URL and is independent of its working directory. Root did not expand this change to redesign test invocation.

## Coordinated verification and remaining limits

The final focused pack batch passes **78 tests**; `npm run check` passes **443 Node tests**, typecheck, zero-warning lint and content/backlog checks. Fresh web/iOS/Android JavaScript exports pass. Earlier exact-source CI at `fcf0f61` passed the full suite; final follow-up commit CI is recorded separately in validation evidence. The runtime web cache/index remain identical to the verified v0.18 phone build.

Generator writes remain a non-atomic pair. This is acceptable for a development build tool, not a publication/installation protocol. Existing-directory symlinks, downloaded-byte immutability, media bytes/provenance, publisher authenticity, installed identity/retirement and rights gates belong to later work. JavaScript exports and Node tests do not establish native device behavior.
