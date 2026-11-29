/** Scores tab: current totals plus a round-by-round table from engine results. */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../components/club-ui';
import { useGame } from '../../game/game-context';
import { Panel } from './panel';
import { useMatchLog } from './match-log';

export function ScoresTab() {
  const { state } = useGame();
  const { rounds } = useMatchLog();
  if (!state) return null;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>TOTALS</Text>
      {state.players.map((p) => (
        <Panel key={p.id} color={p.eliminated ? colors.pink : colors.white} style={styles.row}>
          <View style={styles.totalRow}>
            <Text style={styles.name} numberOfLines={1}>
              {p.name}{p.kind === 'human' ? ' (YOU)' : ''}{p.eliminated ? ' · OUT' : ''}
            </Text>
            <Text style={styles.big}>{p.total} PTS</Text>
          </View>
        </Panel>
      ))}

      <Text style={styles.heading}>ROUND HISTORY</Text>
      <Panel style={styles.row}>
        <View style={styles.tableRow}>
          <Text style={[styles.cell, styles.roundCol, styles.head]}>RND</Text>
          {state.players.map((p) => (
            <Text key={p.id} style={[styles.cell, styles.head]} numberOfLines={1}>{p.name}</Text>
          ))}
        </View>
        {rounds.length === 0 ? (
          <Text style={styles.empty}>Rounds appear here once they end.</Text>
        ) : (
          rounds.map((r) => (
            <View key={r.round} style={[styles.tableRow, styles.rowTop]}>
              <Text style={[styles.cell, styles.roundCol]}>{r.round}</Text>
              {state.players.map((p) => {
                const s = r.result.scores.find((x) => x.playerId === p.id);
                const won = r.result.winnerId === p.id;
                return (
                  <View key={p.id} style={[styles.cellBox, won && styles.winner]}>
                    <Text style={styles.cell}>{won ? 'WIN' : `+${s?.points ?? 0}`}</Text>
                    <Text style={styles.sub}>{s?.total ?? 0} total</Text>
                  </View>
                );
              })}
            </View>
          ))
        )}
      </Panel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 12, paddingBottom: 12, paddingRight: 4 },
  heading: { fontFamily: fonts.title, fontSize: 20, color: colors.ink, marginTop: 4 },
  row: { width: '100%' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, gap: 8 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  big: { fontFamily: fonts.title, fontSize: 20, color: colors.ink },
  tableRow: { flexDirection: 'row', alignItems: 'center' },
  rowTop: { borderTopWidth: 2, borderTopColor: colors.ink },
  roundCol: { width: 48, textAlign: 'center' },
  cell: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center', paddingVertical: 8 },
  cellBox: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  winner: { backgroundColor: colors.yellow },
  head: { fontFamily: fonts.title },
  sub: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  empty: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center', padding: 16, borderTopWidth: 2, borderTopColor: colors.ink },
});