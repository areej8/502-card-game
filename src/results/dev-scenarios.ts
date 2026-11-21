import { applyAction, getBotDecision } from '../game/index.ts';
import type { GameState, Player, PlayerConfig } from '../game/types.ts';

export const resultScenarios = {
  emptyHand: { label: 'Empty hand · 2 players', seats: 2, seed: 2, round: 2 },
  hearts: { label: '7 of Hearts · 2 players', seats: 2, seed: 1, round: 1 },
  protected: { label: 'Protection and elimination · 6 players', seats: 6, seed: 1, round: 6 },
  win: { label: 'Human win · 6 players', seats: 6, seed: 1, round: 8 },
  loss: { label: 'Human loss · 2 players', seats: 2, seed: 3, round: 14 },
} as const;

export type ResultScenario = keyof typeof resultScenarios;

export function replayResult(scenario: ResultScenario): GameState {
  const { seats, seed, round } = resultScenarios[scenario];
  const players: PlayerConfig[] = Array.from({ length: seats }, (_, index) => ({
    id: String(index),
    name: index === 0 ? 'You' : `Bot ${index}`,
    kind: 'bot',
  }));
  const start = applyAction(null, { type: 'START_GAME', revision: 0, players, seed });
  if (!start.ok) throw new Error('Could not start the preview match.');

  let state = start.state;
  for (let step = 0; step < 3500; step++) {
    if (state.round === round && state.roundResult) {
      return {
        ...state,
        players: state.players.map((player): Player =>
          player.id === '0' ? { ...player, kind: 'human' } : player),
      };
    }
    const action = state.phase === 'round-over'
      ? { type: 'START_NEXT_ROUND' as const, revision: state.revision }
      : getBotDecision(state);
    if (!action) break;
    const transition = applyAction(state, action);
    if (!transition.ok) throw new Error(`Preview action rejected: ${transition.error}`);
    state = transition.state;
  }
  throw new Error(`Preview did not reach ${scenario}.`);
}
