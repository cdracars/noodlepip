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
  ): Promise<PackDownloadResponse>;
  createStaging(packId: string): Promise<PackStagingAttempt<T>>;
}
export interface PackDownloadResponse {
  readonly status: number;
  readonly body: ReadableStream<Uint8Array> | null;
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
  | { readonly state: "not-needed" | "removed" | "unknown" }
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

/** A failure for which no staging attempt was handed to this call. */
function refused(reason: PackDownloadReason) {
  return {
    ok: false,
    reason,
    cleanup: { state: "not-needed" },
  } as const;
}

/** The normalised URL to request, or null. Plain HTTPS on an exact approved
 * origin only: no user information, query or fragment.
 */
function approvedUrl(input: string, origins: readonly string[]): string | null {
  // URL parsing erases empty userinfo and some whitespace; reject those spellings first.
  if (/[\s\u0000-\u001f\u007f\u0085\\]/u.test(input)) return null;
  const authority = /^https:\/\/([^/?#]*)/i.exec(input)?.[1];
  if (!authority || authority.includes("@")) return null;
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  // A bare "?" or "#" parses as an empty component, so the spelling is checked.
  return url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !/[?#]/.test(url.href) &&
    origins.includes(url.origin)
    ? url.href
    : null;
}

/** Removal that is shared while running, final once it succeeds, and repeatable
 * after it fails.
 */
function removal(discard: () => Promise<void>): () => Promise<void> {
  let current: Promise<void> | undefined;
  // `discard` runs in a later microtask, after `current` is already assigned.
  return () =>
    (current ??= Promise.resolve()
      .then(discard)
      .catch((error: unknown) => {
        current = undefined;
        throw error;
      }));
}

/** The response, or null as soon as the signal aborts. A response that arrives
 * after that is released unread.
 */
function responseUnlessAborted(
  pending: Promise<PackDownloadResponse>,
  signal: AbortSignal,
): Promise<PackDownloadResponse | null> {
  return new Promise((resolve, reject) => {
    const abandon = () => resolve(null);
    if (signal.aborted) abandon();
    else signal.addEventListener("abort", abandon, { once: true });
    void pending.then((response) => {
      signal.removeEventListener("abort", abandon);
      if (signal.aborted) void response.body?.cancel().catch(() => {});
      else resolve(response);
    }, reject);
  });
}

/** Runs one approved download. `controller` stops the request and its body. */
async function transfer<T>(
  manifest: ContentPackManifest,
  url: string,
  request: PackDownloadRequest,
  io: PackDownloadIO<T>,
  controller: AbortController,
): Promise<PackDownloadOutcome<T>> {
  /** Stops the request and names why. A cancellation that came first wins. */
  const stop = (failure: PackDownloadReason): PackDownloadReason => {
    const reason = controller.signal.aborted ? "cancelled" : failure;
    controller.abort();
    return reason;
  };
  let response;
  try {
    response = await responseUnlessAborted(
      io.fetch(url, {
        method: "GET",
        credentials: "omit",
        redirect: "error",
        signal: controller.signal,
      }),
      controller.signal,
    );
  } catch {
    return refused(stop("request-failed"));
  }
  if (response === null) return refused("cancelled");
  if (response.status !== 200) {
    const reason = stop("http-status");
    // Not awaited: a source's cancel may never settle.
    void response.body?.cancel().catch(() => {});
    return refused(reason);
  }
  let reader: ReadableStreamDefaultReader<Uint8Array>;
  try {
    if (!response.body) throw new Error("Missing download body.");
    reader = response.body.getReader();
  } catch {
    return refused(stop("transfer-failed"));
  }
  // Every abort, ours or the caller's, also releases the body.
  const release = () => void reader.cancel().catch(() => {});
  try {
    if (controller.signal.aborted) {
      release();
      return refused("cancelled");
    }
    controller.signal.addEventListener("abort", release, { once: true });
    let attempt: PackStagingAttempt<T>;
    try {
      attempt = await io.createStaging(manifest.packId);
    } catch {
      // No handle was returned; partial allocation/cleanup cannot be observed here.
      return {
        ok: false,
        reason: stop("staging-failed"),
        cleanup: { state: "unknown" },
      };
    }
    let bytesWritten = 0;
    const remove = removal(() => attempt.discard());
    const fail = async (
      failure: PackDownloadReason,
    ): Promise<PackDownloadOutcome<T>> => {
      const reason = stop(failure);
      try {
        await remove();
      } catch (error) {
        return {
          ok: false,
          reason,
          cleanup: { state: "failed", error, retry: remove },
        };
      }
      return { ok: false, reason, cleanup: { state: "removed" } };
    };
    while (true) {
      let chunk;
      try {
        chunk = await reader.read();
      } catch {
        return await fail("transfer-failed");
      }
      // A cancelled reader reports a normal end, so the signal is checked first.
      if (controller.signal.aborted) return await fail("cancelled");
      if (chunk.done) break;
      // Anything but bytes has no trustworthy length to hold against the cap.
      if (!(chunk.value instanceof Uint8Array))
        return await fail("transfer-failed");
      // Read before the sink takes the chunk; it may transfer the buffer.
      const length = chunk.value.byteLength;
      if (length === 0) continue;
      if (length > manifest.sizeBytes - bytesWritten)
        return await fail("size-mismatch");
      try {
        await attempt.write(chunk.value);
      } catch {
        return await fail("staging-failed");
      }
      bytesWritten += length;
      if (controller.signal.aborted) return await fail("cancelled");
      try {
        request.onProgress?.({
          bytesWritten,
          totalBytes: manifest.sizeBytes,
          percent: Math.floor((bytesWritten * 100) / manifest.sizeBytes),
        });
      } catch {
        // The observer only observes; a synchronous throw changes nothing.
      }
    }
    if (bytesWritten !== manifest.sizeBytes) return await fail("size-mismatch");
    let staged: T;
    try {
      staged = await attempt.seal();
    } catch {
      return await fail("staging-failed");
    }
    if (controller.signal.aborted) return await fail("cancelled");
    let verified: PackIntegrityOutcome;
    try {
      verified = await attempt.verify(manifest, staged);
    } catch {
      return await fail("staging-failed");
    }
    // The last check: no await may separate it from publishing success.
    if (controller.signal.aborted) return await fail("cancelled");
    if (!verified.ok) return await fail(verified.reason);
    return { ok: true, manifest, staged, discard: remove };
  } finally {
    controller.signal.removeEventListener("abort", release);
    reader.releaseLock();
  }
}

/** Stages one pack download and verifies it. Nothing is activated or installed,
 * and no platform adapter, network client or UI is connected here. `io` is a
 * trusted app boundary, not a sandbox. See docs/spec/pack-download-contract.md.
 */
export async function stagePackDownload<T>(
  request: PackDownloadRequest,
  io: PackDownloadIO<T>,
): Promise<PackDownloadOutcome<T>> {
  let manifest: ContentPackManifest;
  try {
    manifest = parseContentPackManifest(request.manifest);
  } catch {
    // The parser's message can repeat unknown field names, so it is not surfaced.
    return refused("manifest-invalid");
  }
  const cap = io.maxPayloadBytes;
  // A cap that is not a safe integer refuses everything.
  if (!Number.isSafeInteger(cap) || manifest.sizeBytes > cap)
    return refused("input-over-cap");
  const url = approvedUrl(request.url, io.approvedOrigins);
  if (url === null) return refused("url-not-approved");
  const { signal } = request;
  if (signal?.aborted) return refused("cancelled");
  const controller = new AbortController();
  const forward = () => controller.abort();
  signal?.addEventListener("abort", forward, { once: true });
  try {
    return await transfer(manifest, url, request, io, controller);
  } finally {
    signal?.removeEventListener("abort", forward);
  }
}
