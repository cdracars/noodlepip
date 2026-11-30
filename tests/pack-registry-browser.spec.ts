import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import ts from "typescript";
import type * as Registry from "../src/platform/pack-registry.web";
import type * as Quota from "../src/platform/storage-quota.web";
import type * as Estimate from "../src/domain/pack-storage-estimate";

declare global {
  interface Window {
    packRegistryFixture: typeof Registry;
    storageQuotaFixture: typeof Quota;
    packStorageEstimateFixture: typeof Estimate;
  }
}

const manifest = {
  packId: "registry-fixture",
  version: "1.0.0",
  title: "Registry fixture",
  description: "Three-byte fixture",
  sizeBytes: 3,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};

async function openFixture(page: Page) {
  const prefix = "/__registry_fixture/";
  const files = [
    "platform/pack-registry.web.ts",
    "platform/storage-quota.web.ts",
    "domain/pack-storage-estimate.ts",
    "platform/pack-integrity.web.ts",
    "domain/pack-registry.ts",
    "domain/pack-integrity.ts",
    "domain/content-pack-types.ts",
    "domain/content-language.ts",
  ];
  const modules = new Map(
    await Promise.all(
      files.map(
        async (file) =>
          [
            file,
            ts.transpileModule(await readFile(resolve("src", file), "utf8"), {
              compilerOptions: {
                module: ts.ModuleKind.ESNext,
                target: ts.ScriptTarget.ES2022,
              },
            }).outputText,
          ] as const,
      ),
    ),
  );
  await page.route("**/*", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === prefix)
      return route.fulfill({
        contentType: "text/html",
        body: `<script type="module">import * as fixture from '${prefix}platform/pack-registry.web.ts'; import * as quota from '${prefix}platform/storage-quota.web.ts'; import * as estimate from '${prefix}domain/pack-storage-estimate.ts'; window.packRegistryFixture = fixture; window.storageQuotaFixture = quota; window.packStorageEstimateFixture = estimate;</script>`,
      });
    const source = modules.get(path.slice(prefix.length));
    if (path.startsWith(prefix) && source)
      return route.fulfill({ contentType: "text/javascript", body: source });
    return route.abort();
  });
  await page.goto(prefix);
  await page.waitForFunction(
    () =>
      typeof window.packRegistryFixture?.createWebPackRegistry === "function",
  );
}

