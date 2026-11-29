import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Whether the system asks for reduced motion. Starts true, so motion is never
 * assumed until the platform answers, and a failed query keeps that safe default.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    // A change event that arrives before the initial query is newer than its answer.
    let changed = false;
    let subscription: { remove: () => void } | undefined;
    try {
      subscription = AccessibilityInfo.addEventListener(
        "reduceMotionChanged",
        (value) => {
          changed = true;
          if (active) setReduced(value);
        },
      );
    } catch {
      // The platform cannot report changes; the initial answer or default still applies.
    }
    Promise.resolve()
      .then(() => AccessibilityInfo.isReduceMotionEnabled())
      .then((value) => {
        if (active && !changed) setReduced(value);
      })
      .catch(() => {
        // Keep the safe default when the platform cannot answer.
      });
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  return reduced;
}
