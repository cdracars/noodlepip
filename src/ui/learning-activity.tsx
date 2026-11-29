import { Link, type ExternalPathString } from "expo-router";
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  contrastRatio,
  findActivity,
  redshiftWavelength,
  selectionOutcome,
  type LearningActivityDefinition,
} from "../domain/activities";
import { Button } from "./components";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

type Option = { value: string; label: string };

function Choices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly Option[];
  value: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.section}>
      <Text style={ui.body}>{label}</Text>
      <View style={ui.row}>
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${option.label}`}
            {...selectionState(value === option.value)}
            onPress={() => onChange(option.value)}
            style={[
              ui.chip,
              styles.choice,
              value === option.value && ui.chipActive,
            ]}
          >
            <Text
              style={[
                ui.chipText,
                value === option.value && { color: colors.paper },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Prediction({
  prompt,
  choices,
  selected,
  onChoose,
}: {
  prompt: string;
  choices: readonly Option[];
  selected: string | null;
  onChoose: (value: string) => void;
}) {
  const result = useRef<ComponentRef<typeof Text>>(null);
  const message =
    selected === "skip"
      ? "Prediction skipped. Explore the model."
      : `Starting prediction: ${choices.find((choice) => choice.value === selected)?.label}. Now compare it with the model.`;
  useEffect(() => {
    if (selected === null) return;
    if (Platform.OS === "web") result.current?.focus();
    else AccessibilityInfo.announceForAccessibility(message);
  }, [selected, message]);
  if (selected !== null)
    return (
      <Text
        ref={result}
        {...(Platform.OS === "web" ? { tabIndex: -1 } : {})}
        accessibilityLiveRegion="polite"
        style={ui.muted}
      >
        {message}
      </Text>
    );
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={ui.heading}>
        Predict first
      </Text>
      <Text style={ui.body}>{prompt}</Text>
      <Choices
        label="Your prediction"
        options={choices}
        value={null}
        onChange={onChoose}
      />
      <Button
        label="Skip prediction and explore"
        onPress={() => onChoose("skip")}
      />
    </View>
  );
}

function Check({
  question,
  options,
  correct,
  explanation,
}: {
  question: string;
  options: readonly Option[];
  correct: string;
  explanation: string;
}) {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <View style={styles.check}>
      <Text accessibilityRole="header" style={ui.heading}>
        Apply what changed
      </Text>
      <Text style={ui.muted}>
        An optional open-book check. You can inspect the model while answering.
      </Text>
      <Text style={ui.body}>{question}</Text>
      <Choices
        label="Check answer"
        options={options}
        value={answer}
        onChange={setAnswer}
      />
      {answer !== null && (
        <View accessibilityLiveRegion="polite" style={styles.section}>
          <Text style={styles.resultLabel}>
            {answer === correct
              ? "That follows from this model."
              : "Compare this explanation with your answer."}
          </Text>
          <Text style={ui.body}>{explanation}</Text>
        </View>
      )}
    </View>
  );
}

function Result({ children }: { children: ReactNode }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.result}>
      {children}
    </View>
  );
}

const percentages = [20, 50, 80].map((value) => ({
  value: String(value),
  label: `${value}%`,
}));

function SelectionLab() {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [start, setStart] = useState(50);
  const [dark, setDark] = useState(80);
  const [light, setLight] = useState(20);
  const result = selectionOutcome({
    initialDarkPercent: start,
    darkSurvival: dark,
    lightSurvival: light,
  });
  return (
    <>
      <Prediction
        prompt="Start with 50 dark and 50 light organisms. If 80% of dark organisms and 20% of light organisms survive, which trait has the larger share among survivors?"
        choices={[
          { value: "dark", label: "Dark trait" },
          { value: "light", label: "Light trait" },
          { value: "equal", label: "Equal shares" },
        ]}
        selected={prediction}
        onChoose={setPrediction}
      />
      {prediction !== null && (
        <>
          <Choices
            label="Starting dark share"
            options={percentages}
            value={String(start)}
            onChange={(value) => setStart(Number(value))}
          />
          <Choices
            label="Dark survival"
            options={percentages}
            value={String(dark)}
            onChange={(value) => setDark(Number(value))}
          />
          <Choices
            label="Light survival"
            options={percentages}
            value={String(light)}
            onChange={(value) => setLight(Number(value))}
          />
          <Result>
            <Text accessibilityRole="header" style={ui.heading}>
              One survival round
            </Text>
            <Text style={ui.body}>
              Dark survivors: {result.darkSurvivors.toFixed(0)} · Light
              survivors: {result.lightSurvivors.toFixed(0)}
            </Text>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.section}
            >
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${result.darkSurvivors}%`,
                      backgroundColor: "#244B38",
                    },
                  ]}
                />
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${result.lightSurvivors}%`,
                      backgroundColor: "#A2B586",
                    },
                  ]}
                />
              </View>
            </View>
            <Text style={styles.resultLabel}>
              Dark share among survivors:{" "}
              {result.darkShare === null
                ? "undefined"
                : `${(result.darkShare * 100).toFixed(0)}%`}
            </Text>
            <Text style={ui.body}>
              The starting proportions and the survival rates both matter. The
              individuals did not decide to change trait; this round changes who
              remains.
            </Text>
          </Result>
          <Text style={ui.muted}>
            This is an illustrative 100-organism expectation model, not a
            population forecast. It leaves out reproduction, inheritance,
            mutation, chance and changing environments. Survival alone is not a
            complete model of evolution.
          </Text>
          <Check
            question="Which statement is supported by this lab?"
            correct="proportions"
            options={[
              {
                value: "proportions",
                label: "Survivors can have different trait proportions",
              },
              { value: "choice", label: "Individuals choose the better trait" },
              { value: "always", label: "Dark traits always win in nature" },
            ]}
            explanation="Different survival rates can change the mix of traits among survivors. The model does not show individuals changing their traits, and it cannot tell us which trait is best in every real environment."
          />
        </>
      )}
    </>
  );
}

function Wave({ wavelength }: { wavelength: number }) {
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.wave}
    >
      {Array.from({ length: 60 }, (_, index) => (
        <View
          key={index}
          style={[
            styles.waveDot,
            {
              left: `${(index / 60) * 98}%`,
              top: 22 + Math.sin(index / (wavelength * 3)) * 18,
            },
          ]}
        />
      ))}
    </View>
  );
}

function RedshiftLab() {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [emitted, setEmitted] = useState(0.5);
  const [redshift, setRedshift] = useState(1);
  const observed = redshiftWavelength(emitted, redshift);
  return (
    <>
      <Prediction
        prompt="At redshift z = 1, will a 0.50 micrometer wavelength arrive shorter, unchanged or longer?"
        choices={[
          { value: "shorter", label: "Shorter" },
          { value: "same", label: "Unchanged" },
          { value: "longer", label: "Longer" },
        ]}
        selected={prediction}
        onChoose={setPrediction}
      />
      {prediction !== null && (
        <>
          <Choices
            label="Emitted wavelength"
            options={[0.4, 0.5, 0.65].map((value) => ({
              value: String(value),
              label: `${value.toFixed(2)} µm`,
            }))}
            value={String(emitted)}
            onChange={(value) => setEmitted(Number(value))}
          />
          <Choices
            label="Redshift"
            options={[0, 1, 3, 7].map((value) => ({
              value: String(value),
              label: `z = ${value}`,
            }))}
            value={String(redshift)}
            onChange={(value) => setRedshift(Number(value))}
          />
          <Result>
            <Text accessibilityRole="header" style={ui.heading}>
              The wavelength stretches
            </Text>
            <Text style={ui.body}>Emitted: {emitted.toFixed(2)} µm</Text>
            <Wave wavelength={emitted} />
            <Text style={styles.resultLabel}>
              Observed wavelength: {observed.toFixed(2)} µm
            </Text>
            <Wave wavelength={observed} />
            <Text style={ui.body}>
              Observed wavelength = emitted wavelength × (1 + z). Here:{" "}
              {emitted.toFixed(2)} × {1 + redshift} = {observed.toFixed(2)} µm.
            </Text>
          </Result>
          <Text style={ui.muted}>
            The waves are schematic, not a telescope image. This isolates
            wavelength stretching; it does not calculate distance, age,
            brightness or what a galaxy would look like. A longer wavelength can
            move originally visible light into infrared wavelengths.
          </Text>
          <Check
            question="For an emitted wavelength of 0.50 µm and z = 3, what wavelength is observed?"
            correct="two"
            options={[
              { value: "half", label: "0.50 µm" },
              { value: "one", label: "1.00 µm" },
              { value: "two", label: "2.00 µm" },
            ]}
            explanation="Multiply 0.50 by (1 + 3), which is 4. The result is 2.00 micrometers. Redshift z = 3 means a fourfold wavelength factor, not a threefold factor."
          />
        </>
      )}
    </>
  );
}

const inkColors = [
  { value: "#777777", label: "Gray" },
  { value: "#000000", label: "Black" },
  { value: "#FFFFFF", label: "White" },
];
const paperColors = [
  { value: "#FFFFFF", label: "White" },
  { value: "#173F35", label: "Deep green" },
  { value: "#E7AB65", label: "Gold" },
];

function ContrastLab() {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [foreground, setForeground] = useState("#777777");
  const [background, setBackground] = useState("#FFFFFF");
  const ratio = contrastRatio(foreground, background);
  const meetsNormalText = ratio >= 4.5;
  return (
    <>
      <Prediction
        prompt="The starting pair is gray #777777 on white. Will it reach the 4.5:1 contrast threshold for normal text?"
        choices={[
          { value: "yes", label: "Meets 4.5:1" },
          { value: "no", label: "Below 4.5:1" },
        ]}
        selected={prediction}
        onChoose={setPrediction}
      />
      {prediction !== null && (
        <>
          <Choices
            label="Text color"
            options={inkColors}
            value={foreground}
            onChange={setForeground}
          />
          <Choices
            label="Background color"
            options={paperColors}
            value={background}
            onChange={setBackground}
          />
          <View style={[styles.sample, { backgroundColor: background }]}>
            <Text style={{ color: foreground, fontSize: 18, lineHeight: 28 }}>
              Learning should be legible.
            </Text>
          </View>
          <Result>
            <Text accessibilityRole="header" style={ui.heading}>
              Contrast ratio: {ratio.toFixed(2)}:1
            </Text>
            <Text style={styles.resultLabel}>
              {meetsNormalText
                ? "Meets the 4.5:1 normal-text threshold"
                : "Below the 4.5:1 normal-text threshold"}
            </Text>
            <Text style={ui.body}>
              Foreground {foreground} · Background {background}. The pass/fail
              comparison uses the unrounded ratio.
            </Text>
          </Result>
          <Text style={ui.muted}>
            Only the demonstration sample may deliberately have poor contrast.
            This checks one color-pair condition for normal text, not whole-page
            accessibility or every exception in WCAG. Font size, weight, images,
            focus, meaning and interaction still matter.
          </Text>
          <Check
            question="Does 4.48:1 meet a threshold of at least 4.5:1?"
            correct="no"
            options={[
              { value: "yes", label: "Yes, round it up" },
              { value: "no", label: "No, use the unrounded ratio" },
            ]}
            explanation="A value below 4.5 does not pass the 4.5 threshold. W3C explicitly says not to round a computed value up to claim it meets the requirement."
          />
        </>
      )}
    </>
  );
}

function isHttps(url: string): url is ExternalPathString {
  return url.startsWith("https://");
}

function ActivitySession({
  activity,
  compact,
  onReset,
}: {
  activity: LearningActivityDefinition;
  compact: boolean;
  onReset: () => void;
}) {
  return (
    <View style={[ui.card, styles.shell, compact && { padding: 16 }]}>
      <Text style={ui.eyebrow}>Try · interactive lesson</Text>
      <Text accessibilityRole="header" style={ui.heading}>
        {activity.title}
      </Text>
      <Text style={ui.body}>{activity.summary}</Text>
      {activity.id === "selection-lab" ? (
        <SelectionLab />
      ) : activity.id === "redshift-lab" ? (
        <RedshiftLab />
      ) : (
        <ContrastLab />
      )}
      <Button label="Reset activity" onPress={onReset} />
      <Text style={ui.muted}>
        This practice stays on this screen. It does not mark an idea learned,
        save answers or change recall dates. Leaving or resetting discards your
        selections.
      </Text>
      <Text style={ui.muted}>{activity.sourceLabel}</Text>
      {isHttps(activity.sourceUrl) && (
        <Link
          href={activity.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={[ui.body, styles.source]}
        >
          Read the source · needs internet ↗
        </Link>
      )}
    </View>
  );
}

export function LearningActivity({
  activityId,
  compact = false,
}: {
  activityId: string;
  compact?: boolean;
}) {
  const activity = findActivity(activityId);
  const [reset, setReset] = useState(0);
  if (!activity)
    return (
      <View style={ui.card}>
        <Text style={ui.body}>This activity is not available.</Text>
      </View>
    );
  return (
    <ActivitySession
      key={`${activity.id}:${reset}`}
      activity={activity}
      compact={compact}
      onReset={() => setReset((value) => value + 1)}
    />
  );
}

const styles = StyleSheet.create({
  choice: { maxWidth: "100%" },
  shell: { gap: 18, padding: 18 },
  section: { gap: 10 },
  result: {
    padding: 16,
    borderRadius: 16,
    gap: 12,
    backgroundColor: colors.soft,
  },
  resultLabel: {
    color: colors.ink,
    fontSize: 17,
    lineHeight: 26,
    fontWeight: "700",
  },
  check: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 12,
  },
  source: {
    minHeight: 44,
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
  barTrack: {
    width: "100%",
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.card,
    overflow: "hidden",
  },
  bar: { height: 14, borderRadius: 7 },
  wave: { height: 48, width: "100%", overflow: "hidden" },
  waveDot: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.ink,
  },
  sample: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
