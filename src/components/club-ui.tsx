import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSizes, hardShadowOffset, spacing, surface } from './theme';

export { colors, fonts, surface } from './theme';
export { PlayingCard, type PlayingCardProps } from './playing-card';
export { CardBack, type CardBackProps } from './card-back';
export { PlayerAvatar, type PlayerAvatarProps } from './player-avatar';
export { ScreenContainer, type ScreenContainerProps } from './screen-container';

export type NeoButtonProps = {
  label: string;
  color: string;
  icon?: ReactNode;
  onPress: () => void;
  disabled?: boolean;
};

export function NeoButton({ label, color, icon, onPress, disabled = false }: NeoButtonProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      disabled={disabled} accessibilityState={{ disabled }}>
      {({ pressed }) => (
        <>
          {!pressed && <View style={surface.shadow} />}
          <View style={[
            surface.outline, styles.button, { backgroundColor: color },
            pressed && styles.pressed,
            disabled && styles.disabled,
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
    justifyContent: 'space-between', paddingHorizontal: spacing.wide, paddingVertical: spacing.control, gap: spacing.control,
  },
  pressed: { transform: [{ translateX: hardShadowOffset }, { translateY: hardShadowOffset }] },
  disabled: { opacity: 0.65 },
  label: { flexShrink: 1, color: colors.ink, fontFamily: fonts.bold, fontSize: fontSizes.body },
});
