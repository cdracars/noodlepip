import {
  parsePackFile,
  serializePackFile,
  type PackFile,
} from "./pack-file.ts";
import { ContentPackRegistry, type PackPointerSlot } from "./pack-registry.ts";
import { createEditorialContent } from "./editorial-content.ts";
import {
  openEditorialArchive,
  sealEditorialRevision,
  encodeEditorialIdentity,
  type EditorialRevision,
  type EditorialReference,
  type EditorialSha256,
} from "./editorial-revisions.ts";
import {
  parsePackVersionReferences,
  mergePackVersionReferences,
  type PackVersionReference,
} from "./pack-references.ts";
import { parseSemver } from "./content-pack-types.ts";
import { comparePrecedence } from "./content-pack-payload.ts";

export interface PackLifecycleIO {
  readonly registry: ContentPackRegistry;
  readonly sha256: EditorialSha256;
  /** One host writer lock covers state, immutable placement, registry publication and cleanup. */
  exclusive<T>(action: () => Promise<T>): Promise<T>;
  readState(slot: PackPointerSlot): Promise<string | null>;
  writeState(slot: PackPointerSlot, text: string): Promise<void>;
  /** Place exact payload and serialized release immutably; reject changed bytes at an existing path. */
  place(file: PackFile): Promise<void>;
  readRelease(packId: string, releaseDigest: string): Promise<string>;
  /** Idempotently remove only this pack's owned subtree. */
  removePack(packId: string): Promise<void>;
  /** Remove redundant owned copies while preserving the exact confirmed current release/payload. */
  prunePackFiles(
    packId: string,
    keep: { readonly payloadSha256: string; readonly releaseDigest: string },
  ): Promise<void>;
}
export interface PackLifecycleSnapshot {
  readonly packs: readonly PackFile[];
  readonly history: readonly EditorialRevision[];
  readonly retainedIndex: readonly EditorialReference[];
  readonly versions: readonly PackVersionReference[];
  readonly cleanup: readonly string[];
}
interface State {
  generation: number;
  history: EditorialRevision[];
  retainedIndex: EditorialReference[];
  versions: PackVersionReference[];
  cleanup: string[];
}
interface Loaded {
  state: State;
  slot: PackPointerSlot | null;
  raw: readonly [string | null, string | null];
}
type Slot =
  | { kind: "absent" | "invalid" }
  | {
      kind: "valid";
      state: State;
      canonical: string;
      raw: string;
      bytes: number;
    };
export class PackLifecycleError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(
      `Content pack operation stopped (${code}). Existing private data was kept.`,
    );
    this.name = "PackLifecycleError";
    this.code = code;
  }
}
function fail(code: string): never {
  throw new PackLifecycleError(code);
}
const fresh = (): State => ({
  generation: 0,
  history: [],
  retainedIndex: [],
  versions: [],
  cleanup: [],
});
const body = (state: State) =>
  JSON.stringify({
    formatVersion: 1,
    generation: state.generation,
    versions: state.versions,
    retainedIndex: state.retainedIndex,
    history: state.history,
    cleanup: state.cleanup,
  });
const pair = (entry: EditorialReference) =>
  `${entry.identity.packId}:${entry.identity.kind}:${entry.identity.itemId}:${entry.revision}`;
const item = (entry: EditorialReference) =>
  `${entry.identity.packId}:${entry.identity.kind}:${entry.identity.itemId}`;
