import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import type { NarrationEnd } from "../ui/narration-state.ts";

// NOT NATIVE DEVICE OR SIMULATOR EXECUTION. For native narration.ts cases,
// expo-speech and react-native are replaced at the module boundary with small
// Node stand-ins to verify voice resolution, fallback, lease ordering and
// zero-voice failure control flow. For narration.web.ts, window.speechSynthesis
// and window.SpeechSynthesisUtterance are stubbed on globalThis.

interface NativeSpeechOptions {
  readonly rate?: number;
  readonly voice?: string;
  readonly onStart?: () => void;
  readonly onDone?: () => void;
  readonly onStopped?: () => void;
  readonly onError?: () => void;
}

interface NativeVoice {
  readonly identifier: string;
  readonly name: string;
  readonly language: string;
}

const nativeSdk = {
  platformOs: "ios",
  maxSpeechInputLength: 4000,
  voices: async (): Promise<readonly NativeVoice[]> => [],
  spoken: [] as { text: string; options: NativeSpeechOptions }[],
  stopCount: 0,
};

Reflect.set(globalThis, "narrationAdapterSdk", {
  Platform: {
    get OS() {
      return nativeSdk.platformOs;
    },
  },
  get maxSpeechInputLength() {
    return nativeSdk.maxSpeechInputLength;
  },
  getAvailableVoicesAsync: () => nativeSdk.voices(),
  speak: (text: string, options: NativeSpeechOptions = {}) => {
    nativeSdk.spoken.push({ text, options });
  },
  stop: async () => {
    nativeSdk.stopCount++;
  },
  pause: async () => {},
  resume: async () => {},
});

