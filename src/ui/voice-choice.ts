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
/**
 * Reset the session voice choice to system default only when it still matches
 * the voice confirmed absent from a nonempty inventory. Never touches durable
 * library storage.
 */
export function reconcileMissingVoice(voiceId: string): boolean {
  if (choice?.id !== voiceId) return false;
  choice = null;
  listeners.forEach((listener) => listener());
  return true;
}
/**
 * Reconcile the session voice choice against an available nonempty voice list.
 * Empty inventories are treated as unavailable/transient and leave the current
 * choice untouched.
 */
export function reconcileAvailableVoices(
  available: readonly NarrationVoice[],
): boolean {
  if (!choice || available.length === 0) return false;
  if (available.some((voice) => voice.id === choice?.id)) return false;
  choice = null;
  listeners.forEach((listener) => listener());
  return true;
}
