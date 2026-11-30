import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { ReaderSurfaceChoice } from "../domain/reader-surface";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

export function ReaderSurfaceSettings() {
  const { library, phase, store } = useLibrary();
  const [draft, setDraft] = useState<ReaderSurfaceChoice | null>(null);
  const selected = draft ?? library.preferences.readerSurface;
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function save() {
    if (writing.current || phase !== "ready") return;
    writing.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await store.update((current) => ({
        ...current,
        preferences: { ...current.preferences, readerSurface: selected },
      }));
      setDraft(null);
      setNotice("Reader surface saved.");
    } catch {
      setError(
        "Could not save reader surface. Your choice is still here. The change is not confirmed. Reload stored data before retrying if needed.",
      );
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  const disabled = busy || phase !== "ready";
  return (
    <View style={ui.card}>
      <Text accessibilityRole="header" style={ui.heading}>
        Reader surface
      </Text>
      <Text style={ui.body}>
        Choose the surface for reader text and its controls. Your feed and
        device appearance stay independent.
      </Text>
      <Text style={ui.muted}>
        Saved surface: {library.preferences.readerSurface}
      </Text>
      <View style={ui.row}>
        {(["paper", "white", "dark"] as const).map((value) => {
          const label = value[0].toUpperCase() + value.slice(1);
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`Reader surface: ${label}`}
              {...selectionState(selected === value, disabled)}
              disabled={disabled}
              style={[ui.chip, selected === value && ui.chipActive]}
              onPress={() => {
                setDraft(value);
                setNotice("");
              }}
            >
              <Text
                style={[
                  ui.chipText,
                  selected === value && { color: colors.paper },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        label="Save reader surface"
        disabled={disabled}
        onPress={() => void save()}
      />
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          {notice}
        </Text>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={ui.body}>
          {error}
        </Text>
      )}
    </View>
  );
}