const ref = ({
  identity,
  revision,
  digest,
}: EditorialReference): EditorialReference => ({ identity, revision, digest });
function mergeIndex(
  previous: readonly EditorialReference[],
  incoming: readonly EditorialReference[],
): EditorialReference[] {
  const entries = new Map(previous.map((entry) => [pair(entry), entry]));
  const highest = new Map<string, number>();
  for (const entry of previous)
    highest.set(
      item(entry),
      Math.max(highest.get(item(entry)) ?? 0, entry.revision),
    );
  for (const entry of incoming) {
    if ((highest.get(item(entry)) ?? 0) > entry.revision)
      fail("older-revision");
    const known = entries.get(pair(entry));
    if (known && known.digest !== entry.digest) fail("revision-conflict");
    if (!known) entries.set(pair(entry), ref(entry));
  }
  return [...entries.values()];
}
function mergeHistory(
  previous: readonly EditorialRevision[],
  incoming: readonly EditorialRevision[],
): EditorialRevision[] {
  const entries = new Map(previous.map((entry) => [pair(entry), entry]));
  for (const entry of incoming) {
    const known = entries.get(pair(entry));
    if (known && (known.digest !== entry.digest || known.text !== entry.text))
      fail("revision-conflict");
    if (!known) entries.set(pair(entry), entry);
  }
  return [...entries.values()];
}
function requireIndexed(
  entries: readonly EditorialReference[],
  index: readonly EditorialReference[],
): void {
  const known = new Map(index.map((entry) => [pair(entry), entry.digest]));
  if (entries.some((entry) => known.get(pair(entry)) !== entry.digest))
    fail("missing-revision-proof");
}
/** Count the stored JSON representation, including escaped history and retained proof. */
function historicalBudget(state: State): void {
  if (
    new TextEncoder().encode(
      JSON.stringify({
        versions: state.versions,
        retainedIndex: state.retainedIndex,
        history: state.history,
      }),
    ).length >
    8 * 1024 * 1024
  )
    fail("history-limit");
}
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
/** Local text-pack lifecycle. Hashes establish byte identity, never publisher authority.
 * There is no cross-store crash-atomicity promise. Invalid/partial state requires
 * explicit recovery; interrupted valid reservations may be retried identically.
 */