test("the web registry reads persisted IndexedDB metadata and unregister leaves payload bytes", async ({
  page,
}) => {
  await openFixture(page);
  const result = await page.evaluate(async (manifest) => {
    const name = window.packRegistryFixture.webPackRegistryDatabaseName;
    const { createWebPackRegistry, webPackRegistryStores } =
      window.packRegistryFixture;
    const registry = createWebPackRegistry();
    const initial = await registry.getState();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(webPackRegistryStores.payloads, "readwrite");
      tx.objectStore(webPackRegistryStores.payloads).put(
        new Blob(["abc"]),
        `${manifest.packId}/${manifest.sha256}`,
      );
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    await registry.registerPack(manifest);
    const reloaded = await createWebPackRegistry().getPack(manifest.packId);
    await registry.unregisterPack(manifest.packId);
    const payload = await new Promise<unknown>((resolve, reject) => {
      const request = db
        .transaction(webPackRegistryStores.payloads)
        .objectStore(webPackRegistryStores.payloads)
        .get(`${manifest.packId}/${manifest.sha256}`);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return {
      initial: initial.health,
      reloaded,
      listed: await registry.listPacks(),
      payload: payload instanceof Blob ? await payload.text() : null,
    };
  }, manifest);
  expect(result).toEqual({
    initial: "fresh",
    reloaded: manifest,
    listed: [],
    payload: "abc",
  });
});

test("web registry writes fail closed when browser writer locks are unavailable", async ({
  page,
}) => {
  await openFixture(page);
  const result = await page.evaluate(async (manifest) => {
    const mod = window.packRegistryFixture;
    const registry = mod.createWebPackRegistry();
    await registry.getState();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(mod.webPackRegistryDatabaseName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        mod.webPackRegistryStores.payloads,
        "readwrite",
      );
      tx.objectStore(mod.webPackRegistryStores.payloads).put(
        new Blob(["abc"]),
        `${manifest.packId}/${manifest.sha256}`,
      );
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    Object.defineProperty(navigator, "locks", {
      value: undefined,
      configurable: true,
    });
    let refused = false;
    try {
      await registry.registerPack(manifest);
    } catch {
      refused = true;
    }
    const state = await registry.getState();
    db.close();
    return { refused, health: state.health, packs: state.packs.length };
  }, manifest);
  expect(result).toEqual({ refused: true, health: "fresh", packs: 0 });
});

test("a corrupt web pointer stays intact and blocks changes while verified metadata remains readable", async ({
  page,
}) => {
  await openFixture(page);
  const result = await page.evaluate(async (manifest) => {
    const mod = window.packRegistryFixture;
    const registry = mod.createWebPackRegistry();
    await registry.getState();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(mod.webPackRegistryDatabaseName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const put = (store: string, key: string, value: Blob) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    await put(
      mod.webPackRegistryStores.payloads,
      `${manifest.packId}/${manifest.sha256}`,
      new Blob(["abc"]),
    );
    await registry.registerPack(manifest);
    await put(
      mod.webPackRegistryStores.pointers,
      "a",
      new Blob(["{broken pointer"]),
    );
    const state = await registry.getState();
    let refused = false;
    try {
      await registry.unregisterPack(manifest.packId);
    } catch {
      refused = true;
    }
    const raw = await new Promise<unknown>((resolve, reject) => {
      const request = db
        .transaction(mod.webPackRegistryStores.pointers)
        .objectStore(mod.webPackRegistryStores.pointers)
        .get("a");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return {
      refused,
      health: state.health,
      ids: state.packs.map((pack) => pack.packId),
      raw: raw instanceof Blob ? await raw.text() : null,
    };
  }, manifest);
  expect(result).toEqual({
    refused: true,
    health: "degraded",
    ids: [manifest.packId],
    raw: "{broken pointer",
  });
});

test("two web tabs keep both concurrently registered packs", async ({
  page,
  context,
}) => {
  await openFixture(page);
  const second = { ...manifest, packId: "second-pack" };
  await page.evaluate(
    async (packs) => {
      const mod = window.packRegistryFixture;
      await mod.createWebPackRegistry().getState();
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(mod.webPackRegistryDatabaseName);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(
          mod.webPackRegistryStores.payloads,
          "readwrite",
        );
        for (const pack of packs)
          tx.objectStore(mod.webPackRegistryStores.payloads).put(
            new Blob(["abc"]),
            `${pack.packId}/${pack.sha256}`,
          );
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    },
    [manifest, second],
  );
  const peer = await context.newPage();
  try {
    await openFixture(peer);
    await Promise.all([
      page.evaluate(
        (pack) =>
          window.packRegistryFixture.createWebPackRegistry().registerPack(pack),
        manifest,
      ),
      peer.evaluate(
        (pack) =>
          window.packRegistryFixture.createWebPackRegistry().registerPack(pack),
        second,
      ),
    ]);
    await page.reload();
    await page.waitForFunction(() => Boolean(window.packRegistryFixture));
    const ids = await page.evaluate(async () =>
      (
        await window.packRegistryFixture.createWebPackRegistry().listPacks()
      ).map((pack) => pack.packId),
    );
    expect(ids).toEqual(["registry-fixture", "second-pack"]);
  } finally {
    await peer.close();
  }
});

test("Chromium reports origin quota without inventing an expanded pack size", async ({
  page,
}) => {
  await openFixture(page);
  const result = await page.evaluate(async (manifest) => {
    const quota = await window.storageQuotaFixture.readStorageQuota();
    const report = window.packStorageEstimateFixture.estimatePackStorage({
      manifest,
      expandedBytes: null,
      safetyMarginBytes: 0,
      quota,
      nowMs: quota.checkedAtMs,
      maxAgeMs: 1000,
    });
    return {
      scope: quota.scope,
      measured: Number.isSafeInteger(quota.checkedAtMs),
      knownBytes:
        typeof quota.availableBytes === "number" &&
        Number.isSafeInteger(quota.availableBytes) &&
        quota.availableBytes >= 0,
      status: report.status,
      peak: report.estimatedPeakAdditionalBytes,
      description: report.description,
    };
  }, manifest);
  expect(result.scope).toBe("origin");
  expect(result.measured).toBe(true);
  expect(result.knownBytes).toBe(true);
  expect(result.status).toBe("unknown");
  expect(result.peak).toBeNull();
  expect(result.description).toContain("Expanded copy: unknown");
  expect(result.description).toContain("not a guarantee");
});
