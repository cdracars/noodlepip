import { useReaderTheme } from "./reader-surface";
import { useReducedMotion } from "./use-reduced-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputContentSizeChangeEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import { isPersonalIdea } from "../domain/personal-ideas";
import {
  buildIdeaShare,
  buildSourceShare,
  needsSharingPermission,
  type IdeaShare,
  type SharePreviewMode,
} from "../domain/idea-sharing";
import type { Story } from "../domain/stories";
import { copyText } from "../platform/copy-text";
import { shareText } from "../platform/share-text";
import { Button } from "./components";
import { CardImageButton } from "./card-image-button";
import { colors } from "./theme";

type Subject = { kind: "idea"; idea: Idea } | { kind: "source"; story: Story };

const wording = {
  idea: {
    opener: "Share idea",
    heading: "Preview sharing",
    intro:
      "Only the text below is included. Your reflections, review history and collections stay private.",
    send: "Share this idea",
    announce: "Preview sharing. Review the text before sharing.",
    modes: { "title-only": "Title only", "full-card": "Full card" },
  },
  source: {
    opener: "Share source summary",
    heading: "Preview source summary",
    intro:
      "Only the attributed overview below is included. Saved status, notes, collections and history stay private.",
    send: "Share this summary",
    announce: "Preview source summary. Review the text before sharing.",
    modes: { "title-only": "Titles only", "full-card": "Full cards" },
  },
} as const;

function defaultMode(subject: Subject): SharePreviewMode {
  return subject.kind === "idea" ? "full-card" : "title-only";
}

function needsPermission(subject: Subject): boolean {
  return subject.kind === "idea" && needsSharingPermission(subject.idea);
}

/** Builds the text shown in the preview; personal text is shown before consent, never sent. */
function previewText(
  subject: Subject,
  mode: SharePreviewMode,
  permitted: boolean,
  omitTracking: boolean,
  includeSource: boolean,
): IdeaShare {
  return subject.kind === "idea"
    ? buildIdeaShare(subject.idea, {
        includePersonal: permitted,
        mode,
        omitTracking,
        includeSource,
      })
    : buildSourceShare(subject.story, { mode, omitTracking });
}

/** A preview and explicit consent precede every outbound sharing request. */
export function ShareIdeaButton({
  idea,
  beforeAction,
}: {
  idea: Idea;
  beforeAction?: () => Promise<boolean>;
}) {
  return (
    <>
      <SharePreview
        subject={{ kind: "idea", idea }}
        beforeAction={beforeAction}
      />
      <CardImageButton idea={idea} beforeAction={beforeAction} />
    </>
  );
}

/** Shares an attributed overview of one public source, never reader progress. */
export function ShareSourceButton({ story }: { story: Story }) {
  return <SharePreview subject={{ kind: "source", story }} />;
}

