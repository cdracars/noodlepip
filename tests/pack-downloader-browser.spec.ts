import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import ts from "typescript";
import type { createPackDownloader } from "../src/platform/pack-downloader.web";

declare global {
  interface Window {
    createPackFixtureDownloader: typeof createPackDownloader;
  }
}

const prefix = "/__pack_adapter_fixture/";
const sourceOrigin = "https://packs.example.test";
const manifest = {
  packId: "browser-fixture",
  version: "1.0.0",
  title: "Browser fixture",
  description: "Public three-byte test payload",
  sizeBytes: 3,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};

/** Exercise the actual adapter in Chromium without adding a product route or a
 * live host. Only external HTTP is stubbed. Routing disables the browser cache and can bypass CORS enforcement,
 * so these cases make no claim about CORS policy or cache storage/reuse.
 */
async function openFixture(
  page: Page,
  baseURL: string | undefined,
  response: "success" | "network-error",
) {
  if (!baseURL) throw new Error("The browser fixture needs a local base URL.");
  const pageOrigin = new URL(baseURL).origin;
  const files = [
    "platform/pack-downloader.web.ts",
    "platform/pack-integrity.web.ts",
    "domain/pack-download.ts",
    "domain/pack-download-manager.ts",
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
  const sourceMethods: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === sourceOrigin) {
      sourceMethods.push(route.request().method());
      if (response === "network-error") return route.abort("failed");
      return route.fulfill({
        status: 200,
        contentType: "application/octet-stream",
        headers: { "Access-Control-Allow-Origin": pageOrigin },
        body: "abc",
      });
    }
    if (url.origin === pageOrigin && url.pathname === prefix) {
      return route.fulfill({
        contentType: "text/html",
        body: `<script type="module">import { createPackDownloader } from "${prefix}modules/platform/pack-downloader.web.ts"; window.createPackFixtureDownloader = createPackDownloader;</script>`,
      });
    }
    const js = modules.get(url.pathname.slice(`${prefix}modules/`.length));
    if (
      url.origin === pageOrigin &&
      url.pathname.startsWith(`${prefix}modules/`) &&
      js
    ) {
      return route.fulfill({ contentType: "text/javascript", body: js });
    }
    return route.abort();
  });
  await page.goto(prefix);
  await page.waitForFunction(
    () => typeof window.createPackFixtureDownloader === "function",
  );
  return sourceMethods;
}

test("web pack staging in Chromium verifies a routed response with real Blob and WebCrypto", async ({
  page,
  baseURL,
}) => {
  const methods = await openFixture(page, baseURL, "success");
  expect(methods).toEqual([]);
  const result = await page.evaluate(
    async ({ manifest, sourceOrigin }) => {
      const download = window.createPackFixtureDownloader({
        approvedOrigins: [sourceOrigin],
      });
      const outcome = await download({
        manifest,
        url: `${sourceOrigin}/payload.bin`,
      });
      if (!outcome.ok) return { ok: false, reason: outcome.reason };
      if (!(outcome.staged instanceof Blob))
        throw new Error("Expected a Blob stage");
      const bytes = await outcome.staged.text();
      const size = outcome.staged.size;
      await outcome.discard();
      return { ok: true, bytes, size };
    },
    { manifest, sourceOrigin },
  );
  expect(result).toEqual({ ok: true, bytes: "abc", size: 3 });
  expect(methods).toEqual(["GET"]);
});

test("web pack staging in Chromium returns no Blob after a transport failure", async ({
  page,
  baseURL,
}) => {
  const methods = await openFixture(page, baseURL, "network-error");
  const result = await page.evaluate(
    async ({ manifest, sourceOrigin }) => {
      const download = window.createPackFixtureDownloader({
        approvedOrigins: [sourceOrigin],
      });
      return download({ manifest, url: `${sourceOrigin}/payload.bin` });
    },
    { manifest, sourceOrigin },
  );
  expect(result).toEqual({
    ok: false,
    reason: "request-failed",
    cleanup: { state: "not-needed" },
  });
  expect(methods).toEqual(["GET"]);
});
