import { useMemo } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import {
  createSpeechBoundaryNormalizer,
  type SpeechRange,
} from "../domain/speech-boundary";
import { colors, ui } from "./theme";

/** Visual engine-reported progress. The unchanged prose remains one selectable
 * reading element; boundary updates are deliberately not live announcements.
 * Highlight changes only foreground/background, preserving text metrics.
 */
export function FollowAlongText({
  text,
  range,
  style,
  enabled = true,
}: {
  text: string;
  range: SpeechRange | null;
  style?: StyleProp<TextStyle>;
  enabled?: boolean;
}) {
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
            testID="follow-along-active"
            style={{ color: colors.ink, backgroundColor: colors.soft }}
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
