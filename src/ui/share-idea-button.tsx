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
import { buildIdeaShare, needsSharingPermission } from "../domain/idea-sharing";
import { shareText } from "../platform/share-text";
import { Button } from "./components";
import { colors, ui } from "./theme";

/** A preview and explicit consent precede every outbound sharing request. */
export function ShareIdeaButton({ idea }: { idea: Idea }) {
  const [preview, setPreview] = useState<Idea | null>(null);
  const [permitted, setPermitted] = useState(false);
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
  const personal = preview ? needsSharingPermission(preview) : false;
  // This builds only the visible local preview. The send path rechecks consent.
  const payload = preview
    ? buildIdeaShare(preview, { includePersonal: true })
    : null;

  useEffect(() => {
    if (status && Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(status);
  }, [status]);

  function close() {
    if (busy) return;
    setPreview(null);
    setPermitted(false);
    setStatus("");
    setFailed(false);
    if (Platform.OS === "web")
      requestAnimationFrame(() => opener.current?.focus());
  }

  async function send() {
    if (!preview || busy || (personal && !permitted)) return;
    setBusy(true);
    setStatus("");
    setFailed(false);
    try {
      const result = await shareText(
        buildIdeaShare(preview, { includePersonal: permitted }),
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

  return (
    <>
      <Pressable
        ref={opener}
        accessibilityRole="button"
        onPress={() => {
          setPreview({ ...idea });
          setPermitted(false);
          setStatus("");
          setFailed(false);
          setPreviewHeight(240);
        }}
        style={styles.opener}
      >
        <Text style={styles.openerText}>Share idea</Text>
      </Pressable>
      <Modal
        visible={preview !== null}
        animationType="slide"
        onRequestClose={close}
        onShow={() => {
          if (Platform.OS === "web") text.current?.focus();
          else
            AccessibilityInfo.announceForAccessibility(
              "Preview sharing. Review the text before sharing.",
            );
        }}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={ui.content}
          >
            <Text accessibilityRole="header" style={ui.heading}>
              Preview sharing
            </Text>
            <Text style={ui.body}>
              Only the text below is included. Your reflections, review history
              and collections stay private.
            </Text>
            <Text style={ui.muted}>
              When you share, this text may leave Noodlepip through the app or
              service you choose. You can also select and copy it yourself.
            </Text>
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
              label="Share this idea"
              disabled={busy || (personal && !permitted)}
              onPress={() => {
                void send();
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

const styles = StyleSheet.create({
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