const standIns = new Map<string, string>([
  [
    "expo-speech",
    `data:text/javascript,${encodeURIComponent(
      `const sdk = globalThis.narrationAdapterSdk;
export const getAvailableVoicesAsync = (...args) => sdk.getAvailableVoicesAsync(...args);
export const speak = (...args) => sdk.speak(...args);
export const stop = (...args) => sdk.stop(...args);
export const pause = (...args) => sdk.pause(...args);
export const resume = (...args) => sdk.resume(...args);
export const maxSpeechInputLength = 4000;`,
    )}`,
  ],
  [
    "react-native",
    `data:text/javascript,${encodeURIComponent(
      `export const { Platform } = globalThis.narrationAdapterSdk;`,
    )}`,
  ],
]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = standIns.get(specifier);
    if (url) return { url, shortCircuit: true };
    if (/^\.\.?\//u.test(specifier) && !/\.[a-z]+$/iu.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const webNarration = await import("./narration.web.ts");
const nativeNarration = await import("./narration.ts");
const voiceChoice = await import("../ui/voice-choice.ts");
const narrationState = await import("../ui/narration-state.ts");
const narrationVoices = await import("./narration-voices.ts");

interface WebVoice {
  readonly voiceURI: string;
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
  readonly default: boolean;
}

class FakeUtterance {
  readonly text: string;
  voice: WebVoice | null = null;
  lang = "";
  rate = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

function installWebEngine(options?: {
  voices?: readonly WebVoice[];
  withEvents?: boolean;
}) {
  let voices: readonly WebVoice[] = options?.voices ?? [];
  const utterances: FakeUtterance[] = [];
  const listeners = new Set<() => void>();
  let addedListeners = 0;
  let removedListeners = 0;
  let cancelCount = 0;

  const synthesis: {
    paused: boolean;
    getVoices: () => readonly WebVoice[];
    speak: (utterance: FakeUtterance) => void;
    cancel: () => void;
    pause: () => void;
    resume: () => void;
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  } = {
    paused: false,
    getVoices: () => voices,
    speak: (utterance: FakeUtterance) => {
      utterances.push(utterance);
    },
    cancel: () => {
      cancelCount++;
    },
    pause: () => {
      synthesis.paused = true;
    },
    resume: () => {
      synthesis.paused = false;
    },
  };

  if (options?.withEvents) {
    synthesis.addEventListener = (type, listener) => {
      if (type === "voiceschanged") {
        addedListeners++;
        listeners.add(listener);
      }
    };
    synthesis.removeEventListener = (type, listener) => {
      if (type === "voiceschanged") {
        removedListeners++;
        listeners.delete(listener);
      }
    };
  }

  Reflect.set(globalThis, "window", {
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: FakeUtterance,
  });

  return {
    utterances,
    setVoices(next: readonly WebVoice[]) {
      voices = next;
    },
    emitVoicesChanged() {
      for (const listener of [...listeners]) listener();
    },
    get listenerCount() {
      return listeners.size;
    },
    get addedListeners() {
      return addedListeners;
    },
    get removedListeners() {
      return removedListeners;
    },
    get cancelCount() {
      return cancelCount;
    },
    uninstall() {
      Reflect.deleteProperty(globalThis, "window");
    },
  };
}

function captureConsoleWarnings() {
  const original = console.warn;
  const warnings: string[] = [];
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map((arg) => String(arg)).join(" "));
  };
  return {
    warnings,
    restore() {
      console.warn = original;
    },
  };
}

const calmWebVoice: WebVoice = {
  voiceURI: "voice-calm",
  name: "Calm",
  lang: "en-US",
  localService: true,
  default: true,
};

const brightWebVoice: WebVoice = {
  voiceURI: "voice-bright",
  name: "Bright",
  lang: "en-GB",
  localService: false,
  default: false,
};

const brightChoice = {
  id: "voice-bright",
  name: "Bright",
  language: "en-GB",
} as const;

const calmChoice = {
  id: "voice-calm",
  name: "Calm",
  language: "en-US",
} as const;

test("web speak falls back to system default with warning, safe log and session reconciliation when saved voice is absent from nonempty list", () => {
  const engine = installWebEngine({ voices: [calmWebVoice] });
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  const errors: string[] = [];
  const ends: NarrationEnd[] = [];
  const privateText = "PRIVATE_DIARY_SECRET_12345";
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      privateText,
      (reason) => ends.push(reason),
      (message) => errors.push(message),
      brightChoice.id,
      1.25,
      undefined,
      (warning) => warnings.push(warning),
    );

    assert.deepEqual(errors, []);
    assert.equal(engine.utterances.length, 1);
    assert.equal(engine.utterances[0].voice, null);
    assert.equal(engine.utterances[0].lang, "");
    assert.equal(engine.utterances[0].rate, 1.25);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /device default/i);
    assert.equal(logs.warnings.length, 1);
    assert.ok(
      !logs.warnings[0].includes(privateText),
      "warning log must never include private spoken text",
    );
    assert.equal(
      voiceChoice.getVoiceChoice(),
      null,
      "missing voice must reconcile session voice choice to system default",
    );

    engine.utterances[0].onstart?.();
    assert.equal(narrationState.getNarrationState(), "playing");
    engine.utterances[0].onend?.();
    assert.deepEqual(ends, ["finished"]);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
    engine.uninstall();
  }
});

test("web speak does not overwrite a different active session voice when a distinct voiceId falls back", () => {
  const engine = installWebEngine({ voices: [calmWebVoice] });
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  voiceChoice.chooseVoice(calmChoice);

  try {
    webNarration.speak(
      "Tiny ideas. Good for your noodle.",
      () => {},
      (message) => assert.fail(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );

    assert.equal(engine.utterances.length, 1);
    assert.equal(engine.utterances[0].voice, null);
    assert.equal(warnings.length, 1);
    assert.deepEqual(voiceChoice.getVoiceChoice(), calmChoice);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
    engine.uninstall();
  }
});

test("web speak waits for delayed voiceschanged and uses the saved voice without warning when it arrives", () => {
  const engine = installWebEngine({ voices: [], withEvents: true });
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  const errors: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      "Delayed voice arrival",
      () => {},
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );

    assert.equal(engine.utterances.length, 0);
    assert.equal(narrationState.getNarrationState(), "starting");
    assert.equal(engine.listenerCount, 1);

    engine.setVoices([calmWebVoice, brightWebVoice]);
    engine.emitVoicesChanged();

    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, []);
    assert.deepEqual(logs.warnings, []);
    assert.equal(engine.listenerCount, 0);
    assert.equal(engine.utterances.length, 1);
    assert.equal(engine.utterances[0].voice?.voiceURI, brightChoice.id);
    assert.equal(engine.utterances[0].lang, "en-GB");
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
    engine.uninstall();
  }
});

