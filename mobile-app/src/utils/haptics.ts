import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic feedback utility for the Nurvo app
 *
 * Usage patterns:
 * - tap(): Light feedback for button taps
 * - success(): Medium feedback for successful actions (meal logged, goal reached)
 * - error(): Heavy feedback for errors or warnings
 * - selection(): Selection change haptic (toggles, pickers)
 * - impact(): Configurable impact feedback
 */

type ImpactStyle = 'light' | 'medium' | 'heavy';
type NotificationStyle = 'success' | 'warning' | 'error';

const isHapticsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Light tap feedback - use for button presses, card taps
 */
export const tap = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Medium impact feedback - use for important confirmations
 */
export const medium = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Heavy impact feedback - use for significant actions
 */
export const heavy = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Success notification feedback - use when meal logged, goal hit, streak maintained
 */
export const success = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Warning notification feedback - use for important alerts, approaching limits
 */
export const warning = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Error notification feedback - use for failed actions, validation errors
 */
export const error = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Selection change feedback - use for toggles, pickers, segmented controls
 */
export const selection = async (): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Configurable impact feedback
 */
export const impact = async (style: ImpactStyle = 'light'): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    const impactStyle = {
      light: Haptics.ImpactFeedbackStyle.Light,
      medium: Haptics.ImpactFeedbackStyle.Medium,
      heavy: Haptics.ImpactFeedbackStyle.Heavy,
    }[style];
    await Haptics.impactAsync(impactStyle);
  } catch {
    // Haptics not available on this device
  }
};

/**
 * Configurable notification feedback
 */
export const notification = async (type: NotificationStyle = 'success'): Promise<void> => {
  if (!isHapticsSupported) return;
  try {
    const notificationType = {
      success: Haptics.NotificationFeedbackType.Success,
      warning: Haptics.NotificationFeedbackType.Warning,
      error: Haptics.NotificationFeedbackType.Error,
    }[type];
    await Haptics.notificationAsync(notificationType);
  } catch {
    // Haptics not available on this device
  }
};

// Named export object for convenience
export const haptics = {
  tap,
  medium,
  heavy,
  success,
  warning,
  error,
  selection,
  impact,
  notification,
};

export default haptics;
