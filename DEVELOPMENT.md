# Shared foundation

Run `npm test` with Node 24, then `npx tsc --noEmit` and `npx expo install --check`. For a manual smoke test, run `npx expo start --go`, scan the QR code in Expo Go, then open Rules, scroll, return Home, and check that Play and Settings still show their existing alerts. Check the four-card fan and button outlines on a narrow screen.

## Navigation

Use Expo Router and import `routes` and `liveRoutes` from `src/navigation/routes.ts`. The table reserves paths for future route files. Only Home and Rules are live today. Each route takes no parameters and reads match data from the provider.

| Screen | Path | File under `src/app` |
|---|---|---|
| Home | `/` | `index.tsx` |
| Rules | `/rules` | `rules.tsx` |
| GameSetup | `/game-setup` | `game-setup.tsx` |
| Gameplay | `/gameplay` | `gameplay.tsx` |
| RoundResults | `/round-results` | `round-results.tsx` |
| GameOver | `/game-over` | `game-over.tsx` |
| History | `/history` | `history.tsx` |
| Settings | `/settings` | `settings.tsx` |

Add a route to `liveRoutes` when its file exists. The root layout owns the single `GameProvider` above the Stack. Route pushes, replaces, and backs share the same in-memory match. An app reload starts a new provider. Never key or mount a provider by route, player, revision, or round.

## Game state and commands

Use `GameState`, `GameAction`, `TurnAction`, `Transition` and selectors from `src/game`, and `useGame()` from `src/game/game-context`. State includes `revision`, `phase`, players, piles, the current player, demanded suit, pending effect, round result, and match winner.

- From setup, dispatch `START_GAME` with `revision: 0`, ordered player configs and an integer seed. If a match already exists, starting a new match uses `RESTART_GAME` with its current revision.
- In `turn`, use `legalActions` for `PLAY_CARD`, `DRAW_CARD`, and `ACCEPT_EFFECT`. In `choose-suit`, render the `CHOOSE_SUIT` actions for the Jack's player. Submit the action from the current render with its revision and player ID intact. Do not recompute a stale action's revision. Each accepted action advances the revision. Rejections expose their reason through `lastTransition`.
- Read `activePlayer`, `playableCards`, `currentPenalty`, `scoreboard`, `topDiscard`, and `legalActions` from the context. Automatic skips are emitted in the same transition as the 8 play, so follow the resulting active player rather than assuming the next seat.
- Use `getBotDecision(state)` and dispatch its returned action once for the current revision. Advance bots only while Gameplay owns the turn. A bot may need a separate suit-choice action after a Jack.
- Route to RoundResults when the phase is `round-over`. Read `roundResult` before dispatching `START_NEXT_ROUND`, which clears it and deals the new round. Route to GameOver when the phase is `match-over` and display `matchWinnerId`, even if the scoreboard still shows a protected round winner as eligible. Route guards should handle missing state or the wrong phase through navigation, without dispatching a restart.

Rule evidence and edge-case decisions are in [the engine README](src/game/README.md).

## Shared UI

Import these components and their prop types from `src/components/club-ui`. Import colors, fonts, font sizes, spacing, radii, borders and shadow offset from `src/components/theme`.

| Component | Props |
|---|---|
| `NeoButton` | `label`, `color`, `onPress`, optional `icon`, `disabled` |
| `PlayingCard` | Engine `card: Card`, optional `size` (`normal` or `small`), `scale`, `selected`, `disabled`, `onPress`, `style` |
| `CardBack` | Optional `size` (`normal` or `small`), `style` |
| `PlayerAvatar` | `name`, optional `color`, `active`, `size` |
| `ScreenContainer` | `children`, optional safe-area `edges` and layout `style` |

Compose `PlayingCard` size, selection and disabled states independently. Its caller passes legal/disabled state from the engine. Keep room for the hard shadow when laying out cards.

## Suggested ownership

- **Developer A** owns setup and gameplay routes and their feature-local components. Own bot scheduling, card interactions, and suit selection in the screen layer using the shared commands.
- **Developer B** owns round-results and game-over routes and their feature-local components. Use engine results for score display and next-round actions. Take History and Settings when those features are scheduled.
- Coordinate edits to the root layout, route registry, theme, shared components and engine contracts. Keep rules changes and their tests in a separate review.
