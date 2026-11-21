import { useState } from 'react';
import { Modal } from 'react-native';
import { colors, NeoButton } from '../components/club-ui';
import type { GameState } from '../game/types';
import { playHapticFeedback, preferencesStore } from '../settings/preferences';
import { replayResult, resultScenarios, type ResultScenario } from './dev-scenarios';
import { matchResults, roundResults } from './result-model';
import { MatchSummary, ResultHeading, ResultsPage, RoundSummary } from './result-view';

export function DevResultPreview() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const round = roundResults(state);
  const match = matchResults(state);

  function showScenario(scenario: ResultScenario) {
    const result = replayResult(scenario);
    setState(result);
    if (matchResults(result)?.didWin) {
      void preferencesStore.load().then(playHapticFeedback);
    }
  }

  function close() {
    setOpen(false);
    setState(null);
  }

  return <>
    <NeoButton label="Results previews (dev)" color={colors.yellow} onPress={() => setOpen(true)} />
    <Modal visible={open} onRequestClose={close}>
      <ResultsPage>
        {round && <RoundSummary results={round} />}
        {match && <MatchSummary results={match} />}
        {state ? <NeoButton label="All previews" color={colors.teal} onPress={() => setState(null)} /> : <>
          <ResultHeading>Results previews</ResultHeading>
          {(Object.keys(resultScenarios) as ResultScenario[]).map(scenario => (
            <NeoButton key={scenario} label={resultScenarios[scenario].label} color={colors.white}
              onPress={() => showScenario(scenario)} />
          ))}
        </>}
        <NeoButton label="Close" color={colors.teal} onPress={close} />
      </ResultsPage>
    </Modal>
  </>;
}
