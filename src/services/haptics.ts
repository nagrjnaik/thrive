import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type HapticKind =
  | 'tick'
  | 'light'
  | 'medium'
  | 'toggleOn'
  | 'toggleOff'
  | 'success'
  | 'celebrate'
  | 'warning'
  | 'error';

let hapticsEnabledGlobal = true;
let lastHapticAt = 0;

export function setHapticsEnabledGlobal(enabled: boolean): void {
  hapticsEnabledGlobal = enabled;
}

export function getHapticsEnabledGlobal(): boolean {
  return hapticsEnabledGlobal;
}

async function fireSingleHaptic(kind: HapticKind): Promise<void> {
  if (Platform.OS === 'web') return;

  if (Platform.OS === 'android') {
    // Use Android's hardware haptic actuator (performAndroidHapticsAsync) rather than legacy Vibrator.
    // Falls back gracefully to impactAsync/notificationAsync if a device lacks a specific effect.
    const androidType = (() => {
      switch (kind) {
        case 'tick':
          return Haptics.AndroidHaptics.Segment_Tick;
        case 'light':
          return Haptics.AndroidHaptics.Keyboard_Tap;
        case 'toggleOn':
          return Haptics.AndroidHaptics.Toggle_On;
        case 'toggleOff':
          return Haptics.AndroidHaptics.Toggle_Off;
        case 'medium':
          return Haptics.AndroidHaptics.Context_Click;
        case 'success':
        case 'celebrate':
          return Haptics.AndroidHaptics.Confirm;
        case 'warning':
        case 'error':
          return Haptics.AndroidHaptics.Reject;
      }
    })();

    try {
      await Haptics.performAndroidHapticsAsync(androidType);
      return;
    } catch {
      // Fallback below
    }
  }

  switch (kind) {
    case 'tick':
      await Haptics.selectionAsync();
      break;
    case 'light':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      break;
    case 'toggleOn':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
      break;
    case 'toggleOff':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'medium':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'success':
    case 'celebrate':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'warning':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
    case 'error':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
  }
}

/**
 * Triggers crisp native hardware haptic feedback across Android and iOS.
 * Throttles ultra-rapid duplicate pulses (< 28ms) to keep feedback tactile and clean.
 */
export async function triggerHaptic(
  kind: HapticKind = 'light',
  force = false,
): Promise<void> {
  if (!force && !hapticsEnabledGlobal) return;
  const now = Date.now();
  if (!force && kind !== 'celebrate' && now - lastHapticAt < 28) return;
  lastHapticAt = now;

  try {
    await fireSingleHaptic(kind);
    if (kind === 'celebrate') {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (force || hapticsEnabledGlobal) {
        await fireSingleHaptic('light');
      }
    }
  } catch {
    // Never disrupt UX on devices/simulators without haptics.
  }
}
