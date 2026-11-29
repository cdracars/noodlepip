# Optional encrypted sync: proposal and unresolved choices

S231; baseline `ff33eff`; primary-source cross-check 2026-11-29. Design only: no keys, accounts, dependencies or services were created. This document proposes options; it selects no algorithm or recovery policy for implementation.

## Threat model

Protect private writing, reflections, collection names and learning history from a storage operator or stolen server database by encrypting on the client before upload. TLS remains required. An operator still sees identifiers, addresses, times and ciphertext sizes. Padding can reduce size inference at a bandwidth/storage cost; bucket sizes require measured payloads and an explicit design choice.

Encryption cannot protect plaintext or keys from a compromised running client, malicious client update or XSS. Local storage is currently plaintext application data; device lock, OS isolation and platform data protection are distinct layers whose exact device behavior is not tested here. Server deletion does not prove every backup was erased. Rollback, replay, device revocation and conflicting writers need an authenticated version protocol as well as encryption.

## Platform and algorithm comparison

| Option                                                      | Useful property                                                            | Unresolved cost or risk                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| WebCrypto AES-GCM                                           | Standard browser cryptographic API; authenticated encryption               | Nonces must not repeat with one key; actual Expo/native support and a multi-device nonce strategy need verification |
| Libsodium XChaCha20-Poly1305                                | 192-bit nonces support safely generated random nonces at practical volumes | Requires an audited compatible implementation across targets; it is **not** nonce-misuse-resistant                  |
| Passphrase wrapping with a memory-hard KDF such as Argon2id | Can derive a wrapping key without sending the passphrase to a server       | Parameters require device benchmarks; do not reuse guessed memory/time settings or claim measured mobile latency    |
| Platform key storage / user-verification mechanisms         | May reduce routine exposure of a retained random master key                | Keychain/Keystore/browser availability, backups, device transfer and lock behavior need SDK/device verification     |

[RFC5116](https://www.rfc-editor.org/rfc/rfc5116.html) defines AEAD requirements and nonce guidance. [Libsodium's construction documentation](https://doc.libsodium.org/secret-key_cryptography/aead/chacha20-poly1305/xchacha20-poly1305_construction) supports the large-random-nonce property; this does not make repeated nonces safe. The [WebCrypto specification](https://www.w3.org/TR/webcrypto/) describes browser primitives, not Expo feature parity or a complete sync protocol. [RFC9106](https://www.rfc-editor.org/rfc/rfc9106.html) is the Argon2 reference; implementation selection and parameter benchmarks remain open.

## Recovery alternatives

1. Random recovery key, stored by the user: straightforward loss model, but losing all copies and devices can make ciphertext unrecoverable. Specify key encoding, checksum and export/restore verification. Do not call a 12-word mnemonic a lossless encoding of a 256-bit random key.
2. Passphrase-wrapped random master key: supports remembering a secret, but adds offline guessing risk and KDF maintenance. Password reset must be distinguished from recovering the encryption key.
3. Verified transfer from an existing device: convenient while a trusted device remains; does not solve loss of every device. Use an established reviewed pairing protocol rather than inventing a QR/ECDH protocol.
4. Escrow or assisted recovery: can improve recoverability while adding trust and attack surface. Describe exactly who can recover what; email authentication alone does not imply possession of a decryption key.

These approaches can be combined. The choice determines the honest recovery promise; a server account reset and plaintext recovery are separate capabilities.

## Decisions and validation before implementation

Agree identity, recovery, metadata exposure, local-key policy, revocation/rollback and multi-device merge semantics. Choose maintained MIT-compatible dependencies after platform/API/license review, then obtain a focused protocol/security review and recovery-device tests. Benchmark actual UTF-8 payloads and KDFs; the portable library cap is 540,672 UTF-16 code units, not a fixed byte size. Hosted sync remains an optional future capability, with no absolute zero-knowledge or loss-proof claim.
