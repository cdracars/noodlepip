# Keep your library

Open **Backups & restore** from Discover or your Pocket. Export a file before reinstalling, clearing browser data or changing devices. Backups include collection names, saved/read IDs, review schedules and your last written reflections. They do not upload to a service and are not encrypted. Original essays ship with the app and are referenced by stable IDs.

## Export

Web requests a browser download. On native, the app awaits the file write before opening the share sheet; choose Save to Files or another destination. Closing a share sheet does not prove a file was saved, so the app does not invent a last-successful-backup date. Keep exported copies outside the app's storage.

## Import

Choose a JSON file or paste its contents. The preview reports its date and resulting counts. Merge keeps current data, combines collections with matching names and keeps the latest review schedule for each idea. Different written reflections are combined without duplicating contained text; if the combined text would exceed 4,000 characters, Merge is rejected before writing. ID collisions between differently named collections receive fresh IDs. Replace switches the active library to the backup. Neither acts until confirmed; Cancel changes nothing.

Files are limited to 1 MB, with a stricter text-length bound before JSON parsing. The envelope is `{format: "noodlepip.backup", version: 1, exportedAt, library}`. Library schema 2 is current; schema 1 migrates. Malformed data, unknown versions, unknown idea IDs, duplicate IDs and invalid schedules are rejected. Merge also respects the maximum 100 collections.

## Recovery

Before any restore, the app journals the exact previous storage value while retaining the older recovery until the active write succeeds. Failed recovery or restore attempts can be retried after reopening without losing the library being recovered. You can export the resolved recovery copy or explicitly recover that previous library. Successful restores advance one level of recovery history; export it first if you want a longer history. Recovering also preserves the current library. Importing an identical library leaves recovery history unchanged.

If the previous bytes were corrupt, they remain available as a raw recovery download for manual repair. They cannot be imported as a valid Noodlepip backup until repaired. A valid backup can replace corrupt data if the original bytes were read successfully. An unavailable storage system blocks restore entirely, because its original contents cannot yet be preserved.

The recovery slot is not a substitute for an external backup: uninstall and browser data removal can delete both slots. This is a local, single-writer library, not a collaborative sync system. If another window changes the library, reload before saving or previewing a restore again. Copy any unsaved text before a manual reload.

If the recovery history itself is unreadable or from a newer format, the app offers a raw export and an explicit history reset. Reset first preserves those bytes in a separate local slot, then clears only recovery history; the active library is unchanged. Underlying read failures still block reset. You can export the preserved bytes after reopening; another confirmed reset replaces that one preservation slot. After a committed restore, a best-effort journal promotion keeps the latest recovery independent of later active-key damage; if promotion fails, the pending journal still resolves against intact active bytes.
