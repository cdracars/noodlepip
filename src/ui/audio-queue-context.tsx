import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import {
  createAudioQueue,
  finishTrack,
  jumpToTrack,
  type AudioQueue,
} from "../domain/audio-queue";
import { ideas } from "../domain/catalog";
import { setStoryPosition } from "../domain/discovery";
import { findStory } from "../domain/stories";
import { claimPlayback } from "../platform/playback-owner";
import {
  speak,
  stop as stopNarration,
  pause,
  resume,
  pauseSupported,
} from "../platform/narration";
import { useLibrary } from "./library-context";
import { getNarrationRate, getVoiceChoice } from "./voice-choice";

type QueuePhase =
  "preparing" | "playing" | "paused" | "interrupted" | "error" | "completed";
export interface StoryAudioSession {
  readonly storyId: string;
  readonly queue: AudioQueue;
  readonly phase: QueuePhase;
  readonly message?: string;
  readonly targetIndex: number;
  readonly commandBusy?: boolean;
}
interface StoryAudio {
  session: StoryAudioSession | null;
  startStory: (storyId: string, ideaId: string) => void;
  close: () => void;
  next: () => void;
  previous: () => void;
  togglePause: () => void;
  retry: () => void;
}
const Context = createContext<StoryAudio | null>(null);

