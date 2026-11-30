# Sync deletion and export protocol: proposal and open choices

S233; baseline `479c780`; sources checked 2026-11-29. Design proposal only. It sends no requests, creates no accounts, keys or services, adds no dependencies and approves nothing. It builds on [S231](sync-encryption-spec.md), [S232](sync-device-pairing.md), [sync conflict resolution](sync-conflict-resolution.md) and [library portability](../library-portability.md).

## What a controlled operator can delete

An operator that controls its own systems can delete: live ciphertext objects and their version records, group membership and device-directory entries, pairing records, account records if option B is chosen, its own snapshots and backups, and its access and timing logs. Each is subject to that operator's retention policy, which must be stated, and each deletion is an operator claim the clients cannot independently verify.

Outside that control lie copies the operator cannot reach: plaintext or keys on any client, downloaded ciphertext, user exports, operating-system or cloud backups, and copies held by other operators or third parties. Deletion requests do not reach these, so they are limits, not promises.

## Authorization

A deletion request should name the object, the exact version it removes, a request ID and the authorized scope, and be signed by a device key. Enrollment and a valid signature prove membership only when the accepted authenticated membership and anti-rollback rules from S232 are met. Membership does not authorize every scope. An enrolled device may need separate permission for account-wide deletion or export. Those permission rules are open.

A hostile server can ignore or misapply a request, so clients verify membership and permissions themselves. A server response is evidence of the server's claim, not a guarantee of its action. Session-only authorization proves account access, not group membership, so it is not enough to erase group data.

## Exact-version delete and conflicts

A deletion applies only as a conditional, atomic compare-and-commit against the expected head version. If the head has changed, for example through a concurrent edit, the request is rejected or handled by an owner-chosen rule. A tombstone must never silently replace a newer edit. Its outcome is owner choice 4.

## Request IDs, retries and retention

[RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html) (Internet Standard) says PUT, DELETE and safe methods are idempotent, so repeated identical requests should have one effect and a client may retry after a lost response. Retries here need bounded deduplication:

- Bind each request ID to the authenticated scope and a hash of its payload. Reuse with a different payload is rejected.
- Keep receipts for a stated window only. There is no unlimited deduplication history.
- An expired request or receipt is never reinterpreted as a new delete. A late retry is refused. A new deletion requires a new request ID, the current expected head, and fresh authorization and confirmation.

The IETF [Idempotency-Key](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) header is an active httpapi working-group Internet-Draft at draft-09, not an RFC or Internet Standard. Its text states Standards Track intent and expires 25 May 2027. It is a pattern to consider, not a requirement.

## Worked journey: a reflection, a lost receipt, a stale laptop

1. **Day 0.** The phone deletes reflection R-17. Its request Q-91 names version v3 and is signed by the phone's device key. The laptop is offline and still holds v3. The server commits deletion version v4 only if the head is still v3.
2. The server stores a content-free tombstone (ID, v4, Q-91), deletes the live ciphertext and returns a signed receipt. The response is lost in transit.
3. **Retry.** The phone resends Q-91 with the same payload. Within the receipt window, the server returns the original receipt without a second effect. The phone reports "deleted on server", which is the server's attestation, not "erased". If the receipt window had expired, a retry would be refused, not applied as a new delete.
4. **Day 12.** The laptop returns. v4 supersedes its v3, so it does not re-upload. Remote deletion does not delete local data, so R-17 stays on the laptop as "deleted elsewhere, kept locally" until the user consents. If the laptop had edited v3 offline, that edit becomes a local draft, not an automatic upload. This is analogous to [OPEN-1](sync-conflict-resolution.md), not the same case.
5. **Day 300**, beyond absence horizon H ([OPEN-6](sync-conflict-resolution.md)). The laptop returns as a stale peer: quarantined, exportable and never merged silently. If the tombstone had been purged earlier, the laptop would have re-uploaded R-17 as new data. Preventing that resurrection is what H must do.

The current app stores no tombstones. [Library portability](../library-portability.md) says "No deletion or rename tombstones are stored", and an older backup can restore a deleted collection. Sync needs tombstones. Existing backup merge behavior must not be read as deletion.

## Receipts are attestations, not proof

A server receipt records what the operator says it did. It does not show that old ciphertext, snapshots, logs or keys left media. A client acknowledgement records a local app action, not erasure from storage, OS backup or an exported file. Replica receipts used for tombstone collection under S232 are attestations too; a lying replica could block or falsely enable collection. No receipt should say "erased", "verified deletion" or claim compliance.

## Backups, exports and lost keys

Live deletion comes first. Operator snapshots and backups persist until their retention window expires, and that window must be stated to users. An export is a user-held copy outside remote deletion. The current backup envelope is unencrypted. A sync export decrypted on a device is the same kind of artifact and needs the same warning.

Two losses must be kept distinct. Losing the recovery or decryption key, while some device still signs valid requests, leaves deletion possible and leaves export possible only from a device that holds the key. Losing every device signing key is different. Deletion can then work only if valid authorization survives in some form, through an accepted recovery path. If all authorization is lost, the recovery policy remains open, and no deletion or export outcome is guaranteed.

## Local data and consent

A remote deletion never removes local data by itself. "Delete from server", "remove from this device" and "export" are separate actions with separate confirmations. Propagating a tombstone changes sync state, not the user's copy.

## Owner choices

1. **Scope:** content only, or account-wide deletion under option B, and which device permissions apply to each.
2. **Cooling-off window** before purge: none, or a stated number of days with restore.
3. **Retention period** for operator snapshots, backups and logs.
4. **Edit-versus-delete outcome:** keep the edit as a local draft (proposed), reject the stale delete, or resurrect the item.
5. **Export encryption:** unencrypted envelope, passphrase-encrypted export, or both.
6. **Horizon H** ([OPEN-6](sync-conflict-resolution.md)), which sets when tombstones may be collected.
7. **Recovery path** after loss of every device signing key, or an explicit decision that no such path exists.

## Not established

This proposal shows no erasure, compliance or hostile-server guarantee. Backup retention, log retention, OS and cloud auto-backup behavior, and Expo target storage are untested. Nothing here is approved or deployed.
