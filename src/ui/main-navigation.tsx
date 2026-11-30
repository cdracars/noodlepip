import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "./theme";
import { type MessageKey } from "../domain/i18n";
import { useLocale } from "./locale-context";
import { useLayoutDirection } from "./layout-direction";

const destinations = [
  {
    name: "index",
    title: "navigation.forYou",
    accessibility: "navigation.forYouAccessibility",
  },
  {
    name: "explore",
    title: "navigation.explore",
    accessibility: "navigation.exploreAccessibility",
  },
  {
    name: "pocket",
    title: "navigation.library",
    accessibility: "navigation.libraryAccessibility",
  },
  {
    name: "review",
    title: "navigation.review",
    accessibility: "navigation.reviewAccessibility",
  },
] as const satisfies readonly {
  name: string;
  title: MessageKey;
  accessibility: MessageKey;
}[];

/** Main destinations are always reachable; focused readers keep their full canvas. */
export function MainNavigation({
  current,
  onSelect,
}: {
  current: string;
  onSelect: (name: string) => void;
}) {
  const { t, locale } = useLocale();
  const direction = useLayoutDirection();
  const dark = current === "index";
  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={[styles.surface, dark && styles.dark]}
    >
      <View
        accessibilityRole="tablist"
        style={styles.row}
        {...(Platform.OS === "web" ? { lang: locale, dir: direction } : {})}
      >
        {destinations.map((item) => {
          const selected = item.name === current;
          return (
            <Pressable
              key={item.name}
              accessibilityRole="tab"
              accessibilityLabel={t(item.accessibility)}
              accessibilityState={{ selected }}
              {...(Platform.OS === "web" ? { "aria-selected": selected } : {})}
              onPress={() => onSelect(item.name)}
              style={styles.link}
            >
              <Text
                style={[
                  styles.label,
                  dark && styles.lightLabel,
                  selected && styles.selected,
                  selected && dark && styles.darkSelected,
                ]}
              >
                {t(item.title)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  dark: { backgroundColor: "#111B22", borderTopColor: "#31444C" },
  row: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  link: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    paddingVertical: 17,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "600",
    color: colors.muted,
  },
  lightLabel: { color: "#CCD5D8" },
  selected: {
    color: colors.ink,
    fontWeight: "800",
    textDecorationLine: "underline",
  },
  darkSelected: { color: "#D9E7AD" },
});
