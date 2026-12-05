import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { claimPlayback } from "./playback-owner";
import {
  missingVoiceLogMessage,
  resolveNarrationVoice,
  type NarrationRate,
  type NarrationVoice,
} from "./narration-voices";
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

// Foreground system narration for iOS and Android. narration.web.ts follows the
// same contract. Playback calls are synchronous; listVoices() is asynchronous.
// - supported(): there is a speech engine to ask. It does not promise a voice.
// - speak(): replaces any current narration. Each call ends in exactly one of
//   onDone or onError, possibly before speak() returns. onDone covers both
//   finishing and being stopped or replaced.
// - stop(): ends current narration and runs its onDone before returning.
// - optional sixth onProgress receives valid engine-reported UTF-16 ranges only.
//   No events/unknown length means no progress; callbacks are not audio timing.
// - optional seventh onWarning reports non-fatal fallback to device default when
//   a saved voice is absent from an available nonempty voice list.

type Narration = {
  onDone: (reason: NarrationEnd) => void;
  onError: (message: string) => void;
  lease?: ReturnType<typeof claimPlayback>;
  changing?: boolean;
};

const failed =
  "Narration could not play. Check your device voice settings, then try again.";

let current: Narration | null = null;

function release(narration: Narration): boolean {
  if (current !== narration) return false;
  current = null;
  narration.lease?.release();
  setNarrationState("idle");
  return true;
}

function finish(narration: Narration, reason: NarrationEnd) {
  if (release(narration)) narration.onDone(reason);
}

function fail(narration: Narration, message: string) {
  if (!release(narration)) return;
  Speech.stop().catch(() => {});
  setNarrationState("error");
  narration.onError(message);
}

export async function listVoices(): Promise<readonly NarrationVoice[]> {
  return (await Speech.getAvailableVoicesAsync()).map((voice) => ({
    id: voice.identifier,
    name: voice.name,
    language: voice.language,
  }));
}

// An end while this narration is paused is an interruption, not completion, so
// a queue must not advance. Read the state before finish() releases the lease.
function endReason(narration: Narration): NarrationEnd {
  return current === narration && getNarrationState() === "paused"
    ? "stopped"
    : "finished";
}

async function start(
  narration: Narration,
  text: string,
  voiceId: string | undefined,
  rate: NarrationRate,
  onProgress?: NarrationProgress,
  onWarning?: (message: string) => void,
) {
  try {
    // On Android this also waits for the engine to initialize. Speaking earlier
    // would queue text that stop() cannot remove.
    const voices = await Speech.getAvailableVoicesAsync();
    if (current !== narration || !narration.lease?.isCurrent()) return;
    const resolution = resolveNarrationVoice(
      voiceId,
      voices.map((voice) => voice.identifier),
    );
    if (resolution.status === "unavailable") {
      fail(narration, resolution.error);
      return;
    }
    if (resolution.status === "fallback") {
      console.warn(missingVoiceLogMessage);
      reconcileMissingVoice(resolution.missingVoiceId);
      try {
        onWarning?.(resolution.warning);
      } catch {
        // Consumer presentation must not strand playback or its lease.
      }
      if (current !== narration || !narration.lease?.isCurrent()) return;
    }
    const normalize = onProgress ? createSpeechBoundaryNormalizer(text) : null;
    Speech.speak(text, {
      rate,
      ...(resolution.voiceId ? { voice: resolution.voiceId } : {}),
      onStart: () => {
        if (current === narration && getNarrationState() === "starting")
          setNarrationState("playing");
      },
      onDone: () => {
        const reason = endReason(narration);
        finish(narration, reason);
      },
      onStopped: () => finish(narration, "stopped"),
      onError: () => fail(narration, failed),
      ...(onProgress && normalize
        ? {
            onBoundary: (event: unknown) => {
              if (
                current !== narration ||
                !narration.lease?.isCurrent() ||
                narration.changing ||
                getNarrationState() !== "playing" ||
                typeof event !== "object" ||
                event === null ||
                !("charIndex" in event) ||
                !("charLength" in event)
              )
                return;
              const range = normalize(event.charIndex, event.charLength);
              if (range) {
                try {
                  onProgress(range);
                } catch {
                  // Consumer presentation must not strand playback or its lease.
                }
              }
            },
          }
        : {}),
    });
  } catch {
    fail(narration, failed);
  }
}

export function supported(): boolean {
  return true;
}

/** Expo SDK 58 explicitly excludes Android pause/resume. */
export function pauseSupported(): boolean {
  return Platform.OS === "ios";
}

async function changePause(pausing: boolean): Promise<boolean> {
  const narration = current;
  if (
    !pauseSupported() ||
    !narration?.lease?.isCurrent() ||
    narration.changing ||
    getNarrationState() !== (pausing ? "playing" : "paused")
  )
    return false;
  narration.changing = true;
  try {
    if (pausing) await Speech.pause();
    else await Speech.resume();
    if (current !== narration || !narration.lease.isCurrent()) return false;
    setNarrationState(pausing ? "paused" : "playing");
    return true;
  } catch {
    fail(
      narration,
      "Narration could not pause or resume. Tap Listen to restart.",
    );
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
  const narration: Narration = { onDone, onError };
  current = narration;
  narration.lease = claimPlayback(() => stop());
  setNarrationState("starting");
  // Android rejects long input without calling onError, so check it here.
  if (text.length > Speech.maxSpeechInputLength) {
    fail(narration, "This text is too long for your device voice.");
    return;
  }
  void start(narration, text, voiceId, rate, onProgress, onWarning);
}

export function stop(): void {
  const narration = current;
  if (!narration) return;
  current = null;
  narration.lease?.release();
  setNarrationState("idle");
  // The narration has already ended for callers, even if the engine rejects.
  Speech.stop().catch(() => {});
  narration.onDone("stopped");
}
