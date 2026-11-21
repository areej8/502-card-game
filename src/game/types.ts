export const suits = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Suit = typeof suits[number];
export type Rank = typeof ranks[number];
export type CardId = `${Rank}-${Suit}`;
export type Card = Readonly<{ id: CardId; rank: Rank; suit: Suit }>;
export type PlayerConfig = Readonly<{ id: string; name: string; kind: 'human' | 'bot' }>;
export type Player = PlayerConfig & Readonly<{ hand: readonly Card[]; total: number; eliminated: boolean }>;
export type Effect = Readonly<{ kind: 'two'; count: number } | { kind: 'ace'; count: 5 } | { kind: 'skip' }>;
export type RoundScore = Readonly<{ playerId: string; points: number; total: number; eliminated: boolean }>;
export type RoundResult = Readonly<{ winnerId: string; scores: readonly RoundScore[] }>;
export type Phase = 'turn' | 'choose-suit' | 'round-over' | 'match-over';
export type RandomStep = (seed: number) => Readonly<{ value: number; seed: number }>;

export type GameState = Readonly<{
  revision: number;
  phase: Phase;
  round: number;
  seed: number;
  players: readonly Player[];
  currentPlayerId: string | null;
  drawPile: readonly Card[];
  discardPile: readonly Card[];
  demandedSuit: Suit | null;
  pending: Effect | null;
  roundResult: RoundResult | null;
  matchWinnerId: string | null;
}>;

type SetupPayload = Readonly<{
  revision: number;
  players: readonly PlayerConfig[];
  seed: number;
}>;
export type SetupAction = SetupPayload & ({ type: 'START_GAME' } | { type: 'RESTART_GAME' });
export type TurnCommand =
  | { type: 'PLAY_CARD'; cardId: CardId }
  | { type: 'DRAW_CARD' }
  | { type: 'ACCEPT_EFFECT' }
  | { type: 'CHOOSE_SUIT'; suit: Suit };
export type TurnAction = Readonly<TurnCommand & { playerId: string; revision: number }>;
export type GameAction = SetupAction | TurnAction | Readonly<{ type: 'START_NEXT_ROUND'; revision: number }>;

export type GameEvent =
  | { type: 'ROUND_STARTED'; round: number; playerId: string }
  | { type: 'CARD_PLAYED'; playerId: string; cardId: CardId }
  | { type: 'CARDS_DRAWN'; playerId: string; count: number; requested: number }
  | { type: 'TURN_SKIPPED'; playerId: string }
  | { type: 'SUIT_CHOSEN'; playerId: string; suit: Suit }
  | { type: 'ROUND_ENDED'; result: RoundResult }
  | { type: 'MATCH_ENDED'; winnerId: string };

export type ActionError = 'stale-action' | 'invalid-phase' | 'invalid-setup' | 'out-of-turn' | 'invalid-card' | 'invalid-suit' | 'illegal-move';
export type Transition =
  | { ok: true; state: GameState; events: readonly GameEvent[] }
  | { ok: false; state: GameState | null; error: ActionError };
