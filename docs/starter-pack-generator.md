# Text-only starter pack generator

Run with Node 24 from the repository:

```powershell
node scripts/build-starter-pack.mjs
```

The default output is ignored `.expo/starter-pack/manifest.json` and `payload.json`.
`--out <directory>` selects a different generated-output directory. Existing files
with those names are overwritten. Object keys are sorted; catalog array order and
all bundled record fields are preserved. There are no timestamps or media bytes.
The manifest records the exact UTF-8 payload byte count and SHA-256.

This is a development candidate, not an installed or published content pack.
The current manifest declares the original payload MIT license; it grants no
rights to linked source works. Publication remains subject to the content release
checks. The pack identity/version and minimum app version require release review;
never distribute changed bytes under an already published identity/version pair.

Tests exercise the CLI, complete record fidelity, deterministic output, manifest
shape, reference closure and observed-byte integrity. They do not establish a
shared unknown-input payload parser, compatible app-version comparison, safe
installation, publisher authenticity or native adapter execution. S184 remains
partial until its payload contract is reconciled. No pack download UI is added.
