import type {
  NarrationRate,
  NarrationVoice,
} from "../platform/narration-voices";

// Deliberately session-only: this preference never changes portable learning data.
let choice: NarrationVoice | null = null;
let rate: NarrationRate = 1;
const listeners = new Set<() => void>();
export const getVoiceChoice = () => choice;
export const serverVoiceChoice = () => null;
export const getNarrationRate = () => rate;
export const serverNarrationRate = (): NarrationRate => 1;
export function chooseNarrationRate(value: NarrationRate) {
  rate = value;
  listeners.forEach((listener) => listener());
}
export function subscribeVoiceChoice(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function chooseVoice(voice: NarrationVoice | null) {
  choice = voice;
  listeners.forEach((listener) => listener());
}
