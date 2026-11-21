import { useEffect, useSyncExternalStore } from 'react';
import { Platform, Vibration } from 'react-native';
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
  if (supportsHaptics && preferencesStore.getSnapshot().preferences.haptics) Vibration.vibrate(35);
}
