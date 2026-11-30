import { emptyLibrary, parseLibrary, type Library } from "./library.ts";
import { importBackup, mergeLibraries, type RestoreMode } from "./backup.ts";

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export type Snapshot = {
  phase: "loading" | "ready" | "error";
  library: Library;
  message: string | null;
  /** Runtime-only signal for mounted sessions after a loaded/restored baseline changes. */
  baselineRevision: number;
};
export const storageKey = "microlearning.library.v1";
export const recoveryKey = "noodlepip.library.recovery.v1";
export const preservedRecoveryKey = "noodlepip.library.recovery.preserved";
export class RecoveryFormatError extends Error {
  readonly raw: string;
  constructor(raw: string) {
    super(
      "Saved recovery data is unreadable. Export it before resetting recovery history.",
    );
    this.raw = raw;
  }
}
export interface Recovery {
  version: 1;
  createdAt: string;
  raw: string | null;
}
interface RecoveryJournal {
  version: 2;
  current: Recovery | null;
  pending: { before: Recovery; targetRaw: string } | null;
}
export interface RestoreResult {
  changed: boolean;
  recovery: Recovery | null;
}
function parseRecovery(value: unknown): Recovery {
  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("createdAt" in value) ||
    typeof value.createdAt !== "string" ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !("raw" in value) ||
    !(value.raw === null || typeof value.raw === "string")
  )
    throw new Error(
      "The recovery copy is not readable. Your current library has not changed.",
    );
  return { version: 1, createdAt: value.createdAt, raw: value.raw };
}
function resolveRecovery(
  journal: RecoveryJournal,
  activeRaw: string | null,
): Recovery | null {
  return journal.pending?.targetRaw === activeRaw
    ? journal.pending.before
    : (journal.current ?? journal.pending?.before ?? null);
}

