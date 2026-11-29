import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { activities, findActivity } from "../domain/activities";
import { ideas } from "../domain/catalog";
import { LibraryStatus } from "../ui/components";
import { LearningActivity } from "../ui/learning-activity";
import { LessonActions } from "../ui/lesson-actions";
import { useLibrary } from "../ui/library-context";
import { ui } from "../ui/theme";

export default function Activity() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { phase } = useLibrary();
  const [opened, setOpened] = useState(false);
  if (!opened && phase !== "loading") setOpened(true);
  const selected = Array.isArray(id) ? id[0] : id;
  const activity = selected ? findActivity(selected) : undefined;
  const idea = activity
    ? ideas.find((item) => item.id === activity.ideaId)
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
          (activity && idea ? (
            <>
              <Text style={ui.eyebrow}>Try an idea</Text>
              <LearningActivity key={activity.id} activityId={activity.id} />
              <LessonActions key={`actions-${idea.id}`} idea={idea} />
            </>
          ) : selected ? (
            <Text accessibilityRole="header" style={ui.heading}>
              Activity not found.
            </Text>
          ) : (
            <>
              <Text accessibilityRole="header" style={ui.title}>
                Learn by changing something.
              </Text>
              {activities.map((item) => (
                <View key={item.id} style={ui.card}>
                  <Link
                    href={{ pathname: "/activity", params: { id: item.id } }}
                    style={ui.heading}
                  >
                    {item.title}
                  </Link>
                  <Text style={ui.body}>{item.summary}</Text>
                </View>
              ))}
            </>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
