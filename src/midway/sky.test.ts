import { describe, expect, it } from 'vitest';
import { SKY_HEIGHT, skyBand } from './sky';

describe('skyBand', () => {
  it('starts with the top band and ends with the horizon band', () => {
    for (const x of [0, 1]) {
      expect(skyBand(x, 0, 5)).toBe(0);
      expect(skyBand(x, SKY_HEIGHT - 1, 5)).toBe(4);
    }
  });

  it('dithers between two neighbouring bands on the way down', () => {
    const y = Math.round((SKY_HEIGHT - 1) / 8);
    const block = [skyBand(0, y, 5), skyBand(1, y, 5), skyBand(0, y + 1, 5), skyBand(1, y + 1, 5)];
    expect(new Set(block)).toEqual(new Set([0, 1]));
  });

  it('never gets lighter going up the sky', () => {
    const average = (y: number) => (skyBand(0, y, 5) + skyBand(1, y, 5)) / 2;
    for (let y = 2; y < SKY_HEIGHT; y += 2) {
      expect(average(y) + average(y + 1)).toBeGreaterThanOrEqual(average(y - 2) + average(y - 1));
    }
  });
});
