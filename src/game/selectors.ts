import { getLegalActions } from './rules.ts';
import type { Card, GameState, Player } from './types.ts';

export function getActivePlayer(state: GameState | null) {
  return state?.players.find(player => player.id === state.currentPlayerId) ?? null;
}

export function getTopDiscard(state: GameState | null) {
  return state?.discardPile[state.discardPile.length - 1] ?? null;
}

export function getCurrentPenalty(state: GameState | null) {
  return state?.pending ?? null;
}

export function getPlayableCards(state: GameState | null): readonly Card[] {
  if (!state) return [];
  const legal = getLegalActions(state);
  return getActivePlayer(state)?.hand.filter(card =>
    legal.some(action => action.type === 'PLAY_CARD' && action.cardId === card.id)) ?? [];
}

export function getScoreboard(state: GameState | null): readonly Pick<Player, 'id' | 'name' | 'total' | 'eliminated'>[] {
  return state?.players.map(({ id, name, total, eliminated }) => ({ id, name, total, eliminated })) ?? [];
}
