import assert from "node:assert/strict";
import test from "node:test";
import {
  createReaderWakeSession,
  type ReaderWakeState,
} from "./reader-wake.ts";

test("a request finishing after foreground exit releases itself and return needs activation", async () => {
  let finish: ((lease: { release: () => Promise<void> }) => void) | undefined;
  let released = false;
  const states: ReaderWakeState[] = [];
  const session = createReaderWakeSession(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
    (state) => states.push(state),
  );
  session.setForeground(true);
  assert.deepEqual(states, []);
  const pending = session.activate();
  assert.equal(states.at(-1), "requesting");
  session.setForeground(false);
  session.setForeground(true);
  finish!({
    release: async () => {
      released = true;
    },
  });
  await pending;
  assert.equal(released, true);
  assert.equal(states.at(-1), "off");
});

test("leaving an active reader releases its request and returning stays off", async () => {
  let releases = 0;
  let acquisitions = 0;
  const states: ReaderWakeState[] = [];
  const session = createReaderWakeSession(
    async () => {
      acquisitions++;
      return {
        release: async () => {
          releases++;
        },
      };
    },
    (state) => states.push(state),
  );
  await session.activate();
  assert.equal(acquisitions, 0);
  session.setForeground(true);
  await session.activate();
  assert.equal(states.at(-1), "requested");
  session.setForeground(false);
  session.setForeground(true);
  assert.equal(releases, 1);
  assert.equal(states.at(-1), "off");
  assert.equal(acquisitions, 1);
  await session.activate();
  assert.equal(acquisitions, 2);
  await session.stop();
  assert.equal(releases, 2);
});

test("unsupported and rejected power requests preserve an explicit retry", async () => {
  const states: ReaderWakeState[] = [];
  let attempt = 0;
  const session = createReaderWakeSession(
    async () => {
      if (++attempt === 1) return null;
      throw new Error("Power policy denied");
    },
    (state) => states.push(state),
  );
  session.setForeground(true);
  await session.activate();
  assert.equal(states.at(-1), "unsupported");
  await session.activate();
  assert.equal(states.at(-1), "error");
  await session.activate();
  assert.equal(attempt, 3);
});

test("a cleanup failure is reported and never claimed as released", async () => {
  const states: ReaderWakeState[] = [];
  const session = createReaderWakeSession(
    async () => ({
      release: async () => {
        throw new Error("release failed");
      },
    }),
    (state) => states.push(state),
  );
  session.setForeground(true);
  await session.activate();
  await session.stop();
  assert.equal(states.at(-1), "release-error");
  session.setForeground(false);
  session.setForeground(true);
  assert.equal(states.at(-1), "release-error");
});

test("a lease already released by the system never reports an active request", async () => {
  const states: ReaderWakeState[] = [];
  const session = createReaderWakeSession(
    async () => ({
      release: async () => {},
      onRelease(listener) {
        listener();
        return () => {};
      },
    }),
    (state) => states.push(state),
  );
  session.setForeground(true);
  await session.activate();
  assert.equal(states.at(-1), "off");
});
