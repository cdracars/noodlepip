import {
  parseContentPackManifest,
  type ContentPackManifest,
} from "./content-pack-types.ts";
import type { PackIntegrityOutcome } from "./pack-integrity.ts";

export interface PackDownloadProgress {
  readonly bytesWritten: number;
  readonly totalBytes: number;
  /** Transfer progress only; success separately requires verified staged bytes. */
  readonly percent: number;
}
export interface PackDownloadRequest {
  readonly manifest: unknown;
  readonly url: string;
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: PackDownloadProgress) => void;
}
export interface PackStagingAttempt<T> {
  write(chunk: Uint8Array): Promise<void>;
  seal(): Promise<T>;
  verify(
    manifest: ContentPackManifest,
    staged: T,
  ): Promise<PackIntegrityOutcome>;
  discard(): Promise<void>;
}
export interface PackDownloadIO<T> {
  readonly approvedOrigins: readonly string[];
  readonly maxPayloadBytes: number;
  fetch(
    url: string,
    init: {
      readonly method: "GET";
      readonly credentials: "omit";
      readonly redirect: "error";
      readonly signal: AbortSignal;
    },
  ): Promise<{
    readonly status: number;
    readonly body: ReadableStream<Uint8Array> | null;
  }>;
  createStaging(packId: string): Promise<PackStagingAttempt<T>>;
}
export type PackDownloadReason =
  | Exclude<PackIntegrityOutcome, { readonly ok: true }>["reason"]
  | "url-not-approved"
  | "cancelled"
  | "request-failed"
  | "http-status"
  | "transfer-failed"
  | "staging-failed";
export type PackDownloadCleanup =
  | { readonly state: "not-needed" | "removed" }
  | {
      readonly state: "failed";
      readonly error: unknown;
      retry(): Promise<void>;
    };
export type PackDownloadOutcome<T> =
  | {
      readonly ok: true;
      readonly manifest: ContentPackManifest;
      readonly staged: T;
      discard(): Promise<void>;
    }
  | {
      readonly ok: false;
      readonly reason: PackDownloadReason;
      readonly cleanup: PackDownloadCleanup;
    };

/** First tracer slice only. Not connected to platform/network adapters or UI.
 * Refusal, failure and cancellation slices must land before integration.
 */
export async function stagePackDownload<T>(
  request: PackDownloadRequest,
  io: PackDownloadIO<T>,
): Promise<PackDownloadOutcome<T>> {
  const manifest = parseContentPackManifest(request.manifest);
  const attempt = await io.createStaging(manifest.packId);
  const response = await io.fetch(request.url, {
    method: "GET",
    credentials: "omit",
    redirect: "error",
    signal: new AbortController().signal,
  });
  if (!response.body) throw new Error("Missing download body.");
  const reader = response.body.getReader();
  let bytesWritten = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      await attempt.write(chunk.value);
      bytesWritten += chunk.value.byteLength;
      request.onProgress?.({
        bytesWritten,
        totalBytes: manifest.sizeBytes,
        percent: Math.floor((bytesWritten * 100) / manifest.sizeBytes),
      });
    }
  } finally {
    reader.releaseLock();
  }
  const staged = await attempt.seal();
  const verified = await attempt.verify(manifest, staged);
  if (!verified.ok) {
    await attempt.discard();
    return {
      ok: false,
      reason: verified.reason,
      cleanup: { state: "removed" },
    };
  }
  return { ok: true, manifest, staged, discard: () => attempt.discard() };
}
