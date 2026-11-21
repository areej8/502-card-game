import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { applyAction } from './engine.ts';
import { getLegalActions } from './rules.ts';
import { getActivePlayer, getCurrentPenalty, getPlayableCards, getScoreboard, getTopDiscard } from './selectors.ts';
import type { GameAction, GameState, RandomStep, Transition } from './types.ts';

type Session = { state: GameState | null; lastTransition: Transition | null };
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
  const [{ state, lastTransition }, dispatch] = useReducer((session: Session, action: GameAction): Session => {
    const result = applyAction(session.state, action, random);
    return { state: result.state, lastTransition: result };
  }, { state: null, lastTransition: null });

  return (
    <GameContext.Provider value={{
      state, lastTransition, dispatch, activePlayer: getActivePlayer(state),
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
