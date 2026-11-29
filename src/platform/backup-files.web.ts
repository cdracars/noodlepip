export async function saveBackupFile(
  raw: string,
  name: string,
  purpose: "backup" | "diagnostics" = "backup",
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
  return `${purpose === "diagnostics" ? "Diagnostic report" : "Backup"} download requested. Keep the downloaded file somewhere safe.`;
}
