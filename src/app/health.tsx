import { Asset } from "expo-asset";
import { Link, type Href } from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import appConfig from "../../app.json";
import { maxBackupBytes } from "../domain/backup";
import { maxLibraryCharacters } from "../domain/library";
import {
  contentInventory,
  diagnosticReport,
  librarySize,
  type CheckedFiles,
  type OfflineActionResult,
  type OfflineReport,
} from "../domain/library-health";
import { videos } from "../domain/videos";
import { saveBackupFile } from "../platform/backup-files";
import {
  clearOfflineCopy,
  inspectOfflineCopy,
  retryOfflineCopy,
} from "../platform/cache-health";
import { Button, LibraryStatus } from "../ui/components";
import { useLibrary } from "../ui/library-context";
import { colors, ui } from "../ui/theme";
import { videoAssets } from "../ui/video-assets";

const inventory = contentInventory();
const originals = videos.filter((item) => item.kind === "original");
const sources = videos.filter((item) => item.kind === "source");
const count = (value: number) => value.toLocaleString("en-US");
const watch = (id: string): Href => ({ pathname: "/watch", params: { id } });

/** A named sample of files, not proof that every file is stored. */
function checkedFiles(): CheckedFiles[] {
  if (Platform.OS !== "web") return [];
  return [
    { label: "Home page", urls: ["/index.html"] },
    { label: "This page", urls: ["/health.html"] },
    ...originals.map((lesson) => {
      const asset = lesson.asset ? videoAssets[lesson.asset] : undefined;
      return {
        label: lesson.title,
        urls: asset
          ? [asset.mp4, asset.poster, asset.captions].map(
              (id) => Asset.fromModule(id).uri,
            )
          : [],
      };
    }),
  ];
}

