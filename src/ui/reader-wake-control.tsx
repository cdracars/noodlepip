import { useReaderTheme } from "./reader-surface";
import {
  activateKeepAwakeAsync,
  deactivateKeepAwake,
  isAvailableAsync,
} from "expo-keep-awake";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Platform, Text, View } from "react-native";
import {
  createReaderWakeSession,
  ReaderWakeReleaseError,
  type ReaderWakeLease,
  type ReaderWakeState,
} from "../domain/reader-wake";
import { Button } from "./components";

let nextTag = 0;
async function acquire(): Promise<ReaderWakeLease | null> {
  if (Platform.OS === "web") {
    if (
      !window.isSecureContext ||
      typeof navigator.wakeLock?.request !== "function"
    )
      return null;
    const sentinel = await navigator.wakeLock.request("screen");
    // SDK58's web adapter does not await release(); await the browser boundary
    // here so a rejected cleanup can be reported rather than claimed successful.
    return {
      release: () => sentinel.release(),
      onRelease(listener) {
        sentinel.addEventListener("release", listener);
        if (sentinel.released) listener();
        return () => sentinel.removeEventListener("release", listener);
      },
    };
  }
  if (!(await isAvailableAsync())) return null;
  const tag = `NoodlepipReader-${++nextTag}`;
  try {
    await activateKeepAwakeAsync(tag);
  } catch (error) {
    // A rejected native request may already have acquired resources.
    try {
      await deactivateKeepAwake(tag);
    } catch {
      throw new ReaderWakeReleaseError(
        "Wake request and cleanup could not be confirmed.",
      );
    }
    throw error;
  }
  return { release: () => deactivateKeepAwake(tag) };
}

const messages: Record<ReaderWakeState, string> = {
  off: "Screen awake is off. This choice lasts only while this reader stays in the foreground.",
  requesting: "Requesting screen awake…",
  requested: "Screen awake requested for this reader session.",
  unsupported:
    "Screen awake is unavailable here. You can keep reading; use your device's screen settings if needed.",
  error: "Screen awake was not granted. You can keep reading and try again.",
  "release-error":
    "Screen awake release could not be confirmed. Check your device's screen settings. You can keep reading.",
};

export function ReaderWakeControl() {
  const { ui } = useReaderTheme();
  const [state, setState] = useState<ReaderWakeState>("off");
  const [session] = useState(() => createReaderWakeSession(acquire, setState));
  useFocusEffect(
    useCallback(() => {
      let windowFocused = true;
      const update = () =>
        session.setForeground(
          AppState.currentState === "active" &&
            (Platform.OS !== "web" ||
              (document.visibilityState === "visible" && windowFocused)),
        );
      const blur = () => {
        windowFocused = false;
        update();
      };
      const focus = () => {
        windowFocused = true;
        update();
      };
      const subscription = AppState.addEventListener("change", update);
      if (Platform.OS === "web") {
        document.addEventListener("visibilitychange", update);
        window.addEventListener("blur", blur);
        window.addEventListener("focus", focus);
        window.addEventListener("pagehide", blur);
      }
      update();
      return () => {
        subscription.remove();
        session.setForeground(false);
        if (Platform.OS === "web") {
          document.removeEventListener("visibilitychange", update);
          window.removeEventListener("blur", blur);
          window.removeEventListener("focus", focus);
          window.removeEventListener("pagehide", blur);
        }
      };
    }, [session]),
  );
  const active = state === "requested" || state === "requesting";
  return (
    <View style={{ gap: 8 }}>
      <Button
        label={active ? "Stop keeping screen awake" : "Keep screen awake"}
        disabled={state === "release-error"}
        onPress={() => {
          if (active) void session.stop();
          else void session.activate();
        }}
      />
      <Text accessibilityLiveRegion="polite" style={ui.muted}>
        {messages[state]}
      </Text>
    </View>
  );
}
