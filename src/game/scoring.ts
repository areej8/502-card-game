import type { Card, Player, RoundResult } from './types.ts';

export const ELIMINATION_SCORE = 502;

export function cardPoints(card: Card): number {
  if (card.id === '7-hearts' || card.id === 'A-spades') return 100;
  switch (card.rank) {
    case '2': case '8': case 'J': return 30;
    case 'A': return 20;
    case '10': case 'Q': case 'K': return 10;
    default: return 5;
  }
}

export function scoreRound(players: readonly Player[], winnerId: string) {
  const scores = players.filter(player => !player.eliminated).map(player => {
    const points = player.hand.reduce((sum, card) => sum + cardPoints(card), 0);
    return { playerId: player.id, points, total: player.total + points };
  });

  const everyoneOver = scores.every(score => score.total >= ELIMINATION_SCORE);
  // Prefer the protected round winner in a lowest-total tie, then use seating order.
  const lowest = scores.reduce((best, score) =>
    score.total < best.total || (score.total === best.total && score.playerId === winnerId) ? score : best);
  const completed = scores.map(score => ({
    ...score,
    eliminated: score.total >= ELIMINATION_SCORE && score.playerId !== winnerId &&
      !(everyoneOver && score.playerId === lowest.playerId),
  }));
  const eligible = completed.filter(score => !score.eliminated);
  const matchWinnerId = everyoneOver ? lowest.playerId : eligible.length === 1 ? eligible[0].playerId : null;
  const result: RoundResult = { winnerId, scores: completed };
  const updated = players.map(player => {
    const score = completed.find(entry => entry.playerId === player.id);
    return score ? { ...player, total: score.total, eliminated: score.eliminated } : player;
  });
  return { players: updated, result, matchWinnerId };
}
