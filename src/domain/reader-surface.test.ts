import assert from "node:assert/strict";
import test from "node:test";
import { readerPalettes } from "./reader-surface.ts";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("approved reader palettes keep text, inverted controls, and borders legible", () => {
  assert.deepEqual(readerPalettes, {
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
  });
  for (const palette of Object.values(readerPalettes)) {
    assert.ok(contrast(palette.ink, palette.surface) >= 4.5);
    assert.ok(contrast(palette.muted, palette.surface) >= 4.5);
    assert.ok(contrast(palette.border, palette.surface) >= 3);
  }
});
