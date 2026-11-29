import {
  Link,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  makePersonalId,
  savePersonalIdea,
  type PersonalIdea,
  type PersonalIdeaInput,
} from "../domain/personal-ideas";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { selectionState } from "../ui/selection-state";
import { colors, ui } from "../ui/theme";
import { ideaTopics } from "../domain/catalog";
import { maxLibraryCharacters } from "../domain/library";

export default function Write() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { library, phase } = useLibrary();
  // Once opened, the editor stays mounted through failed reads or reloads.
  const [opened, setOpened] = useState(false);
  if (!opened && phase === "ready") setOpened(true);
  if (!opened && phase !== "ready")
    return (
      <SafeAreaView style={ui.page}>
        <View style={ui.content}>
          <LibraryStatus />
        </View>
      </SafeAreaView>
    );
  const selectedId = Array.isArray(id) ? id[0] : id;
  return (
    <Editor
      key={selectedId ?? "new"}
      requestedId={selectedId}
      initial={
        library.personalIdeas.find((idea) => idea.id === selectedId) ?? null
      }
    />
  );
}

function Editor({
  requestedId,
  initial,
}: {
  requestedId?: string;
  initial: PersonalIdea | null;
}) {
  const { library, phase, store } = useLibrary();
  const router = useRouter();
  const [baseline] = useState(initial);
  const [id] = useState(() => requestedId ?? makePersonalId());
  const [input, setInput] = useState<PersonalIdeaInput>(() => ({
    title: initial?.title ?? "",
    body: initial?.body ?? "",
    prompt: initial?.prompt ?? "",
    topic: initial?.topic ?? "Attention",
  }));
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const overLimit =
    input.title.length > 120 ||
    input.body.length > 6000 ||
    input.prompt.length > 500;
  const dirty =
    input.title !== (baseline?.title ?? "") ||
    input.body !== (baseline?.body ?? "") ||
    input.prompt !== (baseline?.prompt ?? "") ||
    input.topic !== (baseline?.topic ?? "Attention");

  function confirmDiscard(proceed: () => void) {
    if (Platform.OS === "web") {
      if (
        window.confirm(
          "Discard your unsaved changes? Your saved idea will stay as it was.",
        )
      )
        proceed();
    } else {
      Alert.alert(
        "Discard unsaved changes?",
        "Your saved idea will stay as it was.",
        [
          { text: "Keep writing", style: "cancel" },
          { text: "Discard", style: "destructive", onPress: proceed },
        ],
      );
    }
  }
  const disablePrevention = usePreventRemove(
    (dirty || busy) && !leaving,
    ({ repeat }) => {
      if (busy) return;
      confirmDiscard(() => {
        setLeaving(true);
        repeat();
      });
    },
  );
  function leave() {
    setLeaving(true);
    disablePrevention();
    router.replace(
      requestedId ? { pathname: "/personal", params: { id } } : "/personal",
    );
  }
  async function save() {
    if (overLimit) return;
    setBusy(true);
    setError(null);
    try {
      await store.update((library) =>
        savePersonalIdea(library, input, id, Date.now(), baseline),
      );
      setLeaving(true);
      disablePrevention();
      router.replace({ pathname: "/personal", params: { id } });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save your idea. Your draft is still here.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (requestedId && !baseline)
    return (
      <SafeAreaView style={ui.page}>
        <View style={ui.content}>
          <Text accessibilityRole="header" style={ui.heading}>
            That idea is not in this library.
          </Text>
          <Link href="/personal" style={ui.body}>
            See your ideas →
          </Link>
        </View>
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        <Text style={ui.eyebrow}>Your own words</Text>
        <Text accessibilityRole="header" style={ui.title}>
          {baseline ? "Polish your thought" : "Plant a little idea"}
        </Text>
        <Text style={ui.muted}>
          New ideas go into{" "}
          {library.collections.find((item) => item.id === "pocket")?.name ??
            "your pocket"}{" "}
          without being marked as read. Changes stay on this device and are not
          saved in the background. Up to 100 personal ideas, within the combined{" "}
          {maxLibraryCharacters.toLocaleString("en-US")}-character library
          storage limit. Your writing stays yours; it is not published or
          licensed by saving it here.
        </Text>
        {baseline && (
          <Text style={ui.muted}>
            Changing an idea makes it due for recall again. Your last reflection
            is kept.
          </Text>
        )}
        <Text style={ui.heading}>Title</Text>
        <TextInput
          accessibilityLabel="Idea title"
          value={input.title}
          editable={!busy}
          onChangeText={(title) => setInput((value) => ({ ...value, title }))}
          placeholder="One thought worth keeping"
          placeholderTextColor={colors.muted}
          style={ui.input}
        />
        <DraftCount name="Title" value={input.title} limit={120} />
        <Text style={ui.heading}>The idea</Text>
        <TextInput
          accessibilityLabel="Idea body"
          value={input.body}
          editable={!busy}
          multiline
          textAlignVertical="top"
          onChangeText={(body) => setInput((value) => ({ ...value, body }))}
          placeholder="Explain it in your own words. A concrete example helps."
          placeholderTextColor={colors.muted}
          style={[ui.input, { minHeight: 240, lineHeight: 25 }]}
        />
        <DraftCount name="Body" value={input.body} limit={6000} />
        <Text style={ui.heading}>Topic</Text>
        <View style={ui.row}>
          {ideaTopics.map((topic) => (
            <Pressable
              key={topic}
              accessibilityRole="button"
              {...selectionState(input.topic === topic, busy)}
              disabled={busy}
              onPress={() => setInput((value) => ({ ...value, topic }))}
              style={[ui.chip, input.topic === topic && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  input.topic === topic && { color: colors.paper },
                ]}
              >
                {topic}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={ui.heading}>A question for later</Text>
        <TextInput
          accessibilityLabel="Recall question (optional)"
          value={input.prompt}
          editable={!busy}
          multiline
          textAlignVertical="top"
          onChangeText={(prompt) => setInput((value) => ({ ...value, prompt }))}
          placeholder="How could you put this idea to use?"
          placeholderTextColor={colors.muted}
          style={[ui.input, { minHeight: 100, lineHeight: 25 }]}
        />
        <DraftCount name="Recall question" value={input.prompt} limit={500} />
        <Text style={ui.muted}>
          Optional. Leave it blank for a recall question to be added when you
          save. Word counts split at whitespace; some emoji use more than one
          UTF-16 unit.
        </Text>
        <LibraryStatus />
        {error && (
          <View style={ui.error}>
            <Text accessibilityRole="alert" style={ui.body}>
              {error}
            </Text>
            <Text style={ui.muted}>
              Your draft remains here. You can keep editing or copy it before
              leaving.
            </Text>
          </View>
        )}
        <Button
          label={busy ? "Saving…" : "Save idea"}
          disabled={
            busy ||
            phase !== "ready" ||
            overLimit ||
            !input.title.trim() ||
            !input.body.trim()
          }
          onPress={() => {
            void save();
          }}
        />
        <Button
          label="Cancel"
          disabled={busy}
          onPress={() => {
            if (dirty) confirmDiscard(leave);
            else leave();
          }}
        />
        <Text style={ui.muted}>
          Your writing is private to this device unless you choose to share a
          backup. It is not published or automatically licensed under MIT.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function DraftCount({
  name,
  value,
  limit,
}: {
  name: string;
  value: string;
  limit: number;
}) {
  const words = value.trim() ? value.trim().split(/\s+/u).length : 0;
  return (
    <View style={{ gap: 6 }}>
      <Text
        style={ui.muted}
      >{`${name}: ${value.length.toLocaleString("en-US")} / ${limit.toLocaleString("en-US")} UTF-16 units · ${words} ${words === 1 ? "word" : "words"}`}</Text>
      {value.length > limit && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {name} must be {limit.toLocaleString("en-US")} UTF-16 units or fewer.
          Your full text is still here to edit.
        </Text>
      )}
    </View>
  );
}
