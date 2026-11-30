// Foreground browser narration. The contract is described in narration.ts.
// Nothing here touches window until called, so static rendering can import it.
// The browser chooses the voice, and some browser voices use a network service.
import type { NarrationRate, NarrationVoice } from "./narration-voices";
import { claimPlayback } from "./playback-owner";
import {
  createSpeechBoundaryNormalizer,
  type NarrationProgress,
} from "../domain/speech-boundary";
import {
  type NarrationEnd,
  getNarrationState,
  setNarrationState,
} from "../ui/narration-state";
export type { NarrationProgress, SpeechRange } from "../domain/speech-boundary";

type Narration = {
  // Holding the utterance also keeps its event handlers from being collected.
  utterance: SpeechSynthesisUtterance;
  onDone: (reason: NarrationEnd) => void;
  onError: (message: string) => void;
  startTimer?: ReturnType<typeof setTimeout>;
  lease?: ReturnType<typeof claimPlayback>;
  changing?: boolean;
};

// Some browsers without a usable voice accept speech and then report nothing.
const startTimeoutMs = 10_000;
const failed =
  "Narration could not play. Check your device voice settings, then try again.";
const noVoice =
  "No usable voice was found. Check your device voice settings, then try again.";
const errorMessages: Partial<Record<SpeechSynthesisErrorCode, string>> = {
  "language-unavailable": noVoice,
  "voice-unavailable": noVoice,
  "synthesis-unavailable": noVoice,
  network:
    "This voice could not load. Check your connection or choose another device voice.",
  "not-allowed": "Your browser blocked speech. Tap Listen to try again.",
  "text-too-long": "This text is too long for your device voice.",
};

let current: Narration | null = null;

function engine(): SpeechSynthesis | null {
  if (
    typeof window === "undefined" ||
    typeof window.speechSynthesis === "undefined" ||
    typeof window.SpeechSynthesisUtterance === "undefined"
  )
    return null;
  return window.speechSynthesis;
}

function release(narration: Narration): boolean {
  if (current !== narration) return false;
  clearTimeout(narration.startTimer);
  current = null;
  narration.lease?.release();
  setNarrationState("idle");
  return true;
}

export function supported(): boolean {
  return engine() !== null;
}

export function pauseSupported(): boolean {
  const synthesis = engine();
  return (
    typeof synthesis?.pause === "function" &&
    typeof synthesis?.resume === "function"
  );
}

function cancelOwned(synthesis: SpeechSynthesis | null, paused: boolean) {
  // Web Speech cancel() leaves the global paused flag unchanged. Cancel first,
  // then clear that flag while the owned queue is empty; never resume old text.
  try {
    synthesis?.cancel();
  } catch {
    /* The lease still ends locally. */
  }
  if (paused) {
    try {
      synthesis?.resume?.();
    } catch {
      /* A later Listen can report failure. */
    }
  }
}

async function changePause(pausing: boolean): Promise<boolean> {
  const narration = current;
  const synthesis = engine();
  if (
    !narration?.lease?.isCurrent() ||
    narration.changing ||
    !synthesis ||
    !pauseSupported() ||
    getNarrationState() !== (pausing ? "playing" : "paused")
  )
    return false;
  narration.changing = true;
  try {
    if (pausing) synthesis.pause();
    else synthesis.resume();
    if (current !== narration || !narration.lease.isCurrent()) return false;
    setNarrationState(pausing ? "paused" : "playing");
    return true;
  } catch {
    const wasPaused = getNarrationState() === "paused" || synthesis.paused;
    if (release(narration)) {
      cancelOwned(synthesis, wasPaused);
      setNarrationState("error");
      narration.utterance.onerror = null;
      // Preserve exactly one terminal callback even if cancel fires late.
      narration.onError(
        "Narration could not pause or resume. Tap Listen to restart.",
      );
    }
    return false;
  } finally {
    narration.changing = false;
  }
}

