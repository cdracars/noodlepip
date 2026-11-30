import { uuid } from "expo";
import { fetch } from "expo/fetch";
import {
  Directory,
  File,
  FileMode,
  Paths,
  type FileHandle,
} from "expo-file-system";
import { contentPackLimits } from "../domain/content-pack-types.ts";
import {
  stagePackDownload,
  type PackDownloadOutcome,
  type PackDownloadRequest,
  type PackStagingAttempt,
} from "../domain/pack-download.ts";
import { verifyPackFile } from "./pack-integrity.ts";
import { createPackDownloadManager } from "../domain/pack-download-manager.ts";

export interface NativePackDownloaderOptions {
  readonly approvedOrigins: readonly string[];
}

async function createStaging(
  packId: string,
): Promise<PackStagingAttempt<string>> {
  const parent = new Directory(
    Paths.document,
    "noodlepip-packs",
    "staging",
    packId,
  );
  parent.create({ intermediates: true, idempotent: true });
  const directory = new Directory(parent, uuid.v4());
  // Exclusive: an occupied path throws here, before this attempt owns anything.
  directory.create({
    intermediates: false,
    idempotent: false,
    overwrite: false,
  });
  const file = new File(directory, "payload");
  // Undefined once closed. FileHandle, not writableStream: a rejected stream
  // write left its sink unclosed in a Node probe.
  let handle: FileHandle | undefined;
  try {
    file.create();
    handle = file.open(FileMode.WriteOnly);
  } catch (error) {
    try {
      directory.delete();
    } catch {
      // The caller already reports this cleanup as unknown; keep the cause.
    }
    throw error;
  }
  let closeFailed = false;
  let closeError: unknown;
  const close = () => {
    // Some native handles mark themselves closed before a fallible OS close.
    // A later no-op close cannot prove release, so keep that uncertainty sticky.
    if (closeFailed) throw closeError;
    try {
      handle?.close();
      handle = undefined;
    } catch (error) {
      closeFailed = true;
      closeError = error;
      throw error;
    }
  };
  // False once removed: whatever later occupies that path is not this attempt's.
  let owned = true;
  return {
    write: async (chunk) => {
      if (!handle) throw new Error("The staging file is closed.");
      await handle.writeBytes(chunk);
    },
    seal: async () => {
      close();
      return file.uri;
    },
    verify: verifyPackFile,
    // A failed close does not keep the bytes, and still rejects the discard.
    discard: async () => {
      try {
        close();
      } finally {
        if (owned) {
          // exists can also be false without read permission. Only a successful
          // delete establishes removal; an ambiguous result stays a failure.
          directory.delete();
          owned = false;
        }
      }
    },
  };
}

/** Stages one pack on iOS or Android and returns the verified staged file's URI.
 * Nothing is activated, retried or swept, and the request's signal is the only
 * lifecycle control. Build it in app code: the origins are trusted, copied here,
 * and an empty list denies every download. Not run on a device; see
 * docs/spec/pack-download-contract.md for source evidence and limits.
 */
export function createNativePackDownloader(
  options: NativePackDownloaderOptions,
) {
  const approvedOrigins = [...options.approvedOrigins];
  return (request: PackDownloadRequest): Promise<PackDownloadOutcome<string>> =>
    stagePackDownload(request, {
      approvedOrigins,
      maxPayloadBytes: contentPackLimits.sizeBytes,
      // A request hint only: the platform HTTP cache is outside this adapter.
      fetch: (url, init) =>
        fetch(url, { ...init, headers: { "Cache-Control": "no-store" } }),
      createStaging,
    });
}

/** Platform-neutral entry point. Consumers must treat staged handles as opaque. */
export function createPackDownloader(options: {
  readonly approvedOrigins: readonly string[];
}): (request: PackDownloadRequest) => Promise<PackDownloadOutcome<unknown>> {
  return createNativePackDownloader(options);
}

/** One owner for explicit starts/cancellation. Staged handles remain opaque. */
export function createManagedPackDownloader(
  options: NativePackDownloaderOptions,
) {
  return createPackDownloadManager<unknown>(
    createNativePackDownloader(options),
  );
}
