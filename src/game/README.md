# 502 game engine

Import the pure API from `src/game`. The React adapter is in `src/game/game-context.tsx`.

- Start with `applyAction(null, { type: 'START_GAME', revision: 0, players, seed })`. Players need distinct IDs and a `kind` of `human` or `bot`. Keep the seed and action sequence to replay a match. An optional pure `RandomStep` can replace the default seeded generator.
- Send the current `revision` with every action and the acting `playerId` with every turn action. Reusing an accepted action returns `stale-action`. A rejected action returns the original state. Accepted actions return the next state and ordered events.
- Use `getLegalActions` for controls, including `ACCEPT_EFFECT` while a penalty is active. A Jack pauses play for `CHOOSE_SUIT` unless it ends the round. `getBotDecision` returns one legal action for the current bot, including suit choice when needed. The caller controls when to send it.
- Dispatch `START_NEXT_ROUND` from `round-over` and `RESTART_GAME` with a player list and seed to replace an existing match.
- The root layout mounts a single `GameProvider` above the navigator. `useGame()` exposes the state, dispatch, last transition and read-only views of the active player, playable cards, penalty, scoreboard, top discard and legal actions. Use `matchWinnerId` to display the match result.

## Manually verified on the original game

- The eligible player with the fewest **previous-round points** starts. A player who scored 40 started over a 7 of Hearts winner who scored 170. A player who scored zero started over a player who scored 20 even though their cumulative totals were 395 and 235 respectively.
- An 8 automatically skips a player with no 8, emits `TURN_SKIPPED`, and draws no cards. A player with an 8 may counter across suits.
- A final 2 forces the next player to draw before scoring, with no counter opportunity.

## Official written rules

- The round winner is protected from elimination at 502 or above for that round. Check eligibility again after the next round. This was not manually verified.
- Finishing on the Ace of Spades forces the next player to draw five cards before scoring.
- Replenish stock as soon as it empties and recyclable discards are available. Preserve the top discard. Replenishment timing follows the written rule.

## Implementation decisions

The workspace-level `rules.txt` is the source for the engine. These cases need agreement before changing the behavior.

- Equal previous-round points favor the previous winner if tied, then original seating order.
- If everyone reaches 502, the lowest total wins immediately. Exact ties favor the protected round winner if tied, then seating order. Round-winner protection is still reflected in the terminal scoreboard.
- A protected winner above 502 and one other player below 502 are both eligible for the next round. This gives the explicit protection rule priority over the line that awards victory to the sole player below 502.
- The opening-discard exclusion list does not include 8, so it can open without triggering a skip. Jack suit demands carry forward after draws until another card covers the Jack.
- The forced final draw applies to 2 and Ace of Spades. A different Ace played as the final response to an Ace penalty ends the round without a forced draw, following the explicit final-card list.
- If the stock and recyclable discards cannot cover a draw, draw the available cards and end the turn. A draw with zero cards is a pass. The rules give no separate stalemate outcome if nobody can play or draw.
- If all undealt cards are invalid openers, retry the seeded shuffle and deal up to seven times. If all eight attempts fail, swap a legal card into the undealt portion before dealing. This preserves the deck and prevents a repeating random source from blocking setup.
- A seat that holds an 8 can choose to accept the skip. When a seat has no 8, the engine skips it as part of the previous action. The caller can read the event and actual next player from that transition.

Run `npm test` with Node 24 to exercise the TypeScript engine using Node’s built-in test runner.
