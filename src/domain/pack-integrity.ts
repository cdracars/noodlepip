import {
  parseContentPackManifest,
  validateContentPackManifest,
  type ContentPackIssue,
  type ContentPackManifest,
} from "./content-pack-types.ts";

/** Facts observed from the exact payload bytes by a platform adapter. */
export interface PackPayloadObservation {
  readonly sizeBytes: number;
  readonly sha256: string;
}

/** Failures an adapter reports when it cannot produce trustworthy observed facts. */
export type PackDigestFailure =
  "payload-unreadable" | "input-over-cap" | "digest-unavailable";

export type PackPreflight =
  | { readonly ok: true; readonly manifest: ContentPackManifest }
  | {
      readonly ok: false;
      readonly reason: "manifest-invalid";
      readonly issues: readonly ContentPackIssue[];
    }
  | { readonly ok: false; readonly reason: "size-mismatch" };

export type PackIntegrityOutcome =
  | { readonly ok: true }
  | Exclude<PackPreflight, { readonly ok: true }>
  | { readonly ok: false; readonly reason: "hash-mismatch" }
  | { readonly ok: false; readonly reason: PackDigestFailure };

/**
 * Pure checks that run before any digest or byte read: the manifest, then the
 * declared byte count. Adapters must call this before reading payload bytes.
 */
export function preflightPackPayload(
  manifestInput: unknown,
  declaredSizeBytes: number,
): PackPreflight {
  const issues = validateContentPackManifest(manifestInput);
  if (issues.length > 0) {
    return { ok: false, reason: "manifest-invalid", issues };
  }
  const manifest = parseContentPackManifest(manifestInput);
  if (declaredSizeBytes !== manifest.sizeBytes) {
    return { ok: false, reason: "size-mismatch" };
  }
  return { ok: true, manifest };
}

/** Compares observed payload facts with the manifest; no authenticity or lock claim. */
export function verifyPackPayload(
  manifestInput: unknown,
  observed: PackPayloadObservation,
): PackIntegrityOutcome {
  const preflight = preflightPackPayload(manifestInput, observed.sizeBytes);
  if (!preflight.ok) return preflight;
  if (observed.sha256 !== preflight.manifest.sha256) {
    return { ok: false, reason: "hash-mismatch" };
  }
  return { ok: true };
}
