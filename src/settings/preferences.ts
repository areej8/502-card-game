import { AndroidHaptics, notificationAsync, NotificationFeedbackType, performAndroidHapticsAsync } from 'expo-haptics';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { deviceStorage } from '../storage/device-storage';
import { createPreferencesStore } from './preferences-store';

export const preferencesStore = createPreferencesStore(deviceStorage);
export const supportsHaptics = Platform.OS === 'android' || Platform.OS === 'ios';

export function usePreferences() {
  const snapshot = useSyncExternalStore(preferencesStore.subscribe, preferencesStore.getSnapshot);
  useEffect(() => { void preferencesStore.load(); }, []);
  return snapshot;
}

export function playHapticFeedback() {
  if (!supportsHaptics || !preferencesStore.getSnapshot().preferences.haptics) return;
  const feedback = Platform.OS === 'android'
    ? performAndroidHapticsAsync(AndroidHaptics.Confirm)
    : notificationAsync(NotificationFeedbackType.Success);
  void feedback.catch(() => {
    // Haptics are optional and should never interrupt settings or results.
  });
}
