import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { AppState, Platform, Text, View } from "react-native";
import { speak, stop, supported } from "../platform/narration";
import { Button } from "./components";
import { colors, ui } from "./theme";

// Support does not change while the app runs, so there is nothing to watch.
const subscribe = () => () => {};
// Static web rendering cannot know what the visitor's browser supports.
const unknownSupport = () => null;

export function ListenButton({ text }: { text: string }) {
  // New text gets a new control. Unmounting the old one stops its speech.
  return <Narrator key={text} text={text} />;
}

function Narrator({ text }: { text: string }) {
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
    speak(text, () => end(null), end);
  }

  return (
    <View style={{ gap: 8 }}>
      <Button
        label={playing ? "Stop listening" : "Listen"}
        disabled={available !== true || !text.trim()}
        onPress={playing ? halt : listen}
      />
      <Text style={ui.muted}>
        Uses your device voice; some voices require a download. Your browser or
        system may process spoken text through an online service.
      </Text>
      {available === false && (
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          Narration is not available in this browser or device.
        </Text>
      )}
      {playing && Platform.OS === "ios" && (
        <Text style={ui.muted}>No sound? Check silent mode and volume.</Text>
      )}
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
    </View>
  );
}
