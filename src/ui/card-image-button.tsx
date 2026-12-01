import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Idea } from "../domain/catalog";
import {
  cardImageDocument,
  cardImageFontFamily,
  cardImageOverflowMessage,
  type CardImageDocument,
} from "../domain/card-image";
import { isPersonalIdea } from "../domain/personal-ideas";
import type { SharePreviewMode } from "../domain/idea-sharing";
import {
  prepareCardImage,
  saveCardImage,
  type CardImagePreview,
} from "../platform/card-image";
import { Button } from "./components";
import { useReaderTheme } from "./reader-surface";
import { selectionState } from "./selection-state";
import { useReducedMotion } from "./use-reduced-motion";

function snapshotIdea(idea: Idea): Idea {
  const fields = {
    id: idea.id,
    title: idea.title,
    body: idea.body,
    topic: idea.topic,
    prompt: idea.prompt,
  };
  return Object.freeze(
    isPersonalIdea(idea)
      ? {
          ...fields,
          originId: idea.originId,
          createdAt: idea.createdAt,
          updatedAt: idea.updatedAt,
          sourceAttachment: idea.sourceAttachment
            ? Object.freeze({ ...idea.sourceAttachment })
            : null,
        }
      : fields,
  );
}

/** Dedicated selected-text export. It reads no library, reflections or reader DOM. */
export function CardImageButton({
  idea,
  beforeAction,
}: {
  idea: Idea;
  beforeAction?: () => Promise<boolean>;
}) {
  const { colors, ui } = useReaderTheme();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const previewWidth = Math.min(300, Math.max(160, width - 64));
  const [subject, setSubject] = useState<Idea | null>(null);
  const [mode, setMode] = useState<SharePreviewMode>("full-card");
  const [includeSource, setIncludeSource] = useState(false);
  const [permitted, setPermitted] = useState(false);
  const [prepared, setPrepared] = useState<CardImagePreview | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [nativeMeasurement, setNativeMeasurement] = useState<{
    text: string;
    fits: boolean;
  } | null>(null);
  const opener = useRef<ComponentRef<typeof Pressable>>(null);
  const imageView = useRef<ComponentRef<typeof View>>(null);
  const writing = useRef(false);
  const mounted = useRef(true);
  const preparation = useRef<{
    running: boolean;
    latest: (() => void) | null;
  }>({ running: false, latest: null });
  const document = useMemo(
    () =>
      subject ? cardImageDocument(subject, { mode, includeSource }) : null,
    [subject, mode, includeSource],
  );
  const currentText = useRef(document?.text);
  const preparing = !!document && !prepared && !error;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    currentText.current = document?.text;
    const work = preparation.current;
    if (!document) {
      work.latest = null;
      return;
    }
    function start() {
      if (!active || !document) return;
      work.running = true;
      void prepareCardImage(document)
        .then((preview) => {
          if (active) setPrepared(preview);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          const message = cause instanceof Error ? cause.message : "";
          setError(
            message === cardImageOverflowMessage ||
              message.startsWith(
                "Some characters are not available in the bundled card-image font.",
              )
              ? message
              : "Could not prepare the card image. Try again, or use the text equivalent.",
          );
        })
        .finally(() => {
          work.running = false;
          const latest = work.latest;
          work.latest = null;
          latest?.();
        });
    }
    // Keep only the latest requested preview while one attempt owns admission.
    // Superseded work settles without publishing; controls and Close stay usable.
    if (work.running) work.latest = start;
    else start();
    return () => {
      active = false;
      if (work.latest === start) work.latest = null;
    };
  }, [document, retry]);

  function resetPreview() {
    setPrepared(null);
    setError("");
    setStatus("");
    setNativeMeasurement(null);
  }

  async function allowed() {
    try {
      if (!beforeAction || (await beforeAction())) {
        if (mounted.current) setActionError("");
        return true;
      }
    } catch {
      /* A rejected freshness check must fail closed too. */
    }
    if (mounted.current)
      setActionError(
        "This writing or collection changed. Reopen its current version before exporting.",
      );
    return false;
  }
  async function open() {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      if (!(await allowed()) || !mounted.current) return;
      resetPreview();
      setSubject(snapshotIdea(idea));
      setMode("full-card");
      setIncludeSource(false);
      setPermitted(false);
      setStatus("");
    } finally {
      writing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function close() {
    if (writing.current) return;
    setSubject(null);
    setPermitted(false);
    setIncludeSource(false);
    setPrepared(null);
    setActionError("");
  }
  const nativeOverflow =
    !!document &&
    nativeMeasurement?.text === document.text &&
    !nativeMeasurement.fits;
  const ready =
    !!prepared &&
    (Platform.OS === "web" ||
      (nativeMeasurement?.text === prepared.document.text &&
        nativeMeasurement.fits));
  async function save() {
    if (
      !prepared ||
      !ready ||
      writing.current ||
      (prepared.document.personal && !permitted)
    )
      return;
    writing.current = true;
    setBusy(true);
    let attempted = false;
    try {
      if (!(await allowed()) || !mounted.current) return;
      attempted = true;
      setError("");
      setStatus("");
      const result = await saveCardImage(prepared, permitted, imageView);
      if (mounted.current) setStatus(result);
    } catch {
      if (mounted.current)
        setError(
          "Could not export the card image. Try again, or keep the text equivalent. No external save is confirmed.",
        );
    } finally {
      writing.current = false;
      if (mounted.current) {
        setBusy(false);
        if (attempted) setPermitted(false);
      }
    }
  }
  return (
    <>
      <Pressable
        ref={opener}
        accessibilityRole="button"
        accessibilityLabel="Export card image"
        disabled={busy}
        accessibilityState={{ disabled: busy }}
        onPress={() => void open()}
        style={ui.button}
      >
        <Text style={ui.buttonText}>Export card image</Text>
      </Pressable>
      {!!actionError && !subject && (
        <Text accessibilityRole="alert" style={ui.body}>
          {actionError}
        </Text>
      )}
      <Modal
        visible={subject !== null}
        animationType={reduced ? "none" : "slide"}
        onRequestClose={close}
        onDismiss={() => {
          // RNW fires this after its exit animation unmounts ModalFocusTrap;
          // focusing during close() would be pulled back into that trap.
          if (Platform.OS === "web" && mounted.current) opener.current?.focus();
        }}
      >
        <SafeAreaView style={ui.page}>
          <ScrollView contentContainerStyle={ui.content}>
            <Text accessibilityRole="header" style={ui.heading}>
              Card image preview
            </Text>
            <Text style={ui.body}>
              Only the selected text and attribution below enter this original
              1080 by 1350 image. Reflections, schedules, collections and
              private identifiers are excluded.
            </Text>
            <View style={ui.row}>
              {(["full-card", "title-only"] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`Image text: ${value === "full-card" ? "Full card" : "Title only"}`}
                  {...selectionState(mode === value, busy)}
                  disabled={busy}
                  onPress={() => {
                    if (mode === value) return;
                    resetPreview();
                    setMode(value);
                    setPermitted(false);
                  }}
                  style={[ui.chip, mode === value && ui.chipActive]}
                >
                  <Text
                    style={[
                      ui.chipText,
                      mode === value && { color: colors.paper },
                    ]}
                  >
                    {value === "full-card" ? "Full card" : "Title only"}
                  </Text>
                </Pressable>
              ))}
            </View>
            {subject && isPersonalIdea(subject) && subject.sourceAttachment && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Include source in image"
                aria-checked={includeSource}
                accessibilityState={{ checked: includeSource, disabled: busy }}
                disabled={busy}
                onPress={() => {
                  resetPreview();
                  setIncludeSource(!includeSource);
                  setPermitted(false);
                }}
                style={ui.chip}
              >
                <Text style={ui.body}>
                  {includeSource ? "On" : "Off"}: Include source in image
                </Text>
              </Pressable>
            )}
            <TextInput
              accessibilityLabel="Card image text equivalent"
              readOnly
              multiline
              value={document?.text ?? ""}
              style={[ui.input, { minHeight: 240 }]}
            />
            {preparing && (
              <Text accessibilityLiveRegion="polite" style={ui.muted}>
                Preparing card image…
              </Text>
            )}
            {prepared?.uri && (
              <Image
                accessible={false}
                aria-hidden
                source={{ uri: prepared.uri }}
                style={{ width: previewWidth, height: previewWidth * 1.25 }}
                resizeMode="contain"
              />
            )}
            {prepared && Platform.OS !== "web" && (
              <View
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={{
                  width: previewWidth,
                  height: previewWidth * 1.25,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: 1080,
                    height: 1350,
                    transform: [{ scale: previewWidth / 1080 }],
                    transformOrigin: "top left",
                  }}
                >
                  <NativeImageContent
                    key={prepared.document.text}
                    document={prepared.document}
                    imageRef={imageView}
                    onMeasured={(fits) => {
                      if (currentText.current === prepared.document.text)
                        setNativeMeasurement({
                          text: prepared.document.text,
                          fits,
                        });
                    }}
                  />
                </View>
              </View>
            )}
            {document?.personal && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Allow exporting this personal idea as an image"
                aria-checked={permitted}
                accessibilityState={{ checked: permitted, disabled: busy }}
                disabled={busy}
                onPress={() => setPermitted(!permitted)}
                style={ui.chip}
              >
                <Text style={ui.body}>
                  {permitted ? "On" : "Off"}: Allow exporting this personal idea
                  as an image
                </Text>
                <Text style={ui.muted}>
                  Applies to the next image export only. Text-sharing permission
                  is separate.
                </Text>
              </Pressable>
            )}
            {!!(error || nativeOverflow || actionError) && (
              <Text accessibilityRole="alert" style={ui.body}>
                {actionError || error || cardImageOverflowMessage}
              </Text>
            )}
            {!!error && !prepared && (
              <Button
                label="Retry card image preview"
                disabled={busy || preparing}
                onPress={() => {
                  resetPreview();
                  setRetry((value) => value + 1);
                }}
              />
            )}
            <Button
              label={
                Platform.OS === "web"
                  ? "Download card image"
                  : "Share card image"
              }
              disabled={
                busy ||
                !ready ||
                nativeOverflow ||
                (!!document?.personal && !permitted)
              }
              onPress={() => void save()}
            />
            {!!status && (
              <Text accessibilityLiveRegion="polite" style={ui.body}>
                {status}
              </Text>
            )}
            <Button
              label="Close card image preview"
              disabled={busy}
              onPress={close}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

