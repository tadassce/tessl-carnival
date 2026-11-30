import { describe, expect, it } from 'vitest';
import { skatePose, STROKE_LENGTH } from './skate';

describe('skatePose', () => {
  it('stands with both feet together when the skater is still', () => {
    expect(skatePose(3.7, false)).toEqual({ push: 0, lean: 0 });
  });

  it('pushes off with one foot, then the other, each stroke', () => {
    const right = skatePose(STROKE_LENGTH * 0.25, true);
    const left = skatePose(STROKE_LENGTH * 0.75, true);
    expect(right.push).toBeCloseTo(1);
    expect(left.push).toBeCloseTo(-1);
  });

  it('leans over the gliding foot, away from the one pushing', () => {
    for (const stride of [0.3, 0.6, 1.1, 1.5]) {
      const { push, lean } = skatePose(stride, true);
      expect(Math.sign(lean)).toBe(-Math.sign(push));
    }
  });

  it('repeats every stroke', () => {
    const a = skatePose(0.4, true);
    const b = skatePose(0.4 + STROKE_LENGTH * 3, true);
    expect(b.push).toBeCloseTo(a.push);
    expect(b.lean).toBeCloseTo(a.lean);
  });
});
