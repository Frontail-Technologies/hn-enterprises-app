import * as Haptics from "expo-haptics";

export function successHaptic() {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

/** Light tick when switching tabs / picking an option. */
export function selectionHaptic() {
  void Haptics.selectionAsync().catch(() => undefined);
}
