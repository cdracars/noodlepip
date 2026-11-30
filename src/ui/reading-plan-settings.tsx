import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

/** Explicit, persisted plan display choice; the independent idea goal survives. */
export function ReadingPlanSettings() {
  const { library, phase, store } = useLibrary();
  const [draft, setDraft] = useState<{
    mode: "ideas" | "minutes";
    minutes: 5 | 10 | 15;
  } | null>(null);
  const mode = draft?.mode ?? library.preferences.planMode;
  const minutes = draft?.minutes ?? library.preferences.readingMinutes;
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
        preferences: {
          ...current.preferences,
          planMode: mode,
          readingMinutes: minutes,
        },
      }));
      setDraft(null);
      setNotice("Reading plan saved.");
    } catch {
      setError(
        "Could not save reading plan. Your choices are still here. The change is not confirmed. Reload stored data before retrying if needed.",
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
        Reading plan
      </Text>
      <Text style={ui.body}>
        Choose an idea goal or an estimated reading budget. Your daily idea goal
        stays independent. Reading never marks an idea learned automatically.
      </Text>
      <View style={ui.row}>
        {(
          [
            ["ideas", "Plan by ideas"],
            ["minutes", "Plan by estimated minutes"],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label}
            {...selectionState(mode === value, disabled)}
            disabled={disabled}
            style={[ui.chip, mode === value && ui.chipActive]}
            onPress={() => {
              setDraft({ mode: value, minutes });
              setNotice("");
            }}
          >
            <Text
              style={[ui.chipText, mode === value && { color: colors.paper }]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === "minutes" && (
        <View style={ui.row}>
          {([5, 10, 15] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`Reading budget: ${value} minutes`}
              {...selectionState(minutes === value, disabled)}
              disabled={disabled}
              style={[ui.chip, minutes === value && ui.chipActive]}
              onPress={() => {
                setDraft({ mode, minutes: value });
                setNotice("");
              }}
            >
              <Text
                style={[
                  ui.chipText,
                  minutes === value && { color: colors.paper },
                ]}
              >
                {value} minutes
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button
        label={error ? "Retry reading plan save" : "Save reading plan"}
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
