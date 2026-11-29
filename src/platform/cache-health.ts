import type {
  CheckedFiles,
  OfflineActionResult,
  OfflineReport,
} from "../domain/library-health";

const unsupported: OfflineActionResult = {
  outcome: "unsupported",
  message:
    "This installed app has no web cache. Nothing was removed or downloaded.",
};

/** Native builds carry their content in the app binary, not a service worker. */
export async function inspectOfflineCopy(
  _files: readonly CheckedFiles[],
): Promise<OfflineReport> {
  return { kind: "native" };
}
export async function clearOfflineCopy(): Promise<OfflineActionResult> {
  return unsupported;
}
export async function retryOfflineCopy(
  _files: readonly CheckedFiles[],
): Promise<OfflineActionResult> {
  return unsupported;
}
