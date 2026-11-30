import type {
  PackDownloadIO,
  PackDownloadOutcome,
  PackDownloadRequest,
  PackStagingAttempt,
} from "../domain/pack-download.ts";
import { stagePackDownload } from "../domain/pack-download.ts";
import { createPackDownloadManager } from "../domain/pack-download-manager.ts";
import {
  verifyPackBlob,
  webDigestInputCapBytes,
} from "./pack-integrity.web.ts";

/**
 * The external transport boundary. Defaults to the global `fetch`. The factory's
 * caller is trusted app code: this is dependency injection, not a sandbox.
 */
export type WebPackTransport = (
  url: string,
  init: RequestInit,
) => Promise<Response>;

export interface WebPackDownloaderHost {
  /**
   * Exact canonical origins such as `https://packs.example`. Copied once, when
   * the downloader is created. An empty list denies every download.
   */
  readonly approvedOrigins: readonly string[];
  /** Optional transport. Omitted, the global `fetch` is used. */
  readonly fetch?: WebPackTransport;
}

export type WebPackDownloader = (
  request: PackDownloadRequest,
) => Promise<PackDownloadOutcome<Blob>>;

/**
 * One private staging attempt. Each written chunk is copied at once, before the
 * sink returns, so a buffer the caller later mutates or transfers cannot reach
 * the bytes. `seal` builds one immutable Blob and drops the copied parts.
 * `discard` releases only this attempt's references. It does not erase a Blob
 * the caller already holds.
 */
function createAttempt(): PackStagingAttempt<Blob> {
  let parts: Uint8Array<ArrayBuffer>[] | null = [];
  let sealed: Blob | null = null;
  return {
    async write(chunk) {
      if (parts === null) throw new Error("Staging attempt is closed.");
      parts.push(new Uint8Array(chunk));
    },
    async seal() {
      if (parts === null || sealed !== null) {
        throw new Error("Staging attempt is closed.");
      }
      sealed = new Blob(parts);
      parts = null;
      return sealed;
    },
    verify(manifest, staged) {
      return verifyPackBlob(manifest, staged);
    },
    async discard() {
      parts = null;
      sealed = null;
    },
  };
}

/**
 * Creates a browser download adapter for staged, verified pack bytes held as one
 * session Blob. It writes nothing to IndexedDB, the Cache API, object URLs or the
 * installed library, and schedules nothing: each call is one explicit download.
 *
 * Request hints: `cache: "no-store"` asks the browser not to store or reuse this
 * response in its HTTP cache. It does not clear existing cache entries, and
 * browsers may ignore it. Service workers, proxies and the OS are outside its
 * reach. `credentials: "omit"` sends no cookies, `redirect: "error"` refuses
 * redirects, and no headers, auth or other options can be added per request.
 * Cross-origin reads also depend on the pack host's CORS policy.
 *
 * Cap: the Blob is verified with `verifyPackBlob`, so the payload is at most
 * 8 MiB. The cap is fixed here, not configurable.
 */
export function createWebPackDownloader(
  host: WebPackDownloaderHost,
): WebPackDownloader {
  const approvedOrigins = Object.freeze([...host.approvedOrigins]);
  const transport: WebPackTransport =
    host.fetch ?? ((url, init) => globalThis.fetch(url, init));
  const io: PackDownloadIO<Blob> = {
    approvedOrigins,
    maxPayloadBytes: webDigestInputCapBytes,
    async fetch(url, init) {
      const response = await transport(url, {
        method: init.method,
        cache: "no-store",
        credentials: init.credentials,
        redirect: init.redirect,
        signal: init.signal,
      });
      return { status: response.status, body: response.body };
    },
    async createStaging() {
      return createAttempt();
    },
  };
  return (request) => stagePackDownload(request, io);
}

/** Platform-neutral entry point. Consumers must treat staged handles as opaque. */
export function createPackDownloader(options: {
  readonly approvedOrigins: readonly string[];
}): (request: PackDownloadRequest) => Promise<PackDownloadOutcome<unknown>> {
  return createWebPackDownloader(options);
}

/** One owner for explicit starts/cancellation. Staged handles remain opaque. */
export function createManagedPackDownloader(host: WebPackDownloaderHost) {
  return createPackDownloadManager<unknown>(createWebPackDownloader(host));
}
