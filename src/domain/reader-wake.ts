export type ReaderWakeState =
  | "off"
  | "requesting"
  | "requested"
  | "unsupported"
  | "error"
  | "release-error";

export type ReaderWakeLease = {
  release: () => Promise<void>;
  onRelease?: (listener: () => void) => () => void;
};

export class ReaderWakeReleaseError extends Error {}

/** Session-only ownership: returning to the reader never implies consent. */
export function createReaderWakeSession(
  acquire: () => Promise<ReaderWakeLease | null>,
  report: (state: ReaderWakeState) => void,
) {
  let foreground = false;
  let generation = 0;
  let state: ReaderWakeState = "off";
  let lease: ReaderWakeLease | null = null;
  let removeListener: (() => void) | undefined;
  const publish = (next: ReaderWakeState) => {
    state = next;
    report(next);
  };
  async function release(own: ReaderWakeLease) {
    try {
      await own.release();
      return true;
    } catch {
      publish("release-error");
      return false;
    }
  }
  function stop() {
    generation++;
    removeListener?.();
    removeListener = undefined;
    const previous = lease;
    lease = null;
    if (state !== "release-error") publish("off");
    if (previous) return release(previous);
    return Promise.resolve(true);
  }
  return {
    setForeground(active: boolean) {
      if (foreground === active) return;
      foreground = active;
      if (!active) void stop();
    },
    stop,
    async activate() {
      if (
        !foreground ||
        lease ||
        state === "requesting" ||
        state === "release-error"
      )
        return;
      const own = ++generation;
      publish("requesting");
      try {
        const acquired = await acquire();
        if (own !== generation || !foreground) {
          if (acquired) await release(acquired);
          return;
        }
        if (!acquired) {
          publish("unsupported");
          return;
        }
        lease = acquired;
        publish("requested");
        removeListener = acquired.onRelease?.(() => {
          if (lease !== acquired) return;
          lease = null;
          generation++;
          removeListener?.();
          removeListener = undefined;
          publish("off");
        });
      } catch (error) {
        if (own === generation) {
          const released = await stop();
          publish(
            error instanceof ReaderWakeReleaseError || !released
              ? "release-error"
              : "error",
          );
        }
      }
    },
  };
}
