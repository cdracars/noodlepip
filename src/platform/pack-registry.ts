import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { contentPackLimits } from "../domain/content-pack-types.ts";
import {
  ContentPackRegistry,
  packRegistryLimits,
  type PackPointerSlot,
} from "../domain/pack-registry.ts";

let shared:
  { readonly uri: string; readonly registry: ContentPackRegistry } | undefined;

/** Native pointer storage. Payload placement belongs to the future installer.
 * Callers in this JS runtime share one writer for the document directory. The
 * SDK supplies neither cross-process locks nor fsync. Other processes must not
 * write these pointers while this runtime owns them.
 */
export function createNativePackRegistry(): ContentPackRegistry {
  const root = new Directory(Paths.document, "noodlepip-packs");
  if (shared?.uri === root.uri) return shared.registry;
  const state = new Directory(root, "state");
  const pointer = (slot: PackPointerSlot) =>
    new File(state, `pointer-${slot}.json`);
  const registry = new ContentPackRegistry({
    async readPointer(slot) {
      const file = pointer(slot);
      // info validates permission first. The exists property alone can report
      // false when access is denied and must not establish an empty registry.
      const info = file.info();
      if (!info.exists) return null;
      if (
        !Number.isSafeInteger(info.size) ||
        typeof info.size !== "number" ||
        info.size < 0 ||
        info.size > packRegistryLimits.pointerBytes
      )
        throw new Error("Pack pointer is unreadable.");
      const text = await file.text();
      const bytes = new TextEncoder().encode(text).byteLength;
      if (bytes !== info.size || bytes > packRegistryLimits.pointerBytes) {
        throw new Error("Pack pointer changed while reading.");
      }
      return text;
    },
    async writePointer(slot, text) {
      state.create({ intermediates: true, idempotent: true });
      // An in-place write is not atomic. The registry owns alternate-slot
      // selection, rereads and conservative failure reporting.
      await pointer(slot).write(text);
    },
    sha256: (text) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text),
    async observePayload({ packId, sha256 }) {
      // Both segments come from the registry's validated manifest. No path or
      // URI from downloaded content is used to choose a filesystem location.
      const file = new File(root, "packs", packId, sha256, "payload");
      const info = file.info();
      if (
        !info.exists ||
        typeof info.size !== "number" ||
        !Number.isSafeInteger(info.size) ||
        info.size < 0 ||
        info.size > contentPackLimits.sizeBytes
      ) {
        throw new Error("Pack payload is unavailable.");
      }
      return { sizeBytes: info.size, sha256: await file.digest("SHA-256") };
    },
  });
  shared = { uri: root.uri, registry };
  return registry;
}
