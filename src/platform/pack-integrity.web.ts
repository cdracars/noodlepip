import {
  preflightPackPayload,
  verifyPackPayload,
  type PackIntegrityOutcome,
} from "../domain/pack-integrity.ts";

/**
 * Engineering cap for the one-shot WebCrypto digest. The manifest format allows
 * 64 MiB, but WebCrypto has no incremental digest here, so larger inputs are
 * refused rather than hashed without a memory budget.
 */
export const webDigestInputCapBytes = 8 * 1024 * 1024;

/** Bytes-in contract: a Blob, or any object with the same size and arrayBuffer reads. */
export type PackByteSource = Pick<Blob, "size" | "arrayBuffer">;

export interface WebPackIntegrityOptions {
  /** Defaults to the global SubtleCrypto. Pass null to report it as unavailable. */
  readonly subtle?: Pick<SubtleCrypto, "digest"> | null;
}

const toHex = (digest: ArrayBuffer) =>
  Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

async function digestHex(
  subtle: Pick<SubtleCrypto, "digest">,
  bytes: ArrayBuffer,
): Promise<string> {
  return toHex(await subtle.digest("SHA-256", bytes));
}

/** Lowercase SHA-256 hex of the bytes, using the global WebCrypto. */
export function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  return digestHex(globalThis.crypto.subtle, bytes);
}

/**
 * Precedence, first failure wins: unreadable declared size, the 8 MiB input cap,
 * manifest and declared size (pure, before any read), WebCrypto availability,
 * byte read, byte count against the declared size, then the digest.
 * Input bytes are the caller's responsibility: they must not change between
 * reading and digesting, which this check cannot detect.
 */
export async function verifyPackBlob(
  manifest: unknown,
  source: PackByteSource,
  options: WebPackIntegrityOptions = {},
): Promise<PackIntegrityOutcome> {
  let declaredSizeBytes: number;
  try {
    declaredSizeBytes = source.size;
  } catch {
    return { ok: false, reason: "payload-unreadable" };
  }
  if (!Number.isSafeInteger(declaredSizeBytes) || declaredSizeBytes < 0) {
    return { ok: false, reason: "payload-unreadable" };
  }
  if (declaredSizeBytes > webDigestInputCapBytes) {
    return { ok: false, reason: "input-over-cap" };
  }
  const preflight = preflightPackPayload(manifest, declaredSizeBytes);
  if (!preflight.ok) return preflight;
  const subtle =
    options.subtle === undefined ? globalThis.crypto?.subtle : options.subtle;
  if (!subtle) return { ok: false, reason: "digest-unavailable" };
  let bytes: ArrayBuffer;
  try {
    bytes = await source.arrayBuffer();
  } catch {
    return { ok: false, reason: "payload-unreadable" };
  }
  if (bytes.byteLength !== declaredSizeBytes) {
    return { ok: false, reason: "payload-unreadable" };
  }
  let sha256: string;
  try {
    sha256 = await digestHex(subtle, bytes);
  } catch {
    return { ok: false, reason: "digest-unavailable" };
  }
  return verifyPackPayload(preflight.manifest, {
    sizeBytes: bytes.byteLength,
    sha256,
  });
}
