import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Card } from '../game/types';
import { cardDimensions, colors, fonts, radii, spacing, surface } from './theme';

const glyphs = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
const rankNames: Partial<Record<Card['rank'], string>> = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };

export type PlayingCardProps = {
  card: Card;
  size?: 'normal' | 'small';
  scale?: number;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function PlayingCard({ card, size = 'normal', scale = 1, selected = false, disabled = false, onPress, style }: PlayingCardProps) {
  const factor = scale * (size === 'small' ? cardDimensions.smallScale : 1);
  const glyph = glyphs[card.suit];
  const color = card.suit === 'hearts' || card.suit === 'diamonds' ? colors.red : colors.ink;
  const rank = rankNames[card.rank] ?? card.rank;
  const label = `${rank} of ${card.suit}`;
  const dimensions = { width: cardDimensions.width * factor, height: cardDimensions.height * factor };
  const cornerText = { color, fontSize: 16 * factor, lineHeight: 17 * factor };
  const face = (
    <>
      <View style={[surface.shadow, styles.corners]} />
      <View style={[surface.outline, styles.corners, styles.face, selected && styles.selected, disabled && styles.disabled]}>
        <Text allowFontScaling={false} style={[styles.corner, styles.top, cornerText]}>{card.rank}{'\n'}{glyph}</Text>
        <Text allowFontScaling={false} style={{ color, fontSize: 47 * factor }}>{glyph}</Text>
        <Text allowFontScaling={false} style={[styles.corner, styles.bottom, cornerText]}>{card.rank}{'\n'}{glyph}</Text>
      </View>
    </>
  );
  return onPress ? (
    <Pressable style={[dimensions, style]} onPress={onPress} disabled={disabled}
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }}>
      {face}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} style={[dimensions, style]}>{face}</View>
  );
}

const styles = StyleSheet.create({
  corners: { borderRadius: radii.card },
  face: { flex: 1, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.yellow },
  disabled: { opacity: 0.65 },
  corner: { position: 'absolute', textAlign: 'center', fontFamily: fonts.bold, includeFontPadding: false },
  top: { top: spacing.inset, left: spacing.inset },
  bottom: { bottom: spacing.inset, right: spacing.inset, transform: [{ rotate: '180deg' }] },
});
