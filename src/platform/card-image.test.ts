import assert from "node:assert/strict";
import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ComponentRef } from "react";
import type { View } from "react-native";
import { ideas } from "../domain/catalog.ts";
import { cardImageDocument } from "../domain/card-image.ts";

// NOT DEVICE OR SIMULATOR EXECUTION. External Expo font/sharing/filesystem and
// view-shot SDK modules are stand-ins. The real public adapter runs against a
// real owned Node temporary file; this proves adapter ordering, refusal and
// cleanup control flow, not native capture pixels, share delivery or OS erasure.
const sdk = {
  root: "",
  available: async (): Promise<boolean> => true,
  capture: async (_view: unknown, _options: unknown): Promise<string> => {
    throw new Error("No capture prepared.");
  },
  share: async (_uri: string, _options: unknown): Promise<void> => {},
};
class File {
  private readonly path: string;
  constructor(uri: string) {
    this.path = fileURLToPath(uri);
    assert.equal(
      dirname(this.path),
      sdk.root,
      "adapter cleanup stays inside this attempt's owned directory",
    );
  }
  get exists() {
    return existsSync(this.path);
  }
  delete() {
    unlinkSync(this.path);
  }
}
Reflect.set(globalThis, "cardImageAdapterSdk", {
  File,
  loadAsync: async () => {},
  isAvailableAsync: () => sdk.available(),
  captureRef: (view: unknown, options: unknown) => sdk.capture(view, options),
  shareAsync: (uri: string, options: unknown) => sdk.share(uri, options),
});
const standIns = new Map(
  Object.entries({
    "expo-font": ["loadAsync"],
    "expo-sharing": ["isAvailableAsync", "shareAsync"],
    "expo-file-system": ["File"],
    "react-native-view-shot": ["captureRef"],
  }).map(([specifier, names]) => [
    specifier,
    `data:text/javascript,${encodeURIComponent(`export const { ${names.join(",")} } = globalThis.cardImageAdapterSdk;`)}`,
  ]),
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = standIns.get(specifier);
    if (url) return { url, shortCircuit: true };
    if (/^\.\.?\//u.test(specifier) && !/\.[a-z]+$/iu.test(specifier))
      return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});
const { saveCardImage } = await import("./card-image.ts");

function deferred<T>() {
  let settle: (value: T) => void = () => {
    throw new Error("Deferred resolver not ready.");
  };
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: (value: T) => settle(value) };
}
function preview() {
  return {
    document: cardImageDocument(ideas[0]),
    layout: null,
    uri: null,
    blob: null,
  };
}
function viewToken() {
  // The adapter only compares this identity; SDK stand-ins never call any view
  // methods. This assertion does not make the token a real native View.
  return {} as ComponentRef<typeof View>;
}
async function withCaptureFile(
  action: (path: string, uri: string) => Promise<void>,
) {
  const root = await mkdtemp(join(tmpdir(), "noodlepip-card-image-"));
  sdk.root = root;
  sdk.available = async () => true;
  sdk.share = async () => {};
  const path = join(root, "captured.png");
  const other = join(root, "unrelated.txt");
  writeFileSync(other, "Another attempt's bytes.");
  const uri = pathToFileURL(path).href;
  sdk.capture = async () => {
    writeFileSync(path, "SDK capture stand-in, not rendered PNG pixels.");
    return uri;
  };
  try {
    await action(path, uri);
    assert.equal(await readFile(other, "utf8"), "Another attempt's bytes.");
  } finally {
    assert.equal(dirname(root), resolve(tmpdir()));
    assert.ok(basename(root).startsWith("noodlepip-card-image-"));
    await rm(root, { recursive: true, force: true });
  }
}

