import { Paths } from "expo-file-system";
import type { StorageQuotaSnapshot } from "../domain/pack-storage-estimate.ts";

/** Device-wide free-space estimate, not reserved app capacity. */
export async function readStorageQuota(): Promise<StorageQuotaSnapshot> {
  const checkedAtMs = Date.now();
  let availableBytes: number | null = null;
  try {
    const value = Paths.availableDiskSpace;
    if (
      typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value >= 0
    ) {
      availableBytes = value;
    }
  } catch {
    // An unavailable platform estimate is not a storage-capacity claim.
  }
  return {
    availableBytes,
    checkedAtMs,
    scope: "device",
  };
}
