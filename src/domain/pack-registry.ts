import {
  isSha256,
  parseContentPackManifest,
  type ContentPackManifest,
} from "./content-pack-types.ts";
import {
  verifyPackPayload,
  type PackPayloadObservation,
} from "./pack-integrity.ts";

export type PackPointerSlot = "a" | "b";
export interface PackByteIdentity {
  readonly packId: string;
  readonly sha256: string;
}
/** Host owns immutable payload placement and a single writer across registry instances. */
export interface PackRegistryIO {
  /** null means confirmed absent; all other read failures must reject. Bound reads before allocation. */
  readPointer(slot: PackPointerSlot): Promise<string | null>;
  writePointer(slot: PackPointerSlot, text: string): Promise<void>;
  /** SHA-256 of exact UTF-8 text, returned as lowercase hexadecimal. */
  sha256(text: string): Promise<string>;
  observePayload(identity: PackByteIdentity): Promise<PackPayloadObservation>;
}
export const packRegistryLimits = {
  packs: 100,
  pointerBytes: 256 * 1024,
} as const;
export interface PackRegistryState {
  readonly health: "fresh" | "ready" | "degraded";
  readonly generation: number | null;
  readonly packs: readonly ContentPackManifest[];
}
interface Snapshot {
  generation: number;
  packs: ContentPackManifest[];
}
type SlotRead =
  | { kind: "absent" }
  | { kind: "invalid" }
  | { kind: "valid"; snapshot: Snapshot; canonical: string };
interface Loaded {
  state: PackRegistryState;
  current: PackPointerSlot | null;
  snapshot: Snapshot | null;
}
const body = (snapshot: Snapshot) =>
  JSON.stringify({
    formatVersion: 1,
    generation: snapshot.generation,
    packs: snapshot.packs,
  });
const bounded = (text: string) =>
  text.length <= packRegistryLimits.pointerBytes &&
  new TextEncoder().encode(text).length <= packRegistryLimits.pointerBytes;

