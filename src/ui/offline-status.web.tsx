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
    let managedStatus = false;
    const cleanups: (() => void)[] = [];
    const healthChanged = (event: Event) => {
      const outcome: unknown = (event as CustomEvent<unknown>).detail;
      const messages: Record<string, string> = {
        cleared:
          "Offline copy removed. Open library health to reinstall while connected.",
        active: "Available offline on this device",
        current: "Available offline on this device",
        waiting: "Update ready. Close all Noodlepip tabs and reopen to use it.",
        incomplete:
          "Offline copy is incomplete. Open library health while connected.",
        pending:
          "Offline setup has not finished. Check library health before going offline.",
        failed: "Offline status needs attention. Open library health to retry.",
      };
      if (typeof outcome !== "string" || !Object.hasOwn(messages, outcome))
        return;
      managedStatus = true;
      setStatus(messages[outcome]);
    };
    window.addEventListener("noodlepip:offline-result", healthChanged);
    cleanups.push(() =>
      window.removeEventListener("noodlepip:offline-result", healthChanged),
    );
    async function connect() {
      if (!("serviceWorker" in navigator) || !window.isSecureContext)
        throw new Error(
          "Open this app over HTTPS or localhost to enable offline access.",
        );
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });
      const update = () => {
        if (!active || managedStatus) return;
        if (registration.waiting)
          setStatus(
            "Update ready. Close all Noodlepip tabs and reopen to use it.",
          );
        else if (registration.installing && registration.active)
          setStatus(
            "Updating offline content. Keep this tab open until it finishes.",
          );
        else if (registration.active?.state === "activated")
          setStatus("Available offline on this device");
      };
      const watch = () => {
        const worker = registration.installing;
        update();
        if (!worker) return;
        const changed = () => {
          if (!active || managedStatus) return;
          if (worker.state === "redundant" && active)
            setStatus(
              "Offline update did not finish. Reopen while connected to retry.",
            );
          else update();
        };
        worker.addEventListener("statechange", changed);
        cleanups.push(() => worker.removeEventListener("statechange", changed));
      };
      registration.addEventListener("updatefound", watch);
      cleanups.push(() =>
        registration.removeEventListener("updatefound", watch),
      );
      watch();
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
      return registration.waiting
        ? "Update ready. Close all Noodlepip tabs and reopen to use it."
        : registration.installing
          ? "Updating offline content. Keep this tab open until it finishes."
          : "Available offline on this device";
    }
    void connect()
      .then((message) => {
        if (active && !managedStatus) setStatus(message);
      })
      .catch((error: unknown) => {
        if (!active || managedStatus) return;
        setStatus(
          error instanceof Error && error.message.startsWith("Open this app")
            ? error.message
            : "Offline setup could not finish. Reopen while connected to try again.",
        );
      });
    return () => {
      active = false;
      cleanups.forEach((cleanup) => cleanup());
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