export class PackLifecycle {
  private readonly io: PackLifecycleIO;
  private readonly runningVersion: string;
  constructor(io: PackLifecycleIO, runningVersion: string) {
    this.io = io;
    this.runningVersion = runningVersion;
  }
  private async guarded<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await this.io.exclusive(action);
    } catch (error) {
      if (error instanceof PackLifecycleError) throw error;
      return fail("operation-failed");
    }
  }
  private async hash(text: string): Promise<string> {
    const digest = await this.io.sha256(new TextEncoder().encode(text));
    if (
      typeof digest !== "string" ||
      digest.length !== 64 ||
      !/^[a-f0-9]+$/.test(digest)
    )
      fail("digest-unavailable");
    return digest;
  }
  inspect(raw: string): Promise<PackFile> {
    return this.guarded(() =>
      parsePackFile(raw, this.runningVersion, this.io.sha256),
    );
  }
  private async slot(slot: PackPointerSlot): Promise<Slot> {
    try {
      const raw = await this.io.readState(slot);
      if (raw === null) return { kind: "absent" };
      if (raw.length > 8 * 1024 * 1024) return { kind: "invalid" };
      const bytes = new TextEncoder().encode(raw).length;
      if (bytes > 8 * 1024 * 1024) return { kind: "invalid" };
      const input: unknown = JSON.parse(raw);
      if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        Object.keys(input).sort().join(",") !==
          "checksum,cleanup,formatVersion,generation,history,retainedIndex,versions"
      )
        return { kind: "invalid" };
      const parsed = input as Record<string, unknown>;
      if (
        typeof parsed.generation !== "number" ||
        !Number.isSafeInteger(parsed.generation) ||
        parsed.generation < 1 ||
        !Array.isArray(parsed.history) ||
        !Array.isArray(parsed.retainedIndex) ||
        !Array.isArray(parsed.cleanup) ||
        parsed.cleanup.length > 100 ||
        parsed.cleanup.some((id) => typeof id !== "string") ||
        new Set(parsed.cleanup).size !== parsed.cleanup.length
      )
        return { kind: "invalid" };
      for (const id of parsed.cleanup) this.packId(id);
      await openEditorialArchive(
        {
          entries: parsed.history,
          current: [],
          retainedIndex: parsed.retainedIndex,
        },
        this.io.sha256,
      );
      const state: State = {
        generation: parsed.generation,
        versions: parsePackVersionReferences(parsed.versions),
        retainedIndex: parsed.retainedIndex as EditorialReference[],
        history: parsed.history as EditorialRevision[],
        cleanup: parsed.cleanup as string[],
      };
      requireIndexed(state.history, state.retainedIndex);
      historicalBudget(state);
      const canonical = body(state);
      if (
        parsed.formatVersion !== 1 ||
        (await this.hash(canonical)) !== parsed.checksum
      )
        return { kind: "invalid" };
      return { kind: "valid", state, canonical, raw, bytes };
    } catch {
      return { kind: "invalid" };
    }
  }
  private async load(): Promise<Loaded> {
    const a = await this.slot("a"),
      b = await this.slot("b");
    if (a.kind === "absent" && b.kind === "absent")
      return { state: fresh(), slot: null, raw: [null, null] };
    if (a.kind !== "valid" || b.kind !== "valid") fail("invalid-storage");
    if (a.bytes + b.bytes > 8 * 1024 * 1024) fail("invalid-storage");
    if (
      a.state.generation === b.state.generation &&
      a.canonical !== b.canonical
    )
      fail("invalid-storage");
    return a.state.generation >= b.state.generation
      ? { state: a.state, slot: "a", raw: [a.raw, b.raw] }
      : { state: b.state, slot: "b", raw: [a.raw, b.raw] };
  }
  private async commit(state: State, previous: Loaded): Promise<Loaded> {
    parsePackVersionReferences(state.versions);
    await openEditorialArchive(
      {
        entries: state.history,
        current: [],
        retainedIndex: state.retainedIndex,
      },
      this.io.sha256,
    );
    historicalBudget(state);
    const updated = { ...state, generation: previous.state.generation + 1 };
    if (!Number.isSafeInteger(updated.generation) || updated.generation < 1)
      fail("generation-exhausted");
    const canonical = body(updated);
    const text = JSON.stringify({
      ...JSON.parse(canonical),
      checksum: await this.hash(canonical),
    });
    const retained = await Promise.all([
      this.io.readState("a"),
      this.io.readState("b"),
    ]);
    if (retained.some((raw, index) => raw !== previous.raw[index]))
      fail("state-changed");
    const candidateBytes = new TextEncoder().encode(text).length;
    const retainedBytes =
      previous.slot === null
        ? candidateBytes
        : new TextEncoder().encode(
            retained[previous.slot === "a" ? 0 : 1] ?? "",
          ).length;
    // Reserve enough room for a recovery copy too, so a later cleanup commit
    // cannot strand an already-published release at the aggregate ceiling.
    if (
      candidateBytes * 2 > 8 * 1024 * 1024 ||
      candidateBytes + retainedBytes > 8 * 1024 * 1024
    )
      fail("history-limit");
    const raw: [string | null, string | null] = [
      previous.raw[0],
      previous.raw[1],
    ];
    const slots: PackPointerSlot[] =
      previous.slot === null ? ["a", "b"] : [previous.slot === "a" ? "b" : "a"];
    for (const slot of slots) {
      await this.io.writeState(slot, text);
      const read = await this.slot(slot);
      if (
        read.kind !== "valid" ||
        read.canonical !== canonical ||
        read.raw !== text
      )
        fail("state-readback");
      raw[slot === "a" ? 0 : 1] = text;
    }
    return { state: updated, slot: slots[slots.length - 1], raw };
  }
  private async contents(
    file: PackFile,
  ): Promise<readonly EditorialRevision[]> {
    return [
      ...(await createEditorialContent(
        file.payload,
        file.manifest.packId,
        file.revisions,
        this.io.sha256,
      )),
      ...(await Promise.all(
        file.tombstones.map((tombstone) =>
          sealEditorialRevision(
            {
              identity: {
                packId: file.manifest.packId,
                kind: tombstone.kind,
                itemId: tombstone.itemId,
              },
              revision: tombstone.retirementRevision,
              editorial: { tombstone },
            },
            this.io.sha256,
          ),
        ),
      )),
    ];
  }
  private async snapshot(loaded: Loaded): Promise<PackLifecycleSnapshot> {
    const registry = await this.io.registry.getState();
    if (registry.health === "degraded") fail("invalid-registry");
    const packs: PackFile[] = [];
    const current: EditorialRevision[] = [];
    for (const manifest of registry.packs) {
      const known = loaded.state.versions.find(
        (item) =>
          item.packId === manifest.packId && item.version === manifest.version,
      );
      if (!known) fail("missing-release");
      const file = await parsePackFile(
        await this.io.readRelease(manifest.packId, known.digest),
        this.runningVersion,
        this.io.sha256,
      );
      if (
        file.releaseDigest !== known.digest ||
        JSON.stringify(file.manifest) !== JSON.stringify(manifest)
      )
        fail("release-mismatch");
      packs.push(file);
      current.push(...(await this.contents(file)));
    }
    const active = new Set(current.map(pair));
    requireIndexed(current, loaded.state.retainedIndex);
    const history = loaded.state.history.filter(
      (entry) => !active.has(pair(entry)),
    );
    await openEditorialArchive(
      {
        entries: [...history, ...current],
        current: current.map(ref),
        retainedIndex: loaded.state.retainedIndex,
      },
      this.io.sha256,
    );
    return freeze({
      packs,
      history,
      retainedIndex: loaded.state.retainedIndex,
      versions: loaded.state.versions,
      cleanup: loaded.state.cleanup,
    });
  }
  getSnapshot(): Promise<PackLifecycleSnapshot> {
    return this.guarded(async () => this.snapshot(await this.load()));
  }
  install(inspected: PackFile): Promise<"installed" | "updated" | "unchanged"> {
    return this.guarded(async () => {
      const inspectedDigest = inspected.releaseDigest;
      const file = await parsePackFile(
        serializePackFile(inspected),
        this.runningVersion,
        this.io.sha256,
      );
      if (file.releaseDigest !== inspectedDigest) fail("candidate-changed");
      const previous = await this.load();
      const before = await this.snapshot(previous);
      const active = before.packs.find(
        (item) => item.manifest.packId === file.manifest.packId,
      );
      if (active?.releaseDigest === file.releaseDigest) return "unchanged";
      if (before.cleanup.length) fail("cleanup-required");
      for (const known of before.versions.filter(
        (entry) => entry.packId === file.manifest.packId,
      )) {
        const candidateVersion = parseSemver(file.manifest.version),
          previousVersion = parseSemver(known.version);
        if (!candidateVersion || !previousVersion) fail("version");
        const difference = comparePrecedence(candidateVersion, previousVersion);
        if (
          difference < 0 ||
          (difference === 0 && file.manifest.version !== known.version)
        )
          fail("older-version");
      }
      const entries = await this.contents(file);
      const supplied = new Set(
        entries.map(
          (entry) => `${entry.identity.kind}:${entry.identity.itemId}`,
        ),
      );
      if (
        before.retainedIndex.some(
          (known) =>
            known.identity.packId === file.manifest.packId &&
            !supplied.has(`${known.identity.kind}:${known.identity.itemId}`),
        )
      )
        fail("missing-tombstone");
      const earlier = active ? await this.contents(active) : [];
      for (const entry of earlier) {
        const present = entries.find(
          (next) =>
            next.identity.kind === entry.identity.kind &&
            next.identity.itemId === entry.identity.itemId,
        );
        if (!present) fail("missing-tombstone");
        const tombstone = file.tombstones.find(
          (next) =>
            next.kind === entry.identity.kind &&
            next.itemId === entry.identity.itemId,
        );
        const previouslyRetired = active?.tombstones.some(
          (old) =>
            old.kind === entry.identity.kind &&
            old.itemId === entry.identity.itemId,
        );
        if (
          tombstone &&
          !previouslyRetired &&
          tombstone.retirementRevision <= entry.revision
        )
          fail("retirement-revision");
      }
      const state = {
        ...previous.state,
        versions: mergePackVersionReferences(previous.state.versions, [
          {
            packId: file.manifest.packId,
            version: file.manifest.version,
            digest: file.releaseDigest,
          },
        ]),
        retainedIndex: mergeIndex(previous.state.retainedIndex, entries),
        history: mergeHistory(previous.state.history, earlier),
        cleanup: [file.manifest.packId],
      };
      await this.commit(state, previous);
      await this.io.place(file);
      const placed = await parsePackFile(
        await this.io.readRelease(file.manifest.packId, file.releaseDigest),
        this.runningVersion,
        this.io.sha256,
      );
      if (placed.releaseDigest !== file.releaseDigest)
        fail("placement-mismatch");
      await this.io.registry.registerPack(file.manifest);
      const published = await this.load();
      await this.snapshot(published);
      await this.cleanupPack(file.manifest.packId, published, file);
      await this.snapshot(await this.load());
      return before.packs.some(
        (item) => item.manifest.packId === file.manifest.packId,
      )
        ? "updated"
        : "installed";
    });
  }
  private packId(packId: string): void {
    if (packId === "noodlepip-starter") fail("reserved-pack");
    encodeEditorialIdentity({ packId, kind: "card", itemId: "entry" });
  }
  private async cleanupPack(
    packId: string,
    loaded: Loaded,
    active?: PackFile,
  ): Promise<{ retainedBytes: boolean }> {
    let confirmed: PackLifecycleSnapshot;
    try {
      if (active)
        await this.io.prunePackFiles(packId, {
          payloadSha256: active.manifest.sha256,
          releaseDigest: active.releaseDigest,
        });
      else await this.io.removePack(packId);
      confirmed = await this.snapshot(loaded);
      if (
        active &&
        confirmed.packs.find((file) => file.manifest.packId === packId)
          ?.releaseDigest !== active.releaseDigest
      )
        fail("cleanup-readback");
    } catch {
      return { retainedBytes: true };
    }
    await this.commit(
      {
        ...loaded.state,
        history: [...confirmed.history],
        cleanup: loaded.state.cleanup.filter((id) => id !== packId),
      },
      loaded,
    );
    return { retainedBytes: false };
  }
  remove(packId: string): Promise<{ retainedBytes: boolean }> {
    return this.guarded(async () => {
      this.packId(packId);
      let previous = await this.load();
      const before = await this.snapshot(previous);
      if (before.packs.some((file) => file.manifest.packId === packId)) {
        await this.io.registry.unregisterPack(packId);
        const confirmed = await this.io.registry.getState();
        if (
          confirmed.health === "degraded" ||
          confirmed.packs.some((file) => file.packId === packId)
        )
          fail("removal-readback");
      } else if (
        !previous.state.versions.some((entry) => entry.packId === packId)
      )
        return { retainedBytes: false };
      previous = await this.commit(
        {
          ...previous.state,
          history: previous.state.history.filter(
            (entry) => entry.identity.packId !== packId,
          ),
          cleanup: [...new Set([...previous.state.cleanup, packId])],
        },
        previous,
      );
      return this.cleanupPack(packId, previous);
    });
  }
  retryCleanup(packId: string): Promise<{ retainedBytes: boolean }> {
    return this.guarded(async () => {
      this.packId(packId);
      const previous = await this.load();
      const before = await this.snapshot(previous);
      if (!previous.state.cleanup.includes(packId))
        return { retainedBytes: false };
      return this.cleanupPack(
        packId,
        previous,
        before.packs.find((file) => file.manifest.packId === packId),
      );
    });
  }
}
