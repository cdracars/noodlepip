import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { useState } from "react";
import { maxBackupBytes } from "../domain/backup";
import { Button } from "../ui/components";

export interface BackupImportProps {
  onData: (raw: string) => void;
  onError: (message: string) => void;
  disabled: boolean;
}
export default function BackupImport({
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
        throw new Error("Choose a backup smaller than 1 MB.");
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
      label="Choose backup file"
      disabled={disabled || busy}
      onPress={() => {
        void choose();
      }}
    />
  );
}
