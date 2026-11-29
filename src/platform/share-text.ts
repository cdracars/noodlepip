import { Platform, Share } from "react-native";
import type { IdeaShare } from "../domain/idea-sharing";

export type ShareTextResult = "shared" | "opened" | "dismissed" | "unavailable";

/** Called only by the final, user-initiated Share action. */
export async function shareText(payload: IdeaShare): Promise<ShareTextResult> {
  const result = await Share.share({
    title: payload.title,
    message: payload.message,
  });
  // RN always reports sharedAction on Android, including dismissals.
  if (Platform.OS === "android") return "opened";
  return result.action === Share.sharedAction ? "shared" : "dismissed";
}