export default function Health() {
  const { library, phase } = useLibrary();
  const [offline, setOffline] = useState<OfflineReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<OfflineActionResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [exported, setExported] = useState<{
    failed: boolean;
    text: string;
  } | null>(null);
  const latest = useRef(0);
  const working = useRef(false);

  const inspect = useCallback(async () => {
    const request = ++latest.current;
    const report = await inspectOfflineCopy(checkedFiles());
    if (request === latest.current) setOffline(report);
  }, []);
  useEffect(() => {
    void inspect();
  }, [inspect]);

  async function run(work?: () => Promise<OfflineActionResult>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setConfirming(false);
    setResult(null);
    // A preview made before this action would describe an earlier state.
    setPreview(null);
    setExported(null);
    try {
      const outcome = work ? await work() : null;
      await inspect();
      setResult(outcome);
      if (outcome && Platform.OS === "web")
        window.dispatchEvent(
          new CustomEvent("noodlepip:offline-result", {
            detail: outcome.outcome,
          }),
        );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  async function exportReport(report: string) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setExported(null);
    try {
      await saveBackupFile(report, "noodlepip-diagnostics.json", "diagnostics");
      setExported({
        failed: false,
        text:
          Platform.OS === "web"
            ? "Diagnostic report download requested."
            : "Share sheet closed. The report is kept only if you saved or sent it.",
      });
    } catch {
      setExported({
        failed: true,
        text: "The diagnostic report could not be exported. Please try again.",
      });
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const size = phase === "ready" ? librarySize(library) : null;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView contentContainerStyle={[ui.content, styles.content]}>
        <Link href="/settings" dismissTo style={styles.link}>
          ← Back to settings
        </Link>
        <View style={styles.group}>
          <Text style={ui.eyebrow}>On this device</Text>
          <Text accessibilityRole="header" style={ui.title}>
            Library health
          </Text>
          <Text style={ui.body}>
            What is here, what works offline, and how to keep it. Opening this
            page does not change your library or contact other sites.
          </Text>
        </View>

        <Section title="Your library">
          <Text testID="storage-state" style={ui.body}>
            {phase === "ready"
              ? "Storage: ready. Your library opened normally."
              : phase === "loading"
                ? "Storage: opening. No size is known yet."
                : "Storage: needs attention. What is stored has been kept, and nothing here will overwrite it."}
          </Text>
          <LibraryStatus />
          {size && (
            <>
              <Text testID="library-size" style={ui.body}>
                {`${count(size.characters)} characters · ${count(size.bytes)} bytes as UTF-8`}
              </Text>
              <Text style={ui.muted}>
                Measured as the app would save your library now. A single
                library can hold up to {count(maxLibraryCharacters)} characters.
                Browsers and phones may use a different amount of disk space,
                and the recovery copy is stored separately.
              </Text>
            </>
          )}
        </Section>

        <Section title="Bundled with this version">
          <Text testID="content-inventory" style={ui.body}>
            {[
              `${inventory.cards} cards`,
              `${inventory.stories} stories`,
              `${inventory.checks} checks`,
              `${inventory.originalClips} original clips`,
              `${inventory.labs} labs`,
            ].join("\n")}
          </Text>
          <Text accessibilityRole="header" style={styles.subheading}>
            Original clips · included with the app
          </Text>
          {originals.map((item) => (
            <NavLink key={item.id} href={watch(item.id)} label={item.title} />
          ))}
          <Text accessibilityRole="header" style={styles.subheading}>
            Source videos · online only
          </Text>
          <Text testID="source-videos" style={ui.muted}>
            {`${inventory.sourceVideos} publisher videos are not downloaded or counted as bundled. They need a connection, and load from the publisher only after you choose to load one.`}
          </Text>
          {sources.map((item) => (
            <NavLink key={item.id} href={watch(item.id)} label={item.title} />
          ))}
        </Section>

        <Section title="Offline copy">
          <OfflineSummary offline={offline} />
          {offline?.kind !== "native" && (
            <Button
              label="Refresh status"
              disabled={busy || offline === null}
              onPress={() => {
                void run();
              }}
            />
          )}
          {(offline?.kind === "web" || offline?.kind === "unreadable") && (
            <>
              <Button
                label="Retry offline setup"
                disabled={busy}
                onPress={() => {
                  void run(() => retryOfflineCopy(checkedFiles()));
                }}
              />
              {confirming ? (
                <View style={styles.group}>
                  <Text accessibilityLiveRegion="polite" style={ui.body}>
                    Remove Noodlepip’s offline files from this browser? Your
                    library, recovery copy and other apps’ files stay. Until you
                    reload with a connection, the app may not open offline.
                    Close other Noodlepip tabs first.
                  </Text>
                  <Button
                    label="Confirm remove offline copy"
                    disabled={busy}
                    onPress={() => {
                      void run(clearOfflineCopy);
                    }}
                  />
                  <Button
                    label="Cancel removal"
                    disabled={busy}
                    onPress={() => setConfirming(false)}
                  />
                </View>
              ) : (
                <Button
                  label="Remove offline copy"
                  disabled={busy}
                  onPress={() => {
                    setResult(null);
                    setConfirming(true);
                  }}
                />
              )}
            </>
          )}
          {busy && (
            <Text accessibilityLiveRegion="polite" style={ui.muted}>
              Working…
            </Text>
          )}
          {result && (
            <Notice
              failed={
                result.outcome === "failed" || result.outcome === "incomplete"
              }
              text={result.message}
            />
          )}
        </Section>

        <Section title="Backups and recovery">
          <Text style={ui.body}>
            Export a file, restore one, or return to the automatic copy made
            before your last restore.
          </Text>
          <NavLink href="/backups" label="Open backups & recovery" />
          <Text style={ui.muted}>
            Backups are files you keep. They are not encrypted or uploaded, and
            the app cannot tell whether you still have one. Imports are limited
            to {count(maxBackupBytes)} bytes. The recovery copy lives beside
            your library, so clearing browser data or uninstalling removes both.
            The offline copy above is not a backup.
          </Text>
        </Section>

        <Section title="Diagnostic report">
          <Text style={ui.body}>
            A short report for troubleshooting: app version, platform, counts,
            library size, storage state and offline state.
          </Text>
          <Text style={ui.muted}>
            It leaves out collection names, your writing, reflections, searches,
            source and reading history, item IDs and dates. Nothing is sent; you
            see the whole report before exporting it.
          </Text>
          <Button
            label="Preview diagnostic report"
            disabled={busy || phase === "loading" || offline === null}
            onPress={() => {
              if (!offline) return;
              setExported(null);
              setPreview(
                diagnosticReport({
                  appVersion: appConfig.expo.version,
                  platform: Platform.OS,
                  phase,
                  library,
                  offline,
                }),
              );
            }}
          />
          {preview !== null && (
            <>
              <Text selectable testID="diagnostic-preview" style={styles.code}>
                {preview}
              </Text>
              <Button
                label="Export this report"
                disabled={busy}
                onPress={() => {
                  void exportReport(preview);
                }}
              />
            </>
          )}
          {exported && <Notice failed={exported.failed} text={exported.text} />}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function OfflineSummary({ offline }: { offline: OfflineReport | null }) {
  if (!offline) return <Text style={ui.body}>Checking the offline copy…</Text>;
  if (offline.kind === "native")
    return (
      <Text testID="offline-state" style={ui.body}>
        Cards, checks, labs and original clips ship inside this installed app.
        There is no web cache to inspect, remove or retry here; updating or
        reinstalling the app replaces bundled content.
      </Text>
    );
  if (offline.kind !== "web")
    return (
      <Text testID="offline-state" style={ui.body}>
        {offline.kind === "unsupported"
          ? "This browser cannot keep an offline copy here. Use HTTPS or localhost."
          : "The offline copy could not be inspected, so its state is unknown."}
      </Text>
    );
  const { workers, owner, controlled, copies } = offline;
  return (
    <View style={styles.group}>
      <Text testID="offline-state" style={ui.body}>
        {owner === "none"
          ? "No offline worker is registered."
          : owner === "foreign"
            ? "Another app’s service worker manages this address. Noodlepip will not change it."
            : [
                `Active worker: ${workers.active ?? "none"}`,
                `Waiting worker: ${workers.waiting ?? "none"}`,
                `Installing worker: ${workers.installing ?? "none"}`,
              ].join("\n")}
      </Text>
      <Text style={ui.body}>
        {controlled
          ? "This page is using Noodlepip’s offline worker."
          : "This page is not using Noodlepip’s offline worker."}
      </Text>
      {owner === "own" && workers.waiting && (
        <Text style={ui.body}>
          A newer version is waiting and is not active yet. Close all Noodlepip
          tabs and reopen to use it.
        </Text>
      )}
      {copies.length === 0 && (
        <Text style={ui.body}>No stored offline files were found.</Text>
      )}
      {copies.map((copy, index) => (
        <View key={index} testID="offline-copy" style={styles.copy}>
          <Text style={ui.body}>
            {copies.length > 1
              ? `Stored copy ${index + 1} of ${copies.length}`
              : "Stored copy"}
            {`: ${copy.entries} files`}
          </Text>
          {copy.items.map((item) => (
            <Text key={item.label} style={ui.muted}>
              {`${item.label}: ${item.found} of ${item.total} files stored`}
            </Text>
          ))}
        </View>
      ))}
      {copies.length > 1 && (
        <Text style={ui.muted}>
          The browser does not report which copy the active worker reads.
        </Text>
      )}
      <Text style={ui.muted}>
        These are checked samples read from storage, without downloading
        anything. They do not prove that every file is stored.
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={[ui.card, styles.card]}>
      <Text accessibilityRole="header" style={ui.heading}>
        {title}
      </Text>
      {children}
    </View>
  );
}
function NavLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} style={styles.link}>
      {`${label} →`}
    </Link>
  );
}
function Notice({ failed, text }: { failed: boolean; text: string }) {
  return failed ? (
    <View style={ui.error}>
      <Text accessibilityRole="alert" style={styles.danger}>
        {text}
      </Text>
    </View>
  ) : (
    <Text accessibilityLiveRegion="polite" style={ui.body}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 16 },
  card: { padding: 18, gap: 12 },
  group: { gap: 8 },
  copy: {
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  subheading: {
    ...StyleSheet.flatten(ui.body),
    fontWeight: "700",
  },
  link: {
    ...StyleSheet.flatten(ui.body),
    paddingVertical: 10,
    textDecorationLine: "underline",
  },
  code: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.soft,
    color: colors.ink,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    lineHeight: 19,
  },
  danger: { color: colors.danger, fontSize: 15, lineHeight: 22 },
});
