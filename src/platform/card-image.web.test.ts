import assert from "node:assert/strict";
import { resolveObjectURL } from "node:buffer";
import { registerHooks } from "node:module";
import test from "node:test";
import { ideas } from "../domain/catalog.ts";
import { cardImageDocument } from "../domain/card-image.ts";
import { imageExportLimitBytes } from "./image-cache.ts";

// Real Blob/object-URL bytes; external Expo font and DOM download boundaries
// are stand-ins. This is not browser download delivery or memory evidence.
let load = async () => {};
Reflect.set(globalThis, "cardWebFont", { loadAsync: () => load() });
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "expo-font")
      return {
        url: "data:text/javascript,export const {loadAsync}=globalThis.cardWebFont",
        shortCircuit: true,
      };
    if (/^\.\.?\//u.test(specifier) && !/\.[a-z]+$/iu.test(specifier))
      return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});
const { prepareCardImage, saveCardImage } = await import("./card-image.web.ts");
function preview(blob: Blob) {
  return {
    document: cardImageDocument(ideas[0]),
    layout: null,
    uri: null,
    blob,
  };
}

test("web rejects oversize Blob before creating a DOM download", async () => {
  await assert.rejects(
    saveCardImage(
      preview(new Blob([new Uint8Array(imageExportLimitBytes + 1)])),
      false,
    ),
    /budget/,
  );
});

test("web preparation holds global admission before waiting on fonts and releases on rejection", async () => {
  let fail: (error: Error) => void = () => {};
  load = () =>
    new Promise<void>((_, reject) => {
      fail = reject;
    });
  // Metro bundled-asset require is an external boundary, absent in Node ESM.
  const originalRequire = Object.getOwnPropertyDescriptor(
    globalThis,
    "require",
  );
  Reflect.set(globalThis, "require", (path: string) => {
    assert.match(path, /AtkinsonHyperlegible-Regular.ttf$/);
    return 1;
  });
  try {
    const preparing = prepareCardImage(cardImageDocument(ideas[0]));
    await assert.rejects(
      prepareCardImage(cardImageDocument(ideas[1])),
      /already/,
    );
    fail(new Error("Font unavailable."));
    await assert.rejects(preparing, /Font unavailable/);
    load = async () => {
      throw new Error("Second font attempt.");
    };
    await assert.rejects(
      prepareCardImage(cardImageDocument(ideas[0])),
      /Second font/,
    );
  } finally {
    if (originalRequire)
      Object.defineProperty(globalThis, "require", originalRequire);
    else Reflect.deleteProperty(globalThis, "require");
  }
});

for (const clickFails of [false, true]) {
  test(`web download retains exact Blob and lease until URL retirement (click failure: ${clickFails})`, async (context) => {
    context.mock.timers.enable({ apis: ["setTimeout"] });
    const original = Object.getOwnPropertyDescriptor(globalThis, "document");
    let removed = false;
    const link = {
      href: "",
      download: "",
      click() {
        if (clickFails) throw new Error("Download refused.");
      },
      remove() {
        removed = true;
      },
    };
    Reflect.set(globalThis, "document", {
      createElement: (tag: string) => {
        assert.equal(tag, "a");
        return link;
      },
      body: { appendChild: (element: unknown) => assert.equal(element, link) },
    });
    try {
      const blob = new Blob(["Original exact preview PNG stand-in."]);
      const saving = saveCardImage(preview(blob), false);
      // Attach the rejection observer before advancing the delayed cleanup.
      const outcome = saving.then(
        (value) => value,
        (error: unknown) => error,
      );
      const owned = resolveObjectURL(link.href);
      assert.ok(owned);
      assert.deepEqual(await owned.bytes(), await blob.bytes());
      assert.equal(removed, true);
      await assert.rejects(saveCardImage(preview(blob), false), /already/);
      context.mock.timers.tick(1000);
      const result = await outcome;
      assert.equal(resolveObjectURL(link.href), undefined);
      if (clickFails) {
        assert.ok(result instanceof Error);
        assert.match(result.message, /Download refused/);
      } else {
        assert.equal(typeof result, "string");
        assert.match(String(result), /cannot confirm/);
      }
    } finally {
      if (original) Object.defineProperty(globalThis, "document", original);
      else Reflect.deleteProperty(globalThis, "document");
      context.mock.timers.reset();
    }
  });
}
