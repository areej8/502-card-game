/**
 * TabBar: bottom GAME / SCORES / CHAT switcher. Tab state is owned by the
 * Gameplay screen so the match controller keeps running on every tab.
 * An orange dot on GAME signals "your turn" while another tab is open.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../components/club-ui';

export type TabKey = 'game' | 'scores' | 'chat';
const tabs: { key: TabKey; label: string }[] = [
  { key: 'game', label: 'GAME' },
  { key: 'scores', label: 'SCORES' },
  { key: 'chat', label: 'CHAT' },
];

export function TabBar({ active, onChange, yourTurn }: {
  active: TabKey; onChange: (tab: TabKey) => void; yourTurn: boolean;
}) {
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {tabs.map((t, i) => {
        const selected = t.key === active;
        return (
          <Pressable
            key={t.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(t.key)}
            style={[styles.tab, i > 0 && styles.divider, { backgroundColor: selected ? colors.yellow : colors.white }]}
          >
            <Text style={styles.label}>{t.label}</Text>
            {t.key === 'game' && yourTurn && !selected ? <View style={styles.dot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderWidth: 3, borderColor: colors.ink, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.white },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  divider: { borderLeftWidth: 3, borderLeftColor: colors.ink },
  label: { fontFamily: fonts.title, fontSize: 16, color: colors.ink },
  dot: { position: 'absolute', top: 8, right: 14, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.orange, borderWidth: 2, borderColor: colors.ink },
});