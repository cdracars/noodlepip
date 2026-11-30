import { createContext, useContext, type ReactNode } from "react";
import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";
import {
  readerPalettes,
  type ReaderSurfaceChoice,
} from "../domain/reader-surface";
import { colors as baseColors, ui as baseUi } from "./theme";

const ReaderSurfaceContext = createContext<ReaderSurfaceChoice | null>(null);

/** The route provides the persisted choice. Shared controls outside this
 * boundary retain the application palette, including discovery/feed controls. */
export function ReaderSurface({
  value,
  children,
}: {
  value: ReaderSurfaceChoice | null;
  children: ReactNode;
}) {
  return <ReaderSurfaceContext value={value}>{children}</ReaderSurfaceContext>;
}

type ReaderStyle = TextStyle & ViewStyle;

/** Recolors native style values explicitly, rather than relying on DOM
 * inheritance. Static local styles and shared UI styles use the same mapping. */
export function useReaderTheme<T extends Record<string, ReaderStyle>>(
  local?: T,
) {
  const choice = useContext(ReaderSurfaceContext);
  const palette = choice === null ? null : readerPalettes[choice];
  const colors = palette
    ? {
        ...baseColors,
        paper: palette.surface,
        card: palette.surface,
        soft: palette.surface,
        ink: palette.ink,
        muted: palette.muted,
        line: palette.border,
        controlLine: palette.border,
        danger: choice === "dark" ? "#F4B4AA" : baseColors.danger,
      }
    : baseColors;

  function recolor<S extends Record<string, ReaderStyle>>(source: S): S {
    if (!palette) return source;
    const result = { ...source };
    for (const key in source) {
      const style = { ...StyleSheet.flatten(source[key]) };
      for (const property of [
        "color",
        "backgroundColor",
        "borderColor",
        "borderTopColor",
        "borderBottomColor",
        "borderLeftColor",
        "borderRightColor",
        "borderStartColor",
        "borderEndColor",
        "outlineColor",
        "textDecorationColor",
      ] as const) {
        const value = style[property];
        if (value === undefined) continue;
        const entry = Object.entries(baseColors).find(
          ([, original]) => original === value,
        );
        if (entry) style[property] = colors[entry[0] as keyof typeof colors];
        else if (value === "#FAE5DE") style[property] = palette.surface;
      }
      // Disabled controls remain readable; accessibilityState conveys state.
      if (style.opacity !== undefined) style.opacity = 1;
      style.outlineColor = palette.ink;
      result[key] = style as S[typeof key];
    }
    return result;
  }
  const mapped = recolor(baseUi);
  const ui = palette
    ? {
        ...mapped,
        chip: { ...mapped.chip, borderWidth: 1, borderColor: palette.border },
        button: { ...mapped.button, borderWidth: 1, borderColor: palette.ink },
      }
    : mapped;
  return {
    colors,
    ui,
    styles: local ? recolor(local) : ({} as T),
    active: palette !== null,
  };
}
