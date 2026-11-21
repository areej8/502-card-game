import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { cardDimensions, colors, fonts, radii, spacing, surface } from './theme';

export type CardBackProps = { size?: 'normal' | 'small'; style?: StyleProp<ViewStyle> };

export function CardBack({ size = 'normal', style }: CardBackProps) {
  const small = size === 'small';
  return (
    <View accessible accessibilityLabel="Face-down card" style={[small ? styles.small : styles.normal, style]}>
      <View style={[surface.shadow, styles.corners]} />
      <View style={[surface.outline, styles.corners, styles.face]}>
        <View style={[surface.outline, styles.mark]}>
          <Text allowFontScaling={false} style={[styles.label, small && styles.smallLabel]}>502</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  normal: { width: cardDimensions.width, height: cardDimensions.height },
  small: { width: cardDimensions.width * cardDimensions.smallScale, height: cardDimensions.height * cardDimensions.smallScale },
  corners: { borderRadius: radii.card },
  face: { flex: 1, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  mark: { backgroundColor: colors.yellow, borderRadius: radii.inset, paddingHorizontal: spacing.inset },
  label: { color: colors.ink, fontFamily: fonts.title, fontSize: 18 },
  smallLabel: { fontSize: 14 },
});
