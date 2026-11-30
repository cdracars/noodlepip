import { ideas, type Idea } from "./catalog.ts";
import { discoveryStories } from "./discovery-content.ts";
import { releaseAStories } from "./release-a.ts";
import { releaseBStories } from "./release-b.ts";
import { releaseCStories } from "./release-c.ts";
import { releaseDStories } from "./release-d.ts";
import {
  sourcePublicationYears,
  type SourcePublication,
} from "./source-publication-years.ts";

export interface Story extends Partial<SourcePublication> {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  kind: "book" | "article" | "original";
  sourceUrl: string;
  topic: Idea["topic"];
  accent: string;
  ideaIds: readonly string[];
  summary: string;
}
const originals: readonly {
  topic: Idea["topic"];
  titles: readonly string[];
  accent: string;
}[] = [
  {
    topic: "Attention",
    titles: ["Take back your attention", "Make room for a good thought"],
    accent: "#D9E7AD",
  },
  {
    topic: "Learning",
    titles: ["Remember more of what you read", "Learn by trying"],
    accent: "#ABCFE7",
  },
  {
    topic: "Decisions",
    titles: ["Think before the leap", "Make a choice you can explain"],
    accent: "#EDBD96",
  },
];
export const stories: readonly Story[] = [
  ...discoveryStories,
  ...releaseAStories,
  ...releaseBStories,
  ...releaseCStories.map((story) => ({
    ...story,
    ...sourcePublicationYears[story.id],
  })),
  ...originals.flatMap(({ topic, titles, accent }) =>
    titles.map((title, part) => ({
      id: `story-original-${topic.toLowerCase()}-${part + 1}`,
      title,
      subtitle: "Practical ideas, in your own time",
      author: "Noodlepip Editorial",
      kind: "original" as const,
      sourceUrl:
        "https://github.com/cdracars/noodlepip/blob/main/docs/content.md",
      topic,
      accent,
      ideaIds: ideas
        .filter((idea) => idea.topic === topic)
        .slice(part * 6, part * 6 + 6)
        .map((idea) => idea.id),
      summary:
        "Six original perspectives with everyday examples and a question to make each one useful.",
    })),
  ),
  ...releaseDStories,
];
export function findStory(id: string): Story | undefined {
  return stories.find((story) => story.id === id);
}
export function storyForIdea(id: string): Story | undefined {
  return stories.find((story) => story.ideaIds.includes(id));
}
