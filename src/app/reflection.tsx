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
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";

export default function Reflection() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  // Once opened, the editor stays mounted through failed reads or reloads.
  const [opened, setOpened] = useState(false);
  const [revision, setRevision] = useState(0);
  if (!opened && phase === "ready") setOpened(true);
  if (!opened)
    return (
      <SafeAreaView style={ui.page}>
        <View style={ui.content}>
          <LibraryStatus />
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
  const [pin] = useState<ReflectionPin | null>(() => {
    try {
      return pinReflectionEdit(library, ideaId);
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

function Editor({
  pin: initialPin,
  onReopen,
}: {
  pin: ReflectionPin;
  onReopen: () => void;
}) {
  const { phase, store } = useLibrary();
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

  async function save() {
    if (busy || overLimit || phase !== "ready") return;
    const text = draft;
    setBusy(true);
    setError(null);
    setNotice(null);
    setCopyNotice(null);
    try {
      const result = await saveReflectionEditToStore(store, base, text);
      setBase({ ...base, reflection: text.trim() });
      setDraft(text.trim());
      setNotice(
        result === "saved"
          ? "Reflection saved. Your schedule and learning history are unchanged."
          : "This reflection is already saved.",
      );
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

  // Re-read the stored bytes first. Remount only after the store is ready, so
  // the new pin shows the latest saved reflection rather than memory.
  async function reopenLatest() {
    if (working) return;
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
    onReopen();
  }

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>{base.idea.topic} / Your reflection</Text>
        <Text accessibilityRole="header" style={ui.title}>
          Edit your reflection
        </Text>
        <Text accessibilityRole="header" style={ui.heading}>
          {base.idea.title}
        </Text>
        <Text style={ui.body}>{base.idea.body}</Text>
        <Text style={ui.muted}>
          Only the reflection changes here. Your schedule, attempts and learning
          history stay as they are. Saving an empty reflection clears it.
        </Text>
        <LibraryStatus />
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
          disabled={working || phase !== "ready" || !!overLimit}
          onPress={() => {
            void save();
          }}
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
          disabled={working}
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
