import assert from "node:assert/strict";
import test from "node:test";

async function withStorage(value: unknown, action: () => Promise<void>) {
  const original = Object.getOwnPropertyDescriptor(navigator, "storage");
  Object.defineProperty(navigator, "storage", { configurable: true, value });
  try {
    await action();
  } finally {
    if (original) Object.defineProperty(navigator, "storage", original);
    else Reflect.deleteProperty(navigator, "storage");
  }
}

test("web quota reports remaining origin estimate, not device free space", async () => {
  await withStorage(
    { estimate: async () => ({ quota: 5242880, usage: 1048576 }) },
    async () => {
      const { readStorageQuota } = await import("./storage-quota.web.ts");
      const result = await readStorageQuota();
      assert.equal(result.availableBytes, 4194304);
      assert.equal(result.scope, "origin");
      assert.ok(
        Number.isSafeInteger(result.checkedAtMs) && result.checkedAtMs > 0,
      );
    },
  );
});

test("unsupported, rejected and malformed browser estimates return unknown", async () => {
  const { readStorageQuota } = await import("./storage-quota.web.ts");
  for (const value of [
    undefined,
    {
      estimate: async () => {
        throw new Error("Unavailable");
      },
    },
    { estimate: async () => ({}) },
    { estimate: async () => ({ quota: 4, usage: 5 }) },
    { estimate: async () => ({ quota: Infinity, usage: 0 }) },
    { estimate: async () => ({ quota: 5.5, usage: 0 }) },
  ]) {
    await withStorage(value, async () =>
      assert.equal((await readStorageQuota()).availableBytes, null),
    );
  }
  await withStorage(
    { estimate: async () => ({ quota: 0, usage: 0 }) },
    async () => {
      assert.equal((await readStorageQuota()).availableBytes, 0);
    },
  );
});
