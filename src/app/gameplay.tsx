import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, PlayingCard, ScreenContainer } from '../components/club-ui';
import { useGame } from '../game/game-context';
import { liveRoutes } from '../navigation/routes';
import { Hand } from '../features/gameplay/hand';

export default function GameplayScreen() {
  const { state } = useGame();

  // Route guard: no match => go Home (no restart dispatched).
  useEffect(() => {
    if (!state) router.replace(liveRoutes.Home);
  }, [state]);

  if (!state) return null;
  const human = state.players.find((p) => p.kind === 'human');

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text style={styles.text}>Round {state.round} · phase: {state.phase}</Text>
        <Text style={styles.text}>Turn: {state.currentPlayerId}</Text>
        {state.players.map((p) => (
          <Text key={p.id} style={styles.text}>{p.name}: {p.hand.length} cards</Text>
        ))}
        <Hand cards={human?.hand ?? []} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 23, gap: 8 },
  text: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  hand: { gap: 8, paddingVertical: 16, paddingRight: 8 },
});