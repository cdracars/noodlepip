import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import { createTranslator, t } from "../domain/i18n";
import {
  resolveFormattingLocale,
  resolveLocale,
  type NavigationLocale,
} from "../domain/locale";
import spanish from "../locales/es.json";
import { deviceLocale } from "../platform/locale";
import { useLibrary } from "./library-context";

const LocaleContext = createContext<{
  locale: NavigationLocale;
  formattingLocale: string;
  t: typeof t;
}>({
  locale: "en",
  formattingLocale: "en",
  t,
});

function readSystemLocale() {
  return deviceLocale() ?? "en";
}
function subscribeLocale(changed: () => void) {
  const listener = AppState.addEventListener("change", (state) => {
    if (state === "active") changed();
  });
  if (
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  )
    window.addEventListener("languagechange", changed);
  return () => {
    listener.remove();
    if (
      typeof window !== "undefined" &&
      typeof window.removeEventListener === "function"
    )
      window.removeEventListener("languagechange", changed);
  };
}

/** Only successfully persisted Store preferences select the active catalog. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const { library } = useLibrary();
  // The server snapshot keeps hydration stable; the client reads its own locale.
  const systemLocale = useSyncExternalStore(
    subscribeLocale,
    readSystemLocale,
    () => "en",
  );
  const locale = resolveLocale(library.preferences.language, systemLocale);
  const formattingLocale = resolveFormattingLocale(
    library.preferences.language,
    systemLocale,
  );
  const translator = useMemo(
    () =>
      locale === "es"
        ? createTranslator(spanish, { development: __DEV__ }).t
        : t,
    [locale],
  );
  const value = useMemo(
    () => ({ locale, formattingLocale, t: translator }),
    [locale, formattingLocale, translator],
  );
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
