import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { AppState, Platform, Pressable, Text, View } from "react-native";
import { speak, stop, supported } from "../platform/narration";
import { colors, ui } from "./theme";
import { VoicePicker } from "./voice-picker";
import { getNarrationRate, getVoiceChoice } from "./voice-choice";

// Support does not change while the app runs, so there is nothing to watch.
const subscribe = () => () => {};
// Static web rendering cannot know what the visitor's browser supports.
const unknownSupport = () => null;

export function ListenButton({
  text,
  dark = false,
}: {
  text: string;
  dark?: boolean;
}) {
  // New text gets a new control. Unmounting the old one stops its speech.
  return <Narrator key={text} text={text} dark={dark} />;
}

function Narrator({ text, dark }: { text: string; dark: boolean }) {
  const available = useSyncExternalStore<boolean | null>(
    subscribe,
    supported,
    unknownSupport,
  );
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set only while this control owns the narration, so it never stops another.
  const session = useRef<object | null>(null);

  const halt = useCallback(() => {
    if (!session.current) return;
    session.current = null;
    setPlaying(false);
    stop();
  }, []);

  // Stops on unmount, on leaving the screen and on leaving the foreground.
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "background") halt();
      });
      return () => {
        subscription.remove();
        halt();
      };
    }, [halt]),
  );

  function listen() {
    const own = {};
    const end = (message: string | null) => {
      if (session.current !== own) return;
      session.current = null;
      setPlaying(false);
      setError(message);
    };
    session.current = own;
    setError(null);
    setPlaying(true);
    speak(text, () => end(null), end, getVoiceChoice()?.id, getNarrationRate());
  }

  const muted = [ui.muted, dark && { color: "#B4C7BC" }];
  const disabled = available !== true || !text.trim();
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={playing ? halt : listen}
        style={({ pressed }) => [
          ui.button,
          dark && { backgroundColor: colors.soft },
          { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
        ]}
      >
        <Text style={[ui.buttonText, dark && { color: colors.ink }]}>
          {playing ? "Stop listening" : "Listen"}
        </Text>
      </Pressable>
      <VoicePicker dark={dark} onOpen={halt} />
      <Text style={muted}>
        Uses your device voice; some voices require a download. Your browser or
        system may process spoken text through an online service.
      </Text>
      {available === false && (
        <Text accessibilityLiveRegion="polite" style={muted}>
          Narration is not available in this browser or device.
        </Text>
      )}
      {playing && Platform.OS === "ios" && (
        <Text style={muted}>No sound? Check silent mode and volume.</Text>
      )}
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ color: dark ? "#FFC0B8" : colors.danger }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
