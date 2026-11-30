import { describe, expect, it } from 'vitest';
import { CAR_SPEED, POINTS_PER_CASH, createState, spawnCop, step } from './game';

const still = { dx: 0, dy: 0 };
const middle = () => 0.5;

describe('gta', () => {
  it('starts with no cash, one cop and the car on the street', () => {
    const state = createState(middle);
    expect(state.score).toBe(0);
    expect(state.cops).toHaveLength(1);
    expect(state.phase).toBe('playing');
  });

  it('drives the car with the arrow keys', () => {
    const state = createState(middle);
    state.cops = [];
    const start = { ...state.car };
    step(state, 0.1, { dx: 1, dy: 0 });
    expect(state.car.x).toBeCloseTo(start.x + CAR_SPEED * 0.1);
    expect(state.car.y).toBe(start.y);
  });

  it('keeps the car inside the town', () => {
    const state = createState(middle);
    state.cops = [];
    step(state, 100, { dx: -1, dy: 0 });
    expect(state.car.x).toBeGreaterThan(0);
  });

  it('scores cash, moves it and sends another cop', () => {
    const state = createState(middle);
    state.cash = { ...state.car };
    step(state, 0, still, () => 0.1);
    expect(state.score).toBe(POINTS_PER_CASH);
    expect(state.cops).toHaveLength(2);
    expect(state.cash).not.toEqual(state.car);
  });

  it('sends cops after the car', () => {
    const state = createState(middle);
    const cop = state.cops[0];
    const before = Math.hypot(cop.x - state.car.x, cop.y - state.car.y);
    step(state, 0.5, still);
    expect(Math.hypot(cop.x - state.car.x, cop.y - state.car.y)).toBeLessThan(before);
  });

  it('parks new cops in the corner furthest from the car', () => {
    const state = createState(middle);
    state.car = { x: 10, y: 60 };
    const cop = spawnCop(state);
    expect(cop.x).toBeGreaterThan(700);
    expect(cop.y).toBeGreaterThan(400);
  });

  it('ends the round when a cop catches the car, and stops there', () => {
    const state = createState(middle);
    state.cops[0] = { ...state.car };
    step(state, 0.01, still);
    expect(state.phase).toBe('busted');
    const car = { ...state.car };
    step(state, 1, { dx: 1, dy: 0 });
    expect(state.car).toEqual(car);
  });
});
