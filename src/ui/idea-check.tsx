import { useReaderTheme } from "./reader-surface";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { evaluateCheck, type ComprehensionCheck } from "../domain/checks";
import { Button } from "./components";
import { selectionState } from "./selection-state";
import { colors } from "./theme";
import { Link, type ExternalPathString } from "expo-router";
import { shareableSourceUrl } from "../domain/idea-sharing";

export interface IdeaCheckProps {
  check: ComprehensionCheck;
  dark?: boolean;
  onAnswered?: (correct: boolean) => void;
  onSelectionChange?: (optionId: string) => void;
  allowRetry?: boolean;
}

/** A local optional check. Answering never changes learning or review state. */
export function IdeaCheck(props: IdeaCheckProps) {
  return <Question key={props.check.id} {...props} />;
}

function Question({
  check,
  dark = false,
  onAnswered,
  onSelectionChange,
  allowRetry = true,
}: IdeaCheckProps) {
  const { ui, styles } = useReaderTheme(baseStyles);
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof evaluateCheck> | null>(
    null,
  );
  const submitted = useRef(false);
  const feedback = useRef<ComponentRef<typeof Text>>(null);
  const prompt = useRef<ComponentRef<typeof Text>>(null);
  const firstChoice = useRef<ComponentRef<typeof Pressable>>(null);
  const textStyle = dark ? styles.light : undefined;
  const selectedRationale =
    result && !result.correct && selected
      ? check.distractorRationales?.[selected]
      : undefined;
  const status = result
    ? `${result.correct ? "Correct." : "Not quite."} ${result.explanation}${selectedRationale ? ` ${selectedRationale}` : ""}`
    : "";
  useEffect(() => {
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(
        `Optional check. ${check.prompt}`,
      );
    if (Platform.OS === "web") prompt.current?.focus();
  }, [check.prompt]);
  useEffect(() => {
    if (!status) return;
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(status);
    if (Platform.OS === "web") feedback.current?.focus();
  }, [status]);

  function submit() {
    if (!selected || submitted.current) return;
    submitted.current = true;
    const evaluated = evaluateCheck(check, selected);
    setResult(evaluated);
    onAnswered?.(evaluated.correct);
  }

  return (
    <View style={[styles.panel, dark && styles.dark]}>
      <Text style={[ui.eyebrow, textStyle]}>Optional comprehension check</Text>
      <Text
        ref={prompt}
        {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
        accessibilityRole="header"
        style={[ui.heading, textStyle]}
      >
        {check.prompt}
      </Text>
      {check.options.map((option, index) => (
        <Pressable
          ref={index === 0 ? firstChoice : undefined}
          key={option.id}
          accessibilityRole="button"
          accessibilityLabel={option.label}
          {...selectionState(selected === option.id, result !== null)}
          disabled={result !== null}
          onPress={() => {
            setSelected(option.id);
            onSelectionChange?.(option.id);
          }}
          style={[
            styles.choice,
            dark && styles.darkChoice,
            selected === option.id && styles.selected,
          ]}
        >
          <Text
            style={[
              ui.body,
              dark && styles.light,
              selected === option.id && styles.selectedText,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
      {!result && (
        <Button
          label="Submit choice"
          disabled={selected === null}
          onPress={submit}
        />
      )}
      <View accessibilityLiveRegion="polite">
        {result && (
          <View style={styles.feedback}>
            <Text
              ref={feedback}
              {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
              accessibilityRole="header"
              style={[ui.heading, textStyle]}
            >
              {result.correct ? "Correct." : "Not quite."}
            </Text>
            {selectedRationale && (
              <View style={{ gap: 8 }}>
                <Text style={[ui.eyebrow, textStyle]}>
                  Why this choice misses
                </Text>
                <Text style={[ui.body, textStyle]}>{selectedRationale}</Text>
              </View>
            )}
            <Text style={[ui.body, textStyle]}>{result.explanation}</Text>
            <Text style={[ui.eyebrow, textStyle]}>Key takeaway</Text>
            <Text style={[ui.body, textStyle]}>{check.takeaway}</Text>
            <Text style={[ui.muted, textStyle]}>
              Based on {check.sourceLabel}.
            </Text>
            {shareableSourceUrl(check.sourceUrl) && (
              <Link
                href={check.sourceUrl as ExternalPathString}
                target="_blank"
                rel="noopener noreferrer"
                style={[
                  ui.body,
                  textStyle,
                  {
                    minHeight: 44,
                    paddingVertical: 10,
                    textDecorationLine: "underline",
                  },
                ]}
              >
                Read check source (external website, needs internet)
              </Link>
            )}
          </View>
        )}
      </View>
      {result && allowRetry && (
        <Button
          label="Try check again"
          onPress={() => {
            submitted.current = false;
            setSelected(null);
            setResult(null);
            if (Platform.OS === "web")
              requestAnimationFrame(() => firstChoice.current?.focus());
          }}
        />
      )}
      <Text style={[ui.muted, textStyle]}>
        Checks do not mark ideas learned or change review dates.
      </Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 18,
  },
  dark: { backgroundColor: "#1C303A", borderColor: "#58717C" },
  light: { color: "#F4F4EC" },
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    minHeight: 48,
    justifyContent: "center",
  },
  darkChoice: { borderColor: "#69818B" },
  selected: { backgroundColor: colors.soft, borderColor: colors.ink },
  selectedText: { color: colors.ink, fontWeight: "600" },
  feedback: { gap: 12 },
});
