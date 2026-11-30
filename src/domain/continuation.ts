import type { Library } from "./library.ts";
import { stories, type Story } from "./stories.ts";

export interface ContinuationEntry {
  story: Story;
  id: string;
  updatedAt: number | null;
}

/** Unknown reading times remain unknown; equal times retain catalog order. */
export function continuingStories(
  library: Library,
): readonly ContinuationEntry[] {
  return stories
    .flatMap((story, order) => {
      const id = library.discovery.storyPositions[story.id];
      return story.ideaIds.includes(id)
        ? [
            {
              story,
              id,
              order,
              updatedAt:
                library.discovery.storyPositionUpdatedAt[story.id] ?? null,
            },
          ]
        : [];
    })
    .sort((a, b) => {
      if (a.updatedAt === null)
        return b.updatedAt === null ? a.order - b.order : 1;
      if (b.updatedAt === null) return -1;
      return b.updatedAt - a.updatedAt || a.order - b.order;
    })
    .map(({ story, id, updatedAt }) => ({ story, id, updatedAt }));
}
