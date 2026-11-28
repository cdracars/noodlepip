import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LibraryProvider } from "../ui/library-context";
import { colors } from "../ui/theme";
import { brand } from "../brand";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LibraryProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.paper },
            headerTintColor: colors.ink,
            contentStyle: { backgroundColor: colors.paper },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="index" options={{ title: brand.name }} />
          <Stack.Screen name="pocket" options={{ title: "Your pocket" }} />
          <Stack.Screen
            name="idea/[id]"
            options={{ title: "A little food for thought" }}
          />
        </Stack>
      </LibraryProvider>
    </SafeAreaProvider>
  );
}
