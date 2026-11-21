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
} as const;

export type ScreenName = keyof typeof routes;
export type ScreenPath = typeof routes[ScreenName];
export type ScreenParams = Record<ScreenName, undefined>;
export const liveRoutes = {
  Home: routes.Home,
  Rules: routes.Rules,
  RoundResults: routes.RoundResults,
  GameOver: routes.GameOver,
  History: routes.History,
  Settings: routes.Settings,
} satisfies Partial<Record<ScreenName, Href>>;
export type LiveScreenName = keyof typeof liveRoutes;
