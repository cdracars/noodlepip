import type { IdeaShare } from "../domain/idea-sharing";

export type ShareTextResult = "shared" | "opened" | "dismissed" | "unavailable";

/** Browsers without Web Share keep the selectable preview as the fallback. */
export async function shareText(payload: IdeaShare): Promise<ShareTextResult> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function")
    return "unavailable";
  try {
    await navigator.share({ title: payload.title, text: payload.message });
    return "shared";
  } catch (problem) {
    if (problem instanceof Error && problem.name === "AbortError")
      return "dismissed";
    throw problem;
  }
}
