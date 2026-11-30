import { useReaderTheme } from "./reader-surface";
import { useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { colors } from "./theme";
import { selectionState } from "./selection-state";

/** Height of the reading band. The overlay is clamped inside the reader viewport. */
export const RULER_HEIGHT = 56;
const STEP = 48;

function clampTop(top: number, viewportHeight: number) {
  const max = Math.max(0, viewportHeight - RULER_HEIGHT);
  return Math.min(Math.max(top, 0), max);
}

/**
 * Session-only, opt-in reading band. It is off on every mount, is never
 * written to storage, and only moves when the reader presses Move up or Move
 * down. The position is clamped against the measured reader viewport on every
 * render, so a layout change cannot leave it outside the viewport.
 */
export function useReadingRuler() {
  const [shown, setShown] = useState(false);
  const [requested, setRequested] = useState<number | null>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const top = clampTop(
    requested ?? Math.round(viewportHeight * 0.3),
    viewportHeight,
  );
  return {
    shown,
    top,
    setViewportHeight,
    toggle() {
      setShown((value) => !value);
    },
    move(delta: number) {
      setRequested(clampTop(top + delta, viewportHeight));
    },
  };
}

export type ReadingRuler = ReturnType<typeof useReadingRuler>;

/**
 * Contains the reader scroll view. The band is a non-interactive sibling of
 * that scroll view, so it never scrolls with the card and never blocks text
 * selection. Controls live outside this wrapper, so the band cannot cover them.
 */
export function ReadingRulerViewport({
  ruler,
  children,
}: {
  ruler: ReadingRuler;
  children: ReactNode;
}) {
  const { colors, styles, active } = useReaderTheme(baseStyles);
  return (
    <View
      style={styles.viewport}
      onLayout={(event: LayoutChangeEvent) =>
        ruler.setViewportHeight(event.nativeEvent.layout.height)
      }
    >
      {children}
      {ruler.shown && (
        <View
          testID="reading-ruler"
          pointerEvents="none"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.band,
            active && {
              backgroundColor: "transparent",
              borderColor: colors.controlLine,
            },
            { top: ruler.top },
          ]}
        />
      )}
    </View>
  );
}

/**
 * The toggle is always the first control, so its element and focus survive
 * showing and hiding the band. Move controls appear only while the band is on.
 */
export function ReadingRulerControls({ ruler }: { ruler: ReadingRuler }) {
  const { ui, styles } = useReaderTheme(baseStyles);
  return (
    <View style={styles.controls}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          ruler.shown ? "Hide reading ruler" : "Show reading ruler"
        }
        {...selectionState(ruler.shown)}
        onPress={ruler.toggle}
        style={[ui.chip, styles.control]}
      >
        <Text style={ui.chipText}>
          {ruler.shown ? "Hide ruler" : "Reading ruler"}
        </Text>
      </Pressable>
      {ruler.shown && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move reading ruler up"
            onPress={() => ruler.move(-STEP)}
            style={[ui.chip, styles.control]}
          >
            <Text style={ui.chipText}>Up</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Move reading ruler down"
            onPress={() => ruler.move(STEP)}
            style={[ui.chip, styles.control]}
          >
            <Text style={ui.chipText}>Down</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  viewport: { flex: 1, position: "relative" },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    height: RULER_HEIGHT,
    backgroundColor: "rgba(231, 171, 101, 0.28)",
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.accent,
  },
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  control: { minWidth: 44 },
});
