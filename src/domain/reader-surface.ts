/** Approved content-only reader colors; independent of system appearance. */
export const readerPalettes = {
  paper: {
    surface: "#F7F5ED",
    ink: "#173F35",
    muted: "#55695D",
    border: "#6F8274",
  },
  white: {
    surface: "#FFFFFF",
    ink: "#173F35",
    muted: "#55695D",
    border: "#6F8274",
  },
  dark: {
    surface: "#142B25",
    ink: "#F7F5ED",
    muted: "#C0CEC5",
    border: "#9BB2A3",
  },
} as const;

export type ReaderSurfaceChoice = keyof typeof readerPalettes;
