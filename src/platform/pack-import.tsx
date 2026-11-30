import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { packFileLimits } from "../domain/pack-file";
import { Button } from "../ui/components";

export interface PackImportProps {
  readonly onData: (raw: string) => void | Promise<void>;
  readonly onError: (message: string) => void;
  readonly disabled?: boolean;
}
export default function PackImport({
  onData,
  onError,
  disabled,
}: PackImportProps) {
  return (
    <Button
      label="Choose content pack file"
      disabled={disabled}
      onPress={() => {
        void (async () => {
          try {
            const picked = await DocumentPicker.getDocumentAsync({
              type: ["application/json", "text/plain"],
              copyToCacheDirectory: true,
              multiple: false,
            });
            if (picked.canceled) return;
            const file = new File(picked.assets[0].uri);
            const info = file.info();
            if (
              !info.exists ||
              typeof info.size !== "number" ||
              info.size > packFileLimits.containerBytes
            )
              throw new Error(
                "Choose a readable content pack file no larger than 20 MiB.",
              );
            await onData(await file.text());
          } catch (error) {
            onError(
              error instanceof Error
                ? error.message
                : "This content pack file could not be read. Your previous preview was kept.",
            );
          }
        })();
      }}
    />
  );
}
