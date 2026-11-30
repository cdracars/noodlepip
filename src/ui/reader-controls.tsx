import { useReaderTheme } from "./reader-surface";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  setReaderSize,
  type LearningPreferences,
} from "../domain/learning-history";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { selectionState } from "./selection-state";

export type ReaderSize = LearningPreferences["readerSize"];

const sizes: readonly { value: ReaderSize; label: string; scale: number }[] = [
  { value: "standard", label: "Standard", scale: 1 },
  { value: "large", label: "Large", scale: 1.25 },
  { value: "largest", label: "Largest", scale: 1.6 },
];
function sizeOption(size: ReaderSize) {
  return sizes.find((item) => item.value === size) ?? sizes[0];
}

/** Scales one reading style. Device text scaling still applies on top. */
export function readerTextStyle(
  size: ReaderSize,
  base: { fontSize: number; lineHeight: number } = {
    fontSize: 20,
    lineHeight: 32,
  },
) {
  const { scale } = sizeOption(size);
  return {
    fontSize: Math.round(base.fontSize * scale),
    lineHeight: Math.round(base.lineHeight * scale),
  };
}

/**
 * The saved size is the only one applied to reading text. A choice that could
 * not be written stays here, in the route, so it can be retried even if the
 * controls leave the screen while the library reloads.
 */
export function useReaderSize() {
  const { library, phase, store } = useLibrary();
  const [intended, setIntended] = useState<ReaderSize | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("");
  const attempt = useRef(0);
  const size = library.preferences.readerSize;

  async function save(next: ReaderSize) {
    const own = ++attempt.current;
    setIntended(next);
    setFailed(false);
    setStatus("");
    setBusy(true);
    try {
      if (store.getSnapshot().phase !== "ready") await store.load();
      await store.update((state) => setReaderSize(state, next));
      if (attempt.current === own) {
        setIntended(null);
        setStatus(`${sizeOption(next).label} text size saved.`);
      }
    } catch {
      // Only the newest choice may report; an older write has been superseded.
      if (attempt.current === own) setFailed(true);
    }
    if (attempt.current === own) setBusy(false);
  }
  function choose(next: ReaderSize) {
    if (!busy && next === size) {
      // Choosing what is already saved only drops an unsaved alternative.
      setIntended(null);
      setFailed(false);
      setStatus("");
      return;
    }
    void save(next);
  }
  return {
    size,
    unsaved: failed && intended !== size ? intended : null,
    busy,
    status,
    available: phase !== "loading",
    choose,
    retry: () => {
      if (intended) void save(intended);
    },
  };
}

export function ReaderControls({
  reader,
}: {
  reader: ReturnType<typeof useReaderSize>;
}) {
  const { colors, ui, styles } = useReaderTheme(baseStyles);
  const { size, unsaved, busy, status, available, choose, retry } = reader;
  const problem = unsaved
    ? `Could not save ${sizeOption(unsaved).label} text size. Reading stays at ${sizeOption(size).label} until it is saved.`
    : "";
  const announcement = problem || status;
  useEffect(() => {
    if (announcement && Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);
  return (
    <View style={styles.controls}>
      <Text style={ui.muted}>Text size</Text>
      <View style={ui.row}>
        {sizes.map((item) => {
          const selected = item.value === size;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityLabel={`${item.label} text size`}
              {...selectionState(selected, !available)}
              disabled={!available}
              onPress={() => choose(item.value)}
              style={[ui.chip, selected && ui.chipActive]}
            >
              <Text style={[ui.chipText, selected && { color: colors.paper }]}>
                {selected ? "✓ " : ""}
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View accessibilityLiveRegion="polite">
        {busy ? (
          <Text style={ui.muted}>Saving text size…</Text>
        ) : (
          !!status && !unsaved && <Text style={ui.muted}>{status}</Text>
        )}
      </View>
      {unsaved && (
        <View style={ui.error}>
          <Text accessibilityRole="alert" style={ui.body}>
            {problem}
          </Text>
          <Button
            label={`Retry saving ${sizeOption(unsaved).label} text size`}
            onPress={retry}
          />
        </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({ controls: { gap: 8 } });