/** Two pointer slots are the only metadata authority. Reads never repair storage. */
export class ContentPackRegistry {
  private readonly io: PackRegistryIO;
  private pending: Promise<unknown> = Promise.resolve();
  private serial<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pending.then(operation);
    this.pending = result.catch(() => undefined);
    return result;
  }
  constructor(io: PackRegistryIO) {
    this.io = io;
  }
  private async read(slot: PackPointerSlot): Promise<SlotRead> {
    try {
      const raw = await this.io.readPointer(slot);
      if (raw === null) return { kind: "absent" };
      if (!bounded(raw)) return { kind: "invalid" };
      const value: unknown = JSON.parse(raw);
      if (typeof value !== "object" || value === null || Array.isArray(value))
        return { kind: "invalid" };
      const record = value as Record<string, unknown>;
      if (
        Object.keys(record).sort().join(",") !==
          "checksum,formatVersion,generation,packs" ||
        record.formatVersion !== 1 ||
        !Number.isSafeInteger(record.generation) ||
        typeof record.generation !== "number" ||
        record.generation < 1 ||
        !Array.isArray(record.packs) ||
        record.packs.length > packRegistryLimits.packs ||
        typeof record.checksum !== "string" ||
        !isSha256(record.checksum)
      )
        return { kind: "invalid" };
      const packs = record.packs.map((pack) => parseContentPackManifest(pack));
      if (new Set(packs.map((pack) => pack.packId)).size !== packs.length)
        return { kind: "invalid" };
      packs.sort((a, b) =>
        a.packId < b.packId ? -1 : a.packId > b.packId ? 1 : 0,
      );
      const snapshot = { generation: record.generation, packs };
      const canonical = body(snapshot);
      if ((await this.io.sha256(canonical)) !== record.checksum)
        return { kind: "invalid" };
      return { kind: "valid", snapshot, canonical };
    } catch {
      return { kind: "invalid" };
    }
  }
  private async load(): Promise<Loaded> {
    const a = await this.read("a");
    const b = await this.read("b");
    let current: PackPointerSlot | null = null;
    let snapshot: Snapshot | null = null;
    let health: PackRegistryState["health"] = "degraded";
    if (a.kind === "absent" && b.kind === "absent") health = "fresh";
    else if (a.kind === "valid" && b.kind === "valid") {
      if (
        a.snapshot.generation !== b.snapshot.generation ||
        a.canonical === b.canonical
      ) {
        current = a.snapshot.generation >= b.snapshot.generation ? "a" : "b";
        snapshot = current === "a" ? a.snapshot : b.snapshot;
        health = "ready";
      }
    } else if (a.kind === "valid") {
      current = "a";
      snapshot = a.snapshot;
    } else if (b.kind === "valid") {
      current = "b";
      snapshot = b.snapshot;
    }
    const packs: ContentPackManifest[] = [];
    for (const pack of snapshot?.packs ?? []) {
      try {
        const observed = await this.io.observePayload(
          Object.freeze({ packId: pack.packId, sha256: pack.sha256 }),
        );
        if (verifyPackPayload(pack, observed).ok)
          packs.push(Object.freeze(pack));
        else health = "degraded";
      } catch {
        health = "degraded";
      }
    }
    return {
      current,
      snapshot,
      state: Object.freeze({
        health,
        generation: snapshot?.generation ?? null,
        packs: Object.freeze(packs),
      }),
    };
  }
  async getState(): Promise<PackRegistryState> {
    return this.serial(async () => (await this.load()).state);
  }
  async listPacks(): Promise<readonly ContentPackManifest[]> {
    return (await this.getState()).packs;
  }
  async getPack(packId: string): Promise<ContentPackManifest | undefined> {
    return (await this.listPacks()).find((pack) => pack.packId === packId);
  }
  private async commit(
    packs: ContentPackManifest[],
    previous: Loaded,
  ): Promise<void> {
    if (previous.state.health === "degraded")
      throw new Error("Pack registry requires explicit recovery");
    const generation = (previous.snapshot?.generation ?? 0) + 1;
    if (!Number.isSafeInteger(generation))
      throw new Error("Pack registry generation exhausted");
    packs.sort((a, b) =>
      a.packId < b.packId ? -1 : a.packId > b.packId ? 1 : 0,
    );
    const snapshot = { generation, packs };
    const canonical = body(snapshot);
    const checksum = await this.io.sha256(canonical);
    if (!isSha256(checksum) || checksum !== checksum.toLowerCase())
      throw new Error("Invalid pointer digest");
    const text = JSON.stringify({ formatVersion: 1, ...snapshot, checksum });
    if (packs.length > packRegistryLimits.packs || !bounded(text))
      throw new Error("Pack registry capacity exceeded");
    const slots: PackPointerSlot[] =
      previous.current === null
        ? ["a", "b"]
        : [previous.current === "a" ? "b" : "a"];
    for (const slot of slots) {
      await this.io.writePointer(slot, text);
      const persisted = await this.read(slot);
      if (persisted.kind !== "valid" || persisted.canonical !== canonical)
        throw new Error("Pack pointer persistence verification failed");
    }
  }
  async registerPack(input: unknown): Promise<void> {
    const manifest = parseContentPackManifest(input);
    return this.serial(async () => {
      const verified = verifyPackPayload(
        manifest,
        await this.io.observePayload(
          Object.freeze({ packId: manifest.packId, sha256: manifest.sha256 }),
        ),
      );
      if (!verified.ok) throw new Error("Pack bytes do not match manifest");
      const previous = await this.load();
      await this.commit(
        [
          ...(previous.snapshot?.packs ?? []).filter(
            (pack) => pack.packId !== manifest.packId,
          ),
          manifest,
        ],
        previous,
      );
    });
  }
  async unregisterPack(packId: string): Promise<void> {
    return this.serial(async () => {
      const previous = await this.load();
      await this.commit(
        (previous.snapshot?.packs ?? []).filter(
          (pack) => pack.packId !== packId,
        ),
        previous,
      );
    });
  }
}
