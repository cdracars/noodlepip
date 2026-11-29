import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LibraryProvider } from "../ui/library-context";
import { colors } from "../ui/theme";
import { brand } from "../brand";
import OfflineStatus from "../ui/offline-status";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LibraryProvider>
        <StatusBar style="dark" />
        <OfflineStatus />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.paper },
            headerTintColor: colors.ink,
            contentStyle: { backgroundColor: colors.paper },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen
            name="index"
            options={{ title: brand.name, headerShown: false }}
          />
          <Stack.Screen name="explore" options={{ title: "Explore" }} />
          <Stack.Screen name="story" options={{ title: "Read a story" }} />
          <Stack.Screen name="watch" options={{ title: "Watch and learn" }} />
          <Stack.Screen name="activity" options={{ title: "Try an idea" }} />
          <Stack.Screen name="settings" options={{ title: "Your learning" }} />
          <Stack.Screen name="pocket" options={{ title: "Your pocket" }} />
          <Stack.Screen
            name="backups"
            options={{ title: "Backups & restore" }}
          />
          <Stack.Screen name="review" options={{ title: "Recall practice" }} />
          <Stack.Screen name="personal" options={{ title: "Your ideas" }} />
          <Stack.Screen name="write" options={{ title: "Write an idea" }} />
          <Stack.Screen
            name="idea/[id]"
            options={{ title: "A little food for thought" }}
          />
        </Stack>
      </LibraryProvider>
    </SafeAreaProvider>
  );
}
