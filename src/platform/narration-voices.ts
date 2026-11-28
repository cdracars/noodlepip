/** A device/browser voice identifier, never a hard-coded vendor voice name. */
export interface NarrationVoice {
  readonly id: string;
  readonly name: string;
  readonly language: string;
}
