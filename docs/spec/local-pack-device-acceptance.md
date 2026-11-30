# Local pack device acceptance — not yet run

This is the open physical-device **release gate** from [archive/pack decisions, section 5](archive-pack-decisions.md#5-portable-bounds-restore-and-failures). Cody approved counting the 15 verified engineering outcomes separately on 2026-11-30. Node, Chromium and JavaScript exports remain separate evidence; this worksheet records no device pass, signing approval or public release.

Use only original test-owned material. The maintained generator in [local-content-pack.ts](../../tests/fixtures/local-content-pack.ts) supplies a tiny text-only pack; the browser retirement/history tests construct its explicit v2 variants. Use no real private notes in exported evidence. Record the exact app commit, OS/device, file digest, pack version, and visible outcome for each case.

| Case                      | Required observation                                                                                                                                                                                    | Status  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Select and install        | Native file selection, readable preview, explicit Install, exact reader text after process restart. Cancel changes no installed content.                                                                | Not run |
| Offline reopen            | With networking disabled, reopen the installed card, story, attribution and saved reference. No download is silently required.                                                                          | Not run |
| Update and earlier note   | Save a test reflection on v1, install verified v2. Earlier/current text remain distinct; Keep retains the earlier association and schedule.                                                             | Not run |
| Remove and reinstall      | Confirm affected references, remove assets, keep reflection/dates and the separate paused flag. Reinstall reconnects the exact identity and existing due date.                                          | Not run |
| Explicit retirement       | Test-owned v2 tombstone keeps membership and note, names the reason, never transfers data to its suggested replacement.                                                                                 | Not run |
| File sharing and restore  | Export a test backup, move it to separate clean app storage, restore without the pack, then reinstall. Do not describe share-sheet closure as proof of a saved file.                                    | Not run |
| Interruption and recovery | Interrupt placement, state publication, cleanup and private retirement recording. Reopen; retain prior valid data or block with explicit recovery, never silently activate partial bytes.               | Not run |
| Storage and cleanup       | Exercise insufficient space and failed deletion. Retained bytes are reported, Retry is explicit, unrelated files remain. Inspect picker cache and temporary copies separately from the bounded archive. | Not run |
| Accessibility             | Native file controls, warnings, missing-card actions and reflection decisions are reachable with VoiceOver/TalkBack and large text.                                                                     | Not run |

Do not replace the frozen version-0.18 phone preview as a side effect. Device/build preparation requires its own authorized path; account linking, signing and distribution stay gated. Any observed native failure needs a reproduction and repair before acceptance. Record results beside this table with evidence that excludes private user content.

The current Store/lifecycle design does not provide an atomic transaction across private and public stores or across app windows. Native transport/cache memory is not bounded by the text-archive budget. These limits must remain visible after device testing.