test("web speak falls back after delayed voiceschanged delivers a nonempty list lacking the saved voice", () => {
  const engine = installWebEngine({ voices: [], withEvents: true });
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  const errors: string[] = [];
  const privateText = "PRIVATE_DELAYED_TEXT_9876";
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      privateText,
      () => {},
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );

    engine.setVoices([calmWebVoice]);
    engine.emitVoicesChanged();

    assert.deepEqual(errors, []);
    assert.equal(engine.utterances.length, 1);
    assert.equal(engine.utterances[0].voice, null);
    assert.equal(warnings.length, 1);
    assert.equal(logs.warnings.length, 1);
    assert.ok(!logs.warnings[0].includes(privateText));
    assert.equal(voiceChoice.getVoiceChoice(), null);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
    engine.uninstall();
  }
});

test("web speak fails actionably and preserves saved voice when delayed voice list stays empty until timeout", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const engine = installWebEngine({ voices: [], withEvents: true });
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  const errors: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      "Card body",
      () => assert.fail("should not finish when zero voices exist"),
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );

    assert.equal(engine.utterances.length, 0);
    t.mock.timers.tick(2000);

    assert.equal(engine.utterances.length, 0);
    assert.equal(engine.listenerCount, 0);
    assert.deepEqual(warnings, []);
    assert.deepEqual(logs.warnings, []);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /voice settings/i);
    assert.equal(narrationState.getNarrationState(), "error");
    assert.deepEqual(
      voiceChoice.getVoiceChoice(),
      brightChoice,
      "empty inventory must not overwrite saved session choice",
    );
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
    engine.uninstall();
  }
});

test("web stop cancels a pending delayed voice wait and ignores late voiceschanged", () => {
  const engine = installWebEngine({ voices: [], withEvents: true });
  const ends: NarrationEnd[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      "Card body",
      (reason) => ends.push(reason),
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );

    webNarration.stop();
    assert.deepEqual(ends, ["stopped"]);
    assert.equal(engine.listenerCount, 0);

    engine.setVoices([calmWebVoice]);
    engine.emitVoicesChanged();

    assert.equal(engine.utterances.length, 0);
    assert.deepEqual(warnings, []);
    assert.deepEqual(errors, []);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
    engine.uninstall();
  }
});

test("web speak fails actionably when zero voices exist without event support or synthesis engine is disabled", () => {
  const engine = installWebEngine({ voices: [], withEvents: false });
  const errors: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    webNarration.speak(
      "Card body",
      () => assert.fail("should not finish when zero voices exist"),
      (message) => errors.push(message),
      brightChoice.id,
    );
    assert.equal(engine.utterances.length, 0);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /voice settings/i);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    webNarration.stop();
    engine.uninstall();
  }

  const disabledErrors: string[] = [];
  try {
    assert.equal(webNarration.supported(), false);
    webNarration.speak(
      "Card body",
      () => assert.fail("should not finish when engine is disabled"),
      (message) => disabledErrors.push(message),
      brightChoice.id,
    );
    assert.equal(disabledErrors.length, 1);
    assert.match(disabledErrors[0], /not available/i);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    webNarration.stop();
    voiceChoice.chooseVoice(null);
  }
});

test("native speak falls back to undefined voice with warning, safe log and session reconciliation when saved voice is absent from nonempty list", async () => {
  nativeSdk.spoken = [];
  nativeSdk.voices = async () => [
    { identifier: "voice-calm", name: "Calm", language: "en-US" },
  ];
  const logs = captureConsoleWarnings();
  const warnings: string[] = [];
  const errors: string[] = [];
  const ends: NarrationEnd[] = [];
  const privateText = "PRIVATE_NATIVE_NOTE_4242";
  voiceChoice.chooseVoice(brightChoice);

  try {
    nativeNarration.speak(
      privateText,
      (reason) => ends.push(reason),
      (message) => errors.push(message),
      brightChoice.id,
      1.5,
      undefined,
      (warning) => warnings.push(warning),
    );

    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.deepEqual(errors, []);
    assert.equal(nativeSdk.spoken.length, 1);
    assert.equal(nativeSdk.spoken[0].text, privateText);
    assert.equal(nativeSdk.spoken[0].options.voice, undefined);
    assert.equal("voice" in nativeSdk.spoken[0].options, false);
    assert.equal(nativeSdk.spoken[0].options.rate, 1.5);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /device default/i);
    assert.equal(logs.warnings.length, 1);
    assert.ok(!logs.warnings[0].includes(privateText));
    assert.equal(voiceChoice.getVoiceChoice(), null);

    nativeSdk.spoken[0].options.onStart?.();
    assert.equal(narrationState.getNarrationState(), "playing");
    nativeSdk.spoken[0].options.onDone?.();
    assert.deepEqual(ends, ["finished"]);
  } finally {
    nativeNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
  }
});

