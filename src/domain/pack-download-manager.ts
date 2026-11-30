import { parseContentPackManifest } from "./content-pack-types.ts";
import type {
  PackDownloadCleanup,
  PackDownloadOutcome,
  PackDownloadRequest,
} from "./pack-download.ts";

export type ManagedPackDownloadOutcome<T> =
  | PackDownloadOutcome<T>
  | {
      readonly ok: false;
      readonly reason: "busy";
      readonly cleanup: { readonly state: "not-needed" };
    };
export type PackCancellationOutcome =
  | { readonly state: "not-active" }
  | {
      readonly state: "cancelled";
      readonly cleanup: PackDownloadCleanup;
    };

/** An instance owns only its explicitly started attempts. */
export function createPackDownloadManager<T>(
  download: (request: PackDownloadRequest) => Promise<PackDownloadOutcome<T>>,
) {
  const active = new Map<
    string,
    { controller: AbortController; pending: Promise<PackDownloadOutcome<T>> }
  >();
  return {
    async startDownload(
      request: PackDownloadRequest,
    ): Promise<ManagedPackDownloadOutcome<T>> {
      let manifest;
      try {
        manifest = parseContentPackManifest(request.manifest);
      } catch {
        return {
          ok: false,
          reason: "manifest-invalid",
          cleanup: { state: "not-needed" },
        };
      }
      const signal = request.signal;
      const id = manifest.packId;
      if (active.has(id))
        return { ok: false, reason: "busy", cleanup: { state: "not-needed" } };
      const controller = new AbortController();
      const forward = () => controller.abort();
      if (signal?.aborted) forward();
      else signal?.addEventListener("abort", forward, { once: true });
      const release = () => {
        if (active.get(id)?.controller === controller) active.delete(id);
      };
      const pending = Promise.resolve().then(
        async (): Promise<PackDownloadOutcome<T>> => {
          let outcome: PackDownloadOutcome<T>;
          try {
            outcome = await download({
              ...request,
              manifest,
              signal: controller.signal,
            });
          } catch {
            outcome = {
              ok: false,
              reason: controller.signal.aborted
                ? "cancelled"
                : "staging-failed",
              cleanup: { state: "unknown" },
            };
          }
          if (outcome.ok && controller.signal.aborted) {
            const discard = outcome.discard;
            try {
              await discard();
              outcome = {
                ok: false,
                reason: "cancelled",
                cleanup: { state: "removed" },
              };
            } catch (error) {
              outcome = {
                ok: false,
                reason: "cancelled",
                cleanup: { state: "failed", error, retry: discard },
              };
            }
          }
          if (!outcome.ok && outcome.cleanup.state === "failed") {
            const cleanup = outcome.cleanup;
            let retry: Promise<void> | undefined;
            return {
              ...outcome,
              cleanup: {
                ...cleanup,
                retry: () =>
                  (retry ??= Promise.resolve()
                    .then(() => cleanup.retry())
                    .then(release)
                    .catch((error: unknown) => {
                      retry = undefined;
                      throw error;
                    })),
              },
            };
          }
          release();
          return outcome;
        },
      );
      active.set(id, { controller, pending });
      try {
        return await pending;
      } finally {
        signal?.removeEventListener("abort", forward);
      }
    },
    async cancelDownload(packId: string): Promise<PackCancellationOutcome> {
      const entry = active.get(packId);
      if (!entry) return { state: "not-active" };
      entry.controller.abort();
      const outcome = await entry.pending;
      return {
        state: "cancelled",
        cleanup: outcome.ok ? { state: "not-needed" } : outcome.cleanup,
      };
    },
  };
}
