import { useReaderTheme } from "./reader-surface";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Idea } from "../domain/catalog";
import { answerLesson, createLesson } from "../domain/lesson";
import { Button } from "./components";
import { colors, ui } from "./theme";

const answerLimit = 4000;

/**
 * Optional, self-assessed recall for a story's ideas. The first non-empty list
 * is kept for the life of this instance; give it a new key to start over.
 * Nothing here reads or writes the library.
 */
export function StoryCheck({
  ideas,
  onClose,
  closeRequest = 0,
}: {
  ideas: readonly Idea[];
  onClose: () => void;
  closeRequest?: number;
}) {
  const { ui, styles } = useReaderTheme(baseStyles);
  const [initial, setInitial] = useState(ideas);
  if (initial.length === 0 && ideas.length > 0) setInitial(ideas);
  if (initial.length === 0)
    return (
      <View style={styles.panel}>
        <Text accessibilityRole="header" style={ui.heading}>
          Nothing to practice yet.
        </Text>
        <Text style={ui.body}>There are no ideas in this practice.</Text>
        <Button label="End practice" onPress={onClose} />
      </View>
    );
  return (
    <Practice ideas={initial} onClose={onClose} closeRequest={closeRequest} />
  );
}

function Practice({
  ideas,
  onClose,
  closeRequest,
}: {
  ideas: readonly Idea[];
  onClose: () => void;
  closeRequest: number;
}) {
  const { colors, ui, styles } = useReaderTheme(baseStyles);
  const [cards] = useState(() => new Map(ideas.map((idea) => [idea.id, idea])));
  const [lesson, setLesson] = useState(() => createLesson([...cards.keys()]));
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [requeued, setRequeued] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const answerInput = useRef<ComponentRef<typeof TextInput>>(null);

  const card = lesson.currentId ? cards.get(lesson.currentId) : undefined;
  const remembered = lesson.completedIds.length;
  const retried = lesson.missedIds.length;
  const tooLong = answer.length > answerLimit;
  const handledClose = useRef(closeRequest);
  const requestEnd = useEffectEvent(() => {
    if (card && (answer.trim() || remembered || retried)) setConfirmEnd(true);
    else onClose();
  });
  useEffect(() => {
    if (handledClose.current === closeRequest) return;
    handledClose.current = closeRequest;
    requestEnd();
  }, [closeRequest]);
  const announcement = revealed
    ? `Explanation: ${card?.body ?? ""}`
    : card
      ? `Practice question: ${card.prompt}`
      : "Practice complete. Your review schedule has not changed.";
  useEffect(() => {
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(announcement);
    if (!revealed && card && Platform.OS === "web")
      answerInput.current?.focus();
  }, [announcement, revealed, card, lesson]);

  function assess(id: string, didRemember: boolean) {
    setLesson(answerLesson(lesson, id, didRemember));
    setAnswer("");
    setRevealed(false);
    setRequeued(!didRemember);
  }

  return (
    <View style={styles.panel}>
      <Text style={ui.eyebrow}>Optional practice / Self-assessed</Text>
      <Text accessibilityLiveRegion="polite" style={ui.muted}>
        {announcement.startsWith("Explanation:")
          ? "Explanation revealed. Choose your assessment below."
          : announcement}
      </Text>
      {card ? (
        <>
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {remembered} of {cards.size} marked Remembered
            {requeued ? " · The idea you chose to try again will return." : ""}
          </Text>
          <Text accessibilityRole="header" style={ui.heading}>
            {card.prompt}
          </Text>
          <TextInput
            ref={answerInput}
            accessibilityLabel="Practice answer"
            multiline
            textAlignVertical="top"
            value={answer}
            onChangeText={setAnswer}
            placeholder="Practice answer (optional)"
            placeholderTextColor={colors.muted}
            style={[ui.input, styles.input]}
          />
          {tooLong && (
            <Text accessibilityRole="alert" style={styles.danger}>
              Your answer is {answer.length.toLocaleString()} characters.
              Shorten it to {answerLimit.toLocaleString()} or fewer to continue.
              All of your text is still here.
            </Text>
          )}
          <Text style={ui.muted}>
            This draft is not saved, even in the background. It is cleared when
            you choose Remembered or Try again, and lost if you end practice or
            leave this screen.
          </Text>
          {!revealed ? (
            <Button
              label="Reveal explanation"
              disabled={tooLong}
              onPress={() => setRevealed(true)}
            />
          ) : (
            <>
              <View accessibilityLiveRegion="polite" style={styles.explanation}>
                <Text accessibilityRole="header" style={ui.heading}>
                  {card.title}
                </Text>
                <Text selectable style={ui.body}>
                  {card.body}
                </Text>
              </View>
              <Text style={ui.body}>
                Compare it with what you recalled. How did you do? You decide;
                nothing grades your answer.
              </Text>
              <Button
                label="Remembered"
                disabled={tooLong}
                onPress={() => assess(card.id, true)}
              />
              <Button
                label="Try again"
                disabled={tooLong}
                onPress={() => assess(card.id, false)}
              />
            </>
          )}
        </>
      ) : lesson.pendingIds.length === 0 && remembered === cards.size ? (
        <View accessibilityLiveRegion="polite" style={styles.recap}>
          <Text accessibilityRole="header" style={ui.heading}>
            Practice complete.
          </Text>
          <Text style={ui.body}>
            You marked {remembered} of {cards.size}{" "}
            {cards.size === 1 ? "idea" : "ideas"} Remembered.
          </Text>
          <Text style={ui.body}>
            {retried === 0
              ? "You did not choose Try again."
              : `You chose Try again at least once for ${retried} ${retried === 1 ? "idea" : "ideas"}.`}
          </Text>
          <Text style={ui.muted}>
            These are your own assessments. Nothing was graded or saved, and
            your review dates did not change.
          </Text>
        </View>
      ) : (
        <Text accessibilityRole="alert" style={ui.body}>
          This practice cannot continue because its next idea is unavailable.
        </Text>
      )}
      {confirmEnd ? (
        <View style={{ gap: 12 }}>
          <Text style={ui.body}>
            End this practice? Your unsaved answer and session progress will be
            discarded.
          </Text>
          <Button label="Confirm end practice" onPress={onClose} />
          <Button
            label="Keep practicing"
            onPress={() => setConfirmEnd(false)}
          />
        </View>
      ) : (
        <Button
          label="End practice"
          onPress={() => {
            if (card && (answer.trim() || remembered || retried))
              setConfirmEnd(true);
            else onClose();
          }}
        />
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    ...StyleSheet.flatten(ui.card),
    backgroundColor: colors.paper,
    borderColor: colors.ink,
  },
  input: { minHeight: 120, lineHeight: 24 },
  explanation: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  recap: { gap: 12 },
  danger: { color: colors.danger, fontSize: 15, lineHeight: 22 },
});
