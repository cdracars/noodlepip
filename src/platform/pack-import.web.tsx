import { packFileLimits } from "../domain/pack-file";
import { colors } from "../ui/theme";
import type { PackImportProps } from "./pack-import";

export default function PackImport({
  onData,
  onError,
  disabled,
}: PackImportProps) {
  return (
    <input
      aria-label="Choose content pack file"
      type="file"
      accept=".json,application/json,text/plain"
      disabled={disabled}
      style={{
        color: colors.ink,
        fontSize: 16,
        padding: 12,
        width: "100%",
        boxSizing: "border-box",
      }}
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        if (file.size > packFileLimits.containerBytes) {
          onError("Choose a content pack file no larger than 20 MiB.");
          return;
        }
        void file
          .text()
          .then(onData)
          .catch(() =>
            onError(
              "This content pack file could not be read. Your previous preview was kept.",
            ),
          );
      }}
    />
  );
}
