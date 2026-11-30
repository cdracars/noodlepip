import { Link } from "expo-router";
import { Text, View } from "react-native";
import { dueReviews } from "../domain/reviews";
import { useLibrary } from "./library-context";
import { colors, ui } from "./theme";
import { useClock } from "./use-clock";
import { usePacks } from "./pack-context";

export default function LearningStatus() {
  const { library, phase } = useLibrary();
  const { catalog } = usePacks();
  const { now } = useClock();
  if (phase !== "ready") return null;
  const due = dueReviews(
    library,
    now,
    undefined,
    [],
    catalog ?? undefined,
  ).length;
  return (
    <View style={[ui.card, { backgroundColor: colors.soft }]}>
      <Text style={ui.eyebrow}>Keep a little of what you read</Text>
      <Text style={ui.heading}>
        {due
          ? `${due} ${due === 1 ? "idea is" : "ideas are"} ready for recall.`
          : "Your next good thought starts here."}
      </Text>
      <View style={ui.row}>
        <Link href="/review" style={ui.body}>
          Recall practice →
        </Link>
        <Link href="/backups" style={ui.body}>
          Backups & restore →
        </Link>
      </View>
    </View>
  );
}
