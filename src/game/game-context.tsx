import { createContext, useCallback, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { applyAction } from './engine.ts';
import { getLegalActions } from './rules.ts';
import { getActivePlayer, getCurrentPenalty, getPlayableCards, getScoreboard, getTopDiscard } from './selectors.ts';
import type { GameAction, GameState, RandomStep, Transition } from './types.ts';

type MatchIdentity = { id: string; completedAt: number | null };
type Session = { state: GameState | null; lastTransition: Transition | null; match: MatchIdentity | null };
type GameContextValue = Session & {
  dispatch: Dispatch<GameAction>;
  activePlayer: ReturnType<typeof getActivePlayer>;
  playableCards: ReturnType<typeof getPlayableCards>;
  currentPenalty: ReturnType<typeof getCurrentPenalty>;
  scoreboard: ReturnType<typeof getScoreboard>;
  topDiscard: ReturnType<typeof getTopDiscard>;
  legalActions: ReturnType<typeof getLegalActions>;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children, random }: { children: ReactNode; random?: RandomStep }) {
  const [{ state, lastTransition, match }, send] = useReducer((session: Session, {
    action, timestamp, matchId,
  }: { action: GameAction; timestamp: number; matchId: string | null }): Session => {
    const result = applyAction(session.state, action, random);
    let match = session.match;
    if (result.ok && matchId) {
      match = { id: matchId, completedAt: null };
    } else if (result.ok && match && result.events.some(event => event.type === 'MATCH_ENDED')) {
      match = { ...match, completedAt: timestamp };
    }
    return { state: result.state, lastTransition: result, match };
  }, { state: null, lastTransition: null, match: null });

  const dispatch = useCallback((action: GameAction) => {
    const timestamp = Date.now();
    const matchId = action.type === 'START_GAME' || action.type === 'RESTART_GAME'
      ? `${timestamp.toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
      : null;
    send({ action, timestamp, matchId });
  }, [send]);

  return (
    <GameContext.Provider value={{
      state, lastTransition, match, dispatch, activePlayer: getActivePlayer(state),
      playableCards: getPlayableCards(state), currentPenalty: getCurrentPenalty(state),
      scoreboard: getScoreboard(state), topDiscard: getTopDiscard(state),
      legalActions: state ? getLegalActions(state) : [],
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame must be used inside GameProvider.');
  return game;
}
