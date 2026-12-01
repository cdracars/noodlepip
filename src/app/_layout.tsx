import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LibraryProvider } from "../ui/library-context";
import { colors } from "../ui/theme";
import OfflineStatus from "../ui/offline-status";
import { AudioQueueProvider } from "../ui/audio-queue-context";
import { MiniPlayer } from "../ui/mini-player";
import { LocaleProvider } from "../ui/locale-context";
import { LayoutDirectionProvider } from "../ui/layout-direction";
import { PackProvider } from "../ui/pack-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LayoutDirectionProvider>
        <PackProvider>
          <LibraryProvider>
            <LocaleProvider>
              <AudioQueueProvider>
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
                    name="(tabs)"
                    options={{ headerShown: false }}
                  />
                  <Stack.Screen
                    name="story"
                    options={{ title: "Read a story" }}
                  />
                  <Stack.Screen
                    name="practice"
                    options={{ title: "Practice with checks" }}
                  />
                  <Stack.Screen
                    name="source"
                    options={{ title: "Behind the ideas" }}
                  />
                  <Stack.Screen
                    name="watch"
                    options={{ title: "Watch and learn" }}
                  />
                  <Stack.Screen
                    name="activity"
                    options={{ title: "Try an idea" }}
                  />
                  <Stack.Screen
                    name="settings"
                    options={{ title: "Your learning" }}
                  />
                  <Stack.Screen name="today" options={{ title: "Today" }} />
                  <Stack.Screen
                    name="health"
                    options={{ title: "Offline & library health" }}
                  />
                  <Stack.Screen
                    name="backups"
                    options={{ title: "Backups & restore" }}
                  />
                  <Stack.Screen
                    name="personal"
                    options={{ title: "Your ideas" }}
                  />
                  <Stack.Screen
                    name="write"
                    options={{ title: "Write an idea" }}
                  />
                  <Stack.Screen
                    name="reflection"
                    options={{ title: "Edit reflection" }}
                  />
                  <Stack.Screen
                    name="packs"
                    options={{ title: "Content packs" }}
                  />
                  <Stack.Screen
                    name="font-license"
                    options={{ title: "Card-image font license" }}
                  />
                  <Stack.Screen
                    name="pack-card"
                    options={{ title: "Read a pack card" }}
                  />
                  <Stack.Screen
                    name="idea/[id]"
                    options={{ title: "A little food for thought" }}
                  />
                </Stack>
                <MiniPlayer location="reader" />
              </AudioQueueProvider>
            </LocaleProvider>
          </LibraryProvider>
        </PackProvider>
      </LayoutDirectionProvider>
    </SafeAreaProvider>
  );
}
