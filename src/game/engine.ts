import { createDeck, deal, drawCards, isOpeningDiscard, openDiscard, replenish, seededRandom, shuffle } from './deck.ts';
import { canPlayCard, effectAfterPlay } from './rules.ts';
import { scoreRound } from './scoring.ts';
import { suits, type ActionError, type GameAction, type GameEvent, type GameState, type Player, type RandomStep, type SetupAction, type Transition } from './types.ts';

function validSetup({ players, seed }: SetupAction): boolean {
  return Number.isSafeInteger(seed) && players.length >= 2 && players.length <= 6 &&
    new Set(players.map(player => player.id)).size === players.length &&
    players.every(player => player.id.trim() && player.name.trim() && (player.kind === 'human' || player.kind === 'bot'));
}

function beginRound(players: readonly Player[], starter: string, round: number, seed: number, revision: number, random: RandomStep): Transition {
  const deck = createDeck();
  const dealtCount = players.filter(player => !player.eliminated).length * 7;
  let shuffled = shuffle(deck, seed, random);
  for (let retry = 0; retry < 7 && !shuffled.cards.slice(dealtCount).some(isOpeningDiscard); retry++) {
    shuffled = shuffle(deck, shuffled.seed, random);
  }
  if (!shuffled.cards.slice(dealtCount).some(isOpeningDiscard)) {
    // A repeating random source can exhaust retries. Swap before dealing any hands.
    const legal = shuffled.cards.findIndex(isOpeningDiscard);
    [shuffled.cards[legal], shuffled.cards[dealtCount]] = [shuffled.cards[dealtCount], shuffled.cards[legal]];
  }
  const dealt = deal(shuffled.cards, players);
  const opening = openDiscard(dealt.rest);
  return {
    ok: true,
    state: {
      revision, phase: 'turn', round, seed: shuffled.seed, players: dealt.players,
      currentPlayerId: starter, drawPile: opening.drawPile, discardPile: [opening.discard],
      pending: null, demandedSuit: null, roundResult: null, matchWinnerId: null,
    },
    events: [{ type: 'ROUND_STARTED', round, playerId: starter }],
  };
}

function nextPlayer(state: GameState, from: string): string {
  const active = state.players.filter(player => !player.eliminated);
  return active[(active.findIndex(player => player.id === from) + 1) % active.length].id;
}

function nextStarter(state: GameState): string {
  const result = state.roundResult!;
  const active = result.scores.filter(score => !score.eliminated);
  return active.reduce((best, score) =>
    score.points < best.points || (score.points === best.points && score.playerId === result.winnerId)
      ? score : best).playerId;
}

function receiveCards(state: GameState, playerId: string, count: number, random: RandomStep, events: GameEvent[]): GameState {
  const { drawn, ...piles } = drawCards(state.drawPile, state.discardPile, count, state.seed, random);
  events.push({ type: 'CARDS_DRAWN', playerId, count: drawn.length, requested: count });
  return {
    ...state, ...piles,
    players: state.players.map(player => player.id === playerId ? { ...player, hand: [...player.hand, ...drawn] } : player),
  };
}

function endRound(state: GameState, winnerId: string, events: GameEvent[]): Transition {
  const { players, result, matchWinnerId } = scoreRound(state.players, winnerId);
  events.push({ type: 'ROUND_ENDED', result });
  if (matchWinnerId) events.push({ type: 'MATCH_ENDED', winnerId: matchWinnerId });
  return {
    ok: true,
    state: {
      ...state, players, phase: matchWinnerId ? 'match-over' : 'round-over',
      currentPlayerId: null, pending: null, demandedSuit: null, roundResult: result, matchWinnerId,
    },
    events,
  };
}

