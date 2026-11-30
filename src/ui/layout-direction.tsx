import { createContext, useContext, type ReactNode } from "react";
import { LocaleProvider as RouterLocaleProvider } from "expo-router";
import { I18nManager, Platform, View } from "react-native";

type LayoutDirection = "ltr" | "rtl";
const DirectionContext = createContext<LayoutDirection>("ltr");

/** The explicit web preview audits layout without inventing a translated
 * locale. Native uses its existing OS direction; it is never force-switched. */
export function LayoutDirectionProvider({ children }: { children: ReactNode }) {
  const direction: LayoutDirection =
    Platform.OS === "web"
      ? process.env.EXPO_PUBLIC_RTL_PREVIEW === "1"
        ? "rtl"
        : "ltr"
      : I18nManager.isRTL
        ? "rtl"
        : "ltr";
  return (
    <DirectionContext value={direction}>
      <RouterLocaleProvider direction={direction}>
        <View
          style={{ flex: 1 }}
          {...(Platform.OS === "web" ? { dir: direction } : {})}
        >
          {children}
        </View>
      </RouterLocaleProvider>
    </DirectionContext>
  );
}

export function useLayoutDirection(): LayoutDirection {
  return useContext(DirectionContext);
}
