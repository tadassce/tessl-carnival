/**
 * Snow falling over the midway. Plain functions with no canvas or DOM, so
 * Vitest can run them.
 *
 * Flakes live in view space: x and y run from 0 to 1 across and down the
 * view, so the snow fills the screen however the camera moves.
 */

export interface Flake {
  x: number;
  y: number;
  /** How big the flake is. Bigger flakes are nearer, so they fall faster. */
  size: number;
  /** Where the flake is in its side-to-side sway. */
  phase: number;
}

/** How far a flake falls each second, in views, per pixel of its size. */
export const FALL_SPEED = 0.045;
/** How far a flake sways either side, in views. */
export const SWAY = 0.012;

export function createSnow(count: number, random: () => number): Flake[] {
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.8 + random() * 2.2,
    phase: random() * Math.PI * 2,
  }));
}

/**
 * Moves every flake down and a little sideways. A flake that falls out of
 * the bottom comes back in at the top, somewhere new along it.
 */
export function updateSnow(flakes: Flake[], dt: number, random: () => number, wind = 0.01) {
  for (const flake of flakes) {
    flake.phase += dt * (1 + flake.size * 0.3);
    flake.y += FALL_SPEED * flake.size * dt;
    flake.x += (wind + Math.cos(flake.phase) * SWAY) * dt;
    if (flake.y > 1) {
      flake.y -= 1;
      flake.x = random();
    }
    flake.x = ((flake.x % 1) + 1) % 1;
  }
}
