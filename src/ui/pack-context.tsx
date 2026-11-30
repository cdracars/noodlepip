import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  openDynamicCatalog,
  type DynamicCatalog,
} from "../domain/dynamic-catalog";
import type { PackFile } from "../domain/pack-file";
import type { PackLifecycleSnapshot } from "../domain/pack-lifecycle";
import { createPackLifecycle } from "../platform/pack-lifecycle";
import { digest, CryptoDigestAlgorithm } from "expo-crypto";

interface PackSnapshot {
  readonly phase: "opening" | "ready" | "changing" | "blocked";
  readonly epoch: number;
  readonly catalog: DynamicCatalog | null;
  readonly installed: PackLifecycleSnapshot | null;
  readonly message: string | null;
}
const initial: PackSnapshot = Object.freeze({
  phase: "opening",
  epoch: 0,
  catalog: null,
  installed: null,
  message: null,
});
async function sha256(bytes: Uint8Array): Promise<string> {
  const result = await digest(
    CryptoDigestAlgorithm.SHA256,
    Uint8Array.from(bytes),
  );
  return Array.from(new Uint8Array(result), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
class PackHost {
  private snapshot: PackSnapshot = initial;
  private listeners = new Set<() => void>();
  private engine = createPackLifecycle();
  private queue: Promise<unknown> = Promise.resolve();
  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => initial;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(snapshot: PackSnapshot) {
    this.snapshot = snapshot;
    for (const listener of this.listeners) listener();
  }
  private serial<T>(action: () => Promise<T>): Promise<T> {
    const result = this.queue.then(action);
    this.queue = result.catch(() => undefined);
    return result;
  }
  private async confirmed(): Promise<void> {
    const installed = await this.engine.getSnapshot();
    const catalog = await openDynamicCatalog(
      {
        packs: installed.packs,
        history: installed.history,
        retainedIndex: installed.retainedIndex,
      },
      sha256,
    );
    this.publish({
      phase: "ready",
      epoch: this.snapshot.epoch + 1,
      catalog,
      installed,
      message: null,
    });
  }
  refresh = () =>
    this.serial(async () => {
      this.publish({
        ...this.snapshot,
        phase: this.snapshot.catalog ? "changing" : "opening",
        message: null,
      });
      try {
        await this.confirmed();
      } catch (error) {
        this.publish({
          ...this.snapshot,
          phase: "blocked",
          message:
            error instanceof Error
              ? error.message
              : "Pack storage could not be opened. Original bytes were kept.",
        });
      }
    });
  inspect = (raw: string) => this.engine.inspect(raw);
  private change<T>(action: () => Promise<T>): Promise<T> {
    return this.serial(async () => {
      if (this.snapshot.phase !== "ready")
        throw new Error("Reopen pack storage before changing content.");
      this.publish({ ...this.snapshot, phase: "changing", message: null });
      try {
        const result = await action();
        await this.confirmed();
        return result;
      } catch (error) {
        // A rejected write can already have persisted. Reconcile before allowing
        // another action; retain the original failure for the mounted draft.
        try {
          await this.confirmed();
        } catch {
          this.publish({
            ...this.snapshot,
            phase: "blocked",
            message:
              "Pack storage needs reconciliation. Original bytes and private references were kept.",
          });
        }
        throw error;
      }
    });
  }
  install = (file: PackFile) => this.change(() => this.engine.install(file));
  remove = (id: string) => this.change(() => this.engine.remove(id));
  retryCleanup = (id: string) =>
    this.change(() => this.engine.retryCleanup(id));
}
const Context = createContext<PackHost | null>(null);
export function PackProvider({ children }: { children: ReactNode }) {
  const [host] = useState(() => new PackHost());
  useEffect(() => {
    void host.refresh();
  }, [host]);
  return <Context.Provider value={host}>{children}</Context.Provider>;
}
export function usePacks() {
  const host = useContext(Context);
  if (!host) throw new Error("PackProvider is required.");
  return {
    ...useSyncExternalStore(
      host.subscribe,
      host.getSnapshot,
      host.getServerSnapshot,
    ),
    host,
  };
}