/** Dedicated allowlisted native view; actual natural text height gates capture. */
function NativeImageContent({
  document,
  imageRef,
  onMeasured,
}: {
  document: CardImageDocument;
  imageRef: RefObject<ComponentRef<typeof View> | null>;
  onMeasured: (fits: boolean) => void;
}) {
  const text = {
    color: "#173F35",
    fontFamily: cardImageFontFamily,
    includeFontPadding: false,
  };
  return (
    <View
      ref={imageRef}
      collapsable={false}
      style={{ width: 1080, height: 1350, backgroundColor: "#F7F5ED" }}
    >
      <View
        style={{
          position: "absolute",
          left: 950,
          top: 90,
          width: 44,
          height: 30,
          borderRadius: 22,
          backgroundColor: "#E7AB65",
          transform: [{ rotate: "-28deg" }],
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 80,
          top: 137,
          width: 76,
          height: 4,
          backgroundColor: "#E7AB65",
        }}
      />
      <View
        onLayout={(event) =>
          onMeasured(event.nativeEvent.layout.height <= 1350)
        }
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          padding: 80,
        }}
      >
        <Text
          allowFontScaling={false}
          style={[text, { fontSize: 32, lineHeight: 44, marginBottom: 34 }]}
        >
          NOODLEPIP
        </Text>
        <Text
          allowFontScaling={false}
          style={[text, { fontSize: 56, lineHeight: 66, marginBottom: 34 }]}
        >
          {document.title}
        </Text>
        {!!document.body && (
          <Text
            allowFontScaling={false}
            style={[text, { fontSize: 38, lineHeight: 52, marginBottom: 36 }]}
          >
            {document.body}
          </Text>
        )}
        <Text
          allowFontScaling={false}
          style={[text, { fontSize: 28, lineHeight: 38 }]}
        >
          {document.attribution}
        </Text>
      </View>
    </View>
  );
}
