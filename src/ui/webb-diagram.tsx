import { useReaderTheme } from "./reader-surface";
import { useState } from "react";
import { Link, type ExternalPathString } from "expo-router";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import {
  bandPlacement,
  webbDiagramData,
  webbDiagramTextEquivalent,
  webbDiagramTicks,
  type SourceCitation,
  type WavelengthBandId,
} from "../domain/webb-diagram";
import { colors } from "./theme";

/** Below this measured width the drawing is dropped and the visible list stands alone. */
const MIN_DRAWING_WIDTH = 240;
const TICK_LABEL_WIDTH = 44;
const LABEL_SIZE = 14;
const BAR_HEIGHT = 16;

const bandFill: Record<WavelengthBandId, string> = {
  "visible-reference": colors.muted,
  "webb-observatory": colors.ink,
};

function citationKey(citation: SourceCitation): string {
  return `${citation.url}|${citation.location}`;
}

/**
 * Approximate Webb wavelength band chart with its visible text equivalent.
 * The list is the accessible content. The drawing is decorative geometry and is hidden
 * from assistive technology. Both read the same typed data object.
 */
export function WebbDiagram() {
  const { styles } = useReaderTheme(baseStyles);
  const [drawingWidth, setDrawingWidth] = useState(0);
  const data = webbDiagramData;
  const domain = data.plotDomainMicrometers;
  const lines = webbDiagramTextEquivalent(data);
  const ticks = webbDiagramTicks(data);
  const citations = new Map<string, SourceCitation>();
  for (const citation of [
    ...data.bands.map((band) => band.citation),
    ...data.upperEndpointVariants.map((variant) => variant.citation),
  ]) {
    citations.set(citationKey(citation), citation);
  }
  const showDrawing = drawingWidth >= MIN_DRAWING_WIDTH;

  function measure(event: LayoutChangeEvent) {
    setDrawingWidth(event.nativeEvent.layout.width);
  }

  return (
    <View testID="webb-diagram" style={styles.root}>
      <Text accessibilityRole="header" style={styles.title}>
        {data.title}
      </Text>

      <View onLayout={measure} style={styles.drawingSlot}>
        {showDrawing ? (
          <View
            testID="webb-diagram-drawing"
            aria-hidden={true}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={styles.drawing}
          >
            {data.bands.map((band) => {
              const placement = bandPlacement(band, domain);
              return (
                <View key={band.id} style={styles.bandRow}>
                  <Text style={styles.label}>
                    {`${band.name}: ${band.lowerMicrometers} to ${band.upperMicrometers} micrometers`}
                  </Text>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.bar,
                        {
                          left: `${placement.start * 100}%`,
                          width: `${placement.width * 100}%`,
                          backgroundColor: bandFill[band.id],
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
            <View style={styles.axis}>
              {ticks.map((tick) => (
                <View
                  key={`line-${tick.label}`}
                  style={[styles.tickLine, { left: `${tick.fraction * 100}%` }]}
                />
              ))}
            </View>
            <View style={styles.tickRow}>
              {ticks.map((tick) => (
                <Text
                  key={`label-${tick.label}`}
                  testID="webb-diagram-tick-label"
                  style={[
                    styles.tickLabel,
                    {
                      left: Math.min(
                        Math.max(
                          tick.fraction * drawingWidth - TICK_LABEL_WIDTH / 2,
                          0,
                        ),
                        drawingWidth - TICK_LABEL_WIDTH,
                      ),
                    },
                  ]}
                >
                  {tick.label}
                </Text>
              ))}
            </View>
            <Text style={styles.label}>
              {`Plot axis: ${domain[0]} to ${domain[1]} micrometers, logarithmic`}
            </Text>
          </View>
        ) : null}
      </View>

      <View
        accessibilityRole="list"
        testID="webb-diagram-list"
        style={styles.list}
      >
        {lines.map((line) => (
          <Text key={line} accessibilityRole="listitem" style={styles.listItem}>
            {line}
          </Text>
        ))}
      </View>

      <View style={styles.sources}>
        {Array.from(citations.values()).map((citation) => (
          <Link
            key={citationKey(citation)}
            href={citation.url as ExternalPathString}
            target="_blank"
            rel="noopener noreferrer"
            accessibilityLabel={`Source: ${citation.label}, ${citation.location} (external website, needs internet)`}
            style={styles.sourceLink}
          >
            <Text style={styles.sourceText}>
              {`Source: ${citation.label}, ${citation.location} (external website, needs internet)`}
            </Text>
          </Link>
        ))}
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  root: { gap: 12 },
  title: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  drawingSlot: { width: "100%" },
  drawing: { gap: 10 },
  bandRow: { gap: 4 },
  label: { color: colors.ink, fontSize: LABEL_SIZE, lineHeight: 20 },
  track: { height: BAR_HEIGHT, width: "100%", backgroundColor: colors.line },
  bar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  axis: {
    height: 10,
    width: "100%",
    borderBottomWidth: 1,
    borderColor: colors.controlLine,
  },
  tickLine: {
    position: "absolute",
    top: 0,
    height: 10,
    width: 1,
    backgroundColor: colors.controlLine,
  },
  tickRow: { height: 22, width: "100%" },
  tickLabel: {
    position: "absolute",
    top: 2,
    width: TICK_LABEL_WIDTH,
    textAlign: "center",
    color: colors.ink,
    fontSize: LABEL_SIZE,
  },
  list: { gap: 6 },
  listItem: { color: colors.ink, fontSize: 16, lineHeight: 23 },
  sources: { gap: 6 },
  sourceLink: { paddingVertical: 4 },
  sourceText: {
    color: colors.ink,
    fontSize: LABEL_SIZE,
    lineHeight: 20,
    textDecorationLine: "underline",
  },
});
