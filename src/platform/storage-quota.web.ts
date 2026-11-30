import type { StorageQuotaSnapshot } from "../domain/pack-storage-estimate.ts";

/** Origin quota minus estimated usage, not whole-device free storage. */
export async function readStorageQuota(): Promise<StorageQuotaSnapshot> {
  const checkedAtMs = Date.now();
  let availableBytes: number | null = null;
  try {
    const storage = globalThis.navigator?.storage;
    if (typeof storage?.estimate === "function") {
      const estimate = await storage.estimate();
      const quota = estimate.quota;
      const usage = estimate.usage;
      if (
        typeof quota === "number" &&
        Number.isSafeInteger(quota) &&
        quota >= 0 &&
        typeof usage === "number" &&
        Number.isSafeInteger(usage) &&
        usage >= 0 &&
        usage <= quota
      ) {
        availableBytes = quota - usage;
      }
    }
  } catch {
    // API availability and permission failures do not establish free space.
  }
  return {
    availableBytes,
    checkedAtMs,
    scope: "origin",
  };
}