export class LibraryStore {
  private initialSnapshot: Snapshot = {
    phase: "loading",
    library: emptyLibrary(),
    message: null,
    baselineRevision: 0,
  };
  private snapshot: Snapshot = this.initialSnapshot;
  private listeners = new Set<() => void>();
  private queue: Promise<void> = Promise.resolve();
  private loading: Promise<void> | null = null;
  private adapter: StorageAdapter;
  private persistedRaw: string | null = null;
  private readSucceeded = false;
  constructor(adapter: StorageAdapter) {
    this.adapter = {
      getItem: (key) => adapter.getItem(key),
      setItem: (key, value) => {
        // Stay below Android's ~2 MB CursorWindow in both UTF-8 and UTF-16.
        // In particular, a recovery journal can contain three escaped libraries.
        let bytes = 0;
        for (const character of value) {
          const code = character.codePointAt(0)!;
          bytes +=
            code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
        }
        if (value.length > 900_000 || bytes > 1_800_000)
          return Promise.reject(
            new Error(
              "This operation needs more recovery space than this device safely supports. Export both libraries and shorten their text before retrying. Your active library was kept.",
            ),
          );
        return adapter.setItem(key, value);
      },
    };
  }
  getSnapshot = (): Snapshot => this.snapshot;
  // Hydration must see the exported page's initial state, even after load completes.
  getServerSnapshot = (): Snapshot => this.initialSnapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(snapshot: Snapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }
  load(): Promise<void> {
    if (this.loading) return this.loading;
    if (this.snapshot.phase === "ready") return Promise.resolve();
    this.loading = this.read().finally(() => {
      this.loading = null;
    });
    return this.loading;
  }
  reload(): Promise<void> {
    return this.enqueue(async () => {
      if (this.loading) await this.loading;
      await this.read();
    });
  }
  private async read(): Promise<void> {
    this.publish({ ...this.snapshot, phase: "loading", message: null });
    this.readSucceeded = false;
    try {
      const raw = await this.adapter.getItem(storageKey);
      this.persistedRaw = raw;
      this.readSucceeded = true;
      const library = raw === null ? emptyLibrary() : parseLibrary(raw);
      const changed =
        JSON.stringify(library) !== JSON.stringify(this.snapshot.library);
      this.publish({
        phase: "ready",
        library,
        message: null,
        baselineRevision: this.snapshot.baselineRevision + (changed ? 1 : 0),
      });
    } catch {
      this.publish({
        ...this.snapshot,
        phase: "error",
        message:
          "We could not open your library. Your stored data has been kept. Try again to reconnect.",
      });
    }
  }
  /** Preparation runs inside this Store's queue immediately before the change.
   * It may verify another store, but must not await an operation queued on this
   * same LibraryStore. A rejection performs no mutation or storage write.
   */
  update(
    change: (library: Library) => Library,
    prepare?: () => Promise<void>,
  ): Promise<void> {
    return this.enqueue(async () => {
      if (this.snapshot.phase !== "ready")
        throw new Error("Open your library before making changes.");
      if (prepare) await prepare();
      if (this.snapshot.phase !== "ready")
        throw new Error("Open your library before making changes.");
      const previousCanonical = JSON.stringify(this.snapshot.library);
      const candidate = change(this.snapshot.library);
      // Validate before writing, and publish only once the write succeeds.
      const serialized = JSON.stringify(candidate);
      const library = parseLibrary(serialized);
      if ((await this.adapter.getItem(storageKey)) !== this.persistedRaw) {
        const message =
          "Your library changed in another window. Reload before saving.";
        this.publish({ ...this.snapshot, phase: "error", message });
        throw new Error(message);
      }
      if (JSON.stringify(library) === previousCanonical) return;
      const journal = await this.readRecoveryJournal();
      if (journal.pending)
        await this.adapter.setItem(
          recoveryKey,
          JSON.stringify({
            version: 2,
            current: resolveRecovery(journal, this.persistedRaw),
            pending: null,
          }),
        );
      await this.adapter.setItem(storageKey, serialized);
      this.persistedRaw = serialized;
      this.publish({
        ...this.snapshot,
        phase: "ready",
        library,
        message: null,
      });
    });
  }
  private enqueue<T>(action: () => Promise<T>): Promise<T> {
    const operation = this.queue.then(action);
    this.queue = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }
  restore(
    raw: string,
    mode: RestoreMode,
    expected: Library,
  ): Promise<RestoreResult> {
    return this.enqueue(async () => {
      if (mode !== "merge" && mode !== "replace")
        throw new Error("Choose Merge or Replace.");
      const incoming = importBackup(raw).library;
      if (mode === "merge" && this.snapshot.phase !== "ready")
        throw new Error(
          "Your current library is unavailable. Reload it before merging a backup.",
        );
      const candidate =
        mode === "merge"
          ? mergeLibraries(this.snapshot.library, incoming)
          : incoming;
      return this.replaceWithRecovery(candidate, expected);
    });
  }
  private async replaceWithRecovery(
    candidate: Library,
    expected: Library,
  ): Promise<RestoreResult> {
    if (!this.readSucceeded || this.snapshot.phase === "loading")
      throw new Error(
        "Reconnect to storage before restoring. The original data must be readable first.",
      );
    if (this.snapshot.library !== expected)
      throw new Error(
        "Your library changed after the preview. Preview the backup again.",
      );
    // Catch changes from another app window before replacing its data.
    if ((await this.adapter.getItem(storageKey)) !== this.persistedRaw) {
      this.publish({
        ...this.snapshot,
        phase: "error",
        message:
          "Your library changed in another window. Try again to reload it before restoring.",
      });
      throw new Error(
        "Your library changed in another window. Reload before restoring.",
      );
    }
    const serialized = JSON.stringify(parseLibrary(JSON.stringify(candidate)));
    const previousJournal = await this.readRecoveryJournal();
    const previousRecovery = resolveRecovery(
      previousJournal,
      this.persistedRaw,
    );
    let previousCanonical: string | null = null;
    try {
      previousCanonical =
        this.persistedRaw === null
          ? JSON.stringify(emptyLibrary())
          : JSON.stringify(parseLibrary(this.persistedRaw));
    } catch {
      /* A repair restore may replace unreadable active bytes. */
    }
    if (serialized === previousCanonical)
      return { changed: false, recovery: previousRecovery };
    const recovery: Recovery = {
      version: 1,
      createdAt: new Date().toISOString(),
      raw: this.persistedRaw,
    };
    // Keep the existing recovery until the active-key write proves this attempt committed.
    const journal: RecoveryJournal = {
      version: 2,
      current: previousRecovery,
      pending: { before: recovery, targetRaw: serialized },
    };
    await this.adapter.setItem(recoveryKey, JSON.stringify(journal));
    await this.adapter.setItem(storageKey, serialized);
    try {
      await this.adapter.setItem(
        recoveryKey,
        JSON.stringify({ version: 2, current: recovery, pending: null }),
      );
    } catch {
      // The prewritten journal still resolves this committed operation safely.
    }
    this.persistedRaw = serialized;
    this.publish({
      phase: "ready",
      library: parseLibrary(serialized),
      message: null,
      baselineRevision: this.snapshot.baselineRevision + 1,
    });
    return { changed: true, recovery };
  }
  private async readRecoveryJournal(): Promise<RecoveryJournal> {
    const raw = await this.adapter.getItem(recoveryKey);
    if (raw === null) return { version: 2, current: null, pending: null };
    try {
      const value: unknown = JSON.parse(raw);
      if (
        typeof value === "object" &&
        value !== null &&
        "version" in value &&
        value.version === 1
      )
        return { version: 2, current: parseRecovery(value), pending: null };
      if (
        typeof value !== "object" ||
        value === null ||
        !("version" in value) ||
        value.version !== 2 ||
        !("current" in value) ||
        !("pending" in value)
      )
        throw new Error(
          "The recovery journal is not readable. Your current library has not changed.",
        );
      const current =
        value.current === null ? null : parseRecovery(value.current);
      if (value.pending === null) return { version: 2, current, pending: null };
      const pending = value.pending;
      if (
        typeof pending !== "object" ||
        pending === null ||
        !("before" in pending) ||
        !("targetRaw" in pending) ||
        typeof pending.targetRaw !== "string"
      )
        throw new Error("The pending recovery copy is not readable.");
      return {
        version: 2,
        current,
        pending: {
          before: parseRecovery(pending.before),
          targetRaw: pending.targetRaw,
        },
      };
    } catch {
      throw new RecoveryFormatError(raw);
    }
  }
  getPreservedRecovery(): Promise<string | null> {
    return this.adapter.getItem(preservedRecoveryKey);
  }
  resetDamagedRecovery(expectedRaw: string): Promise<void> {
    return this.enqueue(async () => {
      let damaged: RecoveryFormatError | null = null;
      try {
        await this.readRecoveryJournal();
      } catch (problem) {
        if (problem instanceof RecoveryFormatError) damaged = problem;
        else throw problem;
      }
      if (!damaged || damaged.raw !== expectedRaw)
        throw new Error(
          "The recovery data changed. Refresh before resetting it.",
        );
      if (
        !this.readSucceeded ||
        (await this.adapter.getItem(storageKey)) !== this.persistedRaw
      )
        throw new Error(
          "Reload the active library before resetting recovery history.",
        );
      await this.adapter.setItem(preservedRecoveryKey, expectedRaw);
      await this.adapter.setItem(
        recoveryKey,
        JSON.stringify({ version: 2, current: null, pending: null }),
      );
    });
  }
  async getRecovery(): Promise<Recovery | null> {
    const journal = await this.readRecoveryJournal();
    return resolveRecovery(journal, await this.adapter.getItem(storageKey));
  }
  restoreRecovery(
    expected: Library,
    expectedRecovery: Recovery,
  ): Promise<RestoreResult> {
    return this.enqueue(async () => {
      const recovery = await this.getRecovery();
      if (!recovery)
        throw new Error("There is no recovery copy on this device yet.");
      if (
        recovery.createdAt !== expectedRecovery.createdAt ||
        recovery.raw !== expectedRecovery.raw
      )
        throw new Error(
          "The recovery copy changed. Refresh the library and review it again.",
        );
      const candidate =
        recovery.raw === null ? emptyLibrary() : parseLibrary(recovery.raw);
      return this.replaceWithRecovery(candidate, expected);
    });
  }
}
