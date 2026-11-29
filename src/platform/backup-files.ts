import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export async function saveBackupFile(
  raw: string,
  name: string,
  purpose: "backup" | "diagnostics" = "backup",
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
        : "Keep your Noodlepip backup",
  });
  return "Share sheet closed. If you saved the file to Files or another app, your backup is ready there.";
}
