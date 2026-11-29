/** A device/browser voice identifier, never a hard-coded vendor voice name. */
export interface NarrationVoice {
  readonly id: string;
  readonly name: string;
  readonly language: string;
}

export const narrationRates = [0.75, 1, 1.25, 1.5] as const;
export type NarrationRate = (typeof narrationRates)[number];
