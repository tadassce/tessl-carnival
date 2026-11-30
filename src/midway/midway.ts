import { palette } from './palette';
import {
  archBounds,
  BOOTH_SIGN_HEIGHT,
  boothBounds,
  drawArch,
  drawBooth,
  drawBunting,
  drawCloud,
  drawFloaters,
  drawFrontHedge,
  drawField,
  drawGroundLayer,
  drawProp,
  drawSnow,
  drawWalker,
  groundBounds,
  HORIZON,
  label,
  propBounds,
  type Box,
  type Cloud,
  type Floater,
  type GroundLayer,
} from './render';
import { lookFor, PLAYER_LOOK } from './outfits';
import { SKY_HEIGHT, skyBand } from './sky';
import { createSnow, updateSnow } from './snow';
import {
  boothInReach,
  createVisitors,
  createWalker,
  findPath,
  followPath,
  inputDirection,
  layoutMidway,
  pathToBooth,
  strollTiles,
  toScreen,
  toTile,
  updateVisitor,
  walk,
  type BoothSlot,
  type Point,
  type Prop,
} from './world';

export interface MidwayOptions {
  games: readonly { id: string; name: string }[];
  /** Called when the player asks to play the booth they're standing at. */
  onPlay(gameId: string): void;
  /** Called whenever the booth in reach changes. */
  onReach(booth: BoothSlot | undefined): void;
}

export interface MidwayControls {
  /** Walks the player to a game's booth. */
  walkTo(gameId: string): void;
  stop(): void;
}

const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const PLAY_KEYS = new Set(['KeyE', 'Enter', 'Space']);
const DEVCON_URL =
  'https://tessl.io/devcon?utm_source=carnival&utm_medium=midway-billboard&utm_campaign=tessl-carnival';
const SNOWFLAKES = 160;
const VISITORS = 9;
/** Santa brings seven elves with him. */
const ELVES = 7;

/** Where the player stood when they last left the midway, for this page load. */
let returnTo: Point | undefined;

