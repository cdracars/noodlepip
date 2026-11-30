import { StyleSheet, Text, View } from "react-native";
import { tidePhaseChoices } from "../domain/tide-lesson";
import type { TidePhase } from "../domain/tide-model";
import { colors, ui } from "./theme";

/**
 * Schematic Sun-Earth-Moon orbital position diagram.
 *
 * Requirements:
 * - Earth at center, Sun fixed to the right, Moon positioned by canonical phase angle.
 * - Shows positions only, not tidal bulges or ocean water heights.
 * - Decorative container with aria-hidden, accompanied by visible text equivalent and not-to-scale label.
 * - Fits within 320 CSS pixels with no external dependencies or third-party art.
 */
export function TideDiagram({ phase }: { phase: TidePhase }) {
  const choice =
    tidePhaseChoices.find((item) => item.value === phase) ??
    tidePhaseChoices[0];

  // Leave room for legible labels outside the markers in a narrow reader.
  const earthX = 86;
  const earthY = 90;
  const orbitRadius = 52;

  // 0° = toward Sun (right), 90° = top, 180° = away from Sun (left), 270° = bottom
  const angleRad = (choice.angleDegrees * Math.PI) / 180;
  const moonX = earthX + orbitRadius * Math.cos(angleRad);
  // Subtract sin so 90° is top, 270° is bottom
  const moonY = earthY - orbitRadius * Math.sin(angleRad);

  return (
    <View style={styles.container}>
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.canvas}
      >
        {/* Orbit track */}
        <View
          style={[
            styles.orbitTrack,
            {
              left: earthX - orbitRadius,
              top: earthY - orbitRadius,
              width: orbitRadius * 2,
              height: orbitRadius * 2,
            },
          ]}
        />

        {/* Earth at center */}
        <View
          style={[
            styles.bodyNode,
            styles.earthNode,
            { left: earthX - 12, top: earthY - 12 },
          ]}
        />
        <Text
          style={[styles.nodeLabel, { left: earthX - 24, top: earthY + 16 }]}
        >
          Earth
        </Text>

        {/* Moon at current phase position */}
        <View
          style={[
            styles.bodyNode,
            styles.moonNode,
            { left: moonX - 6, top: moonY - 6 },
          ]}
        />
        <Text style={[styles.nodeLabel, { left: moonX - 24, top: moonY + 12 }]}>
          Moon
        </Text>

        {/* Sun indicator to the right */}
        <View style={[styles.sunContainer, { top: earthY - 16 }]}>
          <View style={[styles.bodyNode, styles.sunNode]} />
          <Text style={styles.sunLabel}>Sun</Text>
        </View>
      </View>

      {/* Visible text equivalent and honest scale caveat */}
      <Text style={ui.body}>{choice.description}</Text>
      <Text style={ui.muted}>
        Equatorial positions (zero declination). Positions and sizes are not to
        scale. No ocean bulges or water heights are drawn.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginVertical: 4,
  },
  canvas: {
    width: "100%",
    maxWidth: 280,
    height: 188,
    backgroundColor: colors.soft,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    position: "relative",
    overflow: "hidden",
  },
  orbitTrack: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: "dashed",
  },
  bodyNode: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  earthNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#2B5E7D",
  },
  moonNode: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#59646C",
  },
  nodeLabel: {
    position: "absolute",
    width: 48,
    fontSize: 14,
    lineHeight: 18,
    textAlign: "center",
    fontWeight: "600",
    color: colors.ink,
  },
  sunContainer: {
    position: "absolute",
    right: 8,
    width: 48,
    alignItems: "center",
    gap: 2,
  },
  sunNode: {
    position: "relative",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#A64B00",
  },
  sunLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.ink,
  },
});
