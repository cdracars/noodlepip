import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export type BackupFilePurpose = "backup" | "diagnostics" | "learning-report";

export async function saveBackupFile(
  raw: string,
  name: string,
  purpose: BackupFilePurpose = "backup",
): Promise<string> {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("File sharing is not available on this device.");
  const file = new File(Paths.cache, name);
  await file.write(raw);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle:
      purpose === "diagnostics"
        ? "Keep your Noodlepip diagnostic report"
        : purpose === "learning-report"
          ? "Keep your Noodlepip learning report"
          : "Keep your Noodlepip backup",
  });
  // Share sheets resolve for both saved and dismissed outcomes, so only the sheet closing is known.
  return purpose === "learning-report"
    ? "Share sheet closed. Noodlepip cannot confirm whether the learning report was saved."
    : "Share sheet closed. If you saved the file to Files or another app, your backup is ready there.";
}
