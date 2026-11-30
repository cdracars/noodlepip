import { Link, type ExternalPathString } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PackFile } from "../domain/pack-file";
import { recordPackRetirementsToStore } from "../domain/pack-retirement";
import { formatCount } from "../domain/i18n-plural";
import PackImport from "../platform/pack-import";
import { usePacks } from "../ui/pack-context";
import { useLibrary } from "../ui/library-context";
import { Button, LibraryStatus } from "../ui/components";
import { colors, ui } from "../ui/theme";

function webAddress(value: string): value is ExternalPathString {
  return value.startsWith("https://");
}

export default function Packs() {
  const { phase, installed, message, host } = usePacks();
  const { library, store } = useLibrary();
  const [preview, setPreview] = useState<PackFile | null>(null);
  const [busy, setBusy] = useState(false);
  const changing = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [pendingRetirements, setPendingRetirements] = useState<
    readonly PackFile[]
  >([]);
  async function recordRetirements(file: PackFile) {
    await recordPackRetirementsToStore(
      store,
      file,
      (id) => {
        const snapshot = host.getSnapshot();
        return snapshot.phase === "ready"
          ? snapshot.installed?.packs.find((row) => row.manifest.packId === id)
          : undefined;
      },
      host.prepare,
    );
    setPendingRetirements((rows) =>
      rows.filter((row) => row.manifest.packId !== file.manifest.packId),
    );
  }
  async function action<T>(
    operation: () => Promise<T>,
    success: (value: T) => string,
  ) {
    if (changing.current) return;
    changing.current = true;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await operation();
      setFeedback(success(result));
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "This pack action could not be confirmed. Your preview and private references were kept.",
      );
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }
  const affected = (id: string) => {
    const prefix = `pack:${id}:card:`;
    const saved = new Set(
      library.collections
        .flatMap((row) => row.ideaIds)
        .filter((key) => key.startsWith(prefix)),
    );
    return {
      saved: saved.size,
      notes: library.reviews.filter(
        (row) => row.ideaId.startsWith(prefix) && row.reflection.trim(),
      ).length,
      reviews: library.reviews.filter((row) => row.ideaId.startsWith(prefix))
        .length,
    };
  };
  const active = installed?.packs.find(
    (file) => file.manifest.packId === preview?.manifest.packId,
  );
  const ready = phase === "ready" && !busy;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={ui.content}>
        <Link href="/settings" style={ui.body}>
          Back to Settings
        </Link>
        <Text accessibilityRole="header" style={ui.title}>
          Content packs
        </Text>
        <Text style={ui.body}>
          Choose a local text-only pack, read its preview, then install
          deliberately. This does not publish your library or contact a content
          host.
        </Text>
        <Text style={ui.muted}>
          A license label is the file author&apos;s declaration. Integrity
          checks do not authenticate its publisher or establish reuse rights.
          Only MIT and CC0-1.0 declarations are accepted.
        </Text>
        <LibraryStatus />
        {phase === "opening" && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            Opening verified pack storage…
          </Text>
        )}
        {message && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {message}
          </Text>
        )}
        {phase === "blocked" && (
          <Button
            label="Reopen pack storage"
            onPress={() => {
              void host.refresh();
            }}
          />
        )}
        <View style={ui.card}>
          <Text accessibilityRole="header" style={ui.heading}>
            Choose an install, update or reinstall file
          </Text>
          <Text style={ui.muted}>
            Up to 20 MiB per local file and 8 MiB of text payload. Media files
            are not supported by this installer.
          </Text>
          <PackImport
            disabled={!ready}
            onError={setError}
            onData={(raw) =>
              action(
                async () => {
                  const file = await host.inspect(raw);
                  setPreview(file);
                  setRemoving(null);
                  return file;
                },
                () => "Preview ready. Nothing has been installed.",
              )
            }
          />
        </View>
        {preview && (
          <View style={ui.card}>
            <Text accessibilityRole="header" style={ui.heading}>
              Pack preview
            </Text>
            <Text style={ui.body}>{preview.manifest.title}</Text>
            <Text style={ui.muted}>
              {preview.manifest.packId} · {preview.manifest.version} ·{" "}
              {preview.language} · {preview.manifest.license}
            </Text>
            <Text style={ui.body}>{preview.manifest.description}</Text>
            <Text style={ui.muted}>
              {preview.manifest.cardCount} cards · {preview.manifest.sizeBytes}{" "}
              payload bytes
            </Text>
            <Text selectable style={ui.body}>
              {preview.attribution.label}
            </Text>
            {webAddress(preview.attribution.url) && (
              <Link href={preview.attribution.url} style={ui.body}>
                Publisher attribution · needs internet
              </Link>
            )}
            {preview.payload.cards.map((card) => (
              <View key={card.id} style={{ gap: 8 }}>
                <Text style={ui.heading}>{card.title}</Text>
                <Text selectable style={ui.body}>
                  {card.body}
                </Text>
                <Text style={ui.muted}>{card.prompt}</Text>
              </View>
            ))}
            {preview.tombstones.length > 0 && (
              <Text style={ui.muted}>
                {preview.tombstones.length} explicit retired item records. Saved
                identities and notes will not move to replacements.
              </Text>
            )}
            <Button
              label={
                active ? "Update or verify this pack" : "Install this pack"
              }
              disabled={!ready}
              onPress={() => {
                void action(
                  async () => {
                    const result = await host.install(preview);
                    if (preview.tombstones.some((row) => row.kind === "card")) {
                      try {
                        await recordRetirements(preview);
                      } catch (problem) {
                        setPendingRetirements((rows) => [
                          ...rows.filter(
                            (row) =>
                              row.manifest.packId !== preview.manifest.packId,
                          ),
                          preview,
                        ]);
                        throw new Error(
                          `Pack install confirmed. Private retirement metadata recording failed. ${problem instanceof Error ? problem.message : "The private write could not be confirmed."} Retry recording below; the two stores are separate.`,
                        );
                      }
                    }
                    return result;
                  },
                  (result) =>
                    result === "unchanged"
                      ? "This exact installed pack was verified. Nothing changed."
                      : result === "updated"
                        ? "Updated pack verified. Your saved identities and notes were kept."
                        : "Installed pack verified. Reading alone does not mark an idea learned.",
                );
              }}
            />
            <Button
              label="Cancel pack preview"
              disabled={busy}
              onPress={() => {
                setPreview(null);
                setFeedback(
                  "Pack preview closed. This does not undo a confirmed installation.",
                );
                setError(null);
              }}
            />
          </View>
        )}
        {pendingRetirements.map((file) => (
          <View key={file.manifest.packId} style={ui.card}>
            <Text style={ui.body}>
              Installation was confirmed for {file.manifest.title}{" "}
              {file.manifest.version}. Its private retirement metadata still
              needs recording. A failed write may already have persisted bytes;
              retry reloads the private library first.
            </Text>
            <Button
              label={`Retry retirement metadata: ${file.manifest.title}`}
              disabled={!ready}
              onPress={() => {
                void action(
                  async () => {
                    await store.reload();
                    if (store.getSnapshot().phase !== "ready")
                      throw new Error(
                        "Private library could not be reopened. The retirement candidate is still here; retry after recovery.",
                      );
                    await recordRetirements(file);
                  },
                  () =>
                    "Private retirement metadata recorded. Saved identities and notes were kept.",
                );
              }}
            />
          </View>
        ))}
        {installed?.packs.map((file) => {
          const count = affected(file.manifest.packId);
          return (
            <View
              key={file.manifest.packId}
              testID={`installed-pack-${file.manifest.packId}`}
              style={ui.card}
            >
              <Text accessibilityRole="header" style={ui.heading}>
                {file.manifest.title}
              </Text>
              <Text style={ui.muted}>
                {file.manifest.version} · {file.manifest.cardCount} cards ·{" "}
                {file.manifest.sizeBytes} payload bytes · {file.language}
              </Text>
              <Text style={ui.body}>{file.attribution.label}</Text>
              <Text style={ui.muted}>{file.manifest.license} declaration</Text>
              <Button
                label={`Remove pack: ${file.manifest.title}`}
                disabled={!ready}
                onPress={() => {
                  setRemoving(file.manifest.packId);
                  setFeedback(null);
                }}
              />
              {removing === file.manifest.packId && (
                <View style={{ gap: 10 }}>
                  <Text style={ui.body}>
                    {formatCount(count.saved, {
                      one: "{count} saved reference",
                      other: "{count} saved references",
                    })}
                    ,{" "}
                    {formatCount(count.notes, {
                      one: "{count} reflection",
                      other: "{count} reflections",
                    })}{" "}
                    and{" "}
                    {formatCount(count.reviews, {
                      one: "{count} schedule",
                      other: "{count} schedules",
                    })}{" "}
                    will be kept. The pack&apos;s current and archived text will
                    be removed from this device. Unavailable cards cannot be
                    practiced until reinstalled.
                  </Text>
                  <Button
                    label={`Confirm remove pack: ${file.manifest.title}`}
                    disabled={!ready}
                    onPress={() => {
                      void action(
                        () => host.remove(file.manifest.packId),
                        (result) => {
                          setRemoving(null);
                          return result.retainedBytes
                            ? "Pack removed from use. Some text bytes remain; retry cleanup below."
                            : "Pack removed from this device. Private references and dates were kept.";
                        },
                      );
                    }}
                  />
                  <Button
                    label="Keep this pack"
                    disabled={busy}
                    onPress={() => setRemoving(null)}
                  />
                </View>
              )}
            </View>
          );
        })}
        {installed?.packs.length === 0 && (
          <Text style={ui.muted}>
            No local packs installed. Bundled Noodlepip content remains
            available.
          </Text>
        )}
        {installed?.cleanup.map((id) => (
          <View key={id} style={ui.card}>
            <Text style={ui.body}>Retained bytes need cleanup: {id}</Text>
            <Button
              label={`Retry cleanup: ${id}`}
              disabled={!ready}
              onPress={() => {
                void action(
                  () => host.retryCleanup(id),
                  (result) =>
                    result.retainedBytes
                      ? "Some bytes remain. You can retry cleanup."
                      : "Cleanup confirmed for this pack.",
                );
              }}
            />
          </View>
        ))}
        {feedback && (
          <Text accessibilityLiveRegion="polite" style={ui.muted}>
            {feedback}
          </Text>
        )}
        {error && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {error}
          </Text>
        )}
        <Link href="/explore" style={ui.body}>
          Explore
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}
