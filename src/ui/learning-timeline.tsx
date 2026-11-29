import { Pressable, StyleSheet, Text, View } from "react-native";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

export interface LearningDay {
  day: string;
  label: string;
  count: number;
  ideaIds: readonly string[];
}

export function sevenCalendarDayTotal(
  days: readonly { count: number }[],
): number {
  return days.reduce((sum, day) => sum + day.count, 0);
}

/** Dated explicit learning only; zero days are information, never a penalty. */
export function LearningTimeline({
  days,
  selectedDay,
  onSelect,
}: {
  days: readonly LearningDay[];
  selectedDay: string | null;
  onSelect: (day: string) => void;
}) {
  return (
    <View style={styles.days}>
      {days.map((day) => {
        const selected = day.day === selectedDay;
        return (
          <Pressable
            key={day.day}
            accessibilityRole="button"
            accessibilityLabel={`View learning on ${day.label}`}
            {...selectionState(selected)}
            onPress={() => onSelect(day.day)}
            style={[styles.day, selected && styles.selected]}
          >
            <Text style={[styles.date, selected && styles.light]}>
              {day.label}
            </Text>
            <Text style={[ui.heading, selected && styles.light]}>
              {day.count}
            </Text>
            <Text style={[styles.caption, selected && styles.light]}>
              learned
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  day: {
    flexBasis: 110,
    flexGrow: 1,
    minHeight: 98,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    backgroundColor: colors.card,
    padding: 12,
    gap: 4,
  },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  date: { color: colors.ink, fontSize: 14, fontWeight: "700", lineHeight: 21 },
  caption: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  light: { color: colors.paper },
});
