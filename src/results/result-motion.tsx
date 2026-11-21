import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../components/theme';
import { usePreferences } from '../settings/preferences';

function useReducedMotion() {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let current = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (current && !changed) setReduced(value);
    }, () => {});
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

export function useResultMotion(duration: number) {
  const { preferences, ready } = usePreferences();
  const reduced = useReducedMotion();
  const enabled = ready && preferences.animations && reduced === false;
  const [progress] = useState(() => new Animated.Value(0));
  const started = useRef(false);

  useEffect(() => {
    if (!ready || reduced === null) return;
    if (!enabled || started.current) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false,
    });
    animation.start(({ finished }) => { if (finished) started.current = true; });
    return () => animation.stop();
  }, [duration, enabled, progress, ready, reduced]);

  return enabled ? progress : null;
}

const pieces = [colors.teal, colors.pink, colors.purple, colors.orange, colors.yellow];

export function StickerMotion({ children, celebrate }: { children: ReactNode; celebrate: boolean }) {
  const progress = useResultMotion(celebrate ? 640 : 300);
  const entrance = progress?.interpolate({ inputRange: [0, celebrate ? 0.6 : 1], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <View>
      <Animated.View style={entrance ? {
        opacity: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
        transform: [
          { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
          { scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
        ],
      } : undefined}>{children}</Animated.View>
      {celebrate && progress && <View pointerEvents="none" accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants" style={styles.confetti}>
        {Array.from({ length: 10 }, (_, index) => (
          <Animated.View key={index} style={[styles.piece, {
            backgroundColor: pieces[index % pieces.length],
            left: `${10 + index * 8}%`,
            opacity: progress.interpolate({ inputRange: [0, 0.2, 0.55, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, (index - 4.5) * 8] }) },
              { translateY: progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, -18 - index % 3 * 8, 24] }) },
              { rotate: `${index * 31}deg` },
            ],
          }]} />
        ))}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  confetti: StyleSheet.absoluteFill,
  piece: { position: 'absolute', top: 2, width: 7, height: 10, borderRadius: 2 },
});