/** Dispatch with revision 0 before starting. Each accepted action advances the revision, even across restarts. */
export function applyAction(state: GameState | null, action: GameAction, random: RandomStep = seededRandom): Transition {
  const reject = (error: ActionError): Transition => ({ ok: false, state, error });
  const revision = state?.revision ?? 0;
  if (action.revision !== revision) return reject('stale-action');

  if (action.type === 'START_GAME' || action.type === 'RESTART_GAME') {
    if ((action.type === 'START_GAME') === Boolean(state)) return reject('invalid-phase');
    if (!validSetup(action)) return reject('invalid-setup');
    const players = action.players.map(player => ({ ...player, hand: [], total: 0, eliminated: false }));
    return beginRound(players, players[0].id, 1, action.seed, revision + 1, random);
  }

  if (!state) return reject('invalid-phase');
  if (action.type === 'START_NEXT_ROUND') {
    if (state.phase !== 'round-over') return reject('invalid-phase');
    return beginRound(state.players, nextStarter(state), state.round + 1, state.seed, revision + 1, random);
  }

  if (state.phase !== 'turn' && state.phase !== 'choose-suit') return reject('invalid-phase');
  if (action.playerId !== state.currentPlayerId) return reject('out-of-turn');
  const player = state.players.find(candidate => candidate.id === action.playerId)!;
  const next = nextPlayer(state, player.id);
  const updated = { ...state, revision: revision + 1 };

  if (action.type === 'CHOOSE_SUIT') {
    if (state.phase !== 'choose-suit') return reject('invalid-phase');
    if (!suits.includes(action.suit)) return reject('invalid-suit');
    return {
      ok: true,
      state: { ...updated, phase: 'turn', demandedSuit: action.suit, currentPlayerId: next },
      events: [{ type: 'SUIT_CHOSEN', playerId: player.id, suit: action.suit }],
    };
  }
  if (state.phase !== 'turn') return reject('invalid-phase');

  if (action.type === 'DRAW_CARD' || action.type === 'ACCEPT_EFFECT') {
    if ((action.type === 'ACCEPT_EFFECT') !== Boolean(state.pending)) return reject('illegal-move');
    const events: GameEvent[] = [];
    let resolved = updated;
    if (state.pending?.kind === 'skip') {
      events.push({ type: 'TURN_SKIPPED', playerId: player.id });
    } else {
      resolved = receiveCards(updated, player.id, state.pending?.count ?? 1, random, events);
    }
    return { ok: true, state: { ...resolved, pending: null, currentPlayerId: next }, events };
  }

  if (action.type !== 'PLAY_CARD') return reject('illegal-move');
  const card = player.hand.find(candidate => candidate.id === action.cardId);
  if (!card) return reject('invalid-card');
  const discard = state.discardPile[state.discardPile.length - 1];
  if (!canPlayCard(card, discard, state.pending, state.demandedSuit)) return reject('illegal-move');

  const hand = player.hand.filter(candidate => candidate.id !== card.id);
  const pending = effectAfterPlay(card, state.pending);
  const piles = replenish(state.drawPile, [...state.discardPile, card], state.seed, random);
  const played: GameState = {
    ...updated, pending, demandedSuit: null,
    players: state.players.map(candidate => candidate.id === player.id ? { ...candidate, hand } : candidate),
    ...piles,
  };
  const events: GameEvent[] = [{ type: 'CARD_PLAYED', playerId: player.id, cardId: card.id }];

  if (hand.length === 0 || card.id === '7-hearts') {
    const forcedCount = pending?.kind === 'two' ? pending.count : card.id === 'A-spades' ? 5 : 0;
    const scored = forcedCount ? receiveCards(played, next, forcedCount, random, events) : played;
    return endRound(scored, player.id, events);
  }
  if (card.rank === 'J') return { ok: true, state: { ...played, phase: 'choose-suit' }, events };
  if (pending?.kind === 'skip' && !played.players.some(candidate =>
    candidate.id === next && candidate.hand.some(held => held.rank === '8'))) {
    events.push({ type: 'TURN_SKIPPED', playerId: next });
    return { ok: true, state: { ...played, pending: null, currentPlayerId: nextPlayer(played, next) }, events };
  }
  return { ok: true, state: { ...played, currentPlayerId: next }, events };
}
