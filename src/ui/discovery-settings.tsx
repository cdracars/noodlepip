import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  setDiscoveryPreset,
  type DiscoveryPreset,
  discoverySource,
  restoreDiscoverySource,
} from "../domain/discovery-controls";
import { Button } from "./components";
import { useLibrary } from "./library-context";
import { usePacks } from "./pack-context";
import { selectionState } from "./selection-state";
import { colors, ui } from "./theme";

export function DiscoverySettings() {
  const { catalog } = usePacks();
  const { library, store, phase } = useLibrary();
  const [draft, setDraft] = useState<DiscoveryPreset | null>(null);
  const selected = draft ?? library.discovery.explorationPreset;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [restoreFailure, setRestoreFailure] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [sourceLimit, setSourceLimit] = useState(6);
  async function restore(key: string) {
    if (busy) return;
    setBusy(true);
    setRestoreFailure(null);
    setRestored(false);
    try {
      await store.update((current) => restoreDiscoverySource(current, key));
      setRestored(true);
    } catch {
      setRestoreFailure(key);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (busy) return;
    setBusy(true);
    setError(false);
    setSaved(false);
    try {
      await store.update((current) => setDiscoveryPreset(current, selected));
      setDraft(null);
      setSaved(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={ui.card}>
      <Text accessibilityRole="header" style={ui.heading}>
        Discovery preset
      </Text>
      <Text style={ui.body}>
        Focused leads with your interests. Balanced requests an outside-interest
        card every fifth pick; Wide every second pick. Available cards may
        change the mix. Without interests, all presets explore freely. Save,
        then Refresh feed to apply.
      </Text>
      <View style={ui.row}>
        {(["focused", "balanced", "wide"] as const).map((preset) => (
          <Pressable
            key={preset}
            accessibilityRole="button"
            accessibilityLabel={preset[0].toUpperCase() + preset.slice(1)}
            {...selectionState(selected === preset, busy || phase !== "ready")}
            disabled={busy || phase !== "ready"}
            onPress={() => {
              setDraft(preset);
              setSaved(false);
            }}
            style={[ui.chip, selected === preset && ui.chipActive]}
          >
            <Text
              style={[
                ui.chipText,
                selected === preset && { color: colors.paper },
              ]}
            >
              {preset[0].toUpperCase() + preset.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Button
        label="Save discovery preset"
        disabled={busy || phase !== "ready"}
        onPress={() => void save()}
      />
      {saved && (
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          Discovery preset saved. Refresh the feed to apply it.
        </Text>
      )}
      {error && (
        <View style={ui.error}>
          <Text accessibilityRole="alert" style={ui.body}>
            Could not save discovery preset. Your selection is still here.
          </Text>
          <Button
            label="Retry discovery preset"
            disabled={busy || phase !== "ready"}
            onPress={() => void save()}
          />
        </View>
      )}
      <Text accessibilityRole="header" style={ui.heading}>
        Hidden sources
      </Text>
      <Text style={ui.body}>
        Hide a source from a feed card. Saved ideas, individual dismissals and
        learning stay in your library. Restoring a source takes effect after
        Refresh feed. Merging an older backup can hide it again.
      </Text>
      {library.discovery.hiddenSourceKeys.length === 0 && (
        <Text style={ui.muted}>No hidden sources.</Text>
      )}
      {library.discovery.hiddenSourceKeys.slice(0, sourceLimit).map((key) => {
        const source = discoverySource(key, catalog ?? undefined);
        return (
          <View key={key}>
            <Text style={ui.body}>{source.title}</Text>
            <Text style={ui.muted}>{source.cardCount} catalog cards</Text>
            <Button
              label={`Restore source: ${source.title}`}
              disabled={busy || phase !== "ready"}
              onPress={() => void restore(key)}
            />
          </View>
        );
      })}
      {sourceLimit < library.discovery.hiddenSourceKeys.length && (
        <Button
          label="Show more hidden sources"
          onPress={() => setSourceLimit((limit) => limit + 6)}
        />
      )}
      {restored && (
        <Text accessibilityLiveRegion="polite" style={ui.muted}>
          Source restored. Refresh the feed to rediscover it.
        </Text>
      )}
      {restoreFailure !== null && (
        <View style={ui.error}>
          <Text accessibilityRole="alert" style={ui.body}>
            Could not restore this source. It is still hidden.
          </Text>
          <Button
            label="Retry restoring source"
            disabled={busy || phase !== "ready"}
            onPress={() => void restore(restoreFailure)}
          />
        </View>
      )}
    </View>
  );
}
