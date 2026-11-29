import type { Idea } from "./catalog.ts";
import { ideas } from "./catalog.ts";
import { isPersonalIdea } from "./personal-ideas.ts";
import { storyForIdea } from "./stories.ts";

export interface IdeaShare {
  title: string;
  message: string;
}

/** A source link is a public citation, never a local preview or a credentialed URL. */
export function shareableSourceUrl(value: string): string | null {
  try {
    if (/[\u0000-\u0020\u007f]/u.test(value)) return null;
    const url = new URL(value);
    const hostname = url.hostname.replace(/\.$/, "");
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !hostname.includes(".") ||
      /^[\d.]+$/.test(hostname) ||
      /(?:^|\.)(?:localhost|local|lan|internal|home)$/i.test(hostname) ||
      [...url.searchParams.keys()].some((key) =>
        /^(?:token|access_token|api_key|apikey|secret|password|authorization)$/i.test(
          key,
        ),
      )
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function needsSharingPermission(idea: Idea): boolean {
  const catalog = ideas.find((item) => item.id === idea.id);
  return (
    isPersonalIdea(idea) ||
    !catalog ||
    catalog.title !== idea.title ||
    catalog.body !== idea.body ||
    catalog.topic !== idea.topic ||
    catalog.prompt !== idea.prompt
  );
}

export function buildIdeaShare(
  idea: Idea,
  options: { includePersonal?: boolean } = {},
): IdeaShare {
  const personal = needsSharingPermission(idea);
  if (personal && options.includePersonal !== true)
    throw new Error("Give permission before sharing this personal idea.");
  const source = storyForIdea(idea.id);
  const sourceUrl = source ? shareableSourceUrl(source.sourceUrl) : null;
  const attribution = personal
    ? "A personal idea, shared with Noodlepip."
    : source && source.kind !== "original"
      ? `Noodlepip editorial takeaway\nSource: ${source.title} — ${source.author}${sourceUrl ? `\n${sourceUrl}` : ""}`
      : "An original idea from Noodlepip.";
  return {
    title: idea.title,
    message: `${idea.title}\n\n${idea.body}\n\n${attribution}`,
  };
}
