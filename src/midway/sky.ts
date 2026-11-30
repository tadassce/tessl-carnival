/**
 * The midway's banded sky, dithered the way 90s consoles drew gradients with
 * few colours. Plain functions with no canvas or DOM, so Vitest can run them.
 */

/** How many world pixels of sky fade from the top band to the horizon. */
export const SKY_HEIGHT = 260;

/** A 2x2 ordered-dither matrix. */
const BAYER = [
  [0.125, 0.625],
  [0.875, 0.375],
];

/**
 * Which colour band the sky pixel at (x, y) takes, with y running from 0 at
 * the top of the sky to SKY_HEIGHT - 1 at the horizon.
 */
export function skyBand(x: number, y: number, bands: number): number {
  const at = (Math.max(0, Math.min(SKY_HEIGHT - 1, y)) / (SKY_HEIGHT - 1)) * (bands - 1);
  const band = Math.min(bands - 2, Math.floor(at));
  return at - band > BAYER[y & 1][x & 1] ? band + 1 : band;
}
