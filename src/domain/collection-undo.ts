import type { Library } from "./library.ts";
import { libraryHasIdea } from "./personal-ideas.ts";

export type RemovalUndoReason =
  "baseline-changed" | "collection-missing" | "identity-deleted";

export class RemovalUndoUnavailable extends Error {
  readonly reason: RemovalUndoReason;
  constructor(reason: RemovalUndoReason, message: string) {
    super(message);
    this.name = "RemovalUndoUnavailable";
    this.reason = reason;
  }
}

export interface RemovedIdea {
  readonly id: string;
  readonly previousId: string | null;
  readonly nextId: string | null;
}

export interface RemovalUndo {
  readonly collectionId: string;
  readonly baselineRevision: number;
  readonly ideas: readonly RemovedIdea[];
}

function nearestSurvivor(
  order: readonly string[],
  index: number,
  step: -1 | 1,
  removing: ReadonlySet<string>,
): string | null {
  for (let at = index + step; at >= 0 && at < order.length; at += step) {
    if (!removing.has(order[at])) return order[at];
  }
  return null;
}

export function captureRemovalUndo(
  library: Library,
  collectionId: string,
  removedIds: readonly string[],
  baselineRevision: number,
): RemovalUndo {
  const collection = library.collections.find(
    (item) => item.id === collectionId,
  );
  if (!collection) throw new Error("That collection could not be found.");
  const removing = new Set(removedIds);
  const ideas: RemovedIdea[] = [];
  collection.ideaIds.forEach((id, index) => {
    if (!removing.has(id)) return;
    ideas.push({
      id,
      previousId: nearestSurvivor(collection.ideaIds, index, -1, removing),
      nextId: nearestSurvivor(collection.ideaIds, index, 1, removing),
    });
  });
  return { collectionId, baselineRevision, ideas };
}

export function restoreRemovalUndo(
  library: Library,
  undo: RemovalUndo,
  baselineRevision: number,
): { library: Library; restoredIds: string[] } {
  if (undo.baselineRevision !== baselineRevision)
    throw new RemovalUndoUnavailable(
      "baseline-changed",
      "Your library changed since this removal, so Undo is no longer available.",
    );
  const collection = library.collections.find(
    (item) => item.id === undo.collectionId,
  );
  if (!collection)
    throw new RemovalUndoUnavailable(
      "collection-missing",
      "That collection is no longer in your library, so Undo is unavailable.",
    );
  for (const idea of undo.ideas)
    if (!libraryHasIdea(library, idea.id))
      throw new RemovalUndoUnavailable(
        "identity-deleted",
        "A removed idea was deleted, so Undo is unavailable. Deleted writing is not restored.",
      );
  const ideaIds = [...collection.ideaIds];
  const present = new Set(ideaIds);
  const restoredIds: string[] = [];
  // Restored ideas placed after the same previous anchor form one contiguous run.
  const placedAfter = new Map<string, string>();
  for (const idea of undo.ideas) {
    if (present.has(idea.id)) continue;
    if (idea.previousId !== null && present.has(idea.previousId)) {
      let at = ideaIds.indexOf(idea.previousId);
      while (
        at + 1 < ideaIds.length &&
        placedAfter.get(ideaIds[at + 1]) === idea.previousId
      )
        at += 1;
      ideaIds.splice(at + 1, 0, idea.id);
      placedAfter.set(idea.id, idea.previousId);
    } else if (idea.nextId !== null && present.has(idea.nextId)) {
      ideaIds.splice(ideaIds.indexOf(idea.nextId), 0, idea.id);
    } else {
      ideaIds.push(idea.id);
    }
    present.add(idea.id);
    restoredIds.push(idea.id);
  }
  return {
    library: {
      ...library,
      collections: library.collections.map((item) =>
        item.id === undo.collectionId ? { ...item, ideaIds } : item,
      ),
    },
    restoredIds,
  };
}
