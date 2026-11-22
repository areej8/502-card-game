/** Chat tab: chronological history of every accepted move, newest at the bottom. */
import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../components/club-ui';
import { useMatchLog, type LogKind } from './match-log';



const kindColor: Record<LogKind, string> = {
  round: colors.yellow, play: colors.white, draw: colors.white,
  skip: colors.pink, suit: colors.purple, end: colors.teal,
};

export function ChatTab() {
  const { entries } = useMatchLog();
const ref = useRef<ComponentRef<typeof ScrollView>>(null);

  return (
    <ScrollView
      ref={ref}
      contentContainerStyle={styles.scroll}
      onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}
      showsVerticalScrollIndicator={false}
    >
      {entries.length === 0 ? <Text style={styles.empty}>Moves will appear here.</Text> : null}
      {entries.map((e) => (
        <View key={e.id} style={[styles.entry, { backgroundColor: kindColor[e.kind] }]}>
          <Text style={[styles.text, e.kind === 'round' && styles.bold]}>{e.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 8, paddingBottom: 8, paddingRight: 2 },
  entry: { borderWidth: 2, borderColor: colors.ink, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12 },
  text: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  bold: { fontFamily: fonts.title },
  empty: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center', paddingTop: 24 },
});