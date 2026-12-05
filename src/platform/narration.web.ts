// Foreground browser narration. The contract is described in narration.ts.
// Nothing here touches window until called, so static rendering can import it.
// The browser chooses the voice, and some browser voices use a network service.
import {
  missingVoiceLogMessage,
  resolveNarrationVoice,
  type NarrationRate,
  type NarrationVoice,
} from "./narration-voices";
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
import { reconcileMissingVoice } from "../ui/voice-choice";
export type { NarrationProgress, SpeechRange } from "../domain/speech-boundary";

type Narration = {
  // Holding the utterance also keeps its event handlers from being collected.
  utterance: SpeechSynthesisUtterance;
  onDone: (reason: NarrationEnd) => void;
  onError: (message: string) => void;
  startTimer?: ReturnType<typeof setTimeout>;
  cancelVoiceWait?: () => void;
  spoken?: boolean;
  lease?: ReturnType<typeof claimPlayback>;
  changing?: boolean;
};

// Some browsers without a usable voice accept speech and then report nothing.
const startTimeoutMs = 10_000;
const voiceListTimeoutMs = 1500;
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
  narration.cancelVoiceWait?.();
  narration.cancelVoiceWait = undefined;
  clearTimeout(narration.startTimer);
  current = null;
  narration.lease?.release();
  setNarrationState("idle");
  return true;
}

function fail(
  narration: Narration,
  synthesis: SpeechSynthesis | null,
  message: string,
) {
  const wasPaused =
    getNarrationState() === "paused" || Boolean(synthesis?.paused);
  if (!release(narration)) return;
  if (narration.spoken) cancelOwned(synthesis, wasPaused);
  setNarrationState("error");
  narration.utterance.onerror = null;
  narration.onError(message);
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
  if (
    synthesis.getVoices().length === 0 &&
    typeof synthesis.addEventListener === "function"
  ) {
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        synthesis.removeEventListener?.("voiceschanged", changed);
        resolve();
      };
      const changed = () => {
        if (synthesis.getVoices().length > 0) done();
      };
      const timer = setTimeout(done, voiceListTimeoutMs);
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

function beginSpeech(
  next: Narration,
  synthesis: SpeechSynthesis,
  text: string,
  voiceId: string | undefined,
  onProgress?: NarrationProgress,
  onWarning?: (message: string) => void,
): void {
  try {
    if (current !== next || !next.lease?.isCurrent()) return;
    const voices = synthesis.getVoices();
    const resolution = resolveNarrationVoice(
      voiceId,
      voices.map((item) => item.voiceURI),
      { allowEmptyDefault: true },
    );
    if (resolution.status === "unavailable") {
      fail(next, synthesis, resolution.error);
      return;
    }
    const { utterance } = next;
    if (resolution.status === "selected") {
      const voice = voices.find((item) => item.voiceURI === resolution.voiceId);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
    } else if (resolution.status === "fallback") {
      console.warn(missingVoiceLogMessage);
      reconcileMissingVoice(resolution.missingVoiceId);
      try {
        onWarning?.(resolution.warning);
      } catch {
        // A presentation callback cannot retain or end the playback lease.
      }
      if (current !== next || !next.lease?.isCurrent()) return;
    }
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
      next.onDone(wasPaused ? "stopped" : "finished");
    };
    utterance.onerror = ({ error }) => {
      const wasPaused = getNarrationState() === "paused";
      if (!release(next)) return;
      cancelOwned(synthesis, wasPaused);
      if (error === "canceled" || error === "interrupted")
        next.onDone("stopped");
      else {
        setNarrationState("error");
        next.onError(errorMessages[error] ?? failed);
      }
    };
    next.startTimer = setTimeout(() => {
      fail(
        next,
        synthesis,
        "The voice did not start in time. Check your connection or device voice settings and try again.",
      );
    }, startTimeoutMs);
    next.spoken = true;
    // Stay synchronous when voices are ready: some browsers only allow speech directly from a tap.
    synthesis.speak(utterance);
  } catch {
    fail(next, synthesis, failed);
  }
}

export function speak(
  text: string,
  onDone: (reason: NarrationEnd) => void,
  onError: (message: string) => void,
  voiceId?: string,
  rate: NarrationRate = 1,
  onProgress?: NarrationProgress,
  onWarning?: (message: string) => void,
): void {
  stop();
  const synthesis = engine();
  if (!synthesis) {
    setNarrationState("error");
    onError("Narration is not available in this browser.");
    return;
  }
  let next: Narration | null = null;
  try {
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    next = { utterance, onDone, onError };
    current = next;
    next.lease = claimPlayback(() => stop());
    setNarrationState("starting");
    if (
      voiceId &&
      synthesis.getVoices().length === 0 &&
      typeof synthesis.addEventListener === "function"
    ) {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        synthesis.removeEventListener?.("voiceschanged", changed);
      };
      const settle = () => {
        if (settled) return;
        settled = true;
        cleanup();
        if (next) next.cancelVoiceWait = undefined;
        if (!next || current !== next || !next.lease?.isCurrent()) return;
        beginSpeech(next, synthesis, text, voiceId, onProgress, onWarning);
      };
      const changed = () => {
        try {
          if (synthesis.getVoices().length > 0) settle();
        } catch {
          settled = true;
          cleanup();
          if (next) {
            next.cancelVoiceWait = undefined;
            fail(next, synthesis, failed);
          }
        }
      };
      const timer = setTimeout(settle, voiceListTimeoutMs);
      next.cancelVoiceWait = () => {
        settled = true;
        cleanup();
      };
      synthesis.addEventListener("voiceschanged", changed);
      changed();
      return;
    }
    beginSpeech(next, synthesis, text, voiceId, onProgress, onWarning);
  } catch {
    if (next) fail(next, synthesis, failed);
    else {
      const wasPaused = getNarrationState() === "paused";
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
  const spoken = Boolean(narration.spoken);
  release(narration);
  if (spoken) cancelOwned(engine(), wasPaused);
  narration.onDone("stopped");
}
