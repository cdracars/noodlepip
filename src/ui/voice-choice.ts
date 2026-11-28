import type { NarrationVoice } from "../platform/narration-voices";

// Deliberately session-only: this preference never changes portable learning data.
let choice: NarrationVoice | null = null;
const listeners = new Set<() => void>();
export const getVoiceChoice = () => choice;
export const serverVoiceChoice = () => null;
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
