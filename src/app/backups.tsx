import { Link } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  exportBackup,
  importBackup,
  mergeLibraries,
  summarize,
  type Backup,
  type RestoreMode,
} from "../domain/backup";
import { emptyLibrary, parseLibrary, type Library } from "../domain/library";
import { RecoveryFormatError, type Recovery } from "../domain/storage";
import BackupImport from "../platform/backup-import";
import { saveBackupFile } from "../platform/backup-files";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";
import { selectionState } from "../ui/selection-state";

interface Preview {
  backup: Backup;
  raw: string;
  baseline: Library;
}
export default function Backups() {
  const { library, phase, store } = useLibrary();
  const [raw, setRaw] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mode, setMode] = useState<RestoreMode>("merge");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState<Recovery | null>(null);
  const [damagedRaw, setDamagedRaw] = useState<string | null>(null);
  const [preservedRaw, setPreservedRaw] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const recoveryLibrary = useMemo(() => {
    if (!recovery) return null;
    try {
      return recovery.raw === null
        ? emptyLibrary()
        : parseLibrary(recovery.raw);
    } catch {
      return null;
    }
  }, [recovery]);
  const [confirmRecovery, setConfirmRecovery] = useState<Library | null>(null);
  const loadRecovery = useCallback(async () => {
    let copy: Recovery | null = null;
    let damaged: string | null = null;
    try {
      copy = await store.getRecovery();
    } catch (problem) {
      if (problem instanceof RecoveryFormatError) damaged = problem.raw;
      else throw problem;
    }
    const preserved = await store.getPreservedRecovery();
    return { copy, damaged, preserved };
  }, [store]);
  const applyRecovery = useCallback(
    (data: {
      copy: Recovery | null;
      damaged: string | null;
      preserved: string | null;
    }) => {
      setRecovery(data.copy);
      setDamagedRaw(data.damaged);
      setPreservedRaw(data.preserved);
    },
    [],
  );
  useEffect(() => {
    void loadRecovery()
      .then(applyRecovery)
      .catch(() =>
        setError(
          "Could not read recovery storage. Your active library is unchanged.",
        ),
      );
  }, [loadRecovery, applyRecovery]);
  function inspect(text: string) {
    setError(null);
    setMessage(null);
    setConfirmRecovery(null);
    setPreview(null);
    try {
      const backup = importBackup(text);
      // A selected file may finish reading after a reload replaced the object
      // captured by its onData callback. Pin the Store state at preview time;
      // confirmation still checks that exact state before writing.
      const current = store.getSnapshot();
      if (current.phase === "loading")
        throw new Error(
          "Wait for your library to finish opening, then preview the backup again.",
        );
      setPreview({ backup, raw: text, baseline: current.library });
      setMode(current.phase === "ready" ? "merge" : "replace");
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not preview this backup.",
      );
    }
  }
  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await work();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "This action could not be completed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function download(text: string, kind: string) {
    const result = await saveBackupFile(
      text,
      `noodlepip-${kind}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    );
    setMessage(result);
  }
  let result: ReturnType<typeof summarize> | null = null;
  async function exportRecovery(copy: Recovery) {
    let text: string;
    try {
      text = exportBackup(
        copy.raw === null ? emptyLibrary() : parseLibrary(copy.raw),
      );
    } catch {
      await download(copy.raw ?? "", "recovery-raw");
      return;
    }
    await download(text, "recovery");
  }
  let previewError: string | null = null;
  if (preview) {
    try {
      result = summarize(
        mode === "merge"
          ? mergeLibraries(preview.baseline, preview.backup.library)
          : preview.backup.library,
      );
    } catch (problem) {
      previewError =
        problem instanceof Error
          ? problem.message
          : "These libraries could not be merged.";
    }
  }
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>Your ideas, to keep</Text>
        <Text accessibilityRole="header" style={ui.title}>
          A pocket you can pack.
        </Text>
        <Text style={ui.body}>
          Move your saved ideas, reflections and review schedule between
          devices. Files stay with you; no upload is needed.
        </Text>
        <LibraryStatus />
        <Button
          label="Refresh library"
          disabled={busy || phase === "loading"}
          onPress={() => {
            void action(async () => {
              await store.reload();
              if (store.getSnapshot().phase !== "ready")
                throw new Error(
                  "The library could not be refreshed. Your stored data was kept.",
                );
              setPreview(null);
              setConfirmRecovery(null);
              setConfirmReset(false);
              applyRecovery(await loadRecovery());
              setMessage(
                "Library refreshed. Preview any import again before restoring.",
              );
            });
          }}
        />
        {error && (
          <Text
            accessibilityRole="alert"
            style={[ui.error, { color: colors.danger }]}
          >
            {error}
          </Text>
        )}
        {message && (
          <Text accessibilityLiveRegion="polite" style={ui.body}>
            {message}
          </Text>
        )}
        {damagedRaw !== null && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Repair recovery history
            </Text>
            <Text style={ui.body}>
              Saved recovery data is unreadable or from a newer format. Export
              the raw data before resetting it. Your active library will stay
              unchanged.
            </Text>
            <Button
              label="Export damaged recovery data"
              disabled={busy}
              onPress={() => {
                void action(() => download(damagedRaw, "damaged-recovery"));
              }}
            />
            {!confirmReset ? (
              <Button
                label="Reset damaged recovery history"
                disabled={busy}
                onPress={() => setConfirmReset(true)}
              />
            ) : (
              <>
                <Text style={ui.body}>
                  Preserve these bytes on this device, then clear only recovery
                  history? This replaces any older preserved recovery data.
                  Export first to keep a separate copy.
                </Text>
                <Button
                  label="Confirm recovery history reset"
                  disabled={busy}
                  onPress={() => {
                    void action(async () => {
                      await store.resetDamagedRecovery(damagedRaw);
                      applyRecovery(await loadRecovery());
                      setConfirmReset(false);
                      setMessage(
                        store.getSnapshot().phase === "ready"
                          ? "Damaged recovery data preserved. Saving is available again."
                          : "Damaged recovery data preserved. Restore a valid backup to recover the library.",
                      );
                    });
                  }}
                />
                <Button
                  label="Cancel recovery history reset"
                  disabled={busy}
                  onPress={() => setConfirmReset(false)}
                />
              </>
            )}
          </View>
        )}
        {preservedRaw !== null && (
          <View style={ui.card}>
            <Text style={ui.heading}>Preserved recovery data</Text>
            <Text style={ui.muted}>
              Raw bytes kept before the last recovery-history reset. Export for
              manual repair; this is not necessarily an importable backup.
            </Text>
            <Button
              label="Export preserved recovery data"
              disabled={busy}
              onPress={() => {
                void action(() => download(preservedRaw, "preserved-recovery"));
              }}
            />
          </View>
        )}
        <View style={ui.card}>
          <Text style={ui.heading}>Export your library</Text>
          <Text style={ui.muted}>
            The file includes your personal ideas, collection names and private
            reflections. Store it somewhere you trust.
          </Text>
          <Button
            label="Export backup"
            disabled={busy || phase !== "ready"}
            onPress={() => {
              void action(() => download(exportBackup(library), "backup"));
            }}
          />
        </View>
        <View style={ui.card}>
          <Text style={ui.heading}>Restore a backup</Text>
          <Text style={ui.muted}>
            Choose a Noodlepip JSON file, or paste its contents. Nothing changes
            until you confirm the preview.
          </Text>
          <BackupImport
            disabled={busy || phase === "loading"}
            onError={(text) => {
              setError(text);
              setPreview(null);
            }}
            onData={(text) => {
              setRaw("");
              inspect(text);
            }}
          />
          <TextInput
            accessibilityLabel="Paste backup JSON"
            multiline
            style={[ui.input, { minHeight: 100, textAlignVertical: "top" }]}
            placeholder="Or paste backup JSON here"
            placeholderTextColor={colors.muted}
            value={raw}
            maxLength={2_000_001}
            editable={!busy}
            onChangeText={(text) => {
              setRaw(text);
              setPreview(null);
            }}
          />
          <Button
            label="Preview backup"
            disabled={busy || !raw.trim() || phase === "loading"}
            onPress={() => inspect(raw)}
          />
        </View>
        {preview && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Review before restoring
            </Text>
            <Text style={ui.muted}>
              Backup exported{" "}
              {new Date(preview.backup.exportedAt).toLocaleString()}
            </Text>
            <Text style={ui.body}>
              Backup: {summarize(preview.backup.library).saved} saved ideas,{" "}
              {preview.backup.library.collections.length} collections,{" "}
              {preview.backup.library.readIds.length} read,{" "}
              {preview.backup.library.personalIdeas.length} personal ideas.
            </Text>
            <View style={ui.row}>
              {(["merge", "replace"] as const).map((item) => (
                <Pressable
                  accessibilityRole="button"
                  {...selectionState(
                    mode === item,
                    busy || (item === "merge" && phase !== "ready"),
                  )}
                  disabled={busy || (item === "merge" && phase !== "ready")}
                  key={item}
                  onPress={() => setMode(item)}
                  style={[ui.chip, mode === item && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      mode === item && { color: colors.paper },
                    ]}
                  >
                    {item === "merge" ? "Merge" : "Replace"}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={ui.body}>
              {mode === "merge"
                ? "Keep current ideas and combine collections with matching names. Different edits of a personal idea remain separate versions, with their own saves and reviews. The latest review schedule wins for matching content; different written reflections are combined, up to 4,000 characters per idea."
                : "Replace the active library with this backup. Ideas saved since the backup will leave the active library."}
            </Text>
            {result && (
              <Text style={ui.body}>
                After restore: {result.saved} saved ideas, {result.collections}{" "}
                collections, {result.read} read, {result.reviews} scheduled
                reviews, {result.personalIdeas} personal ideas.
              </Text>
            )}
            {previewError && (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {previewError}
              </Text>
            )}
            <Text style={ui.muted}>
              A recovery copy of the current data is saved before replacement.
              It stays on this device and holds one previous library.
            </Text>
            <Button
              label={mode === "merge" ? "Confirm merge" : "Confirm replacement"}
              disabled={busy || !!previewError}
              onPress={() => {
                void action(async () => {
                  const copy = await store.restore(
                    preview.raw,
                    mode,
                    preview.baseline,
                  );
                  setPreview(null);
                  setRaw("");
                  setRecovery(copy.recovery);
                  setMessage(
                    copy.changed
                      ? "Library restored. Your previous library is available in Recovery below."
                      : "This backup already matches your library. Nothing changed.",
                  );
                });
              }}
            />
            <Button
              label="Cancel restore"
              disabled={busy}
              onPress={() => {
                setPreview(null);
                setRaw("");
              }}
            />
          </View>
        )}
        {recovery && (
          <View style={ui.card}>
            <Text style={ui.heading}>Recovery</Text>
            {recoveryLibrary ? (
              <Text style={ui.body}>
                Previous library: {summarize(recoveryLibrary).saved} saved
                ideas, {recoveryLibrary.collections.length} collections,{" "}
                {recoveryLibrary.readIds.length} read.
              </Text>
            ) : (
              <Text style={ui.body}>
                The previous data was unreadable. Its original bytes are
                preserved for manual repair. Export the raw recovery copy;
                automatic recovery is unavailable.
              </Text>
            )}
            <Text style={ui.muted}>
              Previous library saved{" "}
              {new Date(recovery.createdAt).toLocaleString()}. A successful
              restore advances this recovery copy.
            </Text>
            <Button
              label="Export recovery copy"
              disabled={busy}
              onPress={() => {
                void action(() => exportRecovery(recovery));
              }}
            />
            {!confirmRecovery ? (
              <Button
                label="Recover previous library"
                disabled={busy || phase === "loading" || !recoveryLibrary}
                onPress={() => setConfirmRecovery(library)}
              />
            ) : (
              <>
                <Text style={ui.body}>
                  Replace the active library with the previous library? A new
                  recovery copy will keep the library you have now.
                </Text>
                <Button
                  label="Confirm recovery"
                  disabled={busy}
                  onPress={() => {
                    void action(async () => {
                      if (!recovery)
                        throw new Error(
                          "The recovery copy is no longer available. Refresh the library.",
                        );
                      const copy = await store.restoreRecovery(
                        confirmRecovery,
                        recovery,
                      );
                      setConfirmRecovery(null);
                      setRecovery(copy.recovery);
                      setMessage(
                        copy.changed
                          ? "Previous library recovered."
                          : "The previous library already matches your active library. Nothing changed.",
                      );
                    });
                  }}
                />
                <Button
                  label="Cancel recovery"
                  disabled={busy}
                  onPress={() => setConfirmRecovery(null)}
                />
              </>
            )}
          </View>
        )}
        <Link href="/pocket" style={ui.body}>
          Back to your pocket →
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
