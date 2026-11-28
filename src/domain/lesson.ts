/*
 * Lesson retry queue: an MIT-derived TypeScript translation of selected rules
 * from Stash, not a port of its session screen or app.
 *
 * Source (pinned commit 1787c668674620725e70e3251a63e0992f0aa1b5):
 * https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/app/src/main/java/app/stash/SessionScreen.java
 *
 * Copyright (c) 2026 safwanpp. MIT License; the full text and the scope of the
 * adaptation are in THIRD_PARTY_NOTICES.md at the repository root.
 *
 * Translated: a missed item returns to the end of the queue, misses are noted
 * once per item, and only a successful answer advances completion. This module
 * has no grading, review scheduling, XP, read state, UI or content.
 */

export type Lesson = {
  pendingIds: string[];
  completedIds: string[];
  missedIds: string[];
  currentId: string | null;
};

const maxIdeas = 100;

export function createLesson(ids: readonly string[]): Lesson {
  if (ids.length > maxIdeas)
    throw new Error(`A lesson can hold at most ${maxIdeas} ideas.`);
  const pendingIds = [...ids];
  if (pendingIds.some((id) => typeof id !== "string" || !id.trim()))
    throw new Error("Every lesson idea needs a non-empty id.");
  if (new Set(pendingIds).size !== pendingIds.length)
    throw new Error("The lesson ideas must be unique.");
  return {
    pendingIds,
    completedIds: [],
    missedIds: [],
    currentId: pendingIds[0] ?? null,
  };
}

/**
 * Returns the next lesson state and leaves `lesson` unchanged. Throws unless
 * `ideaId` is current. A missed idea that is the only one pending stays current,
 * so callers must block a double submission of the same attempt.
 */
export function answerLesson(
  lesson: Lesson,
  ideaId: string,
  remembered: boolean,
): Lesson {
  if (ideaId !== lesson.currentId)
    throw new Error("That answer is not the current lesson idea.");
  const pendingIds = lesson.pendingIds.slice(1);
  const completedIds = [...lesson.completedIds];
  const missedIds = [...lesson.missedIds];
  if (remembered) {
    completedIds.push(ideaId);
  } else {
    pendingIds.push(ideaId);
    if (!missedIds.includes(ideaId)) missedIds.push(ideaId);
  }
  return {
    pendingIds,
    completedIds,
    missedIds,
    currentId: pendingIds[0] ?? null,
  };
}
