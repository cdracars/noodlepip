# Keep your library

Open **Backups & restore** from Your learning or your Pocket. Export a file before reinstalling, clearing browser data or changing devices. Backups include collection names, saved/read IDs, review schedules, your last written reflections, dated learning history and learning preferences. They do not upload to a service and are not encrypted. Editorial cards ship with the app and are referenced by stable IDs.

## Local controls and merge

Backups include private collection descriptions, pinned collection IDs and paused-recall status. Descriptions have a 500-unit limit. Matching collections with different nonblank descriptions stop Merge before writes; identical or one-sided descriptions are retained. Ordinary public sharing omits descriptions. Merge keeps current pin choices, including none; Replace restores incoming pins. Pins never rewrite underlying custom order.

Pause keeps the schedule, reflection, attempts and learning history. Due queues omit paused rows. Explicit resume uses the later of the saved due date and now. Merge keeps a review paused if either copy is paused, independently of which schedule row wins; Replace restores incoming status. An older pause can therefore return after Merge and needs explicit resume.

Language choice (system, en or es) travels with backups. Merge keeps the current choice; Replace uses the incoming choice. Earlier libraries default to system. Spanish navigation is explicitly an AI-draft preview; formatting changes display dates without moving learning events or schedules. Reader wake stays session-only and is absent from backups.

Up to ten private saved searches travel in backups. Each retains the query and complete filter snapshot, not search results. Matching names with different settings stop Merge before writes; identical payloads collapse, missing names append and overflow rejects. Replace restores the incoming list. Applying a search is session-only. An identical save makes no write or recovery change, and a no-op still checks for another window’s changed active bytes.

Discovery preset, hidden-source keys, estimated reading plan and reader surface travel in backups. Merge keeps current choices except hidden keys, which are unioned; Replace restores incoming choices. Old hides can return after Merge. Source restoration leaves individual dismissals intact. Position timestamps stay paired with their own saved card: current pairs win, otherwise incoming pairs are imported. Legacy unknown times remain unknown.

Private source attachments also travel in backups. Metadata-only edits preserve schedules and reflections; differing attachments use existing personal-version conflict handling. Ordinary sharing omits them unless explicitly selected in that opening, after private-writing consent. Nothing automatically fetches an attachment.

## Personal deck files

Personal decks are separate from backups. Deliberately select 1–100 personal ideas; their selection order becomes file order. The exact preview includes IDs/origin, title/body/prompt/topic, creation/update times and source metadata. It excludes reflections, practice schedules, learning history, collection descriptions and device settings. The only rights declaration is “No new license grant”; the app's MIT license does not license your writing. Export does not publish or alter the library.

Import a file or paste JSON, review all fields, choose an existing destination, then confirm. Input is capped at 2,000,000 UTF-8 bytes and 2,000,000 pasted units; existing personal/combined-library limits also apply. Conflicting versions receive deterministic distinct identities without inheriting old practice. Other destination references retain their order, followed by this deck's ideas in file order. Repeating the same import changes nothing. A changed destination or replaced baseline requires a fresh preview. Failed writes retain the mounted draft and cannot establish unchanged stored bytes; reload and review before retrying when needed. Browser downloads and native share sheets cannot prove external saving.

## Export

Web requests a browser download. On native, the app awaits the file write before opening the share sheet; choose Save to Files or another destination. Closing a share sheet does not prove a file was saved, so the app does not invent a last-successful-backup date. Keep exported copies outside the app's storage.

## Import

Choose a JSON file or paste its contents. The preview reports its date and resulting counts. Merge keeps current data, combines collections with matching names and keeps the latest review schedule for each idea. Different written reflections are combined without duplicating contained text; if the combined text would exceed 4,000 characters, Merge is rejected before writing. ID collisions between differently named collections receive fresh IDs. Replace switches the active library to the backup. Neither acts until confirmed; Cancel changes nothing.

Files are limited to 2 MB and 2,000,000 pasted characters before JSON parsing. The envelope is `{format: "noodlepip.backup", version: 1, exportedAt, library}`. Library schema 10 is current; schemas 1–9 migrate in memory without writing on load. The canonical combined limit is 549,831 UTF-16 units, including JSON structure. Frozen raw/canonical limits remain 547,288 for schema 9, 546,819 for schema 8 and 546,799 for schema 7. Earlier limits remain enforced, including 540,736 for schema 6, 540,672 for schema 5 and 524,288 for schema 4. Schema 10 adds only measured default-migration allowance (2,543 units at 100 personal ideas), not capacity for older inputs to grow. Malformed data, unknown versions, unknown idea IDs, duplicate IDs and invalid schedules are rejected. Merge also respects 100 collections, 100 personal ideas and 1,000 dated learning events; maximum-length text in all 100 ideas does not fit the combined limit.

Backups also carry interests, onboarding choice, seen and dismissed card IDs, feed resume and story positions. Merge unions interests/feedback/history and keeps local resume/positions where available, excluding dismissed resume targets. Previously removed interests or undone dismissals can return when an older backup is merged; preview this behavior or use Replace deliberately. Story-position keys are canonicalized so an identical/subset merge does not consume recovery history. Unknown historical story positions are preserved with a bounded allowance; new writes require a real story/card pair. Editorial catalog text stays bundled rather than duplicated in each backup.

