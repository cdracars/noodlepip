import { useReaderTheme } from "./reader-surface";
import { useMemo, type ComponentRef, type Ref } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import {
  createSpeechBoundaryNormalizer,
  type SpeechRange,
} from "../domain/speech-boundary";

/** Visual engine-reported progress. The unchanged prose remains one selectable
 * reading element; boundary updates are deliberately not live announcements.
 * Highlight changes only foreground/background, preserving text metrics.
 * `activeRef` exposes the highlighted span so its real geometry can be read.
 */
export function FollowAlongText({
  text,
  range,
  style,
  enabled = true,
  activeRef,
}: {
  text: string;
  range: SpeechRange | null;
  style?: StyleProp<TextStyle>;
  enabled?: boolean;
  activeRef?: Ref<ComponentRef<typeof Text>>;
}) {
  const { ui } = useReaderTheme();
  const normalize = useMemo(() => createSpeechBoundaryNormalizer(text), [text]);
  const active =
    enabled && range ? normalize(range.start, range.end - range.start) : null;
  return (
    <Text
      testID="follow-along-text"
      selectable
      accessible
      accessibilityLabel={text}
      style={[ui.body, style]}
    >
      {active ? (
        <>
          {text.slice(0, active.start)}
          <Text
            ref={activeRef}
            testID="follow-along-active"
            style={{ color: "#173F35", backgroundColor: "#E8EEDD" }}
          >
            {text.slice(active.start, active.end)}
          </Text>
          {text.slice(active.end)}
        </>
      ) : (
        text
      )}
    </Text>
  );
}