function SharePreview({
  subject,
  beforeAction,
}: {
  subject: Subject;
  beforeAction?: () => Promise<boolean>;
}) {
  const { ui, styles } = useReaderTheme(baseStyles);
  const reduceMotion = useReducedMotion();
  const copy = wording[subject.kind];
  const [preview, setPreview] = useState<Subject | null>(null);
  const [mode, setMode] = useState<SharePreviewMode>("full-card");
  const [permitted, setPermitted] = useState(false);
  const [omitTracking, setOmitTracking] = useState(false);
  const [includeSource, setIncludeSource] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const [previewHeight, setPreviewHeight] = useState(240);
  const resizePreview = useCallback(
    (event: TextInputContentSizeChangeEvent) => {
      setPreviewHeight(Math.max(240, event.nativeEvent.contentSize.height + 2));
    },
    [],
  );
  const opener = useRef<ComponentRef<typeof Pressable>>(null);
  const text = useRef<ComponentRef<typeof TextInput>>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const personal = preview ? needsPermission(preview) : false;
  const attached =
    preview?.kind === "idea" &&
    isPersonalIdea(preview.idea) &&
    !!preview.idea.sourceAttachment;
  // This builds only the visible local preview. The send and copy paths recheck consent.
  const payload = preview
    ? previewText(preview, mode, true, omitTracking, includeSource)
    : null;

  useEffect(() => {
    if (status && Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(status);
  }, [status]);

  function close() {
    if (busy) return;
    setPreview(null);
    setPermitted(false);
    setIncludeSource(false);
    setStatus("");
    setFailed(false);
    if (Platform.OS === "web")
      requestAnimationFrame(() => opener.current?.focus());
  }

  function chooseMode(next: SharePreviewMode) {
    if (busy || next === mode) return;
    // Mode changes the text only; it never changes consent for personal writing.
    setMode(next);
    setStatus("");
    setFailed(false);
  }

  async function actionAllowed() {
    if (!beforeAction) return true;
    try {
      const allowed = await beforeAction();
      if (!mounted.current) return false;
      if (allowed) return true;
    } catch {
      // An unsuccessful preflight never authorizes outbound copying or sharing.
    }
    if (!mounted.current) return false;
    setFailed(true);
    setStatus(
      "This preview is out of date. Close it and reopen the reader before sharing.",
    );
    return false;
  }

  async function send() {
    if (!preview || busy || (personal && !permitted)) return;
    setBusy(true);
    setStatus("");
    setFailed(false);
    try {
      if (beforeAction && !(await actionAllowed())) return;
      if (!mounted.current) return;
      const result = await shareText(
        previewText(preview, mode, permitted, omitTracking, includeSource),
      );
      setStatus(
        result === "dismissed"
          ? "Sharing cancelled. Nothing was marked as sent."
          : result === "opened"
            ? "Share sheet opened. Noodlepip cannot confirm whether anything was sent."
            : result === "unavailable"
              ? "Sharing is not available in this browser. Select and copy the preview text instead."
              : "Share request completed. Delivery depends on the app you chose.",
      );
    } catch {
      setFailed(true);
      setStatus(
        "Could not open sharing. Try again, or select and copy the preview text.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyPreview() {
    if (!preview || busy || (personal && !permitted)) return;
    setBusy(true);
    setStatus("");
    setFailed(false);
    try {
      if (beforeAction && !(await actionAllowed())) return;
      if (!mounted.current) return;
      // The same text the reader sees; personal copies still need permission above.
      const result = await copyText(
        previewText(preview, mode, permitted, omitTracking, includeSource)
          .message,
      );
      setFailed(result !== "copied");
      setStatus(
        result === "copied"
          ? "Copied the preview text. Only the text above was copied."
          : result === "unavailable"
            ? "Copying is not available in this browser. Select the preview text and copy it yourself."
            : "Could not copy the preview text. Select it and copy it yourself.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        ref={opener}
        accessibilityRole="button"
        disabled={busy}
        onPress={async () => {
          if (busy) return;
          if (beforeAction) {
            setBusy(true);
            try {
              if (!(await actionAllowed())) return;
            } finally {
              if (mounted.current) setBusy(false);
            }
          }
          if (!mounted.current) return;
          setPreview(
            subject.kind === "idea"
              ? {
                  kind: "idea",
                  idea: Object.freeze(
                    isPersonalIdea(subject.idea)
                      ? {
                          ...subject.idea,
                          sourceAttachment: subject.idea.sourceAttachment
                            ? Object.freeze({
                                ...subject.idea.sourceAttachment,
                              })
                            : null,
                        }
                      : { ...subject.idea },
                  ),
                }
              : subject,
          );
          setMode(defaultMode(subject));
          setOmitTracking(false);
          setPermitted(false);
          setIncludeSource(false);
          setStatus("");
          setFailed(false);
          setPreviewHeight(240);
        }}
        style={styles.opener}
      >
        <Text style={styles.openerText}>{copy.opener}</Text>
      </Pressable>
      <Modal
        visible={preview !== null}
        animationType={reduceMotion ? "none" : "slide"}
        onRequestClose={close}
        onShow={() => {
          if (Platform.OS === "web") text.current?.focus();
          else AccessibilityInfo.announceForAccessibility(copy.announce);
        }}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.content}
          >
            <Text accessibilityRole="header" style={ui.heading}>
              {copy.heading}
            </Text>
            <Text style={ui.body}>{copy.intro}</Text>
            <Text style={ui.muted}>
              When you share, this text may leave Noodlepip through the app or
              service you choose. You can also copy it or select it yourself.
            </Text>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Preview length"
              style={styles.modes}
            >
              {(["title-only", "full-card"] as const).map((option) => {
                const selected = mode === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityLabel={copy.modes[option]}
                    aria-checked={selected}
                    accessibilityState={{ checked: selected, disabled: busy }}
                    disabled={busy}
                    onPress={() => chooseMode(option)}
                    style={[styles.mode, selected && styles.modeSelected]}
                  >
                    <Text style={ui.body}>
                      {selected ? "●" : "○"} {copy.modes[option]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {!personal && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Omit known UTM tracking fields"
                aria-checked={omitTracking}
                accessibilityState={{ checked: omitTracking, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  setOmitTracking(!omitTracking);
                  setStatus("");
                  setFailed(false);
                }}
                style={styles.permission}
              >
                <Text style={ui.body}>
                  {omitTracking ? "On" : "Off"}: Omit known UTM tracking fields
                </Text>
                <Text style={ui.muted}>
                  Affects the shared source link. Other query fields stay.
                </Text>
              </Pressable>
            )}
            {attached && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Include source"
                aria-checked={includeSource}
                accessibilityState={{ checked: includeSource, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  setIncludeSource(!includeSource);
                  setStatus("");
                  setFailed(false);
                }}
                style={styles.permission}
              >
                <Text style={ui.body}>
                  {includeSource ? "On" : "Off"}: Include source
                </Text>
                <Text style={ui.muted}>
                  Adds the source label and address to this preview only.
                </Text>
              </Pressable>
            )}
            <TextInput
              ref={text}
              accessibilityLabel="Share preview text"
              multiline
              readOnly
              value={payload?.message ?? ""}
              style={[ui.input, styles.preview, { height: previewHeight }]}
              onContentSizeChange={resizePreview}
              scrollEnabled={false}
            />
            {personal && (
              <Pressable
                accessibilityRole="checkbox"
                aria-checked={permitted}
                accessibilityState={{ checked: permitted, disabled: busy }}
                accessibilityLabel="Allow sharing this personal idea"
                disabled={busy}
                onPress={() => setPermitted(!permitted)}
                style={styles.permission}
              >
                <Text style={ui.body}>
                  {permitted ? "✓" : "○"} Allow sharing this personal idea
                </Text>
              </Pressable>
            )}
            <Text style={ui.muted}>
              No link to your local library or private reader is included.
            </Text>
            <Button
              label={copy.send}
              disabled={busy || (personal && !permitted)}
              onPress={() => {
                void send();
              }}
            />
            <Button
              label="Copy preview text"
              disabled={busy || (personal && !permitted)}
              onPress={() => {
                void copyPreview();
              }}
            />
            <View accessibilityLiveRegion="polite">
              {!!status && (
                <Text
                  accessibilityRole={failed ? "alert" : undefined}
                  style={failed ? styles.error : ui.muted}
                >
                  {status}
                </Text>
              )}
            </View>
            <Button
              label="Close share preview"
              disabled={busy}
              onPress={close}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
  opener: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
  },
  openerText: { fontSize: 15, fontWeight: "600", color: colors.ink },
  modes: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  mode: {
    minHeight: 48,
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
    borderColor: colors.line,
    backgroundColor: colors.soft,
  },
  modeSelected: { borderColor: colors.ink, backgroundColor: colors.card },
  permission: {
    minHeight: 48,
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
    borderColor: colors.line,
    backgroundColor: colors.soft,
  },
  preview: { minHeight: 240, textAlignVertical: "top", lineHeight: 25 },
  error: { color: colors.danger, fontSize: 15, lineHeight: 23 },
});
