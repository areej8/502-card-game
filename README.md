# 502 Card Club

502 Card Club is a card game built with Expo, React Native, and TypeScript. The app lets you play against Bot Ace, track scores across rounds, and review completed matches.

## Group Members

| Name | Roll Number |
| --- | --- |
| Nabeeha Islam | 23i-3015 |
| Areej Hamid | 23i-3041 |

## Gameplay demo

[Watch the 26-second gameplay recording](gameplay.webm). The demo shows a Jack's suit choice, drawing from the stock, and ending a round with the 7 of Hearts.

## Screenshots

| Home | Gameplay | Choose a suit |
| :---: | :---: | :---: |
| <img src="screenshots/01-home.png" width="210" alt="502 Card Club home menu"> | <img src="screenshots/05-gameplay.png" width="210" alt="Gameplay table showing both players, the draw pile, and the player's hand"> | <img src="screenshots/06-choose-suit.png" width="210" alt="Four suit options after playing a Jack"> |

| Round results | Game over | Match history |
| :---: | :---: | :---: |
| <img src="screenshots/07-round-results.png" width="210" alt="Round results showing each player's points"> | <img src="screenshots/08-game-over.png" width="210" alt="Final standings showing the winner and eliminated player"> | <img src="screenshots/09-history.png" width="210" alt="Match history showing a completed game"> |

[View all screenshots](screenshots), including Rules, Settings, and the pause menu.

## How to play

1. Select **Play**, enter your name, and start a match against Bot Ace. Each player starts with seven cards.
2. On your turn, match the top discard by rank or suit, play a legal special card, or draw from the stock to end your turn.
3. Empty your hand or play the 7 of Hearts to end the round. The remaining cards contribute points to the players' totals.
4. Players can be eliminated when their total reaches 502 points. The round winner is protected for that round. The last eligible player wins the match.

The in-game **Rules** screen lists the special cards and scoring values.

## Run locally on the web

Use Node.js 24 with npm.

```bash
git clone https://github.com/areej8/502-card-game.git
cd 502-card-game
npm ci
npm install --no-save react-native-web@~0.21.4
npm run web
```

Open the local URL printed by Expo. Install React Native Web after `npm ci` because the checked-in dependency list omits it.

## Tests

```bash
npm test
npx tsc --noEmit
```

See the [development notes](DEVELOPMENT.md) and [game engine documentation](src/game/README.md) for implementation details.

## License

[MIT](LICENSE)