/** A two-pixel-wide strip of the dithered sky, for repeating across the view. */
function skyStrip(): HTMLCanvasElement {
  const strip = document.createElement('canvas');
  strip.width = 2;
  strip.height = SKY_HEIGHT;
  const ctx = strip.getContext('2d')!;
  const bands = palette.skyBands;
  for (let y = 0; y < SKY_HEIGHT; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = bands[skyBand(x, y, bands.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return strip;
}

export function startMidway(canvas: HTMLCanvasElement, options: MidwayOptions): MidwayControls {
  const screen = canvas.getContext('2d');
  if (!screen) throw new Error('Canvas 2D is not available');
  // The midway is drawn one pixel per world pixel onto a small canvas, then
  // blown up with hard edges, so it looks like a 90s console game.
  const art = document.createElement('canvas');
  const ctx = art.getContext('2d')!;

  const map = layoutMidway(options.games.map((g) => g.id));
  const names = new Map(options.games.map((g) => [g.id, g.name]));
  const player = createWalker(returnTo ?? map.spawn);
  // Booths and scenery never move, so work out where each one sits once.
  const scenery: { depth: number; box: Box; booth?: BoothSlot; prop?: Prop; name: string }[] = [
    ...map.booths.map((booth) => ({
      depth: booth.x + booth.y + 2,
      box: boothBounds(booth),
      booth,
      name: booth.gameId ? (names.get(booth.gameId) ?? booth.gameId) : 'Coming soon',
    })),
    ...map.props.map((prop) => ({
      depth: prop.x + prop.y + (prop.w + prop.h) / 2,
      box: propBounds(prop),
      prop,
      name: '',
    })),
  ];
  const strolls = strollTiles(map);
  const visitors = [
    ...createVisitors(map, VISITORS, Math.random),
    ...createVisitors(map, 1, Math.random, 'santa'),
    ...createVisitors(map, ELVES, Math.random, 'elf'),
  ];
  const clouds: Cloud[] = Array.from({ length: 9 }, (_, i) => ({
    x: i / 9 + Math.random() * 0.08,
    y: Math.random(),
    size: 0.7 + Math.random() * 0.6,
    speed: 3 + Math.random() * 4,
  }));
  const floaters: Floater[] = [];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Falling snow moves, so it only falls for people happy to see motion.
  const snow = calm ? [] : createSnow(SNOWFLAKES, Math.random);
  let nextFloater = 2;
  let inReach: BoothSlot | undefined;
  let destination: Point | undefined;

  let dpr = 1;
  /** Device pixels per world pixel: always a whole number, so every pixel is the same size. */
  let pixel = 2;
  /** CSS pixels per world pixel. */
  let zoom = 2;
  let view = { w: 0, h: 0 };
  // The ground is drawn one pixel per world pixel, like everything else.
  const ground: GroundLayer = drawGroundLayer(map, 1);
  const sky = ctx.createPattern(skyStrip(), 'repeat-x')!;
  const camera = { x: 0, y: 0 };
  let cameraReady = false;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    // Fit most of the midway on screen, with pixels big enough to see.
    const fit = Math.max(
      2,
      Math.min(3, Math.min(canvas.clientWidth / 720, canvas.clientHeight / 540)),
    );
    pixel = Math.max(2, Math.round(fit * dpr));
    zoom = pixel / dpr;
    art.width = Math.ceil(canvas.width / pixel);
    art.height = Math.ceil(canvas.height / pixel);
    view = { w: canvas.clientWidth / zoom, h: canvas.clientHeight / zoom };
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const play = (booth: BoothSlot | undefined) => {
    if (!booth?.gameId) return;
    returnTo = { x: player.x, y: player.y };
    options.onPlay(booth.gameId);
  };

  const keys = new Set<string>();
  const isControl = (target: EventTarget | null) =>
    target instanceof HTMLElement && target.closest('a, button, input, textarea, select') !== null;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.code in MOVE_KEYS) {
      keys.add(event.code);
      player.path = [];
      destination = undefined;
      event.preventDefault();
    } else if (PLAY_KEYS.has(event.code) && !isControl(event.target) && inReach?.gameId) {
      event.preventDefault();
      play(inReach);
    }
  };
  const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
  const onBlur = () => keys.clear();

  const toWorld = (event: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / zoom + camera.x,
      y: (event.clientY - box.top) / zoom + camera.y,
    };
  };
  const boothAt = (point: Point) =>
    map.booths
      .filter((booth) => {
        const b = boothBounds(booth);
        return point.x >= b.left && point.x <= b.right && point.y >= b.top && point.y <= b.bottom;
      })
      .sort((a, b) => b.x + b.y - (a.x + a.y))[0];

  const billboardAt = (point: Point) =>
    map.props.some((prop) => {
      if (prop.kind !== 'billboard') return false;
      const b = propBounds(prop);
      return point.x >= b.left && point.x <= b.right && point.y >= b.top && point.y <= b.bottom;
    });

  const walkToBooth = (booth: BoothSlot) => {
    player.path = pathToBooth(map, player, booth) ?? [];
    destination = player.path.at(-1);
  };

  const onPointerDown = (event: PointerEvent) => {
    const point = toWorld(event);
    const booth = boothAt(point);
    if (!booth && billboardAt(point)) {
      window.open(DEVCON_URL, '_blank', 'noopener');
      return;
    }
    if (booth) {
      if (booth === inReach) play(booth);
      else walkToBooth(booth);
      return;
    }
    const path = findPath(map, player, toTile(point.x, point.y));
    if (path) {
      player.path = path;
      destination = path.at(-1);
    }
  };
  const onPointerMove = (event: PointerEvent) => {
    const point = toWorld(event);
    canvas.style.cursor = boothAt(point) || billboardAt(point) ? 'pointer' : 'default';
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  const updateFloaters = (dt: number) => {
    if (calm) return;
    nextFloater -= dt;
    if (nextFloater <= 0) {
      nextFloater = 4 + Math.random() * 5;
      const from = strolls[Math.floor(Math.random() * strolls.length)];
      const p = toScreen(from.x + 0.5, from.y + 0.5);
      floaters.push({
        x: p.x,
        y: p.y - 24,
        age: 0,
        color: palette.balloons[Math.floor(Math.random() * palette.balloons.length)],
      });
    }
    for (const f of floaters) {
      f.age += dt;
      f.y -= 22 * dt;
    }
    floaters.splice(0, floaters.length, ...floaters.filter((f) => f.age < 6));
  };

  const updateCamera = (dt: number) => {
    const focus = toScreen(player.x, player.y);
    const margin = 40;
    const left = -map.height * 16 - margin;
    const right = map.width * 16 + margin;
    const top = HORIZON - 150;
    const bottom = (map.width + map.height) * 8 + 30;
    const fit = (target: number, min: number, max: number, size: number) =>
      max - min <= size ? (min + max) / 2 - size / 2 : Math.max(min, Math.min(max - size, target));
    const target = {
      x: fit(focus.x - view.w / 2, left, right, view.w),
      y: fit(focus.y - view.h / 2 - 16, top, bottom, view.h),
    };
    const ease = cameraReady ? 1 - Math.exp(-dt * 5) : 1;
    camera.x += (target.x - camera.x) * ease;
    camera.y += (target.y - camera.y) * ease;
    cameraReady = true;
  };

  const draw = (t: number) => {
    // Snap the camera to whole world pixels so nothing shimmers between them.
    const cam = { x: Math.round(camera.x), y: Math.round(camera.y) };
    const visible: Box = { left: cam.x, top: cam.y, right: cam.x + view.w, bottom: cam.y + view.h };

    // The banded, dithered sky, and clouds drifting slowly behind the midway.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const horizon = HORIZON - cam.y;
    ctx.fillStyle = palette.skyHigh;
    ctx.fillRect(0, 0, art.width, Math.max(0, horizon - SKY_HEIGHT));
    sky.setTransform(new DOMMatrix([1, 0, 0, 1, 0, horizon - SKY_HEIGHT]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, horizon - SKY_HEIGHT, art.width, SKY_HEIGHT + 2);

    const span = view.w + 200;
    for (const cloud of clouds) {
      const x =
        ((((cloud.x * span - camera.x * 0.3 + (calm ? 0 : t * cloud.speed)) % span) + span) %
          span) -
        100;
      const y = HORIZON - cam.y - 50 - cloud.y * 100;
      drawCloud(ctx, Math.round(x), Math.round(y), cloud.size);
    }

    ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
    drawField(ctx, visible);
    const bounds = groundBounds(map);
    if (ground.scale === 1) {
      ctx.drawImage(ground.canvas, bounds.left, bounds.top);
    } else {
      // A midway too long to pre-draw whole: stretch it to fit.
      ctx.drawImage(
        ground.canvas,
        bounds.left,
        bounds.top,
        ground.canvas.width / ground.scale,
        ground.canvas.height / ground.scale,
      );
    }

    if (destination && player.path.length > 0) {
      const p = toScreen(Math.floor(destination.x) + 0.5, Math.floor(destination.y) + 0.5);
      const pulse = 1 + Math.sin(t * 6) * 0.15;
      ctx.strokeStyle = palette.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10 * pulse, 5 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anything drawn in front of the player fades, so they never get lost.
    const feet = toScreen(player.x, player.y);
    const playerDepth = player.x + player.y;
    const hidesPlayer = (box: Box, depth: number) =>
      depth > playerDepth &&
      box.left < feet.x + 6 &&
      box.right > feet.x - 6 &&
      box.top < feet.y &&
      box.bottom > feet.y - 30;
    const faded = (box: Box, depth: number, paint: () => void) => {
      if (!hidesPlayer(box, depth)) return paint();
      ctx.globalAlpha = 0.4;
      paint();
      ctx.globalAlpha = 1;
    };

    // Only draw (and so only animate) what's on screen.
    const onScreen = (box: Box) =>
      box.right > visible.left &&
      box.left < visible.right &&
      box.bottom > visible.top &&
      box.top < visible.bottom;
    const walkerBox = (w: Point): Box => {
      const p = toScreen(w.x, w.y);
      return { left: p.x - 10, right: p.x + 10, top: p.y - 40, bottom: p.y + 4 };
    };

    // People walk in whole pixels, like sprites do, rather than blurring between them.
    const snapped = (w: Point, paint: () => void) => {
      const p = toScreen(w.x, w.y);
      ctx.save();
      ctx.translate(Math.round(p.x) - p.x, Math.round(p.y) - p.y);
      paint();
      ctx.restore();
    };

    type Drawable = { depth: number; box: Box; draw: () => void };
    const drawables: Drawable[] = [
      ...visitors.map((v) => ({
        depth: v.x + v.y,
        box: walkerBox(v),
        draw: () => snapped(v, () => drawWalker(ctx, v, lookFor(v))),
      })),
      {
        depth: playerDepth,
        box: walkerBox(player),
        draw: () => snapped(player, () => drawWalker(ctx, player, PLAYER_LOOK, true, t)),
      },
    ];
    for (const item of scenery) {
      if (!onScreen(item.box)) continue;
      const { depth, box, booth, prop, name } = item;
      const paint = booth
        ? () => drawBooth(ctx, booth, name, t, booth === inReach)
        : () => drawProp(ctx, prop!, t);
      drawables.push({ depth, box, draw: () => faded(box, depth, paint) });
    }
    drawables
      .filter((d) => onScreen(d.box))
      .sort((a, b) => a.depth - b.depth)
      .forEach((d) => d.draw());

    drawFrontHedge(ctx, map);
    if (onScreen(archBounds(map))) faded(archBounds(map), Infinity, () => drawArch(ctx, map, t));
    drawBunting(ctx, map, t, visible);
    drawFloaters(ctx, floaters);

    // Snow falling over the whole view.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawSnow(ctx, snow, view.w, view.h);

    // Blow the small picture up to fill the screen, with hard-edged pixels.
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.imageSmoothingEnabled = false;
    screen.drawImage(art, 0, 0, art.width * pixel, art.height * pixel);

    // The prompt over the booth in reach, at full resolution so it stays easy to read.
    if (inReach?.gameId) {
      screen.setTransform(dpr, 0, 0, dpr, 0, 0);
      const c = toScreen(inReach.x + 1, inReach.y + 1);
      label(
        screen,
        'Press E to play',
        (c.x - cam.x) * zoom,
        (c.y - BOOTH_SIGN_HEIGHT - 46 - cam.y) * zoom,
      );
    }
  };

  let frame = 0;
  let last = performance.now();
  const loop = (time: number) => {
    // Cap the step so a background tab doesn't teleport everyone.
    const elapsed = (time - last) / 1000;
    const dt = Math.min(elapsed, 0.05);
    last = time;

    let right = 0;
    let down = 0;
    for (const code of keys) {
      right += MOVE_KEYS[code][0];
      down += MOVE_KEYS[code][1];
    }
    const direction = inputDirection(Math.sign(right), Math.sign(down));
    if (direction.x !== 0 || direction.y !== 0) walk(map, player, direction, dt);
    else if (player.path.length > 0) followPath(player, dt);
    else player.walking = false;

    for (const visitor of visitors) updateVisitor(map, visitor, dt, Math.random, strolls);

    const reach = boothInReach(map, player);
    if (reach !== inReach) {
      inReach = reach;
      options.onReach(reach);
    }

    updateFloaters(dt);
    updateSnow(snow, dt, Math.random);
    updateCamera(dt);
    draw(time / 1000);
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);

  return {
    walkTo(gameId) {
      const booth = map.booths.find((b) => b.gameId === gameId);
      if (booth) walkToBooth(booth);
    },
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
    },
  };
}
