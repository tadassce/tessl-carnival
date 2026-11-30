import { describe, expect, it } from 'vitest';
import {
  MOLE_RISE,
  POINTS_PER_MOLE,
  ROUND_TIME,
  UP_TIME,
  createState,
  isHit,
  popUp,
  spawnInterval,
  step,
  upTime,
  whack,
} from './game';

const first = () => 0;

describe('whack-a-mole', () => {
  it('starts a full round with nine empty holes and no score', () => {
    const state = createState();
    expect(state.holes).toHaveLength(9);
    expect(state.holes.every((hole) => hole.up === 0)).toBe(true);
    expect(state.timeLeft).toBe(ROUND_TIME);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('pops a mole up once the first interval has passed', () => {
    const state = createState();
    step(state, spawnInterval(state), first);
    expect(state.holes.filter((hole) => hole.up > 0)).toHaveLength(1);
  });

  it('drops a mole back down once its time is up', () => {
    const state = createState();
    state.untilNext = 100;
    popUp(state, first);
    step(state, UP_TIME.start + 0.01);
    expect(state.holes[0].up).toBe(0);
  });

  it('only pops moles from empty holes', () => {
    const state = createState();
    for (const hole of state.holes) hole.up = 1;
    expect(popUp(state, first)).toBe(false);
    state.holes[4].up = 0;
    expect(popUp(state, first)).toBe(true);
    expect(state.holes[4].up).toBeGreaterThan(0);
  });

  it('scores a whack on a mole that is up and sends it down', () => {
    const state = createState();
    const hole = state.holes[0];
    hole.up = 1;
    expect(whack(state, hole.x, hole.y - MOLE_RISE)).toBe(true);
    expect(state.score).toBe(POINTS_PER_MOLE);
    expect(hole.up).toBe(0);
  });

  it('scores nothing for a miss or an empty hole', () => {
    const state = createState();
    const hole = state.holes[0];
    expect(whack(state, hole.x, hole.y - MOLE_RISE)).toBe(false);
    hole.up = 1;
    expect(whack(state, hole.x + 100, hole.y - MOLE_RISE)).toBe(false);
    expect(state.score).toBe(0);
  });

  it('detects a hit on the mole and a miss beside it', () => {
    const hole = { x: 200, y: 180, up: 1, bonk: 0 };
    expect(isHit(hole, 210, 180 - MOLE_RISE + 10)).toBe(true);
    expect(isHit(hole, 260, 180 - MOLE_RISE)).toBe(false);
  });

  it('pops moles faster and keeps them up for less time as the round goes on', () => {
    const state = createState();
    const early = { interval: spawnInterval(state), up: upTime(state) };
    state.timeLeft = 1;
    expect(spawnInterval(state)).toBeLessThan(early.interval);
    expect(upTime(state)).toBeLessThan(early.up);
  });

  it('pops more moles in the last ten seconds than in the first ten', () => {
    const count = (from: number) => {
      const state = createState();
      state.timeLeft = ROUND_TIME - from;
      state.untilNext = 0;
      let popped = 0;
      for (let t = 0; t < 10; t += 0.05) {
        // Clear the holes so a full grid never hides a pop.
        for (const hole of state.holes) hole.up = 0;
        step(state, 0.05, first);
        popped += state.holes.filter((h) => h.up > 0).length;
      }
      return popped;
    };
    expect(count(ROUND_TIME - 10.01)).toBeGreaterThan(count(0));
  });

  it('ends the round when the time runs out, with every mole down', () => {
    const state = createState();
    state.holes[0].up = 1;
    step(state, ROUND_TIME);
    expect(state.phase).toBe('over');
    expect(state.timeLeft).toBe(0);
    expect(state.holes.every((hole) => hole.up === 0)).toBe(true);
  });

  it('ignores whacks once the round is over', () => {
    const state = createState();
    state.phase = 'over';
    state.holes[0].up = 1;
    expect(whack(state, state.holes[0].x, state.holes[0].y - MOLE_RISE)).toBe(false);
    expect(state.score).toBe(0);
  });
});
