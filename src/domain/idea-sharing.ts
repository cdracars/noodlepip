import type { Idea } from "./catalog.ts";
import { ideas } from "./catalog.ts";
import { isPersonalIdea } from "./personal-ideas.ts";
import { storyForIdea, type Story } from "./stories.ts";

export interface IdeaShare {
  title: string;
  message: string;
}

/** The most original card titles one public source summary names. */
export const sourceSummaryCardLimit = 6;

/** Title-only omits card bodies; attribution and the source link stay in both modes. */
export type SharePreviewMode = "title-only" | "full-card";

export interface IdeaShareOptions {
  includePersonal?: boolean;
  mode?: SharePreviewMode;
  omitTracking?: boolean;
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

/** Only these conventional UTM keys may be omitted, and only by explicit share choice. */
const trackingQueryKeys = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "utm_source_platform",
  "utm_creative_format",
  "utm_marketing_tactic",
]);

function shareCitationUrl(value: string, omitTracking = false): string | null {
  const safe = shareableSourceUrl(value);
  if (!safe || !omitTracking) return safe;
  const fragmentAt = safe.indexOf("#");
  const resource = fragmentAt < 0 ? safe : safe.slice(0, fragmentAt);
  const fragment = fragmentAt < 0 ? "" : safe.slice(fragmentAt);
  const queryAt = resource.indexOf("?");
  if (queryAt < 0) return safe;
  // Filter raw entries rather than reserializing functional values or signatures.
  const retained = resource
    .slice(queryAt + 1)
    .split("&")
    .filter((entry) => {
      const key = new URLSearchParams(entry).keys().next().value;
      return key === undefined || !trackingQueryKeys.has(key.toLowerCase());
    });
  return (
    resource.slice(0, queryAt) +
    (retained.length ? `?${retained.join("&")}` : "") +
    fragment
  );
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
  options: IdeaShareOptions = {},
): IdeaShare {
  const personal = needsSharingPermission(idea);
  if (personal && options.includePersonal !== true)
    throw new Error("Give permission before sharing this personal idea.");
  const mode = options.mode ?? "full-card";
  const source = storyForIdea(idea.id);
  const sourceUrl = source
    ? shareCitationUrl(source.sourceUrl, options.omitTracking)
    : null;
  const attribution = personal
    ? "A personal idea, shared with Noodlepip."
    : source && source.kind !== "original"
      ? `Noodlepip editorial takeaway\nSource: ${source.title} — ${source.author}${sourceUrl ? `\n${sourceUrl}` : ""}`
      : "An original idea from Noodlepip.";
  const body = mode === "full-card" ? `${idea.body}\n\n` : "";
  return {
    title: idea.title,
    message: `${idea.title}\n\n${body}${attribution}`,
  };
}

/** A public summary names catalog cards only; reader progress never enters it. */
export function buildSourceShare(
  story: Story,
  options: { mode?: SharePreviewMode; omitTracking?: boolean } = {},
): IdeaShare {
  const mode = options.mode ?? "title-only";
  const cards = story.ideaIds.flatMap((id) => {
    const card = ideas.find((idea) => idea.id === id);
    return card ? [card] : [];
  });
  const named = cards.slice(0, sourceSummaryCardLimit);
  const omitted = cards.length - named.length;
  const sourceUrl = shareCitationUrl(story.sourceUrl, options.omitTracking);
  const attribution =
    story.kind === "original"
      ? `An original overview from Noodlepip.${sourceUrl ? `\n${sourceUrl}` : ""}`
      : `Noodlepip editorial overview\nSource: ${story.title} — ${story.author}${sourceUrl ? `\n${sourceUrl}` : ""}`;
  const cardText =
    mode === "full-card"
      ? named.map((card) => `${card.title}\n${card.body}`).join("\n\n")
      : `Cards:\n${named.map((card) => `- ${card.title}`).join("\n")}`;
  const more =
    omitted > 0 ? `\n\nPlus ${omitted} more cards in the full story.` : "";
  return {
    title: story.title,
    message: `${story.title}\nBy ${story.author}\n\n${cardText}${more}\n\n${attribution}`,
  };
}
