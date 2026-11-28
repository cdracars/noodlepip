# Roadmap

The [proposed product specification](product-spec.md#12-delivery-sequence-and-review-gates) defines the next stages and review gates. It requires approval before further feature implementation. This page records delivered foundation work and earlier follow-ups; those follow-ups are not permission to resume implementation independently of the spec.

## Foundation — implemented, device acceptance pending

Browse and search original ideas, read, save to named collections, mark read, and reopen the library. Verify on iPhone before describing native behavior as accepted.

## Keep what you learn — implemented, native acceptance pending

Versioned JSON export, explicit Merge/Replace preview, validation before mutation, and a pre-restore recovery copy. Automated coverage includes cancellation, malformed imports, future schemas, write failures, reopening and recovery from corrupt data. Verify the native file picker and share sheet on iPhone.

## Remember it later — implemented

Due-based recall, saved private reflections and progress without punitive streaks. Replaying today cannot advance tomorrow's schedule. Version 1 libraries migrate without losing saves. Real users still need to validate whether the prompts and intervals are useful.

## Offline web — implemented, phone installation pending

The exported web app precaches its screens and content. Test offline cold launch, reading, saving, recall and backup export in Chromium. Verify Safari installation and storage persistence on an actual iPhone using HTTPS hosting.

## Write what matters — implemented, native acceptance pending

Create and edit personal ideas, search and collect them, and practice recall. Backups carry the full text and preserve conflicting edits as separate versions. Stale edits and recall drafts remain available instead of silently overwriting newer content.

## Grow deliberately

More original or rights-cleared collections, interest-based discovery, VoiceOver checks, native airplane-mode/restart acceptance and later TestFlight. Consider narration once the core loop is useful. Sync and external AI processing require explicit choices and recovery designs. See [product target](product-target.md); overall superiority to Deepstash has not been established.
