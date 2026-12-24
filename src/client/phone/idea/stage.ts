import type { Result, Turn } from '../../../games/idea/view.ts';
import type { Mood } from '../../lib/avatar.ts';
import { heroArt } from '../../lib/idea.ts';

/** Scenes are always this high. The width depends on the phone, between `NARROW` and `WIDE`. */
export const H = 400;
const NARROW = 270;
const WIDE = 760;

export interface Point { x: number; y: number }
interface Touch {
  down?(p: Point, id: number, e: PointerEvent): void;
  move?(p: Point, id: number): void;
  up?(id: number): void;
}

/** A drawing in the scene. It keeps its last position, turn and size. */
export class Sprite {
  x = 0;
  y = 0;
  turned = 0;
  size = 1;
  constructor(readonly el: SVGGElement) {}

  to(x: number, y: number, turned = this.turned, size = this.size) {
    Object.assign(this, { x, y, turned, size });
    this.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turned.toFixed(1)}) scale(${size.toFixed(3)})`);
    return this;
  }

  set html(art: string) {
    this.el.innerHTML = art;
  }

  set shown(on: boolean) {
    this.el.style.display = on ? '' : 'none';
  }

  set alpha(value: number) {
    this.el.style.opacity = String(value);
  }

  set mood(mood: Mood) {
    const face = this.el.querySelector<SVGElement>('[data-mood]');
    if (face && face.dataset.mood !== mood) face.dataset.mood = mood;
  }

  /** Draws it just before another one, so that one covers it. */
  under(other: Sprite) {
    other.el.before(this.el);
    return this;
  }

  front() {
    this.el.parentNode!.append(this.el);
  }

  near(p: Point, reach: number) {
    return Math.hypot(p.x - this.x, p.y - this.y) < reach;
  }
}

export interface Play {
  turn: Turn;
  look: number;
  w: number;
  /** The time for this mini-game. */
  ms: number;
  end(result: Result): void;
  /** Calls `fn` on every frame until the end, with the ms since the start and since the last frame. */
  each(fn: (at: number, dt: number) => void): void;
  touch(on: Touch): void;
  /** From 0 to 1, always the same for the same `i`. */
  random(i: number): number;
  draw(art: string, x?: number, y?: number, size?: number): Sprite;
  /** The player's own avatar, or somebody else's. */
  person(size: number, x: number, y: number, look?: number): Sprite;
}

export const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
export const box = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
/** A box across the whole scene, and past it on phones that are wider than any scene. */
export const band = (w: number, y: number, h: number, fill: string) => box(-WIDE, y, w + 2 * WIDE, h, fill);
export const words = (x: number, y: number, size: number, text: string, fill: string) =>
  `<text x="${x}" y="${y}" font-family="Chango" font-size="${size}" fill="${fill}" text-anchor="middle">${text}</text>`;

export type Minigame = (play: Play) => void;

interface Options {
  turn: Turn;
  look: number;
  ms: number;
  /** What happens when the time is over. */
  late: Result;
  tick(left: number): void;
  /** `left` is the part of the time that was left. */
  finished(result: Result, left: number): void;
}

const SVG = 'http://www.w3.org/2000/svg';

export function openStage(arena: HTMLElement, minigame: Minigame, { turn, look, ms, late, tick, finished }: Options) {
  const room = arena.getBoundingClientRect();
  const w = Math.round(between((H * room.width) / Math.max(1, room.height), NARROW, WIDE));
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  arena.append(svg);
  const start = performance.now();
  const frames: ((at: number, dt: number) => void)[] = [];
  let over = false;
  const end = (result: Result) => {
    if (over) return;
    over = true;
    finished(result, between(1 - (performance.now() - start) / ms, 0, 1));
  };
  const point = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const scale = Math.min(r.width / w, r.height / H);
    return { x: (e.clientX - r.left - (r.width - w * scale) / 2) / scale, y: (e.clientY - r.top - (r.height - H * scale) / 2) / scale };
  };
  const draw = (art: string, x = 0, y = 0, size = 1) => {
    const el = document.createElementNS(SVG, 'g');
    el.innerHTML = art;
    svg.append(el);
    return new Sprite(el).to(x, y, 0, size);
  };
  const touch = (on: Touch) => {
    const held = new Set<number>();
    arena.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (over) return;
      held.add(e.pointerId);
      arena.setPointerCapture(e.pointerId);
      on.down?.(point(e), e.pointerId, e);
    });
    arena.addEventListener('pointermove', (e) => {
      if (!over && held.has(e.pointerId)) on.move?.(point(e), e.pointerId);
    });
    for (const kind of ['pointerup', 'pointercancel'] as const) {
      arena.addEventListener(kind, (e) => {
        if (held.delete(e.pointerId) && !over) on.up?.(e.pointerId);
      });
    }
  };
  const random = (i: number) => {
    const x = Math.sin((turn.seed * 999 + i) * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  minigame({
    turn, look, w, ms, end, touch, random, draw,
    each: (fn) => void frames.push(fn),
    person: (size, x, y, who = look) => draw(heroArt(who, size), x, y),
  });
  let last = start;
  const frame = () => {
    if (over || !arena.isConnected) return;
    const now = performance.now();
    const at = now - start;
    tick(Math.max(0, 1 - at / ms));
    for (const fn of frames) if (!over) fn(at, Math.min(50, now - last));
    last = now;
    if (at >= ms) end(late);
    requestAnimationFrame(frame);
  };
  frame();
  return { stop: () => (over = true) };
}
