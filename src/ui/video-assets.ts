/** Original generated media only. Source videos are loaded from their publisher on demand. */
export const videoAssets = {
  selection: {
    mp4: require("../../assets/lessons/selection.mp4"),
    poster: require("../../assets/lessons/selection.png"),
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro registers VTT as a bundled asset.
    captions: require("../../assets/lessons/selection.vtt"),
  },
  infrared: {
    mp4: require("../../assets/lessons/infrared.mp4"),
    poster: require("../../assets/lessons/infrared.png"),
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro registers VTT as a bundled asset.
    captions: require("../../assets/lessons/infrared.vtt"),
  },
  contrast: {
    mp4: require("../../assets/lessons/contrast.mp4"),
    poster: require("../../assets/lessons/contrast.png"),
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro registers VTT as a bundled asset.
    captions: require("../../assets/lessons/contrast.vtt"),
  },
} satisfies Record<string, { mp4: number; poster: number; captions: number }>;