/** One explicit foreground queue. Screens do not own its playback lifetime. */
export function AudioQueueProvider({ children }: { children: ReactNode }) {
  const { store, phase, baselineRevision } = useLibrary();
  const [session, setSession] = useState<StoryAudioSession | null>(null);
  const live = useRef<StoryAudioSession | null>(null);
  const generation = useRef(0);
  const ownsEngine = useRef(false);
  const baseline = useRef(baselineRevision);
  const queueBaseline = useRef<number | null>(null);
  const preparingLease = useRef<ReturnType<typeof claimPlayback> | null>(null);
  function publish(next: StoryAudioSession | null) {
    live.current = next;
    setSession(next);
  }
  function close() {
    generation.current++;
    queueBaseline.current = null;
    preparingLease.current?.release();
    preparingLease.current = null;
    const owned = ownsEngine.current;
    ownsEngine.current = false;
    publish(null);
    if (owned) stopNarration();
  }

  async function playAt(queue: AudioQueue, storyId: string, index: number) {
    const expectedBaseline = queueBaseline.current;
    const snapshot = store.getSnapshot();
    if (
      expectedBaseline === null ||
      snapshot.baselineRevision !== expectedBaseline ||
      snapshot.phase !== "ready"
    ) {
      close();
      return;
    }
    const target = jumpToTrack(queue, index);
    const card = ideas.find((item) => item.id === target.ids[index]);
    if (!card) return;
    const ticket = ++generation.current;
    const owned = ownsEngine.current;
    ownsEngine.current = false;
    preparingLease.current?.release();
    if (owned) stopNarration();
    const lease = claimPlayback(() => {
      if (ticket !== generation.current) return;
      generation.current++;
      preparingLease.current = null;
      publish({
        storyId,
        queue,
        phase: "interrupted",
        targetIndex: index,
        message:
          "Story audio stopped before the next card. Restart when you are ready.",
      });
    });
    preparingLease.current = lease;
    publish({ storyId, queue, phase: "preparing", targetIndex: index });
    try {
      // Every track shares the reader's save-before-move rule. A failed write
      // keeps the prior position; retry retains the intended target locally.
      await store.update((state) => {
        if (ticket !== generation.current || !lease.isCurrent()) return state;
        if (
          store.getSnapshot().baselineRevision !== expectedBaseline ||
          store.getSnapshot().phase !== "ready"
        )
          throw new Error(
            "Your library changed. Start story listening again after reviewing it.",
          );
        return setStoryPosition(state, storyId, card.id);
      });
      if (ticket !== generation.current || !lease.isCurrent()) return;
      if (
        store.getSnapshot().baselineRevision !== expectedBaseline ||
        store.getSnapshot().phase !== "ready"
      ) {
        close();
        return;
      }
      // The synchronous handoff leaves no await between releasing preparation
      // ownership and speak claiming its engine lease.
      preparingLease.current = null;
      lease.release();
      publish({ storyId, queue: target, phase: "playing", targetIndex: index });
      ownsEngine.current = true;
      speak(
        `${card.title}. ${card.body}`,
        (reason) => {
          if (ticket !== generation.current) return;
          ownsEngine.current = false;
          if (
            reason !== "finished" ||
            live.current?.phase === "paused" ||
            live.current?.commandBusy
          ) {
            publish({
              storyId,
              queue: target,
              phase: "interrupted",
              targetIndex: index,
              message:
                "Story audio stopped. Restart this card when you are ready.",
            });
            return;
          }
          const next = finishTrack(target);
          if (next.status === "completed")
            publish({
              storyId,
              queue: next,
              phase: "completed",
              targetIndex: index,
            });
          else if (!target.autoAdvance)
            publish({
              storyId,
              queue: target,
              phase: "interrupted",
              targetIndex: index,
              message: "Card finished. Choose Next for another card.",
            });
          else void playAt(target, storyId, next.index);
        },
        (message) => {
          if (ticket !== generation.current) return;
          ownsEngine.current = false;
          publish({
            storyId,
            queue: target,
            phase: "error",
            targetIndex: index,
            message,
          });
        },
        getVoiceChoice()?.id,
        getNarrationRate(),
        undefined,
        (warning) => {
          if (ticket !== generation.current) return;
          const active = live.current;
          if (!active || active.phase === "error") return;
          publish({ ...active, message: warning });
        },
      );
    } catch (problem) {
      if (ticket !== generation.current) return;
      preparingLease.current = null;
      lease.release();
      ownsEngine.current = false;
      publish({
        storyId,
        queue,
        phase: "error",
        targetIndex: index,
        message:
          problem instanceof Error
            ? problem.message
            : "Could not save your place. Retry when ready.",
      });
    }
  }
  function startStory(storyId: string, ideaId: string) {
    const story = findStory(storyId);
    if (!story || !story.ideaIds.includes(ideaId)) return;
    queueBaseline.current = store.getSnapshot().baselineRevision;
    const queue = createAudioQueue(
      story.ideaIds,
      story.ideaIds.indexOf(ideaId),
    );
    void playAt(queue, storyId, queue.index);
  }
  function step(direction: 1 | -1) {
    const state = live.current;
    if (!state || state.phase === "preparing" || state.commandBusy) return;
    const target = state.queue.index + direction;
    if (target < 0 || target >= state.queue.ids.length) return;
    void playAt(state.queue, state.storyId, target);
  }
  async function changePause() {
    const state = live.current;
    if (
      !state ||
      !ownsEngine.current ||
      state.commandBusy ||
      !pauseSupported() ||
      !["playing", "paused"].includes(state.phase)
    )
      return;
    const ticket = generation.current;
    publish({ ...state, commandBusy: true });
    const accepted = state.phase === "paused" ? await resume() : await pause();
    if (ticket !== generation.current) return;
    const current = live.current;
    if (!current) return;
    publish({
      ...current,
      commandBusy: false,
      ...(accepted && ownsEngine.current
        ? {
            phase:
              state.phase === "paused"
                ? ("playing" as const)
                : ("paused" as const),
          }
        : {}),
    });
  }
  function retry() {
    const state = live.current;
    if (state && state.phase !== "preparing")
      void playAt(state.queue, state.storyId, state.targetIndex);
  }
  // Keep callbacks stable without capturing an old session. OS background and
  // a replaced/restored library end the queue; neither automatically resumes.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const listener = AppState.addEventListener("change", (status) => {
      if (status !== "active") closeRef.current();
    });
    return () => {
      listener.remove();
      closeRef.current();
    };
  }, []);
  useEffect(() => {
    if (baseline.current !== baselineRevision || phase !== "ready")
      closeRef.current();
    baseline.current = baselineRevision;
  }, [baselineRevision, phase]);
  return (
    <Context.Provider
      value={{
        session,
        startStory,
        close,
        next: () => step(1),
        previous: () => step(-1),
        togglePause: () => {
          void changePause();
        },
        retry,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useStoryAudio(): StoryAudio {
  const value = useContext(Context);
  if (!value) throw new Error("AudioQueueProvider is required.");
  return value;
}
