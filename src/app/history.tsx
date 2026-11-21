import { router, useFocusEffect } from 'expo-router';
import { Frown } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, NeoButton, ScreenContainer, surface } from '../components/club-ui';
import { spacing } from '../components/theme';
import { history } from '../history/history';
import type { MatchRecord } from '../history/history-store';
import { routes } from '../navigation/routes';
import { ResultHeading, ResultNote } from '../results/result-view';

const DevFirebaseTest = __DEV__
  ? (require('../history/dev-firebase-test') as typeof import('../history/dev-firebase-test')).DevFirebaseTest
  : null;

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function HistoryRow({ record }: { record: MatchRecord }) {
  const won = record.outcome === 'win';
  return (
    <View style={[surface.outline, styles.card]}>
      <View style={styles.row}>
        <Text style={[surface.outline, styles.badge, { backgroundColor: won ? colors.teal : colors.pink }]}>
          {won ? 'WIN' : 'LOSS'}
        </Text>
        <ResultNote>{dateFormat.format(record.completedAt)}</ResultNote>
      </View>
      <Text style={styles.winner}>{record.winnerName} won</Text>
      <ResultNote>Your score · {record.score} points</ResultNote>
      <ResultNote>{record.playerCount} players · {record.roundCount} rounds</ResultNote>
    </View>
  );
}

export default function HistoryScreen() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [records, setRecords] = useState<MatchRecord[]>([]);
  const [syncFailed, setSyncFailed] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setStatus('loading');
    void history.list().then(result => {
      if (!active) return;
      setRecords(result.records);
      setSyncFailed(result.syncFailed);
      setStatus('ready');
    }, () => {
      if (active) setStatus('error');
    });
    return () => { active = false; };
  }, [attempt]));

  const retry = () => setAttempt(current => current + 1);
  return (
    <ScreenContainer>
      <FlatList data={status === 'ready' ? records : []} keyExtractor={record => record.id}
        renderItem={({ item }) => <HistoryRow record={item} />}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <ResultHeading>Match history</ResultHeading>
            {!history.cloudConfigured && <ResultNote>Cloud sync is unavailable. Matches are saved on this device.</ResultNote>}
            {status === 'ready' && syncFailed && <>
              <ResultNote>Could not sync match history. Showing available matches.</ResultNote>
              <NeoButton label="Retry sync" color={colors.yellow} onPress={retry} />
            </>}
            <NeoButton label="Home" color={colors.teal} onPress={() => router.dismissTo(routes.Home)} />
            {DevFirebaseTest && <DevFirebaseTest />}
          </View>
        }
        ListEmptyComponent={status === 'loading' ? <ActivityIndicator accessibilityLabel="Loading match history" /> :
          status === 'error' ? <View style={styles.header}>
            <ResultNote>Could not load match history.</ResultNote>
            <NeoButton label="Retry" color={colors.yellow} onPress={retry} />
          </View> : (
            <View style={[surface.outline, styles.empty]}>
              <Frown size={34} color={colors.ink} />
              <Text style={styles.winner}>No matches yet</Text>
              <ResultNote>Finished matches will appear here.</ResultNote>
            </View>
          )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.gutter, gap: spacing.control, width: '100%', maxWidth: 480, alignSelf: 'center' },
  header: { gap: spacing.control, paddingRight: spacing.shadow },
  card: { padding: spacing.control, gap: spacing.inset, backgroundColor: colors.white },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.small },
  badge: { fontFamily: fonts.bold, paddingHorizontal: spacing.small, color: colors.ink },
  winner: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  empty: { alignItems: 'center', padding: spacing.wide, gap: spacing.small, backgroundColor: colors.yellow },
});
