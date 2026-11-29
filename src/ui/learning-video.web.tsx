import {
  Link,
  useFocusEffect,
  useIsFocused,
  type ExternalPathString,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { Asset } from "expo-asset";
import type { VideoLesson } from "../domain/media-types";
import { claimPlayback } from "../platform/playback-owner";
import { Button } from "./components";
import { colors, ui } from "./theme";
import { videoAssets } from "./video-assets";

function isHttps(url: string): url is ExternalPathString {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
const assetUri = (id: number) => Asset.fromModule(id).uri;

/** Every mounted lesson has its own pending intent and foreground playback lease. */
export function LearningVideo(props: {
  lesson: VideoLesson;
  active?: boolean;
  compact?: boolean;
}) {
  return (
    <Player
      key={props.lesson.id}
      lesson={props.lesson}
      active={props.active ?? true}
      compact={props.compact ?? false}
    />
  );
}

function Player({
  lesson,
  active,
  compact,
}: {
  lesson: VideoLesson;
  active: boolean;
  compact: boolean;
}) {
  const focused = useIsFocused();
  const element = useRef<HTMLVideoElement>(null);
  const lease = useRef<ReturnType<typeof claimPlayback> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [armed, setArmed] = useState(false);
  const [sourceLoaded, setSourceLoaded] = useState(false);
  const [sourceAttempt, setSourceAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sourceFailed, setSourceFailed] = useState(false);
  const asset = lesson.asset ? videoAssets[lesson.asset] : undefined;
  const canUse = active && focused;
  const stopPlayback = useCallback(() => {
    lease.current?.release();
    lease.current = null;
    element.current?.pause();
    setPlaying(false);
    setArmed(false);
    setSourceLoaded(false);
  }, []);

  // Detectable source failures (browser offline, or a reported iframe error) end the embed
  // and leave the publisher link, guide and an explicit retry usable. A loaded iframe is not
  // treated as proof of playback, so nothing here infers success from it.
  const failSource = useCallback(() => {
    stopPlayback();
    setSourceFailed(true);
    setError(
      "The source player could not load. You can open the publisher’s page below.",
    );
  }, [stopPlayback]);

  useFocusEffect(useCallback(() => () => stopPlayback(), [stopPlayback]));
  useEffect(
    () => (active ? () => stopPlayback() : undefined),
    [active, stopPlayback],
  );
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState !== "visible") stopPlayback();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stopPlayback();
    };
  }, [stopPlayback]);
  useEffect(() => {
    if (!sourceLoaded) return;
    window.addEventListener("offline", failSource);
    return () => window.removeEventListener("offline", failSource);
  }, [sourceLoaded, failSource]);

  function begin() {
    stopPlayback();
    const own = claimPlayback(stopPlayback);
    lease.current = own;
    setError(null);
    setArmed(true);
    return own;
  }
  function play() {
    if (!canUse || !asset || !element.current) return;
    const own = begin();
    const video = element.current;
    const uri = assetUri(asset.mp4);
    if (!uri) {
      stopPlayback();
      setError(
        "This clip could not be opened. Its transcript is still available.",
      );
      return;
    }
    // Keep the source detached until the tap. Calling play here preserves the gesture.
    if (video.getAttribute("src") !== uri) {
      video.src = uri;
      video.load();
    }
    void video
      .play()
      .then(() => {
        if (!own.isCurrent() && !lease.current?.isCurrent()) video.pause();
      })
      .catch(() => {
        if (lease.current !== own) return;
        stopPlayback();
        setError(
          "Video could not play. Try again, or read the transcript below.",
        );
      });
  }
  function loadSource() {
    if (!canUse) return;
    begin();
    setSourceFailed(false);
    // Offline at the explicit tap: show the fallback without requesting the publisher.
    if (navigator.onLine === false) {
      failSource();
      return;
    }
    setSourceAttempt((attempt) => attempt + 1);
    setSourceLoaded(true);
  }
  const youtubeId =
    lesson.youtubeId && /^[\w-]{11}$/.test(lesson.youtubeId)
      ? lesson.youtubeId
      : null;

  return (
    <View style={{ gap: 12 }}>
      {!compact && (
        <Text accessibilityRole="header" style={ui.heading}>
          {lesson.title}
        </Text>
      )}
      <Text style={ui.eyebrow}>
        {lesson.kind === "original"
          ? "Original Noodlepip video · MIT"
          : "Curated source video · Online"}
      </Text>
      {!compact && <Text style={ui.muted}>{lesson.attribution}</Text>}
      {lesson.kind === "original" ? (
        <>
          {asset && (
            <Button
              label={
                playing ? "Pause video" : error ? "Retry video" : "Play video"
              }
              disabled={!canUse}
              onPress={playing ? () => element.current?.pause() : play}
            />
          )}
          <video
            ref={element}
            data-testid="lesson-video"
            aria-label={lesson.title}
            poster={asset ? assetUri(asset.poster) : undefined}
            controls={armed}
            playsInline
            preload="none"
            disablePictureInPicture
            controlsList="noremoteplayback"
            style={{
              width: "100%",
              maxHeight: 400,
              aspectRatio: "9 / 16",
              objectFit: "contain",
              background: "#0E1613",
              borderRadius: 16,
            }}
            onPlay={() => {
              if (
                !canUse ||
                document.visibilityState !== "visible" ||
                !lease.current?.isCurrent()
              ) {
                element.current?.pause();
                return;
              }
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => {
              stopPlayback();
              setError(
                "Video could not load. Try again, or read the transcript below.",
              );
            }}
          >
            <track
              kind="captions"
              src={asset ? assetUri(asset.captions) : undefined}
              srcLang="en"
              label="English"
              default
            />
          </video>
          {!asset && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              This clip is unavailable. Read the transcript below.
            </Text>
          )}
          <Text style={ui.muted}>
            Silent visual lesson with captions and a transcript. Playing never
            marks it learned.
          </Text>
        </>
      ) : (
        <>
          <Text style={ui.body}>
            Loads YouTube’s online player only when you choose. YouTube receives
            the request and may process playback data. The video is not
            downloaded or included under Noodlepip’s MIT license.
          </Text>
          {sourceLoaded && canUse && youtubeId ? (
            <>
              <iframe
                key={sourceAttempt}
                data-testid="source-video"
                title={lesson.title}
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1`}
                allow="encrypted-media; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                style={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  minHeight: 200,
                  border: 0,
                  borderRadius: 16,
                }}
                onError={failSource}
              />
              <Button label="Retry source video" onPress={loadSource} />
              <Button label="Unload source video" onPress={stopPlayback} />
            </>
          ) : youtubeId ? (
            <Button
              label={sourceFailed ? "Retry source video" : "Load source video"}
              onPress={loadSource}
              disabled={!canUse}
            />
          ) : (
            <Text style={ui.muted}>
              Open the publisher’s page to watch this video.
            </Text>
          )}
          <Text style={ui.muted}>
            Source video needs internet. If embedding is blocked, use the
            publisher link below.
          </Text>
        </>
      )}
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
      {isHttps(lesson.sourceUrl) && (
        <Link
          href={lesson.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={[
            ui.body,
            {
              minHeight: 44,
              paddingVertical: 10,
              textDecorationLine: "underline",
            },
          ]}
        >
          Open publisher/source · needs internet ↗
        </Link>
      )}
      <Text style={ui.muted}>{lesson.license}</Text>
      {/* React Native Web supports tabIndex; native TextProps omit this web-only prop. */}
      <Text accessibilityRole="header" {...{ tabIndex: 0 }} style={ui.heading}>
        {lesson.transcriptKind === "transcript"
          ? "Transcript"
          : "Viewing guide"}
      </Text>
      {lesson.transcript.map((cue, index) => (
        <Text key={`${cue.start}-${index}`} style={ui.body}>
          {cue.text}
        </Text>
      ))}
    </View>
  );
}
