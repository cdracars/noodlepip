import assert from "node:assert/strict";
import { existsSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import type { ComponentRef } from "react";
import type { View } from "react-native";
import { ideas } from "../domain/catalog.ts";
import { cardImageDocument } from "../domain/card-image.ts";

// NOT DEVICE OR SIMULATOR EXECUTION. External Expo font/sharing/filesystem and
// view-shot SDK modules are stand-ins. The real public adapter runs against a
// real owned Node temporary file; this proves adapter ordering, refusal and
// cleanup control flow, not native capture pixels, share delivery or OS erasure.
const encodedPng = "iVBORw0KGgo="; // PNG signature stand-in, not rendered pixels.
const sdk = {
  root: "",
  deletion: "ok",
  infoFails: false,
  writeFails: false,
  available: async (): Promise<boolean> => true,
  capture: async (_view: unknown, _options: unknown): Promise<string> => {
    throw new Error("No capture prepared.");
  },
  share: async (_uri: string, _options: unknown): Promise<void> => {},
};
class File {
  private readonly path: string;
  readonly uri: string;
  constructor(root: string, name: string) {
    this.path = join(root, name);
    this.uri = pathToFileURL(this.path).href;
    assert.equal(
      dirname(this.path),
      sdk.root,
      "adapter cleanup stays inside this attempt's owned directory",
    );
  }
  get exists() {
    return existsSync(this.path);
  }
  info() {
    if (sdk.infoFails) throw new Error("Access denied.");
    return existsSync(this.path)
      ? { exists: true, size: statSync(this.path).size }
      : { exists: false };
  }
  async write(value: string, options: unknown) {
    assert.deepEqual(options, { encoding: "base64" });
    writeFileSync(this.path, Buffer.from(value, "base64"));
    if (sdk.writeFails) throw new Error("Interrupted write.");
  }
  delete() {
    if (sdk.deletion === "throw") throw new Error("Deletion denied.");
    if (sdk.deletion !== "silent") unlinkSync(this.path);
  }
}
Reflect.set(globalThis, "cardImageAdapterSdk", {
  File,
  Paths: {
    get cache() {
      return sdk.root;
    },
  },
  loadAsync: async () => {},
  isAvailableAsync: () => sdk.available(),
  captureRef: (view: unknown, options: unknown) => sdk.capture(view, options),
  shareAsync: (uri: string, options: unknown) => sdk.share(uri, options),
});
const standIns = new Map(
  Object.entries({
    "expo-font": ["loadAsync"],
    "expo-sharing": ["isAvailableAsync", "shareAsync"],
    "expo-file-system": ["File", "Paths"],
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
  sdk.deletion = "ok";
  sdk.infoFails = false;
  sdk.writeFails = false;
  sdk.available = async () => true;
  sdk.share = async () => {};
  const path = join(root, "noodlepip-card-image-export-v1.png");
  const other = join(root, "unrelated.txt");
  writeFileSync(other, "Another attempt's bytes.");
  const uri = pathToFileURL(path).href;
  sdk.capture = async () => encodedPng;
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
        started.resolve();
        await captured.promise;
        return encodedPng;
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
        started.resolve();
        await captured.promise;
        return encodedPng;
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
        result: "base64",
      });

      return encodedPng;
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

test("failed cleanup cannot accumulate exports and survives a fresh adapter import", async () => {
  await withCaptureFile(async (path, uri) => {
    let captures = 0;
    sdk.capture = async () => {
      captures++;
      return encodedPng;
    };
    sdk.deletion = "throw";
    const result = await saveCardImage(preview(), false, {
      current: viewToken(),
    });
    assert.match(result, /cleanup could not be confirmed/);
    assert.equal(existsSync(path), true);
    // A fresh module has a new local scope; the fixed on-disk identity survives it.
    const fresh = await import(`./card-image.ts?restart=${Date.now()}`);
    for (const deletion of ["throw", "silent"]) {
      sdk.deletion = deletion;
      await assert.rejects(
        fresh.saveCardImage(preview(), false, { current: viewToken() }),
      );
      assert.equal(captures, 1);
      assert.equal(existsSync(path), true);
    }
    sdk.deletion = "ok";
    sdk.share = async (shared) => {
      assert.equal(shared, uri);
    };
    await fresh.saveCardImage(preview(), false, { current: viewToken() });
    assert.equal(captures, 2);
    assert.equal(existsSync(path), false);
  });
});

test("global admission refuses another caller before capture or deletion", async () => {
  await withCaptureFile(async (path) => {
    const sharing = deferred<void>();
    const finish = deferred<void>();
    let captures = 0;
    sdk.capture = async () => {
      captures++;
      return encodedPng;
    };
    sdk.share = async () => {
      sharing.resolve();
      await finish.promise;
    };
    const first = saveCardImage(preview(), false, { current: viewToken() });
    await sharing.promise;
    try {
      await assert.rejects(
        saveCardImage(preview(), false, { current: viewToken() }),
        /already/,
      );
      assert.equal(captures, 1);
      assert.equal(existsSync(path), true);
    } finally {
      finish.resolve();
    }
    await first;
    assert.equal(existsSync(path), false);
  });
});

test("a prior fixed file retires before capture; inaccessible storage refuses capture", async () => {
  await withCaptureFile(async (path) => {
    writeFileSync(path, "A prior process's partial capture.");
    let captures = 0;
    sdk.capture = async () => {
      captures++;
      assert.equal(existsSync(path), false);
      return encodedPng;
    };
    sdk.infoFails = true;
    await assert.rejects(
      saveCardImage(preview(), false, { current: viewToken() }),
    );
    assert.equal(captures, 0);
    sdk.infoFails = false;
    await saveCardImage(preview(), false, { current: viewToken() });
    assert.equal(captures, 1);
    assert.equal(existsSync(path), false);
  });
});

test("oversize or malformed captures never write or share", async () => {
  await withCaptureFile(async (path) => {
    let shares = 0;
    sdk.share = async () => {
      shares++;
    };
    for (const value of [
      "invalid",
      "iVBORw0KGgo=" + "A".repeat(12 * 1024 * 1024),
    ]) {
      sdk.capture = async () => value;
      await assert.rejects(
        saveCardImage(preview(), false, { current: viewToken() }),
      );
      assert.equal(existsSync(path), false);
    }
    assert.equal(shares, 0);
  });
});

test("native admits exactly 8 MiB encoded PNG bytes and refuses one extra byte", async () => {
  await withCaptureFile(async (path) => {
    const bytes = Buffer.alloc(8 * 1024 * 1024);
    Buffer.from(encodedPng, "base64").copy(bytes);
    sdk.capture = async () => bytes.toString("base64");
    let shares = 0;
    sdk.share = async () => {
      shares++;
      assert.deepEqual(await readFile(path), bytes);
    };
    await saveCardImage(preview(), false, { current: viewToken() });
    assert.equal(shares, 1);
    assert.equal(existsSync(path), false);
    sdk.capture = async () =>
      Buffer.concat([bytes, Buffer.of(0)]).toString("base64");
    await assert.rejects(
      saveCardImage(preview(), false, { current: viewToken() }),
      /budget/,
    );
    assert.equal(shares, 1);
    assert.equal(existsSync(path), false);
  });
});

test("a failed write retires partial bytes and releases admission for retry", async () => {
  await withCaptureFile(async (path) => {
    sdk.writeFails = true;
    await assert.rejects(
      saveCardImage(preview(), false, { current: viewToken() }),
      /Interrupted write/,
    );
    assert.equal(existsSync(path), false);
    sdk.writeFails = false;
    await saveCardImage(preview(), false, { current: viewToken() });
    assert.equal(existsSync(path), false);
  });
});
