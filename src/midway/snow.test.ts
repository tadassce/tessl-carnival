import { describe, expect, it } from 'vitest';
import { createSnow, FALL_SPEED, updateSnow } from './snow';
import { seededRandom } from './world';

describe('snow', () => {
  it('scatters flakes across the whole view', () => {
    const flakes = createSnow(200, seededRandom(1));
    expect(flakes).toHaveLength(200);
    for (const f of flakes) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThan(1);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeLessThan(1);
    }
    expect(Math.min(...flakes.map((f) => f.y))).toBeLessThan(0.1);
    expect(Math.max(...flakes.map((f) => f.y))).toBeGreaterThan(0.9);
  });

  it('falls, with bigger flakes falling faster', () => {
    const small = { x: 0.5, y: 0.2, size: 1, phase: 0 };
    const big = { x: 0.5, y: 0.2, size: 3, phase: 0 };
    updateSnow([small, big], 1, seededRandom(2));
    expect(small.y).toBeCloseTo(0.2 + FALL_SPEED);
    expect(big.y).toBeGreaterThan(small.y);
  });

  it('comes back in at the top once a flake falls out of the bottom', () => {
    const flake = { x: 0.5, y: 0.99, size: 3, phase: 0 };
    updateSnow([flake], 1, () => 0.25);
    expect(flake.y).toBeGreaterThanOrEqual(0);
    expect(flake.y).toBeLessThan(0.2);
    expect(flake.x).toBeCloseTo(0.25);
  });

  it('wraps flakes blown off one side round to the other', () => {
    const flake = { x: 0.999, y: 0.5, size: 1, phase: 0 };
    updateSnow([flake], 0.5, seededRandom(3), 0.2);
    expect(flake.x).toBeGreaterThanOrEqual(0);
    expect(flake.x).toBeLessThan(0.2);
  });
});
