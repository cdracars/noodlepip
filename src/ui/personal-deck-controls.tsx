import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  createPersonalDeck,
  importPersonalDeck,
  personalDeckDeclaration,
  readPersonalDeck,
  serializePersonalDeck,
  type PersonalDeck,
} from "../domain/personal-deck";
import type { Collection, Library } from "../domain/library";
import { saveBackupFile } from "../platform/backup-files";
import BackupImport from "../platform/backup-import";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { colors, ui } from "./theme";
import { selectionState } from "./selection-state";

const exclusions =
  "A personal deck is not a backup. It excludes reflections, practice schedules, learning history, collection descriptions and device settings.";
const staleImport =
  "Your import preview is out of date. Preview the personal deck again before confirming.";
type Destination = Pick<Collection, "id" | "name" | "ideaIds">;
type ImportPreview = {
  deck: PersonalDeck;
  text: string;
  baselineRevision: number;
  destination: Destination | null;
};
function pinDestination(collection: Collection): Destination {
  return {
    id: collection.id,
    name: collection.name,
    ideaIds: [...collection.ideaIds],
  };
}
function sameDestination(library: Library, pin: Destination): boolean {
  const latest = library.collections.find((entry) => entry.id === pin.id);
  return (
    !!latest &&
    latest.name === pin.name &&
    latest.ideaIds.length === pin.ideaIds.length &&
    latest.ideaIds.every((id, index) => id === pin.ideaIds[index])
  );
}

/** Private file previews are detached snapshots; no write occurs while choosing,
 * inspecting, cancelling, or exporting. Only a later confirmed import writes. */
