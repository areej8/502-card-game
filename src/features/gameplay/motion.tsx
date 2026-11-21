/**
 * EnterMotion: short entrance animation (fade + slide + scale) for cards.
 * Purely decorative: it never dispatches or delays game actions. It is
 * skipped when Settings > animations is off or the system asks to reduce
 * motion. The decision is made once at mount so a card never flashes.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import { usePreferences } from '../../settings/preferences';

// Prewarm so the value is already known when Gameplay mounts.
let cachedReduced: boolean | null = null;
void AccessibilityInfo.isReduceMotionEnabled().then(v => { cachedReduced = v; }, () => {});

function useMotionEnabled() {
  const { preferences, ready } = usePreferences();
  const [reduced, setReduced] = useState<boolean | null>(cachedReduced);
  useEffect(() => {
    let current = true;
    const update = (v: boolean) => { cachedReduced = v; if (current) setReduced(v); };
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    void AccessibilityInfo.isReduceMotionEnabled().then(update, () => {});
    return () => { current = false; sub.remove(); };
  }, []);
  return ready && preferences.animations && reduced === false;
}

type Props = {
  children: ReactNode;
  delay?: number;
  fromY?: number;
  fromScale?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
};

export function EnterMotion({ children, delay = 0, fromY = -40, fromScale = 0.9, duration = 220, style }: Props) {
  const enabled = useMotionEnabled();
  const [animate] = useState(enabled);
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1));

  useEffect(() => {
    if (!animate) return;
    const animation = Animated.timing(progress, {
      toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, delay, duration, progress]);

  return (
    <Animated.View style={[style, {
      opacity: progress,
      transform: [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [fromY, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [fromScale, 1] }) },
      ],
    }]}>
      {children}
    </Animated.View>
  );
}