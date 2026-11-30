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
import type { EditorialReference } from "../domain/editorial-revisions";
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
// Only verified public content determines catalog identity. Queue cleanup and
// portable version labels can change without changing any reader's content.
function contentIdentity(installed: PackLifecycleSnapshot): string {
  const references = (items: readonly EditorialReference[]) =>
    items
      .map(({ identity, revision, digest }) =>
        JSON.stringify([
          identity.packId,
          identity.kind,
          identity.itemId,
          revision,
          digest,
        ]),
      )
      .sort();
  return JSON.stringify([
    installed.packs.map((file) => file.releaseDigest).sort(),
    references(installed.history),
    references(installed.retainedIndex),
  ]);
}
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
  private confirmedChange: (() => void) | null = null;
  onConfirmedChange = (notify: () => void) => {
    this.confirmedChange = notify;
    return () => {
      if (this.confirmedChange === notify) this.confirmedChange = null;
    };
  };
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
  private async confirmed(notify = false): Promise<void> {
    const previous = this.snapshot;
    const before = previous.installed
      ? contentIdentity(previous.installed)
      : null;
    const installed = await this.engine.getSnapshot();
    // Always revalidate persisted bytes, including sealed history, before
    // considering reuse. Matching metadata alone never bypasses verification.
    const verified = await openDynamicCatalog(
      {
        packs: installed.packs,
        history: installed.history,
        retainedIndex: installed.retainedIndex,
      },
      sha256,
    );
    const after = contentIdentity(installed);
    const unchanged = !!previous.catalog && before === after;
    this.publish({
      phase: "ready",
      epoch: unchanged ? previous.epoch : previous.epoch + 1,
      catalog: unchanged ? previous.catalog : verified,
      installed,
      message: null,
    });
    if (notify && before !== after) this.confirmedChange?.();
  }
  refresh = () =>
    this.serial(async () => {
      // Verification is a read, not a catalog mutation. Keep mounted controls
      // and drafts until its result is known; failure still blocks mutations.
      if (!this.snapshot.catalog)
        this.publish({ ...this.snapshot, phase: "opening", message: null });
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
  /** Fresh persisted content verification for LibraryStore.update's queued preparation.
   * This never enters the LibraryStore queue and therefore cannot deadlock it.
   */
  prepare = async (): Promise<void> => {
    await this.refresh();
    if (this.snapshot.phase !== "ready" || !this.snapshot.catalog)
      throw new Error(
        "Public content could not be verified. Your private draft is still here; reopen content storage before saving.",
      );
  };
  private change<T>(action: () => Promise<T>): Promise<T> {
    return this.serial(async () => {
      if (this.snapshot.phase !== "ready")
        throw new Error("Reopen pack storage before changing content.");
      this.publish({ ...this.snapshot, phase: "changing", message: null });
      try {
        const result = await action();
        await this.confirmed(true);
        return result;
      } catch (error) {
        // A rejected write can already have persisted. Reconcile before allowing
        // another action; retain the original failure for the mounted draft.
        try {
          await this.confirmed(true);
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
    // Signal only confirmed public-content changes. No IDs, text, Library data,
    // reflections or schedules cross this channel; receivers re-read storage.
    let channel: BroadcastChannel | null = null;
    if (
      typeof window !== "undefined" &&
      typeof BroadcastChannel !== "undefined"
    ) {
      try {
        channel = new BroadcastChannel("noodlepip.content-changed.v1");
        channel.onmessage = (event: MessageEvent<unknown>) => {
          const data = event.data;
          if (
            data &&
            typeof data === "object" &&
            "type" in data &&
            data.type === "content-changed" &&
            "version" in data &&
            data.version === 1
          )
            void host.refresh();
        };
      } catch {
        channel = null;
      }
    }
    const stopNotify = host.onConfirmedChange(() => {
      try {
        channel?.postMessage({ type: "content-changed", version: 1 });
      } catch {
        /* Focus verification remains available if signaling is unavailable. */
      }
    });
    const refresh = () => {
      void host.refresh();
    };
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    if (
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    )
      window.addEventListener("focus", refresh);
    if (
      typeof document !== "undefined" &&
      typeof document.addEventListener === "function"
    )
      document.addEventListener("visibilitychange", visible);
    void host.refresh();
    return () => {
      stopNotify();
      channel?.close();
      if (
        typeof window !== "undefined" &&
        typeof window.removeEventListener === "function"
      )
        window.removeEventListener("focus", refresh);
      if (
        typeof document !== "undefined" &&
        typeof document.removeEventListener === "function"
      )
        document.removeEventListener("visibilitychange", visible);
    };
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
