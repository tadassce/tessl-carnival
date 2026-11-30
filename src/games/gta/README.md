# Grand Theft Auto

A very small take on GTA: drive around town grabbing bags of cash, and stay
ahead of the cops.

## How to play

- Drive with the arrow keys or WASD.
- Drive over the green `$` bag to grab it. A new bag appears somewhere else.
- One cop starts in a corner. Every bag you grab brings another cop, from the
  corner furthest from you. Cops drive straight at you, a little slower than you.
- When a cop touches you, you're busted and the round ends. Click or press Space
  to play again.

## Scoring

Each bag of cash is worth 100. Your score is the cash you grabbed before you got
busted, and it is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `step`, `spawnCop`, `touching`) and
  the `gta` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
