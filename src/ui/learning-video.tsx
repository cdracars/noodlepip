import {
  Link,
  useFocusEffect,
  useIsFocused,
  type ExternalPathString,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Image, Platform, Text, View } from "react-native";
import appConfig from "../../app.json";
import { useVideoPlayer, VideoView } from "expo-video";
import { WebView } from "react-native-webview";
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
  const player = useVideoPlayer(null, (value) => {
    value.loop = false;
    value.staysActiveInBackground = false;
    value.showNowPlayingNotification = false;
  });
  const lease = useRef<ReturnType<typeof claimPlayback> | null>(null);
  const sourceReady = useRef(false);
  const sourceLoad = useRef<Promise<void> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [armed, setArmed] = useState(false);
  const [requested, setRequested] = useState(false);
  const [sourceLoaded, setSourceLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asset = lesson.asset ? videoAssets[lesson.asset] : undefined;
  const canUse = active && focused;
  const stopPlayback = useCallback(() => {
    lease.current?.release();
    lease.current = null;
    try {
      player.pause();
    } catch {
      /* useVideoPlayer may already have disposed on unmount. */
    }
    setPlaying(false);
    setLoading(false);
    setArmed(false);
    setSourceLoaded(false);
  }, [player]);

  useFocusEffect(useCallback(() => () => stopPlayback(), [stopPlayback]));
  useEffect(
    () => (active ? () => stopPlayback() : undefined),
    [active, stopPlayback],
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") stopPlayback();
    });
    return () => {
      subscription.remove();
      stopPlayback();
    };
  }, [stopPlayback]);
  useEffect(() => {
    const playingSubscription = player.addListener(
      "playingChange",
      ({ isPlaying }) => {
        if (isPlaying && (!canUse || !lease.current?.isCurrent())) {
          player.pause();
          return;
        }
        setPlaying(isPlaying);
      },
    );
    const statusSubscription = player.addListener(
      "statusChange",
      ({ status }) => {
        if (status === "error") sourceReady.current = false;
        if (status === "error" && lease.current?.isCurrent()) {
          stopPlayback();
          setError(
            "Video could not load. Try again, or read the transcript below.",
          );
        }
      },
    );
    return () => {
      playingSubscription.remove();
      statusSubscription.remove();
    };
  }, [player, canUse, stopPlayback]);

  function begin() {
    stopPlayback();
    const own = claimPlayback(stopPlayback);
    lease.current = own;
    setError(null);
    setArmed(true);
    return own;
  }
  async function play() {
    if (!canUse || !asset || loading) return;
    const own = begin();
    setRequested(true);
    setLoading(true);
    try {
      if (!sourceReady.current) {
        const pending = sourceLoad.current ?? player.replaceAsync(asset.mp4);
        sourceLoad.current = pending;
        try {
          await pending;
          sourceReady.current = true;
        } finally {
          if (sourceLoad.current === pending) sourceLoad.current = null;
        }
      }
      if (!own.isCurrent()) return;
      player.play();
    } catch {
      sourceReady.current = false;
      if (lease.current !== own) return;
      stopPlayback();
      setRequested(false);
      setError(
        "Video could not play. Try again, or read the transcript below.",
      );
    } finally {
      if (lease.current === own) setLoading(false);
    }
  }
  function loadSource() {
    if (!canUse) return;
    begin();
    setSourceLoaded(true);
  }
  const youtubeId =
    lesson.youtubeId && /^[\w-]{11}$/.test(lesson.youtubeId)
      ? lesson.youtubeId
      : null;
  const embedUrl = youtubeId
    ? `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1`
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
                loading
                  ? "Loading video…"
                  : playing
                    ? "Pause video"
                    : error
                      ? "Retry video"
                      : "Play video"
              }
              disabled={!canUse || loading}
              onPress={playing ? () => player.pause() : () => void play()}
            />
          )}
          {requested ? (
            <VideoView
              player={player}
              style={{
                width: "100%",
                aspectRatio: 9 / 16,
                maxHeight: 400,
                backgroundColor: "#0E1613",
                borderRadius: 16,
              }}
              contentFit="contain"
              nativeControls={armed}
              fullscreenOptions={{ enable: true }}
              allowsPictureInPicture={false}
              startsPictureInPictureAutomatically={false}
            />
          ) : asset ? (
            <Image
              source={asset.poster}
              accessibilityLabel={`${lesson.title} poster`}
              style={{
                width: "100%",
                aspectRatio: 9 / 16,
                maxHeight: 400,
                borderRadius: 16,
                backgroundColor: "#0E1613",
              }}
              resizeMode="contain"
            />
          ) : null}
          {!asset && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              This clip is unavailable. Read the transcript below.
            </Text>
          )}
          <Text style={ui.muted}>
            Silent visual lesson with captions in the picture and a transcript.
            Playing never marks it learned.
          </Text>
        </>
      ) : (
        <>
          <Text style={ui.body}>
            Loads YouTube’s online player only when you choose. YouTube receives
            the request and may process playback data. The video is not
            downloaded or included under Noodlepip’s MIT license.
          </Text>
          {sourceLoaded && canUse && embedUrl ? (
            <>
              <WebView
                source={{
                  uri: embedUrl,
                  headers: {
                    Referer: `https://${Platform.OS === "ios" ? appConfig.expo.ios.bundleIdentifier : appConfig.expo.android.package}/`,
                  },
                }}
                style={{
                  width: "100%",
                  height: 240,
                  backgroundColor: "#0E1613",
                }}
                originWhitelist={[
                  "https://www.youtube-nocookie.com",
                  "https://www.youtube.com",
                ]}
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction
                allowsPictureInPictureMediaPlayback={false}
                javaScriptCanOpenWindowsAutomatically={false}
                setSupportMultipleWindows={false}
                mixedContentMode="never"
                onShouldStartLoadWithRequest={(request) => {
                  if (request.url === "about:blank") return true;
                  try {
                    const url = new URL(request.url);
                    return (
                      url.protocol === "https:" &&
                      ["www.youtube-nocookie.com", "www.youtube.com"].includes(
                        url.hostname,
                      ) &&
                      url.pathname === `/embed/${youtubeId}`
                    );
                  } catch {
                    return false;
                  }
                }}
                onError={() => {
                  stopPlayback();
                  setError(
                    "The source player could not load. You can open the publisher’s page below.",
                  );
                }}
              />
              <Button label="Unload source video" onPress={stopPlayback} />
            </>
          ) : youtubeId ? (
            <Button
              label="Load source video"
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
      <Text accessibilityRole="header" style={ui.heading}>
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
