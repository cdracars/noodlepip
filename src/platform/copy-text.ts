import * as Clipboard from "expo-clipboard";

export type CopyTextResult = "copied" | "unavailable" | "rejected";

/** Called only by the user's Copy action on the exact preview text. */
export async function copyText(text: string): Promise<CopyTextResult> {
  try {
    // The native clipboard reports false when the system refuses the write.
    const copied = await Clipboard.setStringAsync(text);
    return copied ? "copied" : "rejected";
  } catch {
    return "rejected";
  }
}
