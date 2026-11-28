import { Platform } from "react-native";

export function selectionState(selected: boolean, disabled = false) {
  const accessibilityState = { selected, disabled };
  return Platform.OS === "web"
    ? {
        accessibilityState,
        "aria-pressed": selected,
        "aria-disabled": disabled,
      }
    : { accessibilityState };
}
