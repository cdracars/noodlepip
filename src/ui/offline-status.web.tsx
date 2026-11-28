import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { colors, ui } from "./theme";

export default function OfflineStatus() {
  const [status, setStatus] = useState<string | null>(
    __DEV__ ? null : "Preparing offline access…",
  );
  useEffect(() => {
    if (__DEV__) return;
    let active = true;
    async function connect() {
      if (!("serviceWorker" in navigator) || !window.isSecureContext)
        throw new Error(
          "Open this app over HTTPS or localhost to enable offline access.",
        );
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });
      if (registration.waiting)
        return "Update ready. Close all Noodlepip tabs and reopen to use it.";
      if (!registration.active) {
        const worker = registration.installing;
        if (!worker) throw new Error("Offline installation did not start.");
        await new Promise<void>((resolve, reject) => {
          const check = () => {
            if (worker.state === "activated" || worker.state === "redundant") {
              worker.removeEventListener("statechange", check);
              if (worker.state === "activated") resolve();
              else reject(new Error("Offline installation did not complete."));
            }
          };
          worker.addEventListener("statechange", check);
          check();
        });
      }
      await navigator.serviceWorker.ready;
      return "Available offline on this device";
    }
    void connect()
      .then((message) => {
        if (active) setStatus(message);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if ("serviceWorker" in navigator && navigator.serviceWorker.controller)
          setStatus("Available offline on this device");
        else
          setStatus(
            error instanceof Error && error.message.startsWith("Open this app")
              ? error.message
              : "Offline setup could not finish. Reopen while connected to try again.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  if (!status) return null;
  return (
    <View
      style={{ backgroundColor: colors.soft, padding: 8, alignItems: "center" }}
    >
      <Text accessibilityLiveRegion="polite" style={ui.muted}>
        {status}
      </Text>
    </View>
  );
}
