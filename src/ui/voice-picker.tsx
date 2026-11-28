import { useFocusEffect } from "expo-router";
import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listVoices } from "../platform/narration";
import type { NarrationVoice } from "../platform/narration-voices";
import { Button } from "./components";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";
import {
  chooseVoice,
  getVoiceChoice,
  serverVoiceChoice,
  subscribeVoiceChoice,
} from "./voice-choice";

export function VoicePicker({
  onOpen,
  dark,
}: {
  onOpen: () => void;
  dark: boolean;
}) {
  const choice = useSyncExternalStore(
    subscribeVoiceChoice,
    getVoiceChoice,
    serverVoiceChoice,
  );
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<readonly NarrationVoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const attempt = useRef(0);
  const opener = useRef<ComponentRef<typeof Pressable>>(null);
  useFocusEffect(
    useCallback(
      () => () => {
        attempt.current++;
        setOpen(false);
      },
      [],
    ),
  );

  async function load() {
    const own = ++attempt.current;
    setLoading(true);
    setError(false);
    try {
      const available = await listVoices();
      if (attempt.current === own) {
        const unique = new Map(available.map((voice) => [voice.id, voice]));
        setVoices(
          [...unique.values()].sort(
            (a, b) =>
              a.name.localeCompare(b.name) ||
              a.language.localeCompare(b.language),
          ),
        );
      }
    } catch {
      if (attempt.current === own) {
        setError(true);
        setVoices([]);
      }
    } finally {
      if (attempt.current === own) setLoading(false);
    }
  }
  function close() {
    attempt.current++;
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }
  function select(voice: NarrationVoice | null) {
    chooseVoice(voice);
    close();
  }
  const needle = query.trim().toLocaleLowerCase();
  const filtered = voices.filter((voice) =>
    `${voice.name} ${voice.language}`.toLocaleLowerCase().includes(needle),
  );
  return (
    <>
      <Pressable
        ref={opener}
        accessibilityRole="button"
        accessibilityLabel={`Choose voice. Current voice: ${choice ? `${choice.name}, ${choice.language}` : "device default"}`}
        onPress={() => {
          onOpen();
          setQuery("");
          setOpen(true);
          void load();
        }}
        style={[
          ui.chip,
          {
            alignSelf: "flex-start",
            borderWidth: 1,
            borderColor: dark ? "#B4C7BC" : colors.line,
            backgroundColor: dark ? "transparent" : colors.soft,
          },
        ]}
      >
        <Text style={[ui.chipText, dark && { color: colors.paper }]}>
          {choice
            ? `Voice: ${choice.name} · ${choice.language}`
            : "Choose voice · Device default"}
        </Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={ui.page}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[ui.content, { paddingHorizontal: 16 }]}
          >
            <Text accessibilityRole="header" style={ui.heading}>
              Choose a reading voice
            </Text>
            <Text style={ui.body}>
              Available voices come from your device or browser. Some need a
              download or send text to an online speech service. The choice
              applies across cards until the app reloads.
            </Text>
            <Button label="Close voice picker" onPress={close} />
            <Button label="Use device default" onPress={() => select(null)} />
            <TextInput
              accessibilityLabel="Search voices"
              placeholder="Voice name or language"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              style={ui.input}
              autoCorrect={false}
            />
            <View accessibilityLiveRegion="polite">
              {loading && (
                <Text style={ui.muted}>Loading available voices…</Text>
              )}
              {error && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  Could not load voices. You can keep device default or try
                  again.
                </Text>
              )}
              {!loading && !error && voices.length === 0 && (
                <Text style={ui.body}>
                  No selectable voices were reported. You can try device
                  default. Check your device voice settings for more voices;
                  availability in this browser can differ.
                </Text>
              )}
              {!loading && voices.length > 0 && filtered.length === 0 && (
                <Text style={ui.body}>No voices match that search.</Text>
              )}
            </View>
            {!loading &&
              filtered.map((voice) => (
                <Pressable
                  key={voice.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${voice.name} (${voice.language})`}
                  {...selectionState(choice?.id === voice.id)}
                  onPress={() => select(voice)}
                  style={[
                    ui.card,
                    { padding: 16 },
                    choice?.id === voice.id && { borderColor: colors.ink },
                  ]}
                >
                  <Text style={ui.body}>
                    {choice?.id === voice.id ? "✓ " : ""}
                    {voice.name}
                  </Text>
                  <Text style={ui.muted}>{voice.language}</Text>
                </Pressable>
              ))}
            <Button
              label="Refresh voices"
              disabled={loading}
              onPress={() => void load()}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
