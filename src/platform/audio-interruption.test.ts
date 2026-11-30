import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";
import type { NarrationEnd } from "../ui/narration-state.ts";

// Expo bundles platform modules with extensionless relative imports, which plain
// Node ESM rejects. This resolver is local to this test process and only appends
// .ts to relative specifiers that lack an explicit TypeScript extension.
const resolverSource = `
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !specifier.endsWith(".ts")) {
      return nextResolve(specifier + ".ts", context);
    }
    throw error;
  }
}`;
register(`data:text/javascript,${encodeURIComponent(resolverSource)}`);

const { pause, speak, stop } = await import("./narration.web.ts");
const { claimPlayback } = await import("./playback-owner.ts");
const { getNarrationState } = await import("../ui/narration-state.ts");

// Browser SpeechSynthesis public surface only. narration.web.ts reads
// window.speechSynthesis and window.SpeechSynthesisUtterance lazily, so the
// real adapter and real playback owner run without module mocks.
function installEngine() {
  const utterances: Utterance[] = [];
  const counts = { cancel: 0, pause: 0, resume: 0 };
  const synthesis = {
    paused: false,
    getVoices: () => [],
    speak: (utterance: Utterance) => {
      utterances.push(utterance);
    },
    cancel: () => {
      counts.cancel++;
    },
    pause: () => {
      counts.pause++;
      synthesis.paused = true;
    },
    resume: () => {
      counts.resume++;
      synthesis.paused = false;
    },
  };
  class Utterance {
    readonly text: string;
    rate = 1;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: ((event: { error: string }) => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }
  Reflect.set(globalThis, "window", {
    speechSynthesis: synthesis,
    SpeechSynthesisUtterance: Utterance,
  });
  return {
    utterances,
    counts,
    uninstall: () => Reflect.deleteProperty(globalThis, "window"),
  };
}

test("an engine end while paused is an interruption, not a finished card", async () => {
  const engine = installEngine();
  const ends: NarrationEnd[] = [];
  try {
    speak(
      "Card one.",
      (reason) => ends.push(reason),
      (message) => assert.fail(message),
    );
    const utterance = engine.utterances[0];
    utterance.onstart?.();
    assert.equal(await pause(), true);
    utterance.onend?.();
    assert.deepEqual(
      ends,
      ["stopped"],
      "a paused utterance that ends must not report finished; the queue would advance",
    );
    assert.equal(getNarrationState(), "idle");
  } finally {
    stop();
    engine.uninstall();
  }
});

test("a supported interruption error releases the owner and never reports completion", async () => {
  const engine = installEngine();
  const ends: NarrationEnd[] = [];
  try {
    speak(
      "Card one.",
      (reason) => ends.push(reason),
      (message) => assert.fail(message),
    );
    const utterance = engine.utterances[0];
    utterance.onstart?.();
    utterance.onerror?.({ error: "interrupted" });
    assert.deepEqual(ends, ["stopped"]);
    assert.equal(getNarrationState(), "idle");
    assert.equal(await pause(), false);
    utterance.onend?.();
    assert.deepEqual(ends, ["stopped"]);
    assert.equal(engine.counts.pause, 0);
  } finally {
    stop();
    engine.uninstall();
  }
});

test("competing foreground media stops narration through the real playback owner", () => {
  const engine = installEngine();
  const ends: NarrationEnd[] = [];
  try {
    speak(
      "Card one.",
      (reason) => ends.push(reason),
      (message) => assert.fail(message),
    );
    engine.utterances[0].onstart?.();
    claimPlayback(() => {});
    assert.deepEqual(ends, ["stopped"]);
    assert.equal(getNarrationState(), "idle");
    assert.ok(engine.counts.cancel >= 1);
  } finally {
    stop();
    engine.uninstall();
  }
});
