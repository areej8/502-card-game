import { StyleSheet } from 'react-native';

export const colors = {
  cream: '#FFF1C9', ink: '#1A1A1A', white: '#FFFFFF', orange: '#FF6B35',
  teal: '#2EC4B6', yellow: '#FFD23F', purple: '#9B5DE5', pink: '#FF8FAB',
  red: '#CB3038', decoration: '#E5D7AB',
} as const;

export const fonts = { title: 'Bungee_400Regular', body: 'SpaceGrotesk_500Medium', bold: 'SpaceGrotesk_700Bold' } as const;
export const fontSizes = { caption: 14, body: 15, sectionTitle: 18 } as const;
export const spacing = { shadow: 4, inset: 5, small: 8, compact: 10, stack: 11, control: 12, section: 15, wide: 17, gutter: 23 } as const;
export const radii = { inset: 8, badge: 10, card: 11, surface: 14 } as const;
export const borders = { standard: 3 } as const;
export const hardShadowOffset = spacing.shadow;
export const cardDimensions = { width: 85, height: 124, smallScale: 0.72 } as const;

export const surface = StyleSheet.create({
  outline: { borderWidth: borders.standard, borderColor: colors.ink, borderRadius: radii.surface },
  shadow: {
    position: 'absolute', top: hardShadowOffset, left: hardShadowOffset,
    right: -hardShadowOffset, bottom: -hardShadowOffset,
    borderRadius: radii.surface, backgroundColor: colors.ink,
  },
});
