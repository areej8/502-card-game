import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSizes, surface } from './theme';

export type PlayerAvatarProps = { name: string; color?: string; active?: boolean; size?: number };

export function PlayerAvatar({ name, color = colors.teal, active = false, size = 46 }: PlayerAvatarProps) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0] ?? '').join('').toUpperCase();
  const circle = { borderRadius: size / 2 };
  return (
    <View accessible accessibilityLabel={name} accessibilityState={{ selected: active }} style={{ width: size, height: size }}>
      <View style={[surface.shadow, circle]} />
      <View style={[surface.outline, circle, styles.face, { backgroundColor: active ? colors.yellow : color }]}>
        <Text allowFontScaling={false} style={styles.label}>{initials}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.ink, fontFamily: fonts.bold, fontSize: fontSizes.body },
});
