import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, NeoButton, surface } from '../components/club-ui';
import { spacing } from '../components/theme';
import { routes } from '../navigation/routes';
import { ResultHeading, ResultNote, ResultsPage } from '../results/result-view';
import { playHapticFeedback, preferencesStore, supportsHaptics, usePreferences } from '../settings/preferences';
import type { Preferences } from '../settings/preferences-store';
import { setMusicMuted, useMusicMuted } from '../audio/music';

function PreferenceRow({ name, label, description, checked }: {
  name: keyof Preferences;
  label: string;
  description: string;
  checked: boolean;
}) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label}
      accessibilityHint={description} accessibilityState={{ checked }}
      android_disableSound={name === 'haptics'}
      onPress={() => {
        const enabled = !preferencesStore.getSnapshot().preferences[name];
        void preferencesStore.set(name, enabled);
        if (name === 'haptics' && enabled) playHapticFeedback();
      }}
      style={({ pressed }) => [surface.outline, styles.row, { backgroundColor: pressed ? colors.cream : colors.white }]}>
      <View style={styles.label}>
        <Text style={styles.title}>{label}</Text>
        <ResultNote>{description}</ResultNote>
      </View>
      <Text accessible={false} style={[surface.outline, styles.value,
        { backgroundColor: checked ? colors.teal : colors.cream }]}>{checked ? 'ON' : 'OFF'}</Text>
    </Pressable>
  );
}
function MusicRow() {
  const muted = useMusicMuted();
  const label = 'Background music';
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label}
      accessibilityHint="Turn the gameplay music on or off"
      accessibilityState={{ checked: !muted }}
      onPress={() => setMusicMuted(!muted)}
      style={({ pressed }) => [surface.outline, styles.row, { backgroundColor: pressed ? colors.cream : colors.white }]}>
      <View style={styles.label}>
        <Text style={styles.title}>{label}</Text>
        <ResultNote>Play music during matches. Applies for this session.</ResultNote>
      </View>
      <Text accessible={false} style={[surface.outline, styles.value,
        { backgroundColor: !muted ? colors.teal : colors.cream }]}>{!muted ? 'ON' : 'OFF'}</Text>
    </Pressable>
  );
}
export default function SettingsScreen() {
  const { preferences, ready, error } = usePreferences();
  return (
    <ResultsPage>
      <ResultHeading>Settings</ResultHeading>
      {!ready && !error && <ResultNote>Loading preferences…</ResultNote>}
      {error && <ResultNote>{ready ? 'Could not save preferences.' : 'Could not load preferences.'}</ResultNote>}
      {error && !ready && <NeoButton label="Retry" color={colors.yellow} onPress={() => void preferencesStore.load()} />}
      {ready && <>
        <PreferenceRow name="animations" label="Results animations"
          description="Animate scores and winner celebrations. System reduced motion takes priority."
          checked={preferences.animations} />
        {supportsHaptics && <PreferenceRow name="haptics" label="Haptic feedback"
          description="Feel a pulse when enabled and after a match win." checked={preferences.haptics} />}
      </>}
      <MusicRow />
      <NeoButton label="Home" color={colors.teal} onPress={() => router.dismissTo(routes.Home)} />
    </ResultsPage>
  );
}


const styles = StyleSheet.create({
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.control, padding: spacing.control },
  label: { flex: 1, gap: spacing.inset },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 18 },
  value: { color: colors.ink, fontFamily: fonts.bold, paddingHorizontal: spacing.small, paddingVertical: spacing.inset },
});
