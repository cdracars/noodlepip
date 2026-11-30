import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { copyText } from "../platform/copy-text";
import {
  maxReflectionCharacters,
  pinReflectionEdit,
  reflectionDraftError,
  saveReflectionEditToStore,
  type ReflectionPin,
} from "../domain/reflection-edit";
import { findIdea } from "../domain/personal-ideas";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { usePacks } from "../ui/pack-context";
import { colors, ui } from "../ui/theme";

export default function Reflection() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  const packs = usePacks();
  // Once opened, the editor stays mounted through failed reads or reloads.
  const [opened, setOpened] = useState(false);
  const [revision, setRevision] = useState(0);
  if (!opened && phase === "ready" && packs.phase === "ready" && packs.catalog)
    setOpened(true);
  if (!opened)
    return (
      <SafeAreaView style={ui.page}>
        <View style={ui.content}>
          <LibraryStatus />
          {packs.phase !== "ready" && (
            <Text style={ui.muted}>
              {packs.message ?? "Opening source context…"}
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  const ideaId = (Array.isArray(id) ? id[0] : id) ?? "";
  return (
    <Session
      key={`${ideaId}-${revision}`}
      ideaId={ideaId}
      onReopen={() => setRevision((value) => value + 1)}
    />
  );
}

/** Pins what is displayed now. Reopening remounts and pins the latest saved state. */
function Session({
  ideaId,
  onReopen,
}: {
  ideaId: string;
  onReopen: () => void;
}) {
  const router = useRouter();
  const { library } = useLibrary();
  const { catalog } = usePacks();
  const [pin] = useState<ReflectionPin | null>(() => {
    try {
      return pinReflectionEdit(library, ideaId, catalog ?? undefined);
    } catch {
      return null;
    }
  });
  if (!pin)
    return (
      <SafeAreaView style={ui.page}>
        <View style={ui.content}>
          <Text accessibilityRole="header" style={ui.heading}>
            There is no saved reflection for this idea.
          </Text>
          <Button
            label="Back to Review"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/review");
            }}
          />
        </View>
      </SafeAreaView>
    );
  return <Editor pin={pin} onReopen={onReopen} />;
}

function confirmDiscard(message: string, proceed: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(message)) proceed();
  } else {
    Alert.alert("Discard unsaved changes?", message, [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: proceed },
    ]);
  }
}

function confirmReflectionDiscard(proceed: () => void) {
  const message =
    "Discard your saved reflection and any unsaved draft? Only the reflection and its recorded source association are removed. Your schedule and learning history stay as they are.";
  if (Platform.OS === "web") {
    if (window.confirm(message)) proceed();
  } else {
    Alert.alert("Discard saved reflection?", message, [
      { text: "Keep reflection", style: "cancel" },
      { text: "Discard reflection", style: "destructive", onPress: proceed },
    ]);
  }
}

