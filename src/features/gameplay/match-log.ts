/**
 * Match history store. Turns the engine's accepted-transition events into
 * (a) a readable move log for the Chat tab and (b) per-round score records
 * for the Scores tab. Lives outside React so history survives navigation.
 * Resets automatically when a new match starts (ROUND_STARTED, round 1).
 */
import { useEffect, useSyncExternalStore } from 'react';
import { useGame } from '../../game/game-context';
import type { Rank, RoundResult, Suit, Transition } from '../../game/types';

export type LogKind = 'round' | 'play' | 'draw' | 'skip' | 'suit' | 'end';
export type LogEntry = { id: number; round: number; kind: LogKind; text: string };
export type RoundRecord = { round: number; result: RoundResult };
type Snapshot = { entries: readonly LogEntry[]; rounds: readonly RoundRecord[] };

export const suitSymbol: Record<Suit, string> = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };

let snapshot: Snapshot = { entries: [], rounds: [] };
let nextId = 1;
let currentRound = 1;
const listeners = new Set<() => void>();
const seen = new WeakSet<object>(); // each transition is recorded once

function cardLabel(cardId: string): string {
  const [rank, suit] = cardId.split('-') as [Rank, Suit];
  return `${rank}${suitSymbol[suit]}`;
}

function recordTransition(t: Transition) {
  if (!t.ok || seen.has(t)) return;
  seen.add(t);

  const name = (id: string) => t.state.players.find((p) => p.id === id)?.name ?? 'Player';
  let { entries, rounds } = snapshot;
  const add = (kind: LogKind, text: string) => {
    entries = [...entries, { id: nextId++, round: currentRound, kind, text }];
  };

  for (const e of t.events) {
    switch (e.type) {
      case 'ROUND_STARTED':
        if (e.round === 1) { entries = []; rounds = []; }
        currentRound = e.round;
        add('round', `Round ${e.round} begins. ${name(e.playerId)} goes first.`);
        break;
      case 'CARD_PLAYED':
        add('play', `${name(e.playerId)} played ${cardLabel(e.cardId)}`);
        break;
      case 'CARDS_DRAWN':
        add('draw', `${name(e.playerId)} drew ${e.count} card${e.count === 1 ? '' : 's'}` +
          (e.count < e.requested ? ` (only ${e.count} of ${e.requested} available)` : ''));
        break;
      case 'TURN_SKIPPED':
        add('skip', `${name(e.playerId)} had no 8, turn skipped`);
        break;
      case 'SUIT_CHOSEN':
        add('suit', `${name(e.playerId)} demands ${suitSymbol[e.suit]}`);
        break;
      case 'ROUND_ENDED':
        rounds = [...rounds, { round: currentRound, result: e.result }];
        add('end', `Round ${currentRound} over. ${name(e.result.winnerId)} wins the round.`);
        break;
      case 'MATCH_ENDED':
        add('end', `Match over. ${name(e.winnerId)} wins the match.`);
        break;
    }
  }

  snapshot = { entries, rounds };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useMatchLog(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

/** Keep logging while the results screens own the transition to the next round. */
export function RecordMatchLog() {
  const { lastTransition } = useGame();
  useEffect(() => {
    if (lastTransition) recordTransition(lastTransition);
  }, [lastTransition]);
  return null;
}
