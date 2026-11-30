import { maxBackupBytes } from "../domain/backup";
import { colors } from "../ui/theme";
import type { BackupImportProps } from "./backup-import";

export default function BackupImport({
  purpose = "backup",
  onData,
  onError,
  disabled,
}: BackupImportProps) {
  return (
    <input
      aria-label={
        purpose === "personal-deck"
          ? "Choose personal deck file"
          : "Choose backup file"
      }
      type="file"
      accept=".json,application/json,text/plain"
      disabled={disabled}
      style={{
        color: colors.ink,
        padding: 12,
        width: "100%",
        boxSizing: "border-box",
        fontSize: 16,
      }}
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        if (file.size > maxBackupBytes) {
          onError(
            purpose === "personal-deck"
              ? "Choose a personal deck smaller than 2 MB."
              : "Choose a backup smaller than 2 MB.",
          );
          return;
        }
        void file
          .text()
          .then(onData)
          .catch(() => onError("Could not read that file."));
      }}
    />
  );
}
