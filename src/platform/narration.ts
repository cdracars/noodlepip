import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { claimPlayback } from "./playback-owner";
import type { NarrationRate, NarrationVoice } from "./narration-voices";
import {
  type NarrationEnd,
  getNarrationState,
  setNarrationState,
} from "../ui/narration-state";

// Foreground system narration for iOS and Android. narration.web.ts follows the
// same contract. Playback calls are synchronous; listVoices() is asynchronous.
// - supported(): there is a speech engine to ask. It does not promise a voice.
// - speak(): replaces any current narration. Each call ends in exactly one of
//   onDone or onError, possibly before speak() returns. onDone covers both
//   finishing and being stopped or replaced.
// - stop(): ends current narration and runs its onDone before returning.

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

async function start(
  narration: Narration,
  text: string,
  voiceId: string | undefined,
  rate: NarrationRate,
) {
  try {
    // On Android this also waits for the engine to initialize. Speaking earlier
    // would queue text that stop() cannot remove.
    const voices = await Speech.getAvailableVoicesAsync();
    if (current !== narration || !narration.lease?.isCurrent()) return;
    if (voices.length === 0) {
      fail(
        narration,
        "No device voice was found. Check your device voice settings, then try again.",
      );
      return;
    }
    if (voiceId && !voices.some((voice) => voice.identifier === voiceId)) {
      fail(
        narration,
        "That voice is no longer available. Choose another voice or device default.",
      );
      return;
    }
    Speech.speak(text, {
      rate,
      ...(voiceId ? { voice: voiceId } : {}),
      onStart: () => {
        if (current === narration && getNarrationState() === "starting")
          setNarrationState("playing");
      },
      onDone: () => finish(narration, "finished"),
      onStopped: () => finish(narration, "stopped"),
      onError: () => fail(narration, failed),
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
  void start(narration, text, voiceId, rate);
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
