import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edges } from 'react-native-safe-area-context';
import { colors } from './theme';

export type ScreenContainerProps = { children: ReactNode; style?: StyleProp<ViewStyle>; edges?: Edges };

export function ScreenContainer({ children, style, edges }: ScreenContainerProps) {
  return <SafeAreaView edges={edges} style={[styles.screen, style]}>{children}</SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
});
