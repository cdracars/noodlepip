export type NarrationEnd = "finished" | "stopped";
/** Foreground narration command state. It does not measure audible output. */
export type NarrationState =
  "idle" | "starting" | "playing" | "paused" | "error";

let state: NarrationState = "idle";
const listeners = new Set<() => void>();

export function getNarrationState(): NarrationState {
  return state;
}

export function serverNarrationState(): NarrationState {
  return "idle";
}

export function subscribeNarrationState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Only the platform adapter publishes transitions, guarded by its active lease. */
export function setNarrationState(next: NarrationState): void {
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}
