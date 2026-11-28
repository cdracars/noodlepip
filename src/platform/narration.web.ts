// Foreground browser narration. The contract is described in narration.ts.
// Nothing here touches window until called, so static rendering can import it.
// The browser chooses the voice, and some browser voices use a network service.

type Narration = {
  // Holding the utterance also keeps its event handlers from being collected.
  utterance: SpeechSynthesisUtterance;
  onDone: () => void;
  startTimer?: ReturnType<typeof setTimeout>;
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
  return true;
}

export function supported(): boolean {
  return engine() !== null;
}

export function speak(
  text: string,
  onDone: () => void,
  onError: (message: string) => void,
): void {
  stop();
  const synthesis = engine();
  if (!synthesis) {
    onError("Narration is not available in this browser.");
    return;
  }
  let narration: Narration | null = null;
  try {
    const utterance = new window.SpeechSynthesisUtterance(text);
    const next: Narration = { utterance, onDone };
    narration = next;
    current = next;
    utterance.onstart = () => clearTimeout(next.startTimer);
    utterance.onend = () => {
      if (release(next)) onDone();
    };
    utterance.onerror = ({ error }) => {
      if (!release(next)) return;
      if (error === "canceled" || error === "interrupted") onDone();
      else onError(errorMessages[error] ?? failed);
    };
    next.startTimer = setTimeout(() => {
      if (!release(next)) return;
      synthesis.cancel();
      onError(
        "The voice did not start in time. Check your connection or device voice settings and try again.",
      );
    }, startTimeoutMs);
    // Stay synchronous: some browsers only allow speech directly from a tap.
    synthesis.speak(utterance);
  } catch {
    if (!narration || release(narration)) onError(failed);
  }
}

export function stop(): void {
  const narration = current;
  if (!narration) return;
  release(narration);
  engine()?.cancel();
  narration.onDone();
}