export function PersonalDeckControls() {
  const { library, phase, store, baselineRevision } = useLibrary();
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [exportText, setExportText] = useState<string | null>(null);
  const [exportAttempted, setExportAttempted] = useState(false);
  const [importing, setImporting] = useState(false);
  const [raw, setRaw] = useState("");
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(
    null,
  );
  const [importFailed, setImportFailed] = useState(false);
  const [importAttempted, setImportAttempted] = useState(false);
  const [importConfirmed, setImportConfirmed] = useState(false);
  const importEpoch = useRef(0);
  const [pickerEpoch, setPickerEpoch] = useState(0);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function advanceImportEpoch() {
    importEpoch.current++;
    setPickerEpoch(importEpoch.current);
  }

  function previewExport() {
    setError("");
    setNotice("");
    try {
      setExportText(
        serializePersonalDeck(createPersonalDeck(library, selected)),
      );
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not preview this personal deck.",
      );
    }
  }

  function changeImportText(value: string) {
    advanceImportEpoch();
    setRaw(value);
    setImportPreview(null);
    setImportFailed(false);
    setError("");
    setNotice("");
  }

  function previewImport() {
    if (working.current || phase !== "ready") return;
    advanceImportEpoch();
    setError("");
    setNotice("");
    setImportPreview(null);
    setImportFailed(false);
    try {
      const deck = readPersonalDeck(raw);
      setImportPreview({
        deck,
        text: serializePersonalDeck(deck),
        baselineRevision,
        destination: null,
      });
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not preview this personal deck.",
      );
    }
  }

  const previewStale =
    !!importPreview &&
    (importPreview.baselineRevision !== baselineRevision ||
      (!!importPreview.destination &&
        !sameDestination(library, importPreview.destination)));
  let proposedImport: ReturnType<typeof importPersonalDeck> | null = null;
  let importProblem = "";
  if (importPreview?.destination && !previewStale) {
    try {
      proposedImport = importPersonalDeck(
        library,
        importPreview.deck,
        importPreview.destination.id,
      );
    } catch (problem) {
      importProblem =
        problem instanceof Error
          ? problem.message
          : "This deck cannot be imported into the current library.";
    }
  }

  async function confirmImport() {
    if (
      working.current ||
      phase !== "ready" ||
      !importPreview?.destination ||
      previewStale ||
      !proposedImport
    )
      return;
    const intent = importPreview;
    const destination = importPreview.destination;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    setImportAttempted(true);
    try {
      await store.update((current) => {
        if (
          store.getSnapshot().baselineRevision !== intent.baselineRevision ||
          !sameDestination(current, destination)
        )
          throw new Error(staleImport);
        return importPersonalDeck(current, intent.deck, destination.id).library;
      });
      const accepted = store.getSnapshot();
      const currentDestination = accepted.library.collections.find(
        (entry) => entry.id === destination.id,
      )!;
      setImportPreview({
        ...intent,
        baselineRevision: accepted.baselineRevision,
        destination: pinDestination(currentDestination),
      });
      setImportFailed(false);
      setImportConfirmed(true);
      setNotice("Personal deck import confirmed. No learning was recorded.");
    } catch (problem) {
      setImportFailed(true);
      setError(
        `Could not import personal deck. Your text and preview are still here. The change is not confirmed. ${problem instanceof Error ? problem.message : "Reload stored data before retrying if needed."}`,
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function reloadImport() {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await store.reload();
      if (store.getSnapshot().phase !== "ready")
        throw new Error(
          "Stored data could not be reloaded. Your text and preview are still here.",
        );
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not reload stored data. Your text and preview are still here.",
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function saveExport() {
    if (working.current || exportText === null) return;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    setExportAttempted(true);
    try {
      setNotice(
        await saveBackupFile(
          exportText,
          "noodlepip-personal-deck.json",
          "personal-deck",
        ),
      );
    } catch (problem) {
      setError(
        `Could not export personal deck. Your preview is still here. ${problem instanceof Error ? problem.message : "Please try again."}`,
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={ui.card}>
      <Text accessibilityRole="header" style={ui.heading}>
        Personal deck files
      </Text>
      <Text style={ui.body}>{exclusions}</Text>
      <Text style={ui.body}>{personalDeckDeclaration}</Text>
      {!importing &&
        (!exporting ? (
          <Button
            label="Export personal deck"
            disabled={
              busy || phase !== "ready" || library.personalIdeas.length === 0
            }
            onPress={() => {
              setExporting(true);
              setSelected([]);
              setExportText(null);
              setExportAttempted(false);
              setError("");
              setNotice("");
            }}
          />
        ) : (
          <View style={{ gap: 12 }}>
            <Text style={ui.body}>
              Choose 1–100 ideas. Their selection order is their file order.
              Source labels and addresses are included; review every field
              before exporting.
            </Text>
            {library.personalIdeas.map((idea) => {
              const index = selected.indexOf(idea.id);
              return (
                <Pressable
                  key={idea.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`Select for deck: ${idea.title}`}
                  aria-checked={index >= 0}
                  accessibilityState={{
                    checked: index >= 0,
                    disabled: busy || phase !== "ready",
                  }}
                  disabled={busy || phase !== "ready"}
                  style={ui.chip}
                  onPress={() => {
                    setSelected((current) =>
                      current.includes(idea.id)
                        ? current.filter((id) => id !== idea.id)
                        : [...current, idea.id],
                    );
                    setExportText(null);
                    setError("");
                    setNotice("");
                  }}
                >
                  <Text style={ui.chipText}>
                    {index >= 0 ? `${index + 1}.` : "○"} {idea.title}
                  </Text>
                </Pressable>
              );
            })}
            <Text style={ui.muted}>{selected.length} selected for export</Text>
            <Button
              label="Preview personal deck"
              disabled={busy || phase !== "ready" || selected.length === 0}
              onPress={previewExport}
            />
            {exportText !== null && (
              <>
                <Text accessibilityRole="header" style={ui.heading}>
                  Personal deck export preview
                </Text>
                <TextInput
                  accessibilityLabel="Personal deck export JSON"
                  multiline
                  readOnly
                  value={exportText}
                  style={[ui.input, { minHeight: 220 }]}
                />
                <Button
                  label="Save personal deck file"
                  disabled={busy}
                  onPress={() => void saveExport()}
                />
              </>
            )}
            <Button
              label="Cancel personal deck export"
              disabled={busy}
              onPress={() => {
                setExporting(false);
                setExportText(null);
                setSelected([]);
                setError("");
                setNotice(
                  exportAttempted
                    ? "Personal deck export closed. An earlier file request may already have been made."
                    : "Personal deck export cancelled. No file was requested.",
                );
              }}
            />
          </View>
        ))}
      {!exporting &&
        (!importing ? (
          <Button
            label="Import personal deck"
            disabled={busy || phase !== "ready"}
            onPress={() => {
              advanceImportEpoch();
              setImporting(true);
              setRaw("");
              setImportPreview(null);
              setImportFailed(false);
              setImportAttempted(false);
              setImportConfirmed(false);
              setError("");
              setNotice("");
            }}
          />
        ) : (
          <View style={{ gap: 12 }}>
            <Text style={ui.body}>
              Choose a local personal deck file or paste its JSON. Preview it
              and deliberately choose a destination before importing.
              Conflicting writing is preserved as separate personal copies.
            </Text>
            <BackupImport
              key={pickerEpoch}
              purpose="personal-deck"
              disabled={busy || phase !== "ready"}
              onData={(text) => {
                if (importEpoch.current === pickerEpoch) changeImportText(text);
              }}
              onError={(message) => {
                if (importEpoch.current !== pickerEpoch) return;
                setImportPreview(null);
                setError(message);
                setNotice("");
              }}
            />
            <TextInput
              accessibilityLabel="Personal deck JSON"
              multiline
              editable={!busy}
              value={raw}
              onChangeText={changeImportText}
              style={[ui.input, { minHeight: 180 }]}
            />
            <Button
              label="Preview personal deck import"
              disabled={busy || phase !== "ready"}
              onPress={previewImport}
            />
            {importPreview && (
              <>
                <Text accessibilityRole="header" style={ui.heading}>
                  Personal deck import preview
                </Text>
                <TextInput
                  accessibilityLabel="Personal deck import JSON"
                  multiline
                  readOnly
                  value={importPreview.text}
                  style={[ui.input, { minHeight: 220 }]}
                />
                <View
                  role="region"
                  accessibilityLabel="Import order"
                  style={{ gap: 8 }}
                >
                  {importPreview.deck.cards.map((card, index) => (
                    <Text key={card.id} style={ui.body}>
                      {index + 1}. {card.title}
                    </Text>
                  ))}
                </View>
                <Text style={ui.body}>
                  Destination order: keep other ideas in their current order,
                  then place this deck&apos;s ideas together at the end in file
                  order.
                </Text>
                {!importPreview.destination && (
                  <Text style={ui.muted}>
                    No destination selected. Choose a collection before
                    confirming.
                  </Text>
                )}
                {library.collections.map((collection) => (
                  <Pressable
                    key={collection.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Import into: ${collection.name}`}
                    {...selectionState(
                      importPreview.destination?.id === collection.id,
                      busy || phase !== "ready" || previewStale,
                    )}
                    disabled={busy || phase !== "ready" || previewStale}
                    style={[
                      ui.chip,
                      importPreview.destination?.id === collection.id &&
                        ui.chipActive,
                    ]}
                    onPress={() => {
                      setImportPreview({
                        ...importPreview,
                        destination: pinDestination(collection),
                      });
                      setImportFailed(false);
                      setError("");
                      setNotice("");
                    }}
                  >
                    <Text
                      style={[
                        ui.chipText,
                        importPreview.destination?.id === collection.id && {
                          color: colors.paper,
                        },
                      ]}
                    >
                      {collection.name}
                    </Text>
                  </Pressable>
                ))}
                {previewStale && (
                  <Text accessibilityRole="alert" style={ui.body}>
                    {staleImport}
                  </Text>
                )}
                {!!importProblem && (
                  <Text accessibilityRole="alert" style={ui.body}>
                    {importProblem}
                  </Text>
                )}
                {proposedImport && (
                  <Text style={ui.muted}>
                    {proposedImport.orderChanged
                      ? "Destination order will change."
                      : "Destination order is already the same."}
                  </Text>
                )}
                <Button
                  label={
                    importFailed
                      ? "Retry personal deck import"
                      : "Confirm personal deck import"
                  }
                  disabled={
                    busy || phase !== "ready" || previewStale || !proposedImport
                  }
                  onPress={() => void confirmImport()}
                />
              </>
            )}
            <Button
              label="Reload library for deck import"
              disabled={busy || phase === "loading"}
              onPress={() => void reloadImport()}
            />
            <Button
              label="Cancel personal deck import"
              disabled={busy}
              onPress={() => {
                advanceImportEpoch();
                setImporting(false);
                setRaw("");
                setImportPreview(null);
                setError("");
                setNotice(
                  importConfirmed
                    ? "Personal deck import closed. Confirmed changes remain in your library."
                    : importAttempted
                      ? "Personal deck import closed. An earlier save attempt may have changed stored data; reload to check."
                      : "Personal deck import cancelled. Your library was not changed by this import.",
                );
              }}
            />
          </View>
        ))}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ ...ui.body, color: colors.danger }}
        >
          {error}
        </Text>
      )}
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={ui.body}>
          {notice}
        </Text>
      )}
    </View>
  );
}
