import { Redirect, router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { colors, NeoButton } from '../components/club-ui';
import { useGame } from '../game/game-context';
import { routes } from '../navigation/routes';
import { useRouteAvailable } from '../navigation/use-route-available';
import { nextRoundAccepted, roundResults } from '../results/result-model';
import { ResultHeading, ResultNote, ResultsPage, RoundSummary } from '../results/result-view';

export default function RoundResultsScreen() {
  const { state, dispatch, lastTransition } = useGame();
  const isFocused = useIsFocused();
  const gameplayAvailable = useRouteAvailable(routes.Gameplay);
  const pending = useRef<{ revision: number; round: number; previous: typeof lastTransition } | null>(null);
  const navigating = useRef(false);
  const [continuing, setContinuing] = useState(false);
  const [failed, setFailed] = useState(false);
  const results = roundResults(state);

  useEffect(() => {
    const request = pending.current;
    if (!request || navigating.current || !isFocused || request.previous === lastTransition) return;
    pending.current = null;
    if (nextRoundAccepted(lastTransition, request.revision, request.round)) {
      navigating.current = true;
      router.replace(routes.Gameplay);
    } else {
      setContinuing(false);
      setFailed(true);
    }
  }, [isFocused, lastTransition]);

  if (state?.phase === 'match-over') return isFocused ? <Redirect href={routes.GameOver} /> : null;
  if (!results || !state) {
    if (continuing) return null;
    return (
      <ResultsPage>
        <ResultHeading>Round results unavailable</ResultHeading>
        <NeoButton label="Home" color={colors.teal} onPress={() => router.dismissTo(routes.Home)} />
      </ResultsPage>
    );
  }

  function startNextRound() {
    if (!state || pending.current || navigating.current || !gameplayAvailable) return;
    pending.current = { revision: state.revision, round: state.round, previous: lastTransition };
    setContinuing(true);
    setFailed(false);
    dispatch({ type: 'START_NEXT_ROUND', revision: state.revision });
  }

  return (
    <ResultsPage>
      <RoundSummary results={results} />
      {failed && <ResultNote>The next round could not start. Try again.</ResultNote>}
      {!gameplayAvailable && <ResultNote>Gameplay is unavailable in this build.</ResultNote>}
      <NeoButton label="Next round" color={colors.orange} onPress={startNextRound}
        disabled={continuing || !gameplayAvailable} />
      <NeoButton label="Home" color={colors.teal} onPress={() => router.dismissTo(routes.Home)} />
    </ResultsPage>
  );
}
