# Whack-a-Mole

Moles in bobble hats pop out of holes in the snow. Bonk them before they drop
back down.

## How to play

- Moles pop up from a grid of nine holes, stay up for a moment, then drop back down.
- Click a mole while it's up to whack it.
- Moles pop up more often, and stay up for less time, as the round goes on: a
  new mole every 1.1 seconds at the start, every 0.35 seconds by the end, and
  each stays up for 1.3 seconds at the start, 0.6 seconds by the end.
- A round lasts 30 seconds. Click again on the game over screen to play another round.

## Scoring

Each mole you whack scores 10 points. A click that misses costs nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `step`, `popUp`, `whack`, `isHit`,
  `spawnInterval`, `upTime`) and the `whackAMole` entry, the default export the
  midway finds.
- `game.test.ts`: tests for the game logic.
