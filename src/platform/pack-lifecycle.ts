import app from "../../app.json" with { type: "json" };
import { CryptoDigestAlgorithm, digest } from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { isContentPackSlug } from "../domain/content-pack-types.ts";
import {
  PackLifecycle,
  type PackLifecycleIO,
} from "../domain/pack-lifecycle.ts";
import { serializePackFile } from "../domain/pack-file.ts";
import { createNativePackRegistry } from "./pack-registry.ts";

/** State holds a bounded historical archive plus JSON/index overhead. This is not available disk space. */
const stateCapBytes = 16 * 1024 * 1024;
const releaseCapBytes = 20 * 1024 * 1024;
let pending: Promise<unknown> = Promise.resolve();
function exclusive<T>(action: () => Promise<T>): Promise<T> {
  const result = pending.then(action);
  pending = result.catch(() => undefined);
  return result;
}
function packSegment(value: string): string {
  if (
    !isContentPackSlug(value) ||
    value === "noodlepip-starter" ||
    value === "personal" ||
    value.startsWith("personal-")
  )
    throw new Error("Invalid pack storage identity.");
  return value;
}
function digestSegment(value: string): string {
  if (!/^[a-f0-9]{64}$/.test(value))
    throw new Error("Invalid pack storage digest.");
  return value;
}
function bounded(text: string, maximum: number): boolean {
  return (
    text.length <= maximum && new TextEncoder().encode(text).length <= maximum
  );
}
async function read(file: File, maximum: number): Promise<string | null> {
  // info() validates access. exists alone can be false when permission is denied.
  const info = file.info();
  if (!info.exists) return null;
  if (
    typeof info.size !== "number" ||
    !Number.isSafeInteger(info.size) ||
    info.size < 0 ||
    info.size > maximum
  )
    throw new Error("Pack storage is unreadable.");
  const text = await file.text();
  if (
    !bounded(text, maximum) ||
    new TextEncoder().encode(text).length !== info.size
  )
    throw new Error("Pack storage changed while reading.");
  return text;
}
async function immutable(
  parent: Directory,
  name: string,
  text: string,
  maximum: number,
): Promise<void> {
  if (!bounded(text, maximum))
    throw new Error("Pack file exceeds its storage cap.");
  const file = new File(parent, name);
  const previous = await read(file, maximum);
  if (previous !== null) {
    if (previous !== text)
      throw new Error(
        "Pack storage identity already contains different bytes.",
      );
    return;
  }
  parent.create({ intermediates: true, idempotent: true });
  file.create({ intermediates: false, overwrite: false });
  await file.write(text);
}
/** Native local-pack adapter. The shared queue excludes lifecycle writers only
 * within this JavaScript runtime. SDK writes/deletes are not crash atomic and
 * supply no fsync, cross-process lock, memory, free-space or device guarantee.
 * A partial immutable file is preserved rather than silently overwritten.
 */
export function createPackLifecycle(
  runningVersion: string = app.expo.version,
): PackLifecycle {
  const root = new Directory(Paths.document, "noodlepip-packs");
  const state = new Directory(root, "state");
  const packs = new Directory(root, "packs");
  function ownerDirectory(packId: string): Directory {
    const segment = packSegment(packId);
    const directory = new Directory(packs, segment);
    const prefix = packs.uri.replace(/\/?$/, "/");
    if (
      directory.uri !== `${prefix}${segment}/` ||
      !directory.uri.startsWith(root.uri)
    )
      throw new Error("Pack operation is outside owned storage.");
    return directory;
  }
  function childPath(
    parent: Directory,
    entry: Directory | File,
    name: string,
  ): void {
    const expected = `${parent.uri.replace(/\/?$/, "/")}${name}${entry instanceof Directory ? "/" : ""}`;
    if (entry.uri !== expected)
      throw new Error("Pack entry is outside owned storage.");
  }
  const io: PackLifecycleIO = {
    registry: createNativePackRegistry(),
    exclusive,
    async sha256(bytes) {
      const result = await digest(
        CryptoDigestAlgorithm.SHA256,
        new Uint8Array(bytes),
      );
      return [...new Uint8Array(result)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    },
    readState: (slot) =>
      read(new File(state, `lifecycle-${slot}.json`), stateCapBytes),
    async writeState(slot, text) {
      if (!bounded(text, stateCapBytes))
        throw new Error("Pack state exceeds its storage cap.");
      state.create({ intermediates: true, idempotent: true });
      await new File(state, `lifecycle-${slot}.json`).write(text);
    },
    async place(file) {
      const owner = ownerDirectory(file.manifest.packId);
      await immutable(
        new Directory(owner, digestSegment(file.manifest.sha256)),
        "payload",
        file.payloadText,
        8 * 1024 * 1024,
      );
      await immutable(
        new Directory(owner, "releases"),
        `${digestSegment(file.releaseDigest)}.json`,
        serializePackFile(file),
        releaseCapBytes,
      );
    },
    async readRelease(packId, releaseDigest) {
      const text = await read(
        new File(
          packs,
          packSegment(packId),
          "releases",
          `${digestSegment(releaseDigest)}.json`,
        ),
        releaseCapBytes,
      );
      if (text === null) throw new Error("Pack release is missing.");
      return text;
    },
    async prunePackFiles(packId, keep) {
      const owner = ownerDirectory(packId);
      const payloadDigest = digestSegment(keep.payloadSha256);
      const releaseName = `${digestSegment(keep.releaseDigest)}.json`;
      if (!owner.info().exists)
        throw new Error("Active pack storage is missing.");
      const oldPayloads: Directory[] = [];
      const oldReleases: File[] = [];
      let currentPayload = false;
      let currentRelease = false;
      // Validate the complete tree before deleting any recognized old entry.
      // Unknown children are preserved; they are never guessed to be cache.
      for (const entry of owner.list()) {
        if (!(entry instanceof Directory))
          throw new Error("Unrecognized pack storage entry.");
        childPath(owner, entry, entry.name);
        if (entry.name === "releases") {
          for (const release of entry.list()) {
            if (
              !(release instanceof File) ||
              !/^[a-f0-9]{64}\.json$/.test(release.name)
            )
              throw new Error("Unrecognized release storage entry.");
            childPath(entry, release, release.name);
            if (release.name === releaseName) currentRelease = true;
            else oldReleases.push(release);
          }
        } else {
          digestSegment(entry.name);
          const files = entry.list();
          if (
            files.length !== 1 ||
            !(files[0] instanceof File) ||
            files[0].name !== "payload"
          )
            throw new Error("Unrecognized payload storage entry.");
          childPath(entry, files[0], "payload");
          if (entry.name === payloadDigest) currentPayload = true;
          else oldPayloads.push(entry);
        }
      }
      if (!currentPayload || !currentRelease)
        throw new Error("Active pack files are missing.");
      for (const directory of oldPayloads) directory.delete();
      for (const file of oldReleases) file.delete();
    },
    async removePack(packId) {
      const directory = ownerDirectory(packId);
      // Recursive deletion is limited to this exact validated, owned subtree.
      if (!directory.info().exists) return;
      directory.delete();
    },
  };
  return new PackLifecycle(io, runningVersion);
}
export const createNativePackLifecycle = createPackLifecycle;