Dated history records the first explicit learning action for an idea. Reads from older libraries remain undated; importing them does not invent a date. Merge keeps the earliest known date for each identity after personal-ID remapping and does not duplicate repeat events. History links open the current text, including later edits, rather than an archived text version. The device's current timezone determines displayed calendar days. A history limit or size failure blocks the change instead of trimming records.

Daily goal, reader text size and hidden topics travel with the library. Merge keeps your current goal and reader size while combining hidden topics from both libraries; a topic made visible locally can therefore become hidden again after an older backup is merged. Replace takes the backup's preferences. Older schemas receive a five-idea goal, standard text and no hidden topics. Voice and speech-speed choices remain session-only and are absent from backups.

Bulk add, move and removal preserve dated history, read status, review schedules and private writing. Moving selected saves commits as one library update. Removing from a collection removes only that membership. Duplicating a collection makes an independent ordered list, not a second copy of the underlying ideas.

Backups include the full text of personal ideas. Different edits of the same idea remain separate versions on Merge, with their own collection memberships, read progress and reviews. Exact matching versions do not multiply on repeated import. The preview reports the resulting personal-idea count. Replace removes personal ideas absent from the backup from the active library; export before replacing. Your own writing remains yours and is not made public or MIT licensed by using the app.

Recovery storage has a conservative per-entry bound for Android compatibility. A restore holding several large libraries may be rejected for recovery space even when each library fits individually. This check happens before the active library changes. Keep external exports and shorten text before retrying; a successful export alone does not guarantee that a particular merge and recovery history fit together.

## Renamed and deleted collections

Merge combines custom collections by case-insensitive name; Pocket is matched only by its permanent ID. Renaming a collection and merging an older backup can bring its old name back as a separate collection, with a fresh ID if needed. Deleting a collection does not delete it from old backup files: Merge may restore it. No deletion or rename tombstones are stored. This preserves both groupings when two devices use the same ID under different names. Replace uses the backup's grouping and order exactly.

Deleting a custom collection in the app first keeps its saved ideas in Pocket. It does not delete personal writing, learned status, review dates or reflections. Export before reorganizing if you want an external copy of the old arrangement.

## Recovery

Before any restore, the app journals the exact previous storage value while retaining the older recovery until the active write succeeds. Failed recovery or restore attempts can be retried after reopening without losing the library being recovered. You can export the resolved recovery copy or explicitly recover that previous library. Successful restores advance one level of recovery history; export it first if you want a longer history. Recovering also preserves the current library. Importing an identical library leaves recovery history unchanged.

If the previous bytes were corrupt, they remain available as a raw recovery download for manual repair. They cannot be imported as a valid Noodlepip backup until repaired. A valid backup can replace corrupt data if the original bytes were read successfully. An unavailable storage system blocks restore entirely, because its original contents cannot yet be preserved.

The recovery slot is not a substitute for an external backup: uninstall and browser data removal can delete both slots. This is a local, single-writer library, not a collaborative sync system. If another window changes the library, reload before saving or previewing a restore again. Copy any unsaved text before a manual reload.

If the recovery history itself is unreadable or from a newer format, the app offers a raw export and an explicit history reset. Reset first preserves those bytes in a separate local slot, then clears only recovery history; the active library is unchanged. Underlying read failures still block reset. You can export the preserved bytes after reopening; another confirmed reset replaces that one preservation slot. After a committed restore, a best-effort journal promotion keeps the latest recovery independent of later active-key damage; if promotion fails, the pending journal still resolves against intact active bytes.

## Proposed revision preservation

[Revision archive proposal](spec/revision-archive.md) describes a possible future
association between reflections and the exact catalog text displayed when edited.
It is a design proposal: current backups use schema 7, use the current limits,
and do not pin historical catalog revisions. Its schema, retention and conflict
choices have not been implemented or approved by this document.

## Optional outgoing citation cleaning

Share previews offer an unchecked, per-opening choice to omit known UTM fields
from the outgoing public source link. Copy and Share use that exact preview;
bundled citations and personal text are never rewritten. The exact allowlist is
`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `utm_id`,
`utm_source_platform`, `utm_creative_format`, and `utm_marketing_tactic`.
Names are matched case-insensitively after query-name decoding. Other raw query
entries, repeated values, encoding and fragments remain. This is not a guarantee
that a destination performs no tracking. Unsafe source links remain excluded.

## Public learning reports

Today can export an explicitly previewed local-date range containing only public
catalog IDs, current titles and recorded first-learning timestamps. Private ideas,
reflections and undated legacy reads are excluded. This JSON report has no import
path and cannot restore your library. A requested download or a closed native
share sheet does not prove that the report was saved.

## Independent reflection edits and Library undo

The reflection editor updates the current annotation only. It checks the displayed
idea and prior reflection, preserves the latest schedule/history and skips writes
when the trimmed text is unchanged. Backups contain the current saved annotation,
not an archive of each edit. A failed adapter write publishes no candidate but may
require a reload to reconcile physical bytes; the editor keeps the draft.

Library undo is a one-level in-memory offer for removals made there, including its
card collection dialog. It restores memberships, not deleted personal writing,
reviews or learning history. It is not exported in backups. Baseline replacement
or a changed reload invalidates it. Saved ideas added afterward are not duplicated;
restored IDs use surviving neighbour anchors, otherwise append.
