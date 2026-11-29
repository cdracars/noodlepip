/** Immutable navigation for a bounded, explicit foreground listening session. */
export interface AudioQueue {
  readonly ids: readonly string[];
  readonly index: number;
  readonly status: "ready" | "playing" | "paused" | "completed";
  readonly autoAdvance: boolean;
}

export function nextTrack(queue: AudioQueue): AudioQueue {
  if (queue.status === "completed") return queue;
  return queue.index + 1 >= queue.ids.length
    ? { ...queue, status: "completed" }
    : { ...queue, index: queue.index + 1, status: "ready" };
}

export function jumpToTrack(queue: AudioQueue, index: number): AudioQueue {
  if (!Number.isInteger(index) || index < 0 || index >= queue.ids.length)
    throw new Error("Choose a card in this listening queue.");
  return { ...queue, index, status: "ready" };
}

export function previousTrack(queue: AudioQueue): AudioQueue {
  return queue.ids.length
    ? jumpToTrack(queue, Math.max(0, queue.index - 1))
    : queue;
}

export function finishTrack(queue: AudioQueue): AudioQueue {
  if (queue.status === "completed") return queue;
  if (queue.index + 1 >= queue.ids.length) return nextTrack(queue);
  return queue.autoAdvance ? nextTrack(queue) : { ...queue, status: "paused" };
}

export function createAudioQueue(
  ids: readonly string[],
  index = 0,
  autoAdvance = true,
): AudioQueue {
  if (
    ids.length > 100 ||
    ids.some(
      (id) => typeof id !== "string" || !id.trim() || id.trim() !== id,
    ) ||
    new Set(ids).size !== ids.length
  )
    throw new Error("Choose up to 100 distinct cards for listening.");
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    (ids.length ? index >= ids.length : index !== 0)
  )
    throw new Error("Choose a card in this listening queue.");
  return {
    ids: [...ids],
    index,
    status: ids.length ? "ready" : "completed",
    autoAdvance,
  };
}
