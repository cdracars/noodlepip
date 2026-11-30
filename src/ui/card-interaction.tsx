import { useReaderTheme } from "./reader-surface";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Idea } from "../domain/catalog";
import { checkForIdea } from "../domain/checks";
import { IdeaCheck } from "./idea-check";
import { claimPlayback } from "../platform/playback-owner";
import { colors } from "./theme";
import { usePacks } from "./pack-context";

/** Accessible card back: no gesture conflict, automatic learning or persisted answers. */
export function CardInteraction({
  idea,
  children,
  dark = false,
  onChange,
}: {
  idea: Idea;
  children: ReactNode;
  dark?: boolean;
  onChange?: (checking: boolean) => void;
}) {
  const { colors, ui, styles } = useReaderTheme(baseStyles);
  const { catalog } = usePacks();
  const check = catalog ? catalog.checkForIdea(idea.id) : checkForIdea(idea.id);
  const [back, setBack] = useState(false);
  return (
    <View style={{ gap: 14 }}>
      {back ? (
        check ? (
          <>
            <IdeaCheck check={check} dark={dark} />
          </>
        ) : (
          <View style={ui.card}>
            <Text style={ui.eyebrow}>A moment to reflect</Text>
            <Text style={ui.heading}>{idea.prompt}</Text>
            <Text style={ui.body}>
              Think of an example from your own life, then turn back to compare.
              There is no automatic grade.
            </Text>
          </View>
        )
      ) : (
        children
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: back }}
        aria-expanded={back}
        onPress={() => {
          claimPlayback(() => {}).release();
          setBack(!back);
          onChange?.(!back);
        }}
        style={[styles.button, dark && styles.dark]}
      >
        <Text style={[styles.label, dark && { color: colors.paper }]}>
          {back ? "Back to idea" : check ? "Quick check" : "Reflect on this"}
        </Text>
      </Pressable>
    </View>
  );
}
const baseStyles = StyleSheet.create({
  button: {
    minHeight: 48,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    alignItems: "center",
  },
  dark: { borderColor: "#8CA69A" },
  label: { color: colors.ink, fontSize: 15, fontWeight: "700" },
});
