# Text-only starter pack generator

Run with Node 24 from the repository:

```powershell
node scripts/build-starter-pack.mjs
```

The default output is ignored `.expo/starter-pack/manifest.json` and `payload.json`. `--out <directory>` selects a generated-output directory; blank values are rejected. Valid builds overwrite those two files. Keys are sorted; array order and bundled text are preserved. The payload carries `formatVersion: 1`, with all 141 cards, 27 stories, 105 checks and an empty media list. There are no generated timestamps or media bytes.

The manifest records exact UTF-8 payload size and SHA-256. Before creating or overwriting output, the generator validates the manifest, running app compatibility and the payload decoded from the exact serialized bytes. Invalid catalog fields or links and invalid versions leave existing output unchanged. An I/O failure during the two writes can still leave a partial pair: this development generator is not an atomic pack installer. Consumers must never trust matching filenames alone.

## Shared payload contract

`parseContentPackPayload(unknown)` returns detached validated records or a named `ContentPackPayloadError` with a field-only path and code. It validates shape, text/enumeration/array bounds, references and option keys. Unknown fields and accessors are rejected without invoking getters. Arrays are bounded before element enumeration. JavaScript Proxy traps can execute, and object key enumeration itself is not an allocation sandbox. Future installers must bound downloaded bytes before parsing JSON.

Card title/body/prompt limits are 120/6000/500 UTF-16 units. IDs follow the existing 80-character manifest slug rule; all other engineering format limits are exported as `contentPackPayloadLimits`. Media declarations are bounded to 64 MiB per asset and in total. Paths must be portable relative ASCII file paths, unique ignoring case, use consistent spelling for shared directories, and cannot also act as directories. These guards neither read files nor establish that a path is safe to open through an arbitrary pre-existing symlink tree.

`parseCompatibleContentPack(manifest, payload, runningVersion)` parses the manifest, checks SemVer precedence, parses the payload and verifies card count, in that order. Build metadata does not affect precedence; a release outranks its prereleases. Returned values are detached. Compatibility does not verify size/hash: a future installer must use pack integrity on immutable bytes, then parse those same bytes. Direct manifest errors retain their existing API; the compatibility boundary suppresses unknown input key names.

## Development and publication boundary

This is an unpublished development candidate, not installed content. Pack identity/version `noodlepip-starter` / `1.0.0` has not been distributed as a pack. Review it before publication; never distribute changed bytes under an already published identity/version pair. The minimum app version is derived from the current package version.

A declared MIT license covers original payload material; it does not grant rights to linked works. This parser does not authenticate a publisher, clear rights, resolve provenance IDs, verify media bytes or activate DynamicCatalog. Pack-qualified identities, collisions with installed content and retirement remain separate decisions. S200 publication and installer/storage acceptance remain open.

Tests exercise unknown-input rejection and detachment, bounded text and portable media declarations, SemVer counterexamples, the real catalog, CLI fidelity/determinism, observed-byte integrity and validation-before-output with disposable project copies. They do not establish device download, crash-safe installation or publication approval.

Root dispositions and final test evidence are in [the boundary review](spec/starter-pack-review.md).
