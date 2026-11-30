import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CAR_SPEED = 220;
export const COP_SPEED = 120;
export const CAR_SIZE = 28;
export const CASH_SIZE = 20;
export const POINTS_PER_CASH = 100;
/** The strip at the top of the canvas the score sits on, kept clear of the street. */
const TOP = 50;

export interface Point {
  x: number;
  y: number;
}

export interface Input {
  /** -1 for left, 1 for right, 0 for neither. */
  dx: number;
  /** -1 for up, 1 for down, 0 for neither. */
  dy: number;
}

export interface GtaState {
  car: Point;
  cash: Point;
  cops: Point[];
  score: number;
  phase: 'playing' | 'busted';
}

function randomSpot(random: () => number): Point {
  return {
    x: CAR_SIZE + random() * (WIDTH - CAR_SIZE * 2),
    y: TOP + CAR_SIZE + random() * (HEIGHT - TOP - CAR_SIZE * 2),
  };
}

/** A cop parked in a corner, as far from the car as the corners allow. */
export function spawnCop(state: GtaState): Point {
  const corners = [
    { x: CAR_SIZE, y: TOP + CAR_SIZE },
    { x: WIDTH - CAR_SIZE, y: TOP + CAR_SIZE },
    { x: CAR_SIZE, y: HEIGHT - CAR_SIZE },
    { x: WIDTH - CAR_SIZE, y: HEIGHT - CAR_SIZE },
  ];
  const distance = (p: Point) => Math.hypot(p.x - state.car.x, p.y - state.car.y);
  const corner = corners.reduce((far, p) => (distance(p) > distance(far) ? p : far));
  const cop = { ...corner };
  state.cops.push(cop);
  return cop;
}

export function createState(random: () => number = Math.random): GtaState {
  const state: GtaState = {
    car: { x: WIDTH / 2, y: (TOP + HEIGHT) / 2 },
    cash: randomSpot(random),
    cops: [],
    score: 0,
    phase: 'playing',
  };
  spawnCop(state);
  return state;
}

export function touching(a: Point, b: Point, size: number): boolean {
  return Math.abs(a.x - b.x) < size && Math.abs(a.y - b.y) < size;
}

/** Advances the game by `dt` seconds with the arrow keys held in `input`. */
export function step(
  state: GtaState,
  dt: number,
  input: Input,
  random: () => number = Math.random,
): void {
  if (state.phase !== 'playing') return;

  const length = Math.hypot(input.dx, input.dy);
  if (length > 0) {
    state.car.x += (input.dx / length) * CAR_SPEED * dt;
    state.car.y += (input.dy / length) * CAR_SPEED * dt;
  }
  const half = CAR_SIZE / 2;
  state.car.x = Math.min(WIDTH - half, Math.max(half, state.car.x));
  state.car.y = Math.min(HEIGHT - half, Math.max(TOP + half, state.car.y));

  if (touching(state.car, state.cash, (CAR_SIZE + CASH_SIZE) / 2)) {
    state.score += POINTS_PER_CASH;
    state.cash = randomSpot(random);
    spawnCop(state);
  }

  for (const cop of state.cops) {
    const distance = Math.hypot(state.car.x - cop.x, state.car.y - cop.y);
    if (distance > 0) {
      const move = Math.min(distance, COP_SPEED * dt);
      cop.x += ((state.car.x - cop.x) / distance) * move;
      cop.y += ((state.car.y - cop.y) / distance) * move;
    }
    if (touching(state.car, cop, CAR_SIZE)) state.phase = 'busted';
  }
}

function drawCar(ctx: CanvasRenderingContext2D, p: Point, body: string, roof: string) {
  const half = CAR_SIZE / 2;
  ctx.fillStyle = body;
  ctx.fillRect(p.x - half, p.y - half, CAR_SIZE, CAR_SIZE);
  ctx.fillStyle = roof;
  ctx.fillRect(p.x - half / 2, p.y - half / 2, half, half);
}

function draw(ctx: CanvasRenderingContext2D, state: GtaState, time: number) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // City blocks with streets between them.
  ctx.fillStyle = colors.surface;
  for (let x = 40; x < WIDTH; x += 160) {
    for (let y = TOP + 30; y < HEIGHT; y += 140) {
      ctx.fillRect(x, y, 100, 80);
    }
  }

  ctx.fillStyle = colors.evergreen;
  ctx.fillRect(state.cash.x - CASH_SIZE / 2, state.cash.y - CASH_SIZE / 2, CASH_SIZE, CASH_SIZE);
  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('small', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', state.cash.x, state.cash.y);
  ctx.textBaseline = 'alphabetic';

  drawCar(ctx, state.car, colors.accent, colors.wood);
  // Cop lights flash red and blue.
  const flash = Math.floor(time * 6) % 2 === 0;
  for (const cop of state.cops) {
    drawCar(ctx, cop, colors.text, flash ? colors.danger : colors.water);
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Cash $${state.score}`, 16, 32);
  ctx.textAlign = 'right';
  ctx.fillText(`Cops ${state.cops.length}`, WIDTH - 16, 32);

  if (state.phase === 'busted') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.danger;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Busted! You got away with $${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click or press Space to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

const KEYS: Record<string, keyof Input | undefined> = {
  ArrowLeft: 'dx',
  ArrowRight: 'dx',
  ArrowUp: 'dy',
  ArrowDown: 'dy',
  a: 'dx',
  d: 'dx',
  w: 'dy',
  s: 'dy',
};
const NEGATIVE = new Set(['ArrowLeft', 'ArrowUp', 'a', 'w']);

export const gta: CarnivalGame = {
  id: 'gta',
  name: 'Grand Theft Auto',
  description: 'Drive around town grabbing cash. Every grab brings another cop on your tail.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const held = new Set<string>();

    const restart = () => {
      state = createState();
      scoreRecorded = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (KEYS[key]) {
        held.add(key);
        event.preventDefault();
      } else if (key === ' ' && state.phase === 'busted') {
        restart();
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      held.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    };
    const onDown = () => {
      if (state.phase === 'busted') restart();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onDown);

    const input = (): Input => {
      const result: Input = { dx: 0, dy: 0 };
      for (const key of held) {
        const axis = KEYS[key];
        if (axis) result[axis] += NEGATIVE.has(key) ? -1 : 1;
      }
      return result;
    };

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport the cops.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt, input());
      if (state.phase === 'busted' && !scoreRecorded) {
        recordScore(gta.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, time / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default gta;
