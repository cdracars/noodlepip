# Sync device pairing: proposal and open choices

S232; baseline `fbd1871`; sources checked 2026-11-29. Design proposal only. It creates no keys, accounts, services or dependencies, and approves no implementation. It builds on [S231](sync-encryption-spec.md) and selects no cryptographic implementation or recovery policy.

## Boundary

Pairing decides which devices may hold sync key material and receive new ciphertext. It is not password reset. A server login proves account access, not possession of the key that decrypts data. S231 makes the same point about email.

Account-free pairing is not anonymous. The server still sees routing pseudonyms and public keys, group membership, IP addresses, timing and ciphertext sizes.

## Options

**A. Account-free verified pairing.** Trust starts from a device that already holds the sync key. A new device joins only after an authenticated exchange that the user confirms on both screens. A typed code or QR image is transport, not the protocol. A candidate is a password-authenticated key exchange such as [SPAKE2](https://www.rfc-editor.org/rfc/rfc9382.html) (RFC 9382, Informational; not selected here). A PAKE alone is not the design. It still needs an audited context binding, key confirmation, expiry, and a rate-limit policy for failed attempts.

**B. Optional managed account with passkey-assisted pairing.** The server lists accounts and enforces sign-in. A [WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/) passkey (W3C Recommendation, 25 August 2026) authenticates the account to the server. A synced passkey does not uniquely identify a device. Each device therefore needs separate, verified device-key enrollment before it can receive sync keys. The passkey never delivers the sync key by itself.

Under a hostile-server model, both options need authenticated group membership, so clients can verify who belongs to the group. The open questions are the mechanism, its trust anchor, and anti-rollback. Whether authentication exists is not open.

## Comparison

| Question            | A: account-free                                                                                    | B: account + passkeys                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Trust establishment | Existing device and user confirm the new one; no third party vouches                               | Account server vouches for the account; device keys need separate client verification                 |
| Explicit consent    | Each join shows a device label and needs acceptance on an existing device                          | Passkey prompt proves login, not consent to share sync keys; a separate sync approval is still needed |
| Lost one device     | Revoke from a remaining trusted device                                                             | Revoke through the account; this blocks service, but trusted clients must still rekey                 |
| Lost all devices    | Pairing cannot help; needs a recovery key (S231 option 1)                                          | Login may return; decryption still needs a recovery key or escrow (S231 options 1 or 4)               |
| Revocation          | Remove device and rotate the group key; the removed device keeps plaintext and keys it already had | Same; the server also refuses its requests, but cannot erase local plaintext or keys                  |
| Key rotation        | Each removal rekeys remaining devices; cost grows with device count                                | Same, plus clients must verify the server's device directory or the server could insert a device      |
| Metadata exposure   | Server sees routing pseudonyms, public keys, membership, IP addresses, timing and sizes            | Adds account identity, passkey credential IDs and sign-in times                                       |

[MLS](https://www.rfc-editor.org/rfc/rfc9420.html) (RFC 9420, Standards Track) describes forward secrecy and post-compromise security through periodic key updates. Those properties are conditional. They depend on member authentication and on the delivery service behaving as the protocol assumes. The RFC is not an application security proof. Whether this complexity fits two to five personal devices is open.

## Worked journeys

**Lost phone, laptop still trusted (A).** The user removes the phone from the laptop. The laptop rotates the sync key, wraps the new key to the remaining devices and uploads a revocation record. The phone keeps the plaintext and keys it already held. Wiping it is the user's action and cannot be verified remotely.

**Lost every device, login restored (B).** The user signs in on a new device with a synced passkey. The new device still needs device-key enrollment. Sync data stays unreadable unless the user saved a recovery key (S231 option 1) or chose escrow (S231 option 4). With neither, the honest outcome is unrecoverable ciphertext. The account reset does not change that.

## Open choices

1. Should setup require a recovery key before any device pairs?
2. Is permanent loss of data, after losing every device and the recovery key, an acceptable product outcome?
3. Should escrow exist, and if so, what can the operator decrypt?
4. Which mechanism authenticates group membership, and what is its trust anchor and anti-rollback rule?
5. Is group rekeying needed for a small device set, or are simpler per-device wraps enough?

## Not established

Nothing here proves security, anonymity or nonce-misuse resistance. Passkey behavior across platforms and Expo targets is untested. Matrix device verification and cross-signing could not be read in this check, so they are not cited.
