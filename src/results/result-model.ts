import { getScoreboard } from '../game/selectors.ts';
import { ELIMINATION_SCORE } from '../game/scoring.ts';
import type { GameState, Transition } from '../game/types.ts';

export function roundResults(state: GameState | null) {
  if (state?.phase !== 'round-over' || !state.roundResult) return null;
  const result = state.roundResult;
  const players = getScoreboard(state).map(player => {
    const score = result.scores.find(entry => entry.playerId === player.id);
    return {
      ...player,
      roundPoints: score?.points,
      protected: player.id === result.winnerId && player.total >= ELIMINATION_SCORE && !player.eliminated,
      newlyEliminated: score?.eliminated === true,
    };
  });
  const winner = players.find(player => player.id === result.winnerId);
  return winner?.roundPoints !== undefined
    ? { round: state.round, winner: { ...winner, roundPoints: winner.roundPoints }, players }
    : null;
}

export function matchResults(state: GameState | null) {
  if (state?.phase !== 'match-over') return null;
  const players = getScoreboard(state);
  const winner = players.find(player => player.id === state.matchWinnerId);
  const human = state.players.find(player => player.kind === 'human');
  if (!winner) return null;
  return {
    winner, human, didWin: human?.id === winner.id,
    players: [...players].sort((a, b) =>
      Number(b.id === winner.id) - Number(a.id === winner.id) || a.total - b.total),
  };
}

export function scoreProgress(total: number) {
  return Math.min(ELIMINATION_SCORE, Math.max(0, total)) / ELIMINATION_SCORE;
}

export function nextRoundAccepted(transition: Transition | null, revision: number, round: number) {
  return transition?.ok === true && transition.state.revision === revision + 1 &&
    transition.events.some(event => event.type === 'ROUND_STARTED' && event.round === round + 1);
}
