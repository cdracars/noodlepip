import { parseContentPackManifest } from "./content-pack-types.ts";

export interface StorageQuotaSnapshot {
  readonly availableBytes: number | null;
  readonly checkedAtMs: number;
  readonly scope: "device" | "origin";
}
export interface PackStorageEstimateRequest {
  readonly manifest: unknown;
  readonly expandedBytes: number | null;
  readonly safetyMarginBytes: number;
  readonly quota: StorageQuotaSnapshot;
  readonly nowMs: number;
  readonly maxAgeMs: number;
}
export interface PackStorageEstimate {
  readonly status: "estimate-fits" | "estimate-shortfall" | "unknown";
  readonly downloadBytes: number;
  readonly expandedBytes: number | null;
  readonly safetyMarginBytes: number;
  readonly estimatedPeakAdditionalBytes: number | null;
  readonly availableBytes: number | null;
  readonly quotaScope: StorageQuotaSnapshot["scope"];
  readonly description: string;
}

const bytes = (value: number) =>
  `${value} bytes (${(value / 1048576).toFixed(2)} MiB)`;

/** Estimates additional peak storage if download and expanded copy coexist.
 * Existing installed bytes already consume the measured quota and are retained.
 * No space is reserved, no download starts, and no file is modified.
 */
export function estimatePackStorage(
  input: PackStorageEstimateRequest,
): PackStorageEstimate {
  const manifest = parseContentPackManifest(input.manifest);
  for (const value of [
    input.safetyMarginBytes,
    input.nowMs,
    input.maxAgeMs,
    ...(input.expandedBytes === null ? [] : [input.expandedBytes]),
  ]) {
    if (!Number.isSafeInteger(value) || value < 0)
      throw new RangeError(
        "Storage budget must use non-negative safe integers.",
      );
  }
  const required =
    input.expandedBytes === null
      ? null
      : manifest.sizeBytes + input.expandedBytes + input.safetyMarginBytes;
  if (required !== null && !Number.isSafeInteger(required))
    throw new RangeError("Storage estimate exceeds safe byte precision.");
  const checkedAt = input.quota.checkedAtMs;
  const age =
    Number.isSafeInteger(checkedAt) && checkedAt >= 0
      ? input.nowMs - checkedAt
      : Infinity;
  const rawAvailable = input.quota.availableBytes;
  const available =
    age >= 0 &&
    age <= input.maxAgeMs &&
    typeof rawAvailable === "number" &&
    Number.isSafeInteger(rawAvailable) &&
    rawAvailable >= 0
      ? rawAvailable
      : null;
  return {
    status:
      available === null || required === null
        ? "unknown"
        : available < required
          ? "estimate-shortfall"
          : "estimate-fits",
    downloadBytes: manifest.sizeBytes,
    expandedBytes: input.expandedBytes,
    safetyMarginBytes: input.safetyMarginBytes,
    estimatedPeakAdditionalBytes: required,
    availableBytes: available,
    quotaScope: input.quota.scope,
    description: [
      `Download: ${bytes(manifest.sizeBytes)}.`,
      input.expandedBytes === null
        ? "Expanded copy: unknown."
        : `Expanded copy: ${bytes(input.expandedBytes)}.`,
      `Safety margin: ${bytes(input.safetyMarginBytes)} (configurable heuristic).`,
      required === null
        ? "Peak additional estimate: unknown until expanded size is known."
        : `Peak additional estimate: ${bytes(required)}, assuming both copies coexist.`,
      available === null
        ? "Available storage: unknown."
        : `Available storage: ${bytes(available)} (${input.quota.scope} estimate).`,
      "An estimate is not a guarantee. Storage can change before a write.",
    ].join("\n"),
  };
}
