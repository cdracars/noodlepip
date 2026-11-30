import {
  ContentPackRegistry,
  packRegistryLimits,
  type PackRegistryIO,
} from "../domain/pack-registry.ts";
import { webDigestInputCapBytes } from "./pack-integrity.web.ts";
import { parseContentPackManifest } from "../domain/content-pack-types.ts";

export const webPackRegistryDatabaseName = "noodlepip-packs-v1";
export const webPackRegistryStores = Object.freeze({
  pointers: "pointers",
  payloads: "payloads",
});

let database: Promise<IDBDatabase> | undefined;
let shared: ContentPackRegistry | undefined;

class WebPackRegistry extends ContentPackRegistry {
  private exclusive(action: () => Promise<void>): Promise<void> {
    if (!navigator.locks) {
      return Promise.reject(
        new Error("Pack changes require browser writer locks."),
      );
    }
    return navigator.locks.request(
      `${webPackRegistryDatabaseName}/writer`,
      action,
    );
  }
  override async registerPack(input: unknown): Promise<void> {
    const manifest = parseContentPackManifest(input);
    return this.exclusive(() => super.registerPack(manifest));
  }
  override unregisterPack(packId: string): Promise<void> {
    return this.exclusive(() => super.unregisterPack(packId));
  }
}

export function webPackDatabase(): Promise<IDBDatabase> {
  if (database) return database;
  database = new Promise((resolve, reject) => {
    const request = indexedDB.open(webPackRegistryDatabaseName, 1);
    let refused = false;
    request.onupgradeneeded = (event) => {
      // Create stores only for a new database. Existing malformed storage must
      // remain available for recovery, rather than being silently rebuilt.
      if (event.oldVersion !== 0) {
        request.transaction?.abort();
        return;
      }
      request.result.createObjectStore(webPackRegistryStores.pointers);
      request.result.createObjectStore(webPackRegistryStores.payloads);
    };
    request.onblocked = () => {
      refused = true;
      reject(new Error("Pack database is blocked by another connection."));
    };
    request.onerror = () => {
      database = undefined;
      reject(new Error("Pack database is unavailable."));
    };
    request.onsuccess = () => {
      const db = request.result;
      if (refused) {
        db.close();
        database = undefined;
        return;
      }
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
  });
  return database;
}

export async function transactWebPackStore<T>(
  store: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await webPackDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = action(tx.objectStore(store));
    // Request success alone is not commit. Wait for the transaction to finish.
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(new Error("Pack database transaction failed."));
  });
}

/** One registry writer per browser realm, with Web Locks around whole mutations
 * across cooperating tabs. Without Web Locks, mutations fail closed.
 * Payloads are immutable Blobs keyed
 * by packId/sha256. This module never places or deletes payload bytes.
 * Pointer Blobs use the domain's alternating-slot protocol, not a separate list.
 */
export function createWebPackRegistry(): ContentPackRegistry {
  if (shared) return shared;
  shared = new WebPackRegistry(createWebPackRegistryIO());
  return shared;
}

/** Raw storage seam for a lifecycle owner already holding the shared writer
 * lock. Ordinary callers use createWebPackRegistry, whose mutations lock.
 */
export function createWebPackRegistryIO(): PackRegistryIO {
  return {
    async readPointer(slot) {
      // getAll distinguishes an absent key from a stored undefined value.
      const rows = await transactWebPackStore<unknown[]>(
        webPackRegistryStores.pointers,
        "readonly",
        (store) => store.getAll(IDBKeyRange.only(slot)),
      );
      if (rows.length === 0) return null;
      const value = rows[0];
      if (
        !(value instanceof Blob) ||
        value.size > packRegistryLimits.pointerBytes
      ) {
        throw new Error("Pack pointer is unreadable.");
      }
      return value.text();
    },
    async writePointer(slot, text) {
      const blob = new Blob([text]);
      if (blob.size > packRegistryLimits.pointerBytes)
        throw new Error("Pack pointer exceeds its cap.");
      await transactWebPackStore(
        webPackRegistryStores.pointers,
        "readwrite",
        (store) => store.put(blob, slot),
      );
    },
    async sha256(text) {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(text),
      );
      return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
    },
    async observePayload({ packId, sha256 }) {
      const payload = await transactWebPackStore<unknown>(
        webPackRegistryStores.payloads,
        "readonly",
        (store) => store.get(`${packId}/${sha256}`),
      );
      if (!(payload instanceof Blob) || payload.size > webDigestInputCapBytes) {
        throw new Error("Pack payload is unavailable or exceeds the web cap.");
      }
      const digest = await crypto.subtle.digest(
        "SHA-256",
        await payload.arrayBuffer(),
      );
      return {
        sizeBytes: payload.size,
        sha256: Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join(""),
      };
    },
  };
}
