import { emptyLibrary, parseLibrary, type Library } from "./library.ts";

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export type Snapshot = {
  phase: "loading" | "ready" | "error";
  library: Library;
  message: string | null;
};
export const storageKey = "microlearning.library.v1";

export class LibraryStore {
  private initialSnapshot: Snapshot = {
    phase: "loading",
    library: emptyLibrary(),
    message: null,
  };
  private snapshot: Snapshot = this.initialSnapshot;
  private listeners = new Set<() => void>();
  private queue: Promise<void> = Promise.resolve();
  private loading: Promise<void> | null = null;
  private adapter: StorageAdapter;
  constructor(adapter: StorageAdapter) {
    this.adapter = adapter;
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
  private async read(): Promise<void> {
    this.publish({ ...this.snapshot, phase: "loading", message: null });
    try {
      const raw = await this.adapter.getItem(storageKey);
      const library = raw === null ? emptyLibrary() : parseLibrary(raw);
      this.publish({ phase: "ready", library, message: null });
    } catch {
      this.publish({
        ...this.snapshot,
        phase: "error",
        message:
          "We could not open your library. Your stored data has been kept. Try again to reconnect.",
      });
    }
  }
  update(change: (library: Library) => Library): Promise<void> {
    const operation = this.queue.then(async () => {
      if (this.snapshot.phase !== "ready")
        throw new Error("Open your library before making changes.");
      const candidate = change(this.snapshot.library);
      // Validate before writing, and publish only once the write succeeds.
      const serialized = JSON.stringify(candidate);
      const library = parseLibrary(serialized);
      await this.adapter.setItem(storageKey, serialized);
      this.publish({ phase: "ready", library, message: null });
    });
    this.queue = operation.catch(() => undefined);
    return operation;
  }
}