test("native speak fails actionably when zero voices exist or voice enumeration fails, without overwriting saved voice", async () => {
  nativeSdk.spoken = [];
  nativeSdk.voices = async () => [];
  const errors: string[] = [];
  const warnings: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    nativeNarration.speak(
      "Card body",
      () => assert.fail("should not finish with zero native voices"),
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(nativeSdk.spoken.length, 0);
    assert.deepEqual(warnings, []);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /No device voice was found/i);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);

    nativeSdk.voices = async () => {
      throw new Error("TTS disabled");
    };
    const engineErrors: string[] = [];
    nativeNarration.speak(
      "Card body",
      () => assert.fail("should not finish when native TTS throws"),
      (message) => engineErrors.push(message),
      brightChoice.id,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(nativeSdk.spoken.length, 0);
    assert.equal(engineErrors.length, 1);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    nativeNarration.stop();
    voiceChoice.chooseVoice(null);
  }
});

test("native stop during pending voice enumeration cancels playback and skips fallback reconciliation", async () => {
  nativeSdk.spoken = [];
  let resolveVoices: (value: readonly NativeVoice[]) => void = () => {};
  nativeSdk.voices = () =>
    new Promise<readonly NativeVoice[]>((resolve) => {
      resolveVoices = resolve;
    });
  const logs = captureConsoleWarnings();
  const ends: NarrationEnd[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  voiceChoice.chooseVoice(brightChoice);

  try {
    nativeNarration.speak(
      "Card body",
      (reason) => ends.push(reason),
      (message) => errors.push(message),
      brightChoice.id,
      1,
      undefined,
      (warning) => warnings.push(warning),
    );
    nativeNarration.stop();
    resolveVoices([
      { identifier: "voice-calm", name: "Calm", language: "en-US" },
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.deepEqual(ends, ["stopped"]);
    assert.equal(nativeSdk.spoken.length, 0);
    assert.deepEqual(warnings, []);
    assert.deepEqual(errors, []);
    assert.deepEqual(logs.warnings, []);
    assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  } finally {
    nativeNarration.stop();
    voiceChoice.chooseVoice(null);
    logs.restore();
  }
});

test("pure voice resolution and session reconciliation distinguish empty inventory from genuinely absent voices", () => {
  assert.deepEqual(
    narrationVoices.resolveNarrationVoice("voice-bright", ["voice-calm"]),
    {
      status: "fallback",
      voiceId: undefined,
      missingVoiceId: "voice-bright",
      warning: narrationVoices.missingVoiceFallbackWarning,
    },
  );
  assert.deepEqual(
    narrationVoices.resolveNarrationVoice("voice-bright", [
      "voice-calm",
      "voice-bright",
    ]),
    {
      status: "selected",
      voiceId: "voice-bright",
    },
  );
  assert.deepEqual(narrationVoices.resolveNarrationVoice("voice-bright", []), {
    status: "unavailable",
    error: narrationVoices.noDeviceVoiceError,
  });
  assert.deepEqual(narrationVoices.resolveNarrationVoice(undefined, []), {
    status: "unavailable",
    error: narrationVoices.noDeviceVoiceError,
  });
  assert.deepEqual(
    narrationVoices.resolveNarrationVoice(undefined, [], {
      allowEmptyDefault: true,
    }),
    {
      status: "default",
      voiceId: undefined,
    },
  );

  voiceChoice.chooseVoice(brightChoice);
  assert.equal(voiceChoice.reconcileAvailableVoices([]), false);
  assert.deepEqual(voiceChoice.getVoiceChoice(), brightChoice);
  assert.equal(voiceChoice.reconcileAvailableVoices([calmChoice]), true);
  assert.equal(voiceChoice.getVoiceChoice(), null);
});
