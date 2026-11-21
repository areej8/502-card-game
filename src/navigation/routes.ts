import type { Href } from 'expo-router';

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