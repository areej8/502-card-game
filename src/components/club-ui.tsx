import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const colors = {
  cream: '#FFF1C9', ink: '#1A1A1A', white: '#FFFFFF', orange: '#FF6B35',
  teal: '#2EC4B6', yellow: '#FFD23F', purple: '#9B5DE5', pink: '#FF8FAB', red: '#CB3038',
};

export const fonts = { title: 'Bungee_400Regular', body: 'SpaceGrotesk_500Medium', bold: 'SpaceGrotesk_700Bold' };

export const surface = StyleSheet.create({
  outline: { borderWidth: 3, borderColor: colors.ink, borderRadius: 14 },
  shadow: {
    position: 'absolute', top: 4, left: 4, right: -4, bottom: -4,
    borderRadius: 14, backgroundColor: colors.ink,
  },
});

export function NeoButton({ label, color, icon, onPress }: {
  label: string;
  color: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      {({ pressed }) => (
        <>
          {!pressed && <View style={surface.shadow} />}
          <View style={[
            surface.outline, styles.button, { backgroundColor: color },
            pressed && styles.pressed,
          ]}>
            <Text style={styles.label}>{label.toUpperCase()}</Text>
            {icon}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 17, paddingVertical: 12, gap: 12,
  },
  pressed: { transform: [{ translateX: 4 }, { translateY: 4 }] },
  label: { flexShrink: 1, color: colors.ink, fontFamily: fonts.bold, fontSize: 15 },
});
