import { suits, type Card, type Effect, type GameState, type Suit, type TurnAction } from './types.ts';

export function matchesCard(card: Card, discard: Card): boolean {
  return card.rank === discard.rank || card.suit === discard.suit;
}

export function canPlayCard(card: Card, discard: Card, pending: Effect | null, demandedSuit: Suit | null): boolean {
  switch (pending?.kind) {
    case 'two': return card.rank === '2';
    case 'ace': return card.rank === 'A';
    case 'skip': return card.rank === '8';
  }
  if (card.rank === 'J' || card.id === '7-hearts') return true;
  return demandedSuit ? card.suit === demandedSuit : matchesCard(card, discard);
}

export function effectAfterPlay(card: Card, pending: Effect | null): Effect | null {
  if (card.rank === '2') return { kind: 'two', count: (pending?.kind === 'two' ? pending.count : 0) + 2 };
  if (card.id === 'A-spades' || pending?.kind === 'ace') return { kind: 'ace', count: 5 };
  if (card.rank === '8') return { kind: 'skip' };
  return null;
}

export function getLegalActions(state: GameState): readonly TurnAction[] {
  const player = state.players.find(candidate => candidate.id === state.currentPlayerId);
  if (!player || player.eliminated) return [];
  const actor = { playerId: player.id, revision: state.revision };
  if (state.phase === 'choose-suit') return suits.map(suit => ({ ...actor, type: 'CHOOSE_SUIT', suit }));
  if (state.phase !== 'turn') return [];

  const discard = state.discardPile[state.discardPile.length - 1];
  const plays: TurnAction[] = player.hand
    .filter(card => canPlayCard(card, discard, state.pending, state.demandedSuit))
    .map(card => ({ ...actor, type: 'PLAY_CARD', cardId: card.id }));
  return [...plays, { ...actor, type: state.pending ? 'ACCEPT_EFFECT' : 'DRAW_CARD' }];
}
