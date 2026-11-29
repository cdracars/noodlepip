import { Tabs } from "expo-router";
import { MainNavigation } from "../../ui/main-navigation";
import { colors } from "../../ui/theme";
import { View } from "react-native";
import { MiniPlayer } from "../../ui/mini-player";

/** Tabs keep drafts, queries and the frozen discovery session mounted. */
export default function LearningTabs() {
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.paper },
      }}
      tabBar={({ state, navigateToTab }) => (
        <View>
          <MiniPlayer location="tabs" />
          <MainNavigation
            current={state.routes[state.index].name}
            onSelect={(name) => {
              const route = state.routes.find((item) => item.name === name);
              if (route) navigateToTab(route.key);
            }}
          />
        </View>
      )}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "For you", headerShown: false }}
      />
      <Tabs.Screen name="explore" options={{ title: "Explore" }} />
      <Tabs.Screen name="pocket" options={{ title: "Your pocket" }} />
      <Tabs.Screen name="review" options={{ title: "Recall practice" }} />
    </Tabs>
  );
}