export function pause(): Promise<boolean> {
  return changePause(true);
}
export function resume(): Promise<boolean> {
  return changePause(false);
}

export async function listVoices(): Promise<readonly NarrationVoice[]> {
  const synthesis = engine();
  if (!synthesis) return [];
  if (synthesis.getVoices().length === 0 && synthesis.addEventListener) {
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        synthesis.removeEventListener("voiceschanged", changed);
        resolve();
      };
      const changed = () => {
        if (synthesis.getVoices().length > 0) done();
      };
      const timer = setTimeout(done, 1500);
      synthesis.addEventListener("voiceschanged", changed);
      changed();
    });
  }
  return synthesis.getVoices().map((voice) => ({
    id: voice.voiceURI,
    name: voice.name,
    language: voice.lang,
  }));
}

export function speak(
  text: string,
  onDone: (reason: NarrationEnd) => void,
  onError: (message: string) => void,
  voiceId?: string,
  rate: NarrationRate = 1,
  onProgress?: NarrationProgress,
): void {
  stop();
  const synthesis = engine();
  if (!synthesis) {
    setNarrationState("error");
    onError("Narration is not available in this browser.");
    return;
  }
  let narration: Narration | null = null;
  try {
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    if (voiceId) {
      const voice = synthesis
        .getVoices()
        .find((item) => item.voiceURI === voiceId);
      if (!voice) {
        setNarrationState("error");
        onError(
          "That voice is no longer available. Choose another voice or device default.",
        );
        return;
      }
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    const next: Narration = { utterance, onDone, onError };
    narration = next;
    current = next;
    next.lease = claimPlayback(() => stop());
    setNarrationState("starting");
    // A failed prior resume can leave the empty global engine paused even
    // after its queue was cancelled. An explicit new Listen retries that reset.
    if (synthesis.paused) {
      synthesis.cancel();
      synthesis.resume();
    }
    utterance.onstart = () => {
      clearTimeout(next.startTimer);
      if (current === next && getNarrationState() === "starting")
        setNarrationState("playing");
    };
    const normalize = onProgress ? createSpeechBoundaryNormalizer(text) : null;
    if (onProgress && normalize)
      utterance.onboundary = (event) => {
        if (
          current !== next ||
          !next.lease?.isCurrent() ||
          next.changing ||
          getNarrationState() !== "playing"
        )
          return;
        const range = normalize(event.charIndex, event.charLength);
        if (range) {
          try {
            onProgress(range);
          } catch {
            // A presentation callback cannot retain or end the playback lease.
          }
        }
      };
    utterance.onend = () => {
      const wasPaused = getNarrationState() === "paused";
      if (!release(next)) return;
      if (wasPaused) cancelOwned(synthesis, true);
      // An end while paused is an interruption: it must never advance a queue.
      onDone(wasPaused ? "stopped" : "finished");
    };
    utterance.onerror = ({ error }) => {
      const wasPaused = getNarrationState() === "paused";
      if (!release(next)) return;
      cancelOwned(synthesis, wasPaused);
      if (error === "canceled" || error === "interrupted") onDone("stopped");
      else {
        setNarrationState("error");
        onError(errorMessages[error] ?? failed);
      }
    };
    next.startTimer = setTimeout(() => {
      if (!release(next)) return;
      cancelOwned(synthesis, false);
      setNarrationState("error");
      onError(
        "The voice did not start in time. Check your connection or device voice settings and try again.",
      );
    }, startTimeoutMs);
    // Stay synchronous: some browsers only allow speech directly from a tap.
    synthesis.speak(utterance);
  } catch {
    const wasPaused = getNarrationState() === "paused";
    if (!narration || release(narration)) {
      cancelOwned(synthesis, wasPaused);
      setNarrationState("error");
      onError(failed);
    }
  }
}

export function stop(): void {
  const narration = current;
  if (!narration) return;
  const wasPaused = getNarrationState() === "paused";
  release(narration);
  cancelOwned(engine(), wasPaused);
  narration.onDone("stopped");
}
