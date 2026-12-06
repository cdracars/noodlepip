import { useReaderTheme } from "./reader-surface";
import { useReducedMotion } from "./use-reduced-motion";
import { useFocusEffect } from "expo-router";
import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import {
  AppState,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listVoices, speak, stop } from "../platform/narration";
import {
  missingVoiceLogMessage,
  missingVoiceResetNotice,
  narrationRates,
  type NarrationVoice,
} from "../platform/narration-voices";
import { Button } from "./components";
import { IosNarrationHint } from "./ios-narration-hint";
import { selectionState } from "./selection-state";
import {
  chooseVoice,
  chooseNarrationRate,
  getNarrationRate,
  serverNarrationRate,
  getVoiceChoice,
  reconcileAvailableVoices,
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
  const { colors, ui } = useReaderTheme();
  const reduceMotion = useReducedMotion();
  const choice = useSyncExternalStore(
    subscribeVoiceChoice,
    getVoiceChoice,
    serverVoiceChoice,
  );
  const [open, setOpen] = useState(false);
  const rate = useSyncExternalStore(
    subscribeVoiceChoice,
    getNarrationRate,
    serverNarrationRate,
  );
  const [voices, setVoices] = useState<readonly NarrationVoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const previewOwner = useRef<object | null>(null);
  const attempt = useRef(0);
  const opener = useRef<ComponentRef<typeof Pressable>>(null);
  const stopPreview = useCallback(() => {
    if (!previewOwner.current) return;
    previewOwner.current = null;
    setPreviewId(null);
    stop();
  }, []);
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener("change", (state) => {
        if (state !== "active") stopPreview();
      });
      return () => {
        subscription.remove();
        attempt.current++;
        stopPreview();
        setOpen(false);
      };
    }, [stopPreview]),
  );

  async function load() {
    stopPreview();
    setPreviewError(null);
    setNotice(null);
    const own = ++attempt.current;
    setLoading(true);
    setError(false);
    try {
      const available = await listVoices();
      if (attempt.current === own) {
        if (reconcileAvailableVoices(available)) {
          console.warn(missingVoiceLogMessage);
          setNotice(missingVoiceResetNotice);
        }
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
    stopPreview();
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }
  function select(voice: NarrationVoice | null) {
    setNotice(null);
    chooseVoice(voice);
    close();
  }
  function preview(voice: NarrationVoice) {
    stopPreview();
    const own = {};
    previewOwner.current = own;
    setPreviewId(voice.id);
    setPreviewError(null);
    setNotice(null);
    const finish = (problem: string | null) => {
      if (previewOwner.current !== own) return;
      previewOwner.current = null;
      setPreviewId(null);
      setPreviewError(problem);
    };
    // Audition only this fixed public phrase, never the reader's private writing.
    speak(
      "Tiny ideas. Good for your noodle.",
      () => finish(null),
      finish,
      voice.id,
      rate,
      undefined,
      (warning) => {
        if (previewOwner.current === own) setNotice(warning);
      },
    );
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
        accessibilityLabel={`Choose voice and speed. Current voice: ${choice ? `${choice.name}, ${choice.language}` : "device default"}. Speed: ${rate} times normal`}
        onPress={() => {
          onOpen();
          setQuery("");
          setNotice(null);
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
            : "Choose voice · Device default"}{" "}
          · {rate}×
        </Text>
      </Pressable>
      <Modal
        visible={open}
        animationType={reduceMotion ? "none" : "slide"}
        onRequestClose={close}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[ui.content, { paddingHorizontal: 16 }]}
          >
            <Text accessibilityRole="header" style={ui.heading}>
              Voice and listening speed
            </Text>
            <Text style={ui.body}>
              Available voices come from your device or browser. Some need a
              download or send text to an online speech service. The choice
              applies across cards until the app reloads. Preview plays a short
              sample without selecting that voice.
            </Text>
            <Button label="Close voice picker" onPress={close} />
            <Button label="Use device default" onPress={() => select(null)} />
            <Text accessibilityRole="header" style={ui.heading}>
              Playback speed
            </Text>
            <View style={ui.row}>
              {narrationRates.map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${value}× speed`}
                  {...selectionState(rate === value)}
                  onPress={() => {
                    stopPreview();
                    chooseNarrationRate(value);
                  }}
                  style={[ui.chip, rate === value && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      rate === value && { color: colors.paper },
                    ]}
                  >
                    {value}×{value === 1 ? " · Normal" : ""}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Search voices"
              placeholder="Voice name or language"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={(value) => {
                stopPreview();
                setQuery(value);
              }}
              style={ui.input}
              autoCorrect={false}
            />
            <View accessibilityLiveRegion="polite">
              {previewId !== null && <IosNarrationHint style={ui.muted} />}
              {previewError && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: colors.danger }}
                >
                  {previewError}
                </Text>
              )}
              {notice && (
                <Text accessibilityRole="status" style={ui.body}>
                  {notice}
                </Text>
              )}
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
                <View
                  key={voice.id}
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
                  <View style={ui.row}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Use ${voice.name} (${voice.language})`}
                      {...selectionState(choice?.id === voice.id)}
                      onPress={() => select(voice)}
                      style={[
                        ui.chip,
                        choice?.id === voice.id && ui.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          ui.chipText,
                          choice?.id === voice.id && { color: colors.paper },
                        ]}
                      >
                        Use voice
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        previewId === voice.id
                          ? "Stop voice preview"
                          : `Preview ${voice.name} (${voice.language})`
                      }
                      onPress={() =>
                        previewId === voice.id ? stopPreview() : preview(voice)
                      }
                      style={ui.chip}
                    >
                      <Text style={ui.chipText}>
                        {previewId === voice.id
                          ? "Stop preview"
                          : "Preview voice"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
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
