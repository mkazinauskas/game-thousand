# Tūkstantis (Thousand)

The classic Lithuanian trick-taking card game for one player against two bots, in Lithuanian and English.

**Play: [1000.apps-01.modakoda.eu](https://1000.apps-01.modakoda.eu)**

- Three players, 24 cards, first to 1000 points. The full rules are in the game under "How to play".
- Four bot levels, from Easy (random cards) to Expert (plays out hundreds of possible deals before each move). Bots never look at hidden cards.

## Develop

```bash
npm install
npm run dev
```

`npm test` runs the rules and plays whole simulated games. `npm run lint` checks the code.

- `src/lib/game/`: rules, game engine and bots, with no interface code
- `src/components/`: the table, cards and dialogs
- `src/messages/`: Lithuanian and English texts

## Deploy

Every push to `main` is built from the `Dockerfile` and deployed by Coolify. The build runs the tests first, so a failing test stops the deployment.
