import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { useState } from "react";
import { maxBackupBytes } from "../domain/backup";
import { Button } from "../ui/components";

export interface BackupImportProps {
  purpose?: "backup" | "personal-deck";
  onData: (raw: string) => void;
  onError: (message: string) => void;
  disabled: boolean;
}
export default function BackupImport({
  purpose = "backup",
  onData,
  onError,
  disabled,
}: BackupImportProps) {
  const [busy, setBusy] = useState(false);
  async function choose() {
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/plain"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const file = new File(result.assets[0].uri);
      if (file.size > maxBackupBytes)
        throw new Error(
          purpose === "personal-deck"
            ? "Choose a personal deck smaller than 2 MB."
            : "Choose a backup smaller than 2 MB.",
        );
      onData(await file.text());
    } catch (error) {
      onError(
        error instanceof Error ? error.message : "Could not read that file.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      label={
        purpose === "personal-deck"
          ? "Choose personal deck file"
          : "Choose backup file"
      }
      disabled={disabled || busy}
      onPress={() => {
        void choose();
      }}
    />
  );
}