test(
  "a capture resolving after its view unmounts is never shared and its temporary file is removed",
  { timeout: 5000 },
  async () => {
    await withCaptureFile(async (path, uri) => {
      const started = deferred<void>();
      const captured = deferred<void>();
      let shares = 0;
      sdk.share = async () => {
        shares++;
      };
      sdk.capture = async () => {
        writeFileSync(path, "Retired capture stand-in.");
        started.resolve();
        await captured.promise;
        return uri;
      };
      const ref: { current: ComponentRef<typeof View> | null } = {
        current: viewToken(),
      };
      const exporting = saveCardImage(preview(), false, ref);
      await started.promise;
      ref.current = null;
      captured.resolve();
      const outcome = await exporting.then(
        () => null,
        (error: unknown) => error,
      );
      assert.equal(
        shares,
        0,
        "retired capture must not open an outbound share sheet",
      );
      assert.ok(outcome instanceof Error);
      assert.match(outcome.message, /image view changed/i);
      assert.equal(existsSync(path), false);
    });
  },
);

test(
  "retiring a view during the availability wait prevents capture and sharing",
  { timeout: 5000 },
  async () => {
    await withCaptureFile(async (path) => {
      const checking = deferred<void>();
      const availability = deferred<boolean>();
      let captures = 0;
      let shares = 0;
      sdk.available = async () => {
        checking.resolve();
        return availability.promise;
      };
      sdk.capture = async () => {
        captures++;
        throw new Error("Retired view must not be captured.");
      };
      sdk.share = async () => {
        shares++;
      };
      const ref: { current: ComponentRef<typeof View> | null } = {
        current: viewToken(),
      };
      const exporting = saveCardImage(preview(), false, ref);
      await checking.promise;
      ref.current = null;
      availability.resolve(true);
      const outcome = await exporting.then(
        () => null,
        (error: unknown) => error,
      );
      assert.equal(captures, 0);
      assert.equal(shares, 0);
      assert.ok(outcome instanceof Error);
      assert.match(outcome.message, /image view changed/i);
      assert.equal(existsSync(path), false);
    });
  },
);

test(
  "replacing a view identity during capture refuses the old image and cleans it",
  { timeout: 5000 },
  async () => {
    await withCaptureFile(async (path, uri) => {
      const started = deferred<void>();
      const captured = deferred<void>();
      let shares = 0;
      sdk.share = async () => {
        shares++;
      };
      sdk.capture = async () => {
        writeFileSync(path, "Previous view's capture stand-in.");
        started.resolve();
        await captured.promise;
        return uri;
      };
      const ref: { current: ComponentRef<typeof View> | null } = {
        current: viewToken(),
      };
      const exporting = saveCardImage(preview(), false, ref);
      await started.promise;
      ref.current = viewToken();
      captured.resolve();
      await assert.rejects(exporting, /image view changed/i);
      assert.equal(shares, 0);
      assert.equal(existsSync(path), false);
    });
  },
);

test("a current dedicated view requests a PNG handoff and removes its own temporary file after closure", async () => {
  await withCaptureFile(async (path, uri) => {
    const view = viewToken();
    let shares = 0;
    sdk.capture = async (capturedView, options) => {
      assert.equal(capturedView, view);
      assert.deepEqual(options, {
        format: "png",
        width: 1080,
        height: 1350,
        result: "tmpfile",
      });
      writeFileSync(path, "Current view's capture stand-in.");
      return uri;
    };
    sdk.share = async (sharedUri, options) => {
      assert.equal(sharedUri, uri);
      assert.deepEqual(options, {
        mimeType: "image/png",
        UTI: "public.png",
        dialogTitle: "Keep your Noodlepip card image",
      });
      assert.equal(existsSync(path), true);
      shares++;
    };
    const message = await saveCardImage(preview(), false, { current: view });
    assert.equal(shares, 1);
    assert.equal(
      message,
      "Share sheet closed. Noodlepip cannot confirm whether the image was saved.",
    );
    assert.equal(existsSync(path), false);
  });
});

test("a rejected native share still removes the captured temporary file", async () => {
  await withCaptureFile(async (path) => {
    sdk.share = async () => {
      throw new Error("SDK share rejection.");
    };
    await assert.rejects(
      saveCardImage(preview(), false, { current: viewToken() }),
      /SDK share rejection/,
    );
    assert.equal(existsSync(path), false);
  });
});
