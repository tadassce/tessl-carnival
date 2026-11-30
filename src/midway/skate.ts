/**
 * How people skate on the midway's ice. Plain functions with no canvas or
 * DOM, so Vitest can run them.
 *
 * A skater pushes off with one foot, glides on the other, then swaps. The
 * pose follows the distance skated, so faster skaters stroke faster.
 */

/** How far one push and glide carries a skater, in tiles, left foot then right. */
export const STROKE_LENGTH = 1.8;

export interface SkatePose {
  /**
   * Which foot is pushing off, and how far out: below zero the left foot,
   * above zero the right, from -1 to 1. Zero is both feet under the skater.
   */
  push: number;
  /** How far the body leans over the gliding foot, in pixels. */
  lean: number;
}

/** The pose of a skater who has skated `stride` tiles, standing still unless `moving`. */
export function skatePose(stride: number, moving: boolean): SkatePose {
  if (!moving) return { push: 0, lean: 0 };
  const push = Math.sin((stride / STROKE_LENGTH) * Math.PI * 2);
  return { push, lean: -push * 1.2 };
}
