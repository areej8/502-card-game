import { Redirect, router, Stack, useIsFocused } from 'expo-router';
import { BackHandler } from 'react-native';
import { useEffect, useRef } from 'react';
import { colors, NeoButton } from '../components/club-ui';
import { useGame } from '../game/game-context';
import { routes } from '../navigation/routes';
import { useRouteAvailable } from '../navigation/use-route-available';
import { matchResults } from '../results/result-model';
import { MatchSummary, ResultHeading, ResultNote, ResultsPage } from '../results/result-view';
import { playHapticFeedback, usePreferences } from '../settings/preferences';

function goHome() {
  router.dismissTo(routes.Home);
}

export default function GameOverScreen() {
  const { state, match } = useGame();
  const focused = useIsFocused();
  const { ready } = usePreferences();
  const feedbackMatch = useRef<string | null>(null);
  const setupAvailable = useRouteAvailable(routes.GameSetup);
  const results = matchResults(state);
  const didWin = results?.didWin === true;

  useEffect(() => {
    if (!focused || !ready || !didWin || !match || feedbackMatch.current === match.id) return;
    feedbackMatch.current = match.id;
    playHapticFeedback();
  }, [didWin, focused, match, ready]);

  useEffect(() => {
    if (!focused) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goHome();
      return true;
    });
    return () => subscription.remove();
  }, [focused]);

  if (state?.phase === 'round-over') return focused ? <Redirect href={routes.RoundResults} /> : null;

  return (
    <ResultsPage>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {results ? <>
        <MatchSummary results={results} />
        {!setupAvailable && <ResultNote>Game setup is unavailable in this build.</ResultNote>}
        <NeoButton label="Play again" color={colors.orange} disabled={!setupAvailable}
          onPress={() => router.dismissTo(routes.GameSetup)} />
      </> : <ResultHeading>Match results unavailable</ResultHeading>}
      <NeoButton label="Home" color={colors.teal} onPress={goHome} />
    </ResultsPage>
  );
}
