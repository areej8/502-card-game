/** Panel: outlined box with the app's hard offset shadow, reused across all tabs. */
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, surface } from '../../components/club-ui';

export function Panel({ color = colors.white, style, children }: {
  color?: string; style?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  return (
    <View style={style}>
      <View style={surface.shadow} />
      <View style={[surface.outline, { backgroundColor: color }]}>{children}</View>
    </View>
  );
}