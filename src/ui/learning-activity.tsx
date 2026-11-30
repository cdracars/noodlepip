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
  assessTextContrast,
  contrastCriteria,
  type ContrastTextSize,
  findActivity,
  redshiftWavelength,
  selectionOutcome,
  type LearningActivityDefinition,
} from "../domain/activities";
import { seasonsModel, seasonsReferences } from "../domain/seasons-model";
import { tideLessonCheck } from "../domain/tide-lesson";
import { tideModel, type TidePhase } from "../domain/tide-model";
import { checkForIdea } from "../domain/checks";
import { Button } from "./components";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";
import { TideDiagram } from "./tide-diagram";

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

function activityInput(activity: LearningActivityDefinition, id: string) {
  const input = activity.inputs.find((item) => item.id === id);
  if (!input) throw new Error(`Missing activity input: ${activity.id}:${id}.`);
  return input;
}

function SelectionLab({ activity }: { activity: LearningActivityDefinition }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const starting = activityInput(activity, "initialDarkPercent");
  const darkInput = activityInput(activity, "darkSurvival");
  const lightInput = activityInput(activity, "lightSurvival");
  const [start, setStart] = useState(Number(starting.initialValue));
  const [dark, setDark] = useState(Number(darkInput.initialValue));
  const [light, setLight] = useState(Number(lightInput.initialValue));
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
            label={starting.label}
            options={starting.options}
            value={String(start)}
            onChange={(value) => setStart(Number(value))}
          />
          <Choices
            label={darkInput.label}
            options={darkInput.options}
            value={String(dark)}
            onChange={(value) => setDark(Number(value))}
          />
          <Choices
            label={lightInput.label}
            options={lightInput.options}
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
          <Text style={ui.muted}>{activity.modelLimit}</Text>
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

function RedshiftLab({ activity }: { activity: LearningActivityDefinition }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const wavelengthInput = activityInput(activity, "emittedMicrometers");
  const redshiftInput = activityInput(activity, "redshift");
  const [emitted, setEmitted] = useState(Number(wavelengthInput.initialValue));
  const [redshift, setRedshift] = useState(Number(redshiftInput.initialValue));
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
            label={wavelengthInput.label}
            options={wavelengthInput.options}
            value={String(emitted)}
            onChange={(value) => setEmitted(Number(value))}
          />
          <Choices
            label={redshiftInput.label}
            options={redshiftInput.options}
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
          <Text style={ui.muted}>{activity.modelLimit}</Text>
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

function ContrastLab({ activity }: { activity: LearningActivityDefinition }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const foregroundInput = activityInput(activity, "foreground");
  const backgroundInput = activityInput(activity, "background");
  const [foreground, setForeground] = useState(foregroundInput.initialValue);
  const [background, setBackground] = useState(backgroundInput.initialValue);
  const sizeInput = activityInput(activity, "textSize");
  const [textSize, setTextSize] = useState<ContrastTextSize>(
    sizeInput.initialValue === "large" ? "large" : "normal",
  );
  const { ratio, passes } = assessTextContrast(
    foreground,
    background,
    textSize,
  );
  const thresholdLabel =
    textSize === "large" ? "3:1 large-text" : "4.5:1 normal-text";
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
            label={foregroundInput.label}
            options={foregroundInput.options}
            value={foreground}
            onChange={setForeground}
          />
          <Choices
            label={backgroundInput.label}
            options={backgroundInput.options}
            value={background}
            onChange={setBackground}
          />
          <Choices
            label={sizeInput.label}
            options={sizeInput.options}
            value={textSize}
            onChange={(value) => {
              if (value === "normal" || value === "large") setTextSize(value);
            }}
          />
          <View style={[styles.sample, { backgroundColor: background }]}>
            <Text
              style={{
                color: foreground,
                fontSize: textSize === "large" ? 24 : 18,
                lineHeight: textSize === "large" ? 34 : 28,
                fontWeight: "400",
              }}
            >
              Learning should be legible.
            </Text>
          </View>
          <Result>
            <Text accessibilityRole="header" style={ui.heading}>
              Contrast ratio: {ratio.toFixed(2)}:1
            </Text>
            <Text style={styles.resultLabel}>
              {passes ? "Meets" : "Below"} the {thresholdLabel} threshold
            </Text>
            <Text style={ui.body}>
              Foreground {foreground} · Background {background}. The pass/fail
              comparison uses the unrounded ratio.
            </Text>
          </Result>
          <Text style={ui.muted}>
            {contrastCriteria.largeDefinition} The large specimen uses regular
            weight at size 24.
          </Text>
          <Text style={ui.muted}>
            WCAG 2.2 Contrast (Minimum), checked {contrastCriteria.checkedAt}.
            The source link below explains the size definition and exceptions.
          </Text>
          <Text style={ui.muted}>{activity.modelLimit}</Text>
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

function SeasonsLab({ activity }: { activity: LearningActivityDefinition }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const tiltInput = activityInput(activity, "tiltDegrees");
  const latitudeInput = activityInput(activity, "latitudeDegrees");
  const dayInput = activityInput(activity, "dayOfYear");
  const distanceInput = activityInput(activity, "distanceAu");
  const [tilt, setTilt] = useState(Number(tiltInput.initialValue));
  const [latitude, setLatitude] = useState(Number(latitudeInput.initialValue));
  const [day, setDay] = useState(Number(dayInput.initialValue));
  const [distance, setDistance] = useState(Number(distanceInput.initialValue));
  const result = seasonsModel({
    tiltDegrees: tilt,
    latitudeDegrees: latitude,
    dayOfYear: day,
    distanceAu: distance,
  });
  const check = checkForIdea(activity.ideaId);
  return (
    <>
      <Prediction
        prompt="At 45 degrees north in the June-solstice model phase, what happens to the noon Sun if you remove Earth's 23.44-degree tilt?"
        choices={[
          { value: "lower", label: "Lower noon Sun" },
          { value: "same", label: "Unchanged noon Sun" },
          { value: "higher", label: "Higher noon Sun" },
        ]}
        selected={prediction}
        onChoose={setPrediction}
      />
      {prediction !== null && (
        <>
          <Choices
            label={tiltInput.label}
            options={tiltInput.options}
            value={String(tilt)}
            onChange={(value) => setTilt(Number(value))}
          />
          <Choices
            label={latitudeInput.label}
            options={latitudeInput.options}
            value={String(latitude)}
            onChange={(value) => setLatitude(Number(value))}
          />
          <Choices
            label={dayInput.label}
            options={dayInput.options}
            value={String(day)}
            onChange={(value) => setDay(Number(value))}
          />
          <Choices
            label={distanceInput.label}
            options={distanceInput.options}
            value={String(distance)}
            onChange={(value) => setDistance(Number(value))}
          />
          <Result>
            <Text
              accessibilityRole="header"
              testID="seasons-altitude"
              style={ui.heading}
            >
              Solar-noon altitude: {result.noonAltitudeDegrees.toFixed(2)}{" "}
              degrees
            </Text>
            <Text testID="seasons-daylight" style={styles.resultLabel}>
              Geometric daylight:{" "}
              {result.dayLengthHours === null
                ? "not assigned at the horizon boundary"
                : `${result.dayLengthHours.toFixed(2)} hours`}
            </Text>
            <Text style={ui.body}>
              Solar declination: {result.declinationDegrees.toFixed(2)} degrees.
              Model day {day} of 365; these are ideal orbit phases, not exact
              calendar dates.
            </Text>
            {result.daylight === "horizon" && (
              <Text style={ui.body}>
                At this exact pole/equinox boundary, the point Sun stays on the
                horizon all day. This model does not assign daylight hours.
              </Text>
            )}
            {result.daylight === "polar-day" && (
              <Text style={ui.body}>
                In this model the point Sun is above the horizon throughout the
                rotation, apart from any instant at the polar-circle boundary.
              </Text>
            )}
            {result.daylight === "polar-night" && (
              <Text style={ui.body}>
                In this model the point Sun never rises above the horizon during
                this rotation.
              </Text>
            )}
            <Text style={ui.body}>
              Changing the demonstration distance leaves the angular geometry
              unchanged. Real distance can affect received energy; this model
              does not calculate that effect or a temperature.
            </Text>
          </Result>
          <Text style={ui.muted}>{activity.modelLimit}</Text>
          <Text style={ui.muted}>
            Geometry references consulted {seasonsReferences.checkedAt}:
          </Text>
          <Link
            href={seasonsReferences.projection}
            target="_blank"
            rel="noopener noreferrer"
            style={[ui.body, styles.source]}
          >
            USNO coordinate projection (needs internet)
          </Link>
          <Link
            href={seasonsReferences.hourAngle}
            target="_blank"
            rel="noopener noreferrer"
            style={[ui.body, styles.source]}
          >
            NOAA solar-position equations (needs internet)
          </Link>
          {check && (
            <>
              <Check
                question={check.prompt}
                correct={check.correctOptionId}
                options={check.options.map((option) => ({
                  value: option.id,
                  label: option.label,
                }))}
                explanation={check.explanation}
              />
              <Text style={ui.muted}>{check.sourceLabel}</Text>
              {isHttps(check.sourceUrl) && (
                <Link
                  href={check.sourceUrl}
                  accessibilityLabel="Read the check source (needs internet)"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={[ui.body, styles.source]}
                >
                  Read the check source (needs internet)
                </Link>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

function TidesLab({ activity }: { activity: LearningActivityDefinition }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const phaseInput = activityInput(activity, "phase");
  const distanceInput = activityInput(activity, "lunarDistanceRatio");
  const [phase, setPhase] = useState<TidePhase>(
    phaseInput.initialValue === "first-quarter" ||
      phaseInput.initialValue === "full" ||
      phaseInput.initialValue === "third-quarter"
      ? phaseInput.initialValue
      : "new",
  );
  const [distance, setDistance] = useState<number>(
    Number(distanceInput.initialValue),
  );

  const result = tideModel({
    phase,
    lunarDistanceRatio: distance,
  });

  return (
    <>
      <Prediction
        prompt="When Sun, Moon, and Earth align at new or full moon, is the tide-generating index wider or narrower than at a quarter alignment at the same distance?"
        choices={[
          { value: "wider", label: "Wider aligned index" },
          { value: "narrower", label: "Narrower aligned index" },
          { value: "same", label: "Unchanged index" },
        ]}
        selected={prediction}
        onChoose={setPrediction}
      />
      {prediction !== null && (
        <>
          {prediction !== "skip" && (
            <Text style={ui.muted}>
              {prediction === "wider"
                ? "Your prediction matches this comparison: the aligned index is larger at the same distance."
                : "At the same distance, the aligned index is larger. Compare the aligned and quarter settings to revisit your prediction."}
            </Text>
          )}
          <Choices
            label={phaseInput.label}
            options={phaseInput.options}
            value={phase}
            onChange={(val) => {
              if (
                val === "new" ||
                val === "first-quarter" ||
                val === "full" ||
                val === "third-quarter"
              ) {
                setPhase(val);
              }
            }}
          />
          <Choices
            label={distanceInput.label}
            options={distanceInput.options}
            value={String(distance)}
            onChange={(val) => setDistance(Number(val))}
          />
          <TideDiagram phase={phase} />
          <Result>
            <Text
              accessibilityRole="header"
              testID="tide-index"
              style={ui.heading}
            >
              Tide-generating index: {result.rangeIndex.toPrecision(2)}
            </Text>
            <Text style={styles.resultLabel}>
              {result.alignment === "spring"
                ? "Spring alignment: larger modeled index"
                : "Neap alignment: smaller modeled index"}
            </Text>
          </Result>
          <Text style={ui.body}>
            At new and full moon alignments, solar and lunar tidal contributions
            reinforce along {"Earth's"} equatorial plane. At first and third
            quarter alignments, they stand at right angles and partly oppose.
          </Text>
          <Text style={ui.body}>
            The Sun&apos;s overall gravitational pull on Earth is more than 177
            times the Moon&apos;s, yet its tide-generating contribution is about
            half. Using NOAA&apos;s rounded inputs, 27 million divided by 390
            cubed (about 59 million) gives about 0.46.
          </Text>
          <Text style={ui.body}>
            A closer Moon has a stronger tidal contribution because the effect
            changes with the inverse cube of distance. In these three distance
            settings the Moon&apos;s contribution stays larger than the
            Sun&apos;s, so moving it closer increases both the aligned sum and
            the quarter difference.
          </Text>
          <Text style={ui.body}>
            These idealized values are not coastal tide heights or
            spring-to-neap height ratios. This comparison holds the Sun&apos;s
            distance fixed and calculates no local forecast or timing.
          </Text>
          <Text style={ui.muted}>{activity.modelLimit}</Text>
          <Link
            href="/story?id=story-release-a-tides"
            style={[ui.body, styles.source]}
          >
            Read the tides story
          </Link>
          <Check
            question={tideLessonCheck.prompt}
            correct={tideLessonCheck.correctOptionId}
            options={tideLessonCheck.options.map((option) => ({
              value: option.id,
              label: option.label,
            }))}
            explanation={tideLessonCheck.explanation}
          />
          <Text style={ui.muted}>{tideLessonCheck.sourceLabel}</Text>
        </>
      )}
    </>
  );
}

function isHttps(url: string): url is ExternalPathString {
  return url.startsWith("https://");
}

const modelRenderers = {
  selection: SelectionLab,
  redshift: RedshiftLab,
  contrast: ContrastLab,
  seasons: SeasonsLab,
  tides: TidesLab,
};

function ActivitySession({
  activity,
  compact,
  onReset,
  resetVersion,
}: {
  activity: LearningActivityDefinition;
  compact: boolean;
  onReset: () => void;
  resetVersion: number;
}) {
  const Model = modelRenderers[activity.model];
  return (
    <View style={[ui.card, styles.shell, compact && { padding: 16 }]}>
      <Text style={ui.eyebrow}>Try · interactive lesson</Text>
      <Text accessibilityRole="header" style={ui.heading}>
        {activity.title}
      </Text>
      <Text style={ui.body}>{activity.summary}</Text>
      <Model key={resetVersion} activity={activity} />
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
      key={activity.id}
      activity={activity}
      compact={compact}
      resetVersion={reset}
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
