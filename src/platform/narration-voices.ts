/** A device/browser voice identifier, never a hard-coded vendor voice name. */
export interface NarrationVoice {
  readonly id: string;
  readonly name: string;
  readonly language: string;
}

export const narrationRates = [0.75, 1, 1.25, 1.5] as const;
export type NarrationRate = (typeof narrationRates)[number];

export const missingVoiceFallbackWarning =
  "Your selected voice is no longer available. Playing with device default.";

export const missingVoiceResetNotice =
  "Your previously selected voice is no longer available. Voice was reset to device default.";

/** Static warning message with no private text or user identifiers. */
export const missingVoiceLogMessage =
  "Selected narration voice is no longer available; falling back to device default.";

export const noDeviceVoiceError =
  "No device voice was found. Check your device voice settings, then try again.";

export type VoiceResolution =
  | { readonly status: "default"; readonly voiceId: undefined }
  | { readonly status: "selected"; readonly voiceId: string }
  | {
      readonly status: "fallback";
      readonly voiceId: undefined;
      readonly missingVoiceId: string;
      readonly warning: string;
    }
  | { readonly status: "unavailable"; readonly error: string };

/**
 * Resolve a requested voice against an observed inventory of voice IDs.
 * Only falls back when a concrete voiceId is absent from an available nonempty
 * list; empty inventories stay unavailable unless allowEmptyDefault is set for
 * implicit browser default playback.
 */
export function resolveNarrationVoice(
  requestedVoiceId: string | undefined,
  availableVoiceIds: readonly string[],
  options?: { readonly allowEmptyDefault?: boolean },
): VoiceResolution {
  const requested = requestedVoiceId || undefined;
  if (availableVoiceIds.length === 0) {
    if (!requested && options?.allowEmptyDefault) {
      return { status: "default", voiceId: undefined };
    }
    return { status: "unavailable", error: noDeviceVoiceError };
  }
  if (!requested) {
    return { status: "default", voiceId: undefined };
  }
  if (availableVoiceIds.includes(requested)) {
    return { status: "selected", voiceId: requested };
  }
  return {
    status: "fallback",
    voiceId: undefined,
    missingVoiceId: requested,
    warning: missingVoiceFallbackWarning,
  };
}
