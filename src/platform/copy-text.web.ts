export type CopyTextResult = "copied" | "unavailable" | "rejected";

/** Browsers without a writable Clipboard API keep the selectable preview as the fallback. */
export async function copyText(text: string): Promise<CopyTextResult> {
  const clipboard =
    typeof navigator === "undefined" ? undefined : navigator.clipboard;
  if (!clipboard || typeof clipboard.writeText !== "function")
    return "unavailable";
  try {
    await clipboard.writeText(text);
    return "copied";
  } catch {
    // Permission refusals and insecure contexts both land here.
    return "rejected";
  }
}
