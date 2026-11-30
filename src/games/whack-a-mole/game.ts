import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const ROUND_TIME = 30;
export const POINTS_PER_MOLE = 10;
/** Seconds between moles at the start and at the end of a round. */
export const SPAWN_INTERVAL = { start: 1.1, end: 0.35 } as const;
/** Seconds a mole stays up at the start and at the end of a round. */
export const UP_TIME = { start: 1.3, end: 0.6 } as const;
export const MOLE_RADIUS = 34;
/** How far above its hole a mole's head sits when it is up. */
export const MOLE_RISE = 30;
const BONK_TIME = 0.3;
const COLUMNS = [200, 400, 600];
const ROWS = [180, 300, 420];

export interface Hole {
  x: number;
  y: number;
  /** Seconds the mole has left above ground; 0 means it is down. */
  up: number;
  /** Seconds left on the bonk effect after a whack. */
  bonk: number;
}

export interface WhackAMoleState {
  holes: Hole[];
  timeLeft: number;
  /** Seconds until the next mole pops up. */
  untilNext: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): WhackAMoleState {
  const holes = ROWS.flatMap((y) => COLUMNS.map((x) => ({ x, y, up: 0, bonk: 0 })));
  return {
    holes,
    timeLeft: ROUND_TIME,
    untilNext: SPAWN_INTERVAL.start,
    score: 0,
    phase: 'playing',
  };
}

/** How far through the round we are, from 0 at the start to 1 at the end. */
function progress(state: WhackAMoleState): number {
  return Math.min(1, Math.max(0, 1 - state.timeLeft / ROUND_TIME));
}

/** Seconds until the next mole: shrinks steadily as the round goes on. */
export function spawnInterval(state: WhackAMoleState): number {
  return SPAWN_INTERVAL.start + (SPAWN_INTERVAL.end - SPAWN_INTERVAL.start) * progress(state);
}

/** Seconds a new mole stays up: shrinks steadily as the round goes on. */
export function upTime(state: WhackAMoleState): number {
  return UP_TIME.start + (UP_TIME.end - UP_TIME.start) * progress(state);
}

/** Pops a mole up from a random empty hole. Returns false if every hole is taken. */
export function popUp(state: WhackAMoleState, random: () => number = Math.random): boolean {
  const empty = state.holes.filter((hole) => hole.up === 0);
  if (empty.length === 0) return false;
  const hole = empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))];
  hole.up = upTime(state);
  return true;
}

export function isHit(hole: Hole, x: number, y: number): boolean {
  return hole.up > 0 && Math.hypot(x - hole.x, y - (hole.y - MOLE_RISE)) <= MOLE_RADIUS;
}

/** Whacks at a point on the canvas. Returns true if it hit a mole. */
export function whack(state: WhackAMoleState, x: number, y: number): boolean {
  if (state.phase !== 'playing') return false;
  const hole = state.holes.find((h) => isHit(h, x, y));
  if (!hole) return false;
  hole.up = 0;
  hole.bonk = BONK_TIME;
  state.score += POINTS_PER_MOLE;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: WhackAMoleState, dt: number, random: () => number = Math.random): void {
  for (const hole of state.holes) hole.bonk = Math.max(0, hole.bonk - dt);
  if (state.phase !== 'playing') return;

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft === 0) {
    for (const hole of state.holes) hole.up = 0;
    state.phase = 'over';
    return;
  }

  for (const hole of state.holes) hole.up = Math.max(0, hole.up - dt);

  state.untilNext -= dt;
  while (state.untilNext <= 0) {
    popUp(state, random);
    state.untilNext += spawnInterval(state);
  }
}

function drawMole(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.arc(x, y, MOLE_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // Winter bobble hat.
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.arc(x, y - 6, MOLE_RADIUS - 2, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = colors.stripeB;
  ctx.fillRect(x - MOLE_RADIUS + 2, y - 10, (MOLE_RADIUS - 2) * 2, 8);
  ctx.beginPath();
  ctx.arc(x, y - MOLE_RADIUS - 4, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.arc(x - 11, y + 6, 4, 0, Math.PI * 2);
  ctx.arc(x + 11, y + 6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.danger;
  ctx.beginPath();
  ctx.arc(x, y + 16, 6, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: WhackAMoleState, time: number) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Snowfield.
  ctx.fillStyle = colors.stripeB;
  ctx.fillRect(0, ROWS[0] - 50, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  for (const hole of state.holes) {
    ctx.fillStyle = colors.water;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, 58, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, 50, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hole.up > 0) {
      // Clip at the hole's rim so the mole looks like it comes out of it.
      ctx.save();
      ctx.beginPath();
      ctx.rect(hole.x - 60, hole.y - 120, 120, 120);
      ctx.clip();
      drawMole(ctx, hole.x, hole.y - MOLE_RISE);
      ctx.restore();
    }

    if (hole.bonk > 0) {
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = hole.bonk / BONK_TIME;
      ctx.beginPath();
      ctx.arc(
        hole.x,
        hole.y - MOLE_RISE,
        MOLE_RADIUS + (BONK_TIME - hole.bonk) * 80,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Falling snow.
  ctx.fillStyle = colors.text;
  ctx.globalAlpha = 0.8;
  for (let i = 0; i < 40; i++) {
    const x = (i * 97 + Math.sin(time + i) * 12 + WIDTH) % WIDTH;
    const y = (i * 53 + time * (30 + (i % 3) * 15)) % HEIGHT;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, 80);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(state.timeLeft)}`, WIDTH - 16, 80);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Time's up! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const whackAMole: CarnivalGame = {
  id: 'whack-a-mole',
  name: 'Whack-a-Mole',
  description: 'Bonk the moles in bobble hats as they pop out of the snow. They get quicker!',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const onDown = (event: PointerEvent) => {
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      whack(
        state,
        ((event.clientX - rect.left) / rect.width) * WIDTH,
        ((event.clientY - rect.top) / rect.height) * HEIGHT,
      );
    };
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't end the round in one frame.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(whackAMole.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, time / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default whackAMole;
