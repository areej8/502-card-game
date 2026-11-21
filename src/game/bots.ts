import { getLegalActions } from './rules.ts';
import { cardPoints } from './scoring.ts';
import { getActivePlayer } from './selectors.ts';
import { suits, type GameState, type TurnAction } from './types.ts';

export function getBotDecision(state: GameState): TurnAction | null {
  const player = getActivePlayer(state);
  if (player?.kind !== 'bot') return null;

  const legal = getLegalActions(state);
  if (state.phase === 'choose-suit') {
    const counts = Object.fromEntries(suits.map(suit =>
      [suit, player.hand.filter(card => card.suit === suit).length]));
    const suit = suits.reduce((best, candidate) => counts[candidate] > counts[best] ? candidate : best);
    return legal.find(action => action.type === 'CHOOSE_SUIT' && action.suit === suit) ?? null;
  }

  const bestCard = player.hand.reduce<typeof player.hand[number] | null>((best, card) => {
    const playable = legal.some(action => action.type === 'PLAY_CARD' && action.cardId === card.id);
    return playable && (!best || cardPoints(card) > cardPoints(best)) ? card : best;
  }, null);
  return legal.find(action => action.type === 'PLAY_CARD' && action.cardId === bestCard?.id) ?? legal.at(-1) ?? null;
}
