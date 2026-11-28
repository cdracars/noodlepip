import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { LibraryStore } from "../domain/storage";

const StoreContext = createContext<LibraryStore | null>(null);
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new LibraryStore(AsyncStorage));
  useEffect(() => {
    void store.load();
  }, [store]);
  return (
    <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
  );
}
export function useLibrary() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("LibraryProvider is required.");
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  return { ...snapshot, store };
}
