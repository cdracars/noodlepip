import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import type { DynamicCatalog } from "../domain/dynamic-catalog";
import {
  correctionDetailsError,
  correctionDetailsLimit,
  formatContentCorrectionReport,
  type ContentCorrectionSubject,
} from "../domain/content-feedback";
import { isPersonalIdea } from "../domain/personal-ideas";
import { shareableSourceUrl } from "../domain/personal-source";
import { copyText } from "../platform/copy-text";
import { shareText } from "../platform/share-text";
import { Button } from "./components";
import { usePacks } from "./pack-context";
import { useReaderTheme } from "./reader-surface";
import { useReducedMotion } from "./use-reduced-motion";

interface ReportPin {
  readonly idea: Idea;
  readonly subject: ContentCorrectionSubject;
  readonly editorialText: string;
}
function sameIdea(first: Idea, second: Idea): boolean {
  return (
    first.id === second.id &&
    first.title === second.title &&
    first.topic === second.topic &&
    first.body === second.body &&
    first.prompt === second.prompt
  );
}
function pinPublicCard(
  catalog: DynamicCatalog | null,
  displayed: Idea,
): ReportPin {
  if (!catalog || isPersonalIdea(displayed))
    throw new Error(
      "Open an available public card before reporting a content issue.",
    );
  const resolved = catalog.resolveCard(displayed.id);
  const context = catalog.cardContext(displayed.id);
  if (
    resolved.status !== "available" ||
    !context ||
    !sameIdea(resolved.idea, displayed) ||
    resolved.reference.digest !== context.reference.digest ||
    resolved.reference.revision !== context.reference.revision
  )
    throw new Error(
      "This public card changed or is unavailable. Reopen its current version before reporting.",
    );
  const citationUrl =
    catalog.storyForIdea(displayed.id)?.sourceUrl || context.attribution.url;
  if (!shareableSourceUrl(citationUrl))
    throw new Error(
      "This public card has no usable public citation for a correction report.",
    );
  return Object.freeze({
    idea: Object.freeze({
      id: displayed.id,
      title: displayed.title,
      body: displayed.body,
      topic: displayed.topic,
      prompt: displayed.prompt,
    }),
    subject: Object.freeze({
      cardId: displayed.id,
      title: displayed.title,
      citationUrl,
      reference: Object.freeze({
        identity: Object.freeze({ ...resolved.reference.identity }),
        revision: resolved.reference.revision,
        digest: resolved.reference.digest,
      }),
    }),
    editorialText: resolved.editorial.text,
  });
}
function samePin(
  pin: ReportPin,
  catalog: DynamicCatalog | null,
  displayed: Idea,
): boolean {
  try {
    const current = pinPublicCard(catalog, displayed);
    return (
      sameIdea(pin.idea, current.idea) &&
      pin.editorialText === current.editorialText &&
      JSON.stringify(pin.subject) === JSON.stringify(current.subject)
    );
  } catch {
    return false;
  }
}
const staleMessage =
  "This public content changed or could not be verified. Your correction and exact preview are still here. Reopen the current report and preview it again before copying or sharing.";

