import type { Href } from 'expo-router';
import type { GameState } from '../game/types';

export const routes = {
  Home: '/',
  Rules: '/rules',
  GameSetup: '/game-setup',
  Gameplay: '/gameplay',
  RoundResults: '/round-results',
  GameOver: '/game-over',
  History: '/history',
  Settings: '/settings',
} as const satisfies Record<string, Href>;

export type ScreenName = keyof typeof routes;
export type ScreenPath = typeof routes[ScreenName];
export type ScreenParams = Record<ScreenName, undefined>;

export function gameplayRedirect(phase: GameState['phase'] | undefined) {
  if (!phase) return routes.Home;
  if (phase === 'round-over') return routes.RoundResults;
  if (phase === 'match-over') return routes.GameOver;
  return null;
}
