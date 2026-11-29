import { File } from "expo-file-system";
import {
  preflightPackPayload,
  verifyPackPayload,
  type PackIntegrityOutcome,
} from "../domain/pack-integrity.ts";

/**
 * Digests a downloaded pack file with expo-file-system's native SHA-256, which the
 * iOS and Android sources read in 64 KiB chunks. Source inspection only: no device
 * or simulator run is recorded here.
 *
 * Precedence, first failure wins: unreadable file, the manifest and the file's
 * size (both before any digest, so a large wrong-size file is never hashed), then
 * the native digest. The file must not change between the size check and the
 * digest; the hash does not detect that race (time-of-check to time-of-use), and
 * the caller owns immutability.
 */
export async function verifyPackFile(
  manifest: unknown,
  uri: string,
): Promise<PackIntegrityOutcome> {
  let file: File;
  let sizeBytes: number | null;
  try {
    file = new File(uri);
    if (!file.exists) return { ok: false, reason: "payload-unreadable" };
    sizeBytes = file.size;
  } catch {
    return { ok: false, reason: "payload-unreadable" };
  }
  if (sizeBytes === null) return { ok: false, reason: "payload-unreadable" };
  const preflight = preflightPackPayload(manifest, sizeBytes);
  if (!preflight.ok) return preflight;
  let sha256: string;
  try {
    sha256 = await file.digest("SHA-256");
  } catch {
    return { ok: false, reason: "digest-unavailable" };
  }
  return verifyPackPayload(preflight.manifest, { sizeBytes, sha256 });
}