/** Local public-only reporting. It reads no Library, reflection, schedule or learning history. */
export function ContentFeedback({ idea }: { idea: Idea }) {
  const { phase, catalog, host } = usePacks();
  const { ui } = useReaderTheme();
  const reduced = useReducedMotion();
  const [pin, setPin] = useState<ReportPin | null>(null);
  const [draft, setDraft] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const opener = useRef<ComponentRef<typeof Pressable>>(null);
  const mounted = useRef(true);
  const writing = useRef(false);
  const staleRef = useRef(false);
  const currentIdea = useRef(idea);
  useLayoutEffect(() => {
    currentIdea.current = idea;
  }, [idea]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(
    () =>
      host.subscribe(() => {
        const snapshot = host.getSnapshot();
        if (
          pin &&
          snapshot.phase === "ready" &&
          !samePin(pin, snapshot.catalog, currentIdea.current)
        ) {
          staleRef.current = true;
          setStale(true);
          setError(staleMessage);
        }
      }),
    [host, pin],
  );
  const eligible =
    phase === "ready" &&
    !isPersonalIdea(idea) &&
    !!catalog?.cardContext(idea.id) &&
    catalog.resolveCard(idea.id).status === "available";
  const current =
    !!pin && phase === "ready" && samePin(pin, catalog, idea) && !stale;
  function open() {
    if (writing.current) return;
    try {
      const snapshot = host.getSnapshot();
      if (snapshot.phase !== "ready")
        throw new Error(
          "Public content is still being verified. Try opening the report again.",
        );
      setPin(pinPublicCard(snapshot.catalog, currentIdea.current));
      setDraft("");
      setPreview(null);
      setError("");
      setStatus("");
      setStale(false);
      staleRef.current = false;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The public report could not be opened.",
      );
    }
  }
  function close() {
    if (writing.current) return;
    setPin(null);
    setDraft("");
    setPreview(null);
    setError("");
    setStatus("");
    setStale(false);
    staleRef.current = false;
  }
  function showPreview() {
    if (!pin || busy) return;
    if (!current) {
      setError(staleMessage);
      return;
    }
    try {
      setPreview(formatContentCorrectionReport(pin.subject, draft));
      setError("");
      setStatus("Local preview only. Nothing has been copied or shared.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The report could not be previewed. Your draft is still here.",
      );
    }
  }
  async function reopen() {
    if (writing.current || !pin) return;
    writing.current = true;
    setBusy(true);
    setStatus("");
    try {
      await host.refresh();
      if (!mounted.current) return;
      const snapshot = host.getSnapshot();
      if (snapshot.phase !== "ready")
        throw new Error(
          "Public content could not be verified. Your correction and preview are still here; try reopening again.",
        );
      const reopened = pinPublicCard(snapshot.catalog, currentIdea.current);
      setPin(reopened);
      setPreview(null);
      setError("");
      setStale(false);
      staleRef.current = false;
      setStatus(
        "Current public context reopened. Your correction is still here. Preview the report again before copying or sharing.",
      );
    } catch (cause) {
      if (mounted.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The current public report could not be reopened. Your draft is still here.",
        );
    } finally {
      writing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function outbound(action: "copy" | "share") {
    if (writing.current || !pin || !preview || !current || staleRef.current)
      return;
    const selected = pin;
    const exact = preview;
    writing.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      // Re-read confirmed storage before any external endpoint is invoked.
      await host.refresh();
      if (!mounted.current) return;
      const snapshot = host.getSnapshot();
      if (
        snapshot.phase !== "ready" ||
        staleRef.current ||
        !samePin(selected, snapshot.catalog, currentIdea.current)
      ) {
        staleRef.current = true;
        setStale(true);
        setError(staleMessage);
        return;
      }
      if (action === "copy") {
        const result = await copyText(exact);
        if (!mounted.current) return;
        setStatus(
          result === "copied"
            ? "Copied the report preview text. Nothing was submitted to Noodlepip."
            : result === "unavailable"
              ? "Copying is unavailable. Select the report preview text and copy it yourself."
              : "Could not copy the report. Its exact preview is still here for retry.",
        );
      } else {
        const result = await shareText({
          title: "Content correction report",
          message: exact,
        });
        if (!mounted.current) return;
        setStatus(
          result === "dismissed"
            ? "Sharing cancelled. No delivery is confirmed."
            : result === "unavailable"
              ? "Sharing is unavailable. Select and copy the report preview instead."
              : result === "opened"
                ? "Share sheet opened. Noodlepip cannot confirm whether the report was sent."
                : "Share request completed. Noodlepip cannot confirm delivery.",
        );
      }
    } catch {
      if (mounted.current)
        setError(
          "Could not copy or share this report. Your draft and exact preview are still here; try again.",
        );
    } finally {
      writing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  if (!pin && !eligible && !error) return null;
  const draftError =
    draft.length > correctionDetailsLimit
      ? correctionDetailsError(draft)
      : null;
  return (
    <>
      {(eligible || pin) && (
        <Pressable
          ref={opener}
          accessibilityRole="button"
          disabled={busy || !eligible}
          accessibilityState={{ disabled: busy || !eligible }}
          onPress={open}
          style={ui.button}
        >
          <Text style={ui.buttonText}>Report a content issue</Text>
        </Pressable>
      )}
      {!!error && !pin && (
        <Text accessibilityRole="alert" style={ui.body}>
          {error}
        </Text>
      )}
      <Modal
        visible={pin !== null}
        animationType={reduced ? "none" : "slide"}
        onRequestClose={close}
        onDismiss={() => {
          if (Platform.OS === "web" && mounted.current) opener.current?.focus();
        }}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView
            contentContainerStyle={ui.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text accessibilityRole="header" style={ui.heading}>
              Content correction report
            </Text>
            <Text style={ui.body}>
              Describe a problem with this public card. Preview the exact report
              before choosing Copy or Share. Noodlepip does not submit it
              automatically.
            </Text>
            {pin && (
              <Text style={ui.muted}>Public card: {pin.subject.title}</Text>
            )}
            <TextInput
              accessibilityLabel="Correction details"
              multiline
              editable={!busy}
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                setPreview(null);
                setStatus("");
                setError("");
              }}
              style={[ui.input, { minHeight: 160, textAlignVertical: "top" }]}
            />
            <Text style={ui.muted}>
              {draft.length} of {correctionDetailsLimit} characters
            </Text>
            {!!draftError && (
              <Text accessibilityRole="alert" style={ui.body}>
                {draftError}
              </Text>
            )}
            <Button
              label="Preview correction report"
              disabled={busy || !current || !!draftError}
              onPress={showPreview}
            />
            {preview !== null && (
              <View
                role="region"
                accessibilityLabel="Correction report preview"
                style={ui.card}
              >
                <Text selectable style={ui.body}>
                  {preview}
                </Text>
              </View>
            )}
            {!!preview && (
              <View style={ui.row}>
                <Button
                  label="Copy report"
                  disabled={busy || !current}
                  onPress={() => void outbound("copy")}
                />
                <Button
                  label="Share report"
                  disabled={busy || !current}
                  onPress={() => void outbound("share")}
                />
              </View>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={ui.body}>
                {error}
              </Text>
            )}
            {!current && pin && (
              <View style={{ gap: 12 }}>
                <Text style={ui.body}>
                  Your correction and any existing preview stay here while
                  public content is unavailable or has changed.
                </Text>
                <Button
                  label="Reopen current report"
                  disabled={busy}
                  onPress={() => void reopen()}
                />
              </View>
            )}
            {!!status && (
              <Text
                accessibilityRole="status"
                accessibilityLiveRegion="polite"
                style={ui.body}
              >
                {status}
              </Text>
            )}
            <Button label="Cancel report" disabled={busy} onPress={close} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
