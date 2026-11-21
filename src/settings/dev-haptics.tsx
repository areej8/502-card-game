import {
  AndroidHaptics, impactAsync, ImpactFeedbackStyle,
  notificationAsync, NotificationFeedbackType, performAndroidHapticsAsync,
} from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { colors, fonts, spacing, surface } from '../components/theme';
import { ResultNote } from '../results/result-view';

const androidHapticType = Platform.OS === 'android' && Platform.Version >= 30
  ? AndroidHaptics.Confirm
  : AndroidHaptics.Long_Press;

const tests = [
  { label: 'Impact · Heavy', run: () => impactAsync(ImpactFeedbackStyle.Heavy) },
  { label: 'Notification · Success', run: () => notificationAsync(NotificationFeedbackType.Success) },
  {
    label: androidHapticType === AndroidHaptics.Confirm ? 'Android haptic · Confirm' : 'Android haptic · Long press',
    run: () => performAndroidHapticsAsync(androidHapticType),
  },
  { label: 'Vibration · 500 ms', run: () => Vibration.vibrate(500) },
];

export function DevHaptics() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Choose a test to run.');

  async function runTest(test: typeof tests[number]) {
    setBusy(true);
    setStatus(`${test.label} · Invoked…`);
    try {
      await test.run();
      setStatus(`${test.label} · Request completed. Check what you felt on the phone.`);
    } catch (error) {
      setStatus(`${test.label} · Error · ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>Haptic diagnostics (dev)</Text>
      <ResultNote>These tests run independently of the Haptic feedback setting.</ResultNote>
      {tests.map(test => (
        <Pressable key={test.label} accessibilityRole="button" android_disableSound
          disabled={busy} accessibilityState={{ disabled: busy }} onPress={() => void runTest(test)}
          style={({ pressed }) => [surface.outline, styles.button, pressed && styles.pressed]}>
          <Text style={styles.label}>{test.label}</Text>
        </Pressable>
      ))}
      <View accessibilityLiveRegion="polite">
        <ResultNote>{status}</ResultNote>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.small },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 18 },
  button: { minHeight: 48, justifyContent: 'center', padding: spacing.small, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.cream },
  label: { color: colors.ink, fontFamily: fonts.bold },
});