function Editor({
  pin: initialPin,
  onReopen,
}: {
  pin: ReflectionPin;
  onReopen: () => void;
}) {
  const { phase, store, library } = useLibrary();
  const {
    catalog,
    host: packHost,
    phase: packPhase,
    message: packMessage,
  } = usePacks();
  const router = useRouter();
  // The baseline moves only after a save the store confirms.
  const [base, setBase] = useState(initialPin);
  const [draft, setDraft] = useState(initialPin.reflection);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [reopening, setReopening] = useState(false);
  const overLimit = reflectionDraftError(draft);
  const dirty = draft.trim() !== base.reflection;
  const working = busy || reopening;
  const ready = phase === "ready" && packPhase === "ready" && catalog !== null;
  const original =
    base.reflectionRevision !== null && packPhase === "ready"
      ? catalog?.resolveCard(base.ideaId, base.reflectionRevision)
      : undefined;
  const current =
    packPhase === "ready" && catalog
      ? findIdea(library, base.ideaId, catalog)
      : undefined;

  const disablePrevention = usePreventRemove(
    (dirty || working) && !leaving,
    ({ repeat }) => {
      if (working) return;
      confirmDiscard(
        "Your unsaved reflection changes will be lost. Your saved reflection will stay as it was.",
        () => {
          setLeaving(true);
          repeat();
        },
      );
    },
  );

  function leave() {
    setLeaving(true);
    disablePrevention();
    if (router.canGoBack()) router.back();
    else router.replace("/review");
  }

  async function save(action: "save" | "keep" | "discard" = "save") {
    if (
      working ||
      !ready ||
      (action === "save" && overLimit) ||
      (action === "keep" && dirty)
    )
      return;
    const text =
      action === "discard" ? "" : action === "keep" ? base.reflection : draft;
    setBusy(true);
    setError(null);
    setNotice(null);
    setCopyNotice(null);
    try {
      const result = await saveReflectionEditToStore(
        store,
        base,
        text,
        () => {
          const snapshot = packHost.getSnapshot();
          return snapshot.phase === "ready"
            ? (snapshot.catalog ?? undefined)
            : undefined;
        },
        packHost.prepare,
      );
      if (action === "keep") setNotice("Reflection kept.");
      else if (action === "discard") {
        setBase({ ...base, reflection: "", reflectionRevision: null });
        setDraft("");
        setNotice(
          "Reflection discarded. Your schedule and learning history are unchanged.",
        );
      } else {
        setBase({
          ...base,
          reflection: text.trim(),
          reflectionRevision: text.trim() ? base.reflectionRevision : null,
        });
        setDraft(text.trim());
        setNotice(
          result === "saved"
            ? "Reflection saved. Your schedule and learning history are unchanged."
            : "This reflection is already saved.",
        );
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `${cause.message} Your draft is still here. If the saved reflection may have changed, copy your draft and reopen the latest reflection before saving again.`
          : "Could not save your reflection. Your draft is still here.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyDraft() {
    if (copying || !draft.length) return;
    // Copy this explicit tap's full draft, independent of the stored data.
    const snapshot = draft;
    setCopying(true);
    setCopyNotice(null);
    try {
      const result = await copyText(snapshot);
      setCopyNotice(
        result === "copied"
          ? "Reflection draft copied."
          : "Could not copy. Select your draft above to copy it manually. Your draft is still here.",
      );
    } catch {
      setCopyNotice(
        "Could not copy. Select your draft above to copy it manually. Your draft is still here.",
      );
    } finally {
      setCopying(false);
    }
  }

  async function copyReflection() {
    if (copying || working || !base.reflection.length) return;
    const text = base.reflection;
    setCopying(true);
    setCopyNotice(null);
    try {
      const result = await copyText(text);
      setCopyNotice(
        result === "copied"
          ? "Reflection copied."
          : "Could not copy the saved reflection. Nothing was discarded.",
      );
    } catch {
      setCopyNotice(
        "Could not copy the saved reflection. Nothing was discarded.",
      );
    } finally {
      setCopying(false);
    }
  }

  // Re-read the stored bytes first. Remount only after the store is ready, so
  // the new pin shows the latest saved reflection rather than memory.
  async function reopenLatest() {
    if (working || packHost.getSnapshot().phase !== "ready") return;
    setReopening(true);
    setError(null);
    setNotice(null);
    setCopyNotice(null);
    try {
      await store.reload();
    } catch {
      /* Read failures are published on the store; the check below reports them. */
    }
    const snapshot = store.getSnapshot();
    if (snapshot.phase !== "ready") {
      setReopening(false);
      setError(
        `${snapshot.message ?? "We could not reopen your library."} Your draft is still here. Try again to reload before reopening.`,
      );
      return;
    }
    const sources = packHost.getSnapshot();
    if (sources.phase !== "ready" || !sources.catalog) {
      setReopening(false);
      setError(
        "Source context changed while reopening. Your draft is still here. Wait for source context before reopening again.",
      );
      return;
    }
    onReopen();
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>
          {base.idea
            ? `${base.idea.topic} / Your reflection`
            : "Your saved reflection"}
        </Text>
        <Text accessibilityRole="header" style={ui.title}>
          Edit your reflection
        </Text>
        {!base.idea && (
          <>
            <Text accessibilityRole="header" style={ui.heading}>
              {base.title}
            </Text>
            <Text style={ui.muted}>
              UNVERIFIED saved labels: {base.externalReference?.packTitle} /{" "}
              {base.externalReference?.title}. These labels do not verify the
              original content.
            </Text>
          </>
        )}
        <View
          {...(Platform.OS === "web"
            ? {
                role: "region" as const,
                accessibilityLabel: "Source context for this reflection",
              }
            : {})}
          style={ui.card}
        >
          <Text accessibilityRole="header" style={ui.heading}>
            Source context for this reflection
          </Text>
          {base.reflectionRevision === null ? (
            <>
              <Text style={ui.body}>Revision not recorded.</Text>
              <Text style={ui.muted}>
                The original card text cannot be identified from this saved
                reflection.
              </Text>
            </>
          ) : original?.status === "available" ? (
            <>
              <Text style={ui.muted}>
                Recorded card revision {original.reference.revision}
              </Text>
              <Text accessibilityRole="header" style={ui.heading}>
                {original.idea.title}
              </Text>
              <Text selectable style={ui.body}>
                {original.idea.body}
              </Text>
              <Text selectable style={ui.muted}>
                {original.idea.prompt}
              </Text>
            </>
          ) : (
            <Text style={ui.muted}>
              {packPhase === "ready"
                ? "The recorded revision is not available on this device. Your reflection is still here."
                : "Source context is being checked. Your reflection is still here."}
            </Text>
          )}
        </View>
        <View
          {...(Platform.OS === "web"
            ? { role: "region" as const, accessibilityLabel: "Current card" }
            : {})}
          style={ui.card}
        >
          <Text accessibilityRole="header" style={ui.heading}>
            Current card
          </Text>
          {current ? (
            <>
              <Text accessibilityRole="header" style={ui.heading}>
                {current.title}
              </Text>
              <Text selectable style={ui.body}>
                {current.body}
              </Text>
              <Text selectable style={ui.muted}>
                {current.prompt}
              </Text>
            </>
          ) : (
            <Text style={ui.muted}>
              {packPhase === "ready"
                ? "This card is not available in the current catalog."
                : "Current card context is being checked."}
            </Text>
          )}
        </View>
        <Text style={ui.muted}>
          Only the reflection changes here. Your schedule, attempts and learning
          history stay as they are. Saving an empty reflection clears it.
        </Text>
        <LibraryStatus />
        {packPhase !== "ready" && (
          <Text style={ui.muted}>
            {packMessage ??
              "Wait for source context before saving. Your draft is still here."}
          </Text>
        )}
        <Text style={ui.heading}>Your reflection</Text>
        <TextInput
          accessibilityLabel="Your reflection"
          multiline
          value={draft}
          editable={!working}
          onChangeText={(text) => {
            setDraft(text);
            setNotice(null);
            setCopyNotice(null);
          }}
          textAlignVertical="top"
          style={[ui.input, { minHeight: 160, lineHeight: 25 }]}
          placeholderTextColor={colors.muted}
        />
        <Text style={ui.muted}>
          {`${draft.length.toLocaleString("en-US")} / ${maxReflectionCharacters.toLocaleString("en-US")} characters`}
        </Text>
        {overLimit && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {overLimit}
          </Text>
        )}
        {error && (
          <View style={ui.error}>
            <Text accessibilityRole="alert" style={ui.body}>
              {error}
            </Text>
          </View>
        )}
        {notice && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {notice}
          </Text>
        )}
        <Button
          label={busy ? "Saving…" : "Save reflection"}
          disabled={working || !ready || !!overLimit}
          onPress={() => {
            void save();
          }}
        />
        <Button
          label="Keep this reflection"
          disabled={
            working || !ready || dirty || !!overLimit || !base.reflection.trim()
          }
          onPress={() => void save("keep")}
        />
        {dirty && (
          <Text style={ui.muted}>
            Save your changes or discard draft changes before keeping the saved
            reflection. Copy reflection uses the saved note; Copy draft uses
            your unsaved text.
          </Text>
        )}
        <Button
          label="Copy reflection"
          disabled={copying || working || !base.reflection.length}
          onPress={() => void copyReflection()}
        />
        <Button
          label="Discard reflection"
          disabled={working || copying || !ready || !base.reflection.trim()}
          onPress={() => confirmReflectionDiscard(() => void save("discard"))}
        />
        <Button
          label="Copy draft"
          disabled={copying || !draft.length}
          onPress={() => void copyDraft()}
        />
        {copyNotice && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {copyNotice}
          </Text>
        )}
        <Button
          label="Discard draft changes"
          disabled={working || !dirty}
          onPress={() => {
            confirmDiscard(
              "Discard your unsaved reflection changes? Your saved reflection will stay as it was.",
              () => {
                setDraft(base.reflection);
                setError(null);
                setNotice(null);
                setCopyNotice(null);
              },
            );
          }}
        />
        <Button
          label={reopening ? "Reopening…" : "Reopen latest reflection"}
          disabled={working || packPhase !== "ready"}
          onPress={() => {
            if (dirty)
              confirmDiscard(
                "Reopen the latest saved reflection and discard your unsaved draft? Copy the draft first if you want to keep it.",
                () => {
                  void reopenLatest();
                },
              );
            else void reopenLatest();
          }}
        />
        <Button
          label="Back to Review"
          disabled={working}
          onPress={() => {
            if (dirty)
              confirmDiscard(
                "Your unsaved reflection changes will be lost. Your saved reflection will stay as it was.",
                leave,
              );
            else leave();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
