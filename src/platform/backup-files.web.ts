export type BackupFilePurpose =
  "backup" | "diagnostics" | "learning-report" | "personal-deck";

export async function saveBackupFile(
  raw: string,
  name: string,
  purpose: BackupFilePurpose = "backup",
): Promise<string> {
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  if (purpose === "personal-deck")
    return "Personal deck download requested. The browser cannot confirm that the file was saved.";
  if (purpose === "learning-report")
    return "Learning report download requested. The browser cannot confirm that the file was saved.";
  return `${purpose === "diagnostics" ? "Diagnostic report" : "Backup"} download requested. Keep the downloaded file somewhere safe.`;
}
