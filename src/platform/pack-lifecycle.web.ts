import app from "../../app.json";
import { PackLifecycle } from "../domain/pack-lifecycle";
import { ContentPackRegistry } from "../domain/pack-registry";
import { encodeEditorialIdentity } from "../domain/editorial-revisions";
import { packFileLimits, serializePackFile } from "../domain/pack-file";
import {
  createWebPackRegistryIO,
  transactWebPackStore,
  webPackRegistryDatabaseName,
  webPackRegistryStores,
} from "./pack-registry.web";

const stateByteCap = 16 * 1024 * 1024;
let shared: PackLifecycle | undefined;
function packKey(packId: string): string {
  encodeEditorialIdentity({ packId, kind: "card", itemId: "entry" });
  if (packId === "noodlepip-starter")
    throw new Error("Bundled content cannot be changed by the pack installer.");
  return packId;
}
function digestKey(value: string): string {
  if (!/^[a-f0-9]{64}$/.test(value))
    throw new Error("Invalid pack byte identity.");
  return value;
}
async function readBlob(
  store: string,
  key: string,
  cap: number,
): Promise<Blob | null> {
  const rows = await transactWebPackStore<unknown[]>(store, "readonly", (s) =>
    s.getAll(IDBKeyRange.only(key)),
  );
  if (rows.length === 0) return null;
  const value = rows[0];
  if (rows.length !== 1 || !(value instanceof Blob) || value.size > cap)
    throw new Error(
      "Pack storage is unreadable or exceeds its bound. Original bytes were kept.",
    );
  return value;
}
async function immutable(
  key: string,
  text: string,
  cap: number,
): Promise<void> {
  const blob = new Blob([text]);
  if (blob.size > cap) throw new Error("Pack data exceeds this storage bound.");
  const previous = await readBlob(webPackRegistryStores.payloads, key, cap);
  if (previous !== null) {
    if ((await previous.text()) !== text)
      throw new Error(
        "Different pack bytes already occupy this identity. Original bytes were kept.",
      );
    return;
  }
  await transactWebPackStore(webPackRegistryStores.payloads, "readwrite", (s) =>
    s.add(blob, key),
  );
}

/** Persistent IndexedDB placement with the same Web Lock used by standalone
 * registry writers. The lifecycle owns this lock; its raw registry never nests
 * it. No service-worker, HTTP-cache, publisher-authentication or erasure claim.
 */
export function createPackLifecycle(
  runningVersion = app.expo.version,
): PackLifecycle {
  if (shared) return shared;
  shared = new PackLifecycle(
    {
      registry: new ContentPackRegistry(createWebPackRegistryIO()),
      async sha256(bytes) {
        const result = await crypto.subtle.digest(
          "SHA-256",
          Uint8Array.from(bytes),
        );
        return Array.from(new Uint8Array(result), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");
      },
      exclusive(action) {
        if (!navigator.locks)
          return Promise.reject(
            new Error("Pack changes require browser writer locks."),
          );
        return navigator.locks.request(
          `${webPackRegistryDatabaseName}/writer`,
          action,
        );
      },
      async readState(slot) {
        return (
          (
            await readBlob(
              webPackRegistryStores.pointers,
              `lifecycle/${slot}`,
              stateByteCap,
            )
          )?.text() ?? null
        );
      },
      async writeState(slot, text) {
        const blob = new Blob([text]);
        if (blob.size > stateByteCap)
          throw new Error("Pack history exceeds the local storage-file bound.");
        await transactWebPackStore(
          webPackRegistryStores.pointers,
          "readwrite",
          (s) => s.put(blob, `lifecycle/${slot}`),
        );
      },
      async place(file) {
        const id = packKey(file.manifest.packId);
        await immutable(
          `${id}/${digestKey(file.manifest.sha256)}`,
          file.payloadText,
          packFileLimits.payloadBytes,
        );
        await immutable(
          `${id}/releases/${digestKey(file.releaseDigest)}`,
          serializePackFile(file),
          packFileLimits.containerBytes,
        );
      },
      async readRelease(packId, releaseDigest) {
        const value = await readBlob(
          webPackRegistryStores.payloads,
          `${packKey(packId)}/releases/${digestKey(releaseDigest)}`,
          packFileLimits.containerBytes,
        );
        if (value === null)
          throw new Error(
            "The installed pack release is missing. Stored references were kept.",
          );
        return value.text();
      },
      async removePack(packId) {
        const prefix = `${packKey(packId)}/`;
        await transactWebPackStore(
          webPackRegistryStores.payloads,
          "readwrite",
          (s) => s.delete(IDBKeyRange.bound(prefix, `${prefix}\uffff`)),
        );
      },
      async prunePackFiles(packId, keep) {
        const prefix = `${packKey(packId)}/`;
        const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
        const keys = await transactWebPackStore(
          webPackRegistryStores.payloads,
          "readonly",
          (store) => store.getAllKeys(range),
        );
        if (
          keys.length > 202 ||
          keys.some(
            (key) =>
              typeof key !== "string" ||
              !/^(?:[a-f0-9]{64}|releases\/[a-f0-9]{64})$/.test(
                key.slice(prefix.length),
              ),
          )
        )
          throw new Error(
            "Pack storage contains unexpected retained files. Original bytes were kept.",
          );
        const retained = new Set([
          `${prefix}${digestKey(keep.payloadSha256)}`,
          `${prefix}releases/${digestKey(keep.releaseDigest)}`,
        ]);
        const stale = keys.filter(
          (key) => typeof key === "string" && !retained.has(key),
        );
        if (stale.length === 0) return;
        await transactWebPackStore(
          webPackRegistryStores.payloads,
          "readwrite",
          (store) => {
            for (const key of stale) store.delete(key);
            return store.count(range);
          },
        );
      },
    },
    runningVersion,
  );
  return shared;
}
