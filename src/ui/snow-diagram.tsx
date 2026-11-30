import { useReaderTheme } from "./reader-surface";
import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { snowDiagram } from "../domain/snow-diagram";
import { colors } from "./theme";

/** The visible text is the full equivalent; the supporting bars are decorative. */
export function SnowDiagram() {
  const { styles } = useReaderTheme(baseStyles);
  return (
    <View testID="snow-diagram" style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>
        {snowDiagram.title}
      </Text>
      <Text style={styles.text}>{snowDiagram.period}</Text>
      <Text style={styles.measure}>{snowDiagram.measure}</Text>
      <Text style={styles.note}>
        Both bars start at zero on the same 0 to {snowDiagram.axisMaximum}{" "}
        scale.
      </Text>
      {snowDiagram.rows.map((row) => (
        <View key={row.id} style={styles.row}>
          <Text style={styles.company}>{row.company}</Text>
          <Text selectable style={styles.text}>
            {row.houses.toLocaleString("en-US")} houses;{" "}
            {row.choleraDeaths.toLocaleString("en-US")} cholera deaths;
            published rate {row.publishedDeathsPerTenThousandHouses}.
          </Text>
          <View
            aria-hidden
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.track}
          >
            <View
              style={[
                styles.bar,
                {
                  width: `${(row.publishedDeathsPerTenThousandHouses / snowDiagram.axisMaximum) * 100}%`,
                },
              ]}
            />
          </View>
        </View>
      ))}
      <Text selectable style={styles.note}>
        {snowDiagram.arithmeticNote}
      </Text>
      <Text selectable style={styles.note}>
        {snowDiagram.interpretationLimit}
      </Text>
      <Text style={styles.note}>{snowDiagram.sourceLabel}</Text>
      <Link
        href={snowDiagram.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={styles.source}
      >
        Read Snow&apos;s Table IX, page 86 (external website, needs internet)
      </Link>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    width: "100%",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.soft,
  },
  heading: {
    color: colors.ink,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: "700",
  },
  measure: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 25,
    fontWeight: "600",
  },
  text: { color: colors.ink, fontSize: 16, lineHeight: 25 },
  note: { color: colors.ink, fontSize: 14, lineHeight: 22 },
  row: { gap: 8, paddingVertical: 6 },
  company: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 25,
    fontWeight: "700",
  },
  track: {
    width: "100%",
    height: 18,
    backgroundColor: colors.card,
    borderRadius: 5,
    overflow: "hidden",
  },
  bar: { height: "100%", backgroundColor: colors.ink, borderRadius: 5 },
  source: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 22,
    minHeight: 44,
    paddingVertical: 12,
    textDecorationLine: "underline",
  },
});
