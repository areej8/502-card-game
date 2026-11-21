import type { ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { colors, fonts, PlayerAvatar, ScreenContainer, surface } from '../components/club-ui';
import { borders, radii, spacing } from '../components/theme';
import { ELIMINATION_SCORE } from '../game/scoring';
import { scoreProgress, type matchResults, type roundResults } from './result-model';
import { StickerMotion, useResultMotion } from './result-motion';

const avatarColors = [colors.teal, colors.pink, colors.purple, colors.orange, colors.yellow, colors.teal];

export function ResultsPage({ children }: { children: ReactNode }) {
  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.page}>{children}</View>
      </ScrollView>
    </ScreenContainer>
  );
}

export function ResultHeading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function ResultNote({ children }: { children: ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

export function RoundSummary({ results }: { results: NonNullable<ReturnType<typeof roundResults>> }) {
  return <>
    <ResultHeading>Round {results.round} results</ResultHeading>
    <WinnerSticker name={results.winner.name} detail={`Round winner · +${results.winner.roundPoints} points`} />
    <Standings players={results.players} winnerId={results.winner.id} showProgress />
  </>;
}

export function MatchSummary({ results }: { results: NonNullable<ReturnType<typeof matchResults>> }) {
  return <>
    <ResultHeading>{results.didWin ? 'You win!' : 'Game over'}</ResultHeading>
    <WinnerSticker name={results.winner.name} detail={`Match winner · ${results.winner.total} points`}
      celebrate={results.didWin} />
    <Standings players={results.players} winnerId={results.winner.id} />
  </>;
}

function WinnerSticker({ name, detail, celebrate = false }: { name: string; detail: string; celebrate?: boolean }) {
  return (
    <StickerMotion celebrate={celebrate}>
      <View style={styles.sticker}>
        <View style={surface.shadow} />
        <View style={[surface.outline, styles.stickerFace]}>
          <Trophy color={colors.ink} size={24} />
          <View style={styles.identity}>
            <Text style={styles.winner}>{name}</Text>
            <Text style={styles.note}>{detail}</Text>
          </View>
        </View>
      </View>
    </StickerMotion>
  );
}

type Score = {
  id: string;
  name: string;
  total: number;
  eliminated: boolean;
  roundPoints?: number;
  protected?: boolean;
  newlyEliminated?: boolean;
};

function Standings({ players, winnerId, showProgress = false }: {
  players: readonly Score[];
  winnerId: string;
  showProgress?: boolean;
}) {
  const progress = useResultMotion(340);
  return (
    <View style={[surface.outline, styles.table]}>
      {players.map((player, index) => (
        <View key={player.id} style={[styles.row, index > 0 && styles.rowDivider]}>
          <PlayerAvatar name={player.name} color={avatarColors[index % avatarColors.length]}
            active={player.id === winnerId} size={38} />
          <View style={styles.identity}>
            <Text style={styles.name}>{player.name}</Text>
            {player.protected && <Text style={styles.note}>Protected this round</Text>}
            {player.eliminated && <Text style={styles.note}>
              {player.newlyEliminated ? 'Eliminated this round' : 'Eliminated'}
            </Text>}
            {showProgress && (
              <View accessible accessibilityRole="progressbar"
                accessibilityLabel={`${player.name} cumulative score`}
                accessibilityValue={{
                  min: 0, max: ELIMINATION_SCORE,
                  now: Math.min(player.total, ELIMINATION_SCORE), text: `${player.total} points`,
                }}
                style={styles.track}>
                <Animated.View style={{
                  width: `${scoreProgress(player.total) * 100}%`,
                  height: '100%',
                  backgroundColor: player.total > 400 ? colors.orange : colors.teal,
                  transformOrigin: 'left center',
                  transform: progress ? [{ scaleX: progress }] : undefined,
                }} />
              </View>
            )}
          </View>
          <Animated.View style={[styles.score, progress ? {
            opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
          } : undefined]}>
            <Text style={styles.total} accessibilityLabel={`${player.total} total points`}>{player.total}</Text>
            {player.roundPoints !== undefined && <Text style={styles.note}
              accessibilityLabel={`${player.roundPoints} round points`}>+{player.roundPoints}</Text>}
          </Animated.View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: spacing.gutter, paddingTop: 32 },
  page: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: spacing.wide, paddingRight: spacing.shadow },
  heading: { fontFamily: fonts.title, color: colors.ink, fontSize: 29 },
  note: { color: colors.ink, fontFamily: fonts.body, fontSize: 14 },
  sticker: { marginBottom: spacing.small },
  stickerFace: { backgroundColor: colors.yellow, padding: spacing.control, flexDirection: 'row', alignItems: 'center', gap: spacing.control },
  winner: { fontFamily: fonts.title, color: colors.ink, fontSize: 19 },
  table: { backgroundColor: colors.white },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.control, gap: spacing.control },
  rowDivider: { borderTopWidth: 1, borderColor: colors.ink },
  identity: { flex: 1, gap: spacing.inset },
  name: { color: colors.ink, fontFamily: fonts.bold, fontSize: 16 },
  score: { alignItems: 'flex-end' },
  total: { color: colors.ink, fontFamily: fonts.bold, fontSize: 19 },
  track: { height: 12, borderWidth: borders.standard - 1, borderColor: colors.ink, borderRadius: radii.inset, overflow: 'hidden', backgroundColor: colors.cream },
});
