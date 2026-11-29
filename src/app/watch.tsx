import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ideas } from "../domain/catalog";
import { findVideo, videos } from "../domain/videos";
import { LibraryStatus } from "../ui/components";
import { LessonActions } from "../ui/lesson-actions";
import { useLibrary } from "../ui/library-context";
import { LearningVideo } from "../ui/learning-video";
import { ListenButton } from "../ui/listen-button";
import { ui } from "../ui/theme";

export default function Watch() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  const [opened, setOpened] = useState(false);
  if (!opened && phase !== "loading") setOpened(true);
  const selected = Array.isArray(id) ? id[0] : id;
  const lesson = selected ? findVideo(selected) : undefined;
  const idea = lesson
    ? ideas.find((item) => item.id === lesson.ideaId)
    : undefined;
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.content, { paddingHorizontal: 16 }]}
      >
        <View style={ui.row}>
          <Link href="/" dismissTo style={[ui.body, { paddingVertical: 10 }]}>
            Back to feed →
          </Link>
          <Link
            href="/explore"
            dismissTo
            style={[ui.body, { paddingVertical: 10 }]}
          >
            Explore →
          </Link>
        </View>
        <LibraryStatus />
        {opened &&
          (lesson && idea ? (
            <>
              <LearningVideo key={`video-${lesson.id}`} lesson={lesson} />
              <Text style={ui.body}>{idea.body}</Text>
              <ListenButton
                key={`listen-${lesson.id}`}
                text={`${idea.title}. ${idea.body}`}
              />
              <LessonActions key={`actions-${idea.id}`} idea={idea} />
            </>
          ) : selected ? (
            <Text accessibilityRole="header" style={ui.heading}>
              Video not found.
            </Text>
          ) : (
            <>
              <Text accessibilityRole="header" style={ui.title}>
                Watch something worth knowing.
              </Text>
              <Text style={ui.body}>
                Original short explainers and curated source videos. Sources are
                labeled and load online only when you choose.
              </Text>
              {videos.map((video) => (
                <View key={video.id} style={ui.card}>
                  <Text style={ui.eyebrow}>
                    {video.kind === "original"
                      ? "Original explainer · bundled"
                      : "Source video · online"}
                  </Text>
                  <Link
                    href={{ pathname: "/watch", params: { id: video.id } }}
                    style={ui.heading}
                  >
                    {video.title}
                  </Link>
                  <Text style={ui.body}>{video.summary}</Text>
                </View>
              ))}
            </>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
