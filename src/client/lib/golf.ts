import { HEIGHT, WIDTH } from '../../games/golf/holes.ts';
import { BALL, CUP, cornerOf, findAll, POST, RATE, TILE, type Knock, type Point } from '../../games/golf/physics.ts';
import type { ShotView } from '../../games/golf/view.ts';
import { h } from './dom.ts';
import './golf.css';

const INK = '#1d1a2f';
export const BALL_COLORS = ['#fff6e0', '#f2553d', '#ffc63a', '#5cb8ff', '#ff8fb8', '#b58cff'];

/** Half of the outer wall is left out, to make the rest bigger. */
const EDGE = TILE / 2;
export const COURSE = { x: EDGE, y: EDGE, width: WIDTH * TILE - 2 * EDGE, height: HEIGHT * TILE - 2 * EDGE };
export const COURSE_BOX = `${COURSE.x} ${COURSE.y} ${COURSE.width} ${COURSE.height}`;

const CHEVRON: Record<string, number> = { '>': 0, v: 90, '<': 180, '^': 270 };
const MOLES: Record<string, string> = { 1: '#8a4fae', 2: '#c2632d' };

/** A course seen from above, `COURSE.width` by `COURSE.height`. */
export function courseArt(map: string[]) {
  const layers = { grass: '', dark: '', sand: '', dots: '', water: '', waves: '', ice: '', shine: '', slope: '', edge: '', things: '' };
  const tileOf = (c: number, r: number) => map[r]?.[c] ?? '#';
  map.forEach((row, r) => [...row].forEach((tile, c) => {
    if (tile === '#') return;
    const [x, y] = [c * TILE, r * TILE];
    const [mx, my] = [x + 5, y + 5];
    // A little bigger than the tile, so no gaps show between them.
    const box = `M${x - 0.1} ${y - 0.1}h10.2v10.2h-10.2z`;
    layers.grass += box;
    if ((c + r) % 2) layers.dark += box;
    if (tile === 's') {
      layers.sand += box;
      layers.dots += `M${x + 2} ${y + 3}h.1M${x + 7} ${y + 2}h.1M${x + 5} ${y + 6}h.1M${x + 8} ${y + 8}h.1M${x + 2.5} ${y + 8}h.1`;
    } else if (tile === '~') {
      layers.water += box;
      layers.waves += `M${x + 1.5} ${y + (c % 2 ? 3.5 : 6.5)}q1.7-1.6 3.5 0t3.5 0`;
    } else if (tile === 'i') {
      layers.ice += box;
      if ((c + r) % 2) layers.shine += `M${x + 2} ${y + 7}l5-5M${x + 5.5} ${y + 8}l2.5-2.5`;
    } else if (tile in CHEVRON) {
      layers.slope += `<path d="${box}" fill="#d9a441"/><path transform="translate(${mx} ${my}) rotate(${CHEVRON[tile]})" d="M-2-3l3 3-3 3" fill="none" stroke="#8a5a12" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (tile === 'T') {
      layers.things += `<rect x="${x + 1.2}" y="${y + 1.2}" width="7.6" height="7.6" rx="1.4" fill="#fff6e0" opacity=".45"/>`;
    } else if (tile === 'o') {
      layers.things += `<circle cx="${mx}" cy="${my + 0.7}" r="${POST}" fill="${INK}" opacity=".35"/><circle cx="${mx}" cy="${my}" r="${POST - 0.3}" fill="#f2553d" stroke="${INK}" stroke-width=".6"/><circle cx="${mx}" cy="${my}" r="1.5" fill="#fff6e0"/>`;
    } else if (tile in MOLES) {
      layers.things += `<ellipse cx="${mx}" cy="${my}" rx="4.6" ry="4.4" fill="${MOLES[tile]}" stroke="${INK}" stroke-width=".5"/><circle cx="${mx}" cy="${my}" r="3" fill="${INK}"/><circle cx="${mx}" cy="${my + 1}" r="2" fill="#7a5a48"/><circle cx="${mx - 0.7}" cy="${my + 0.4}" r=".35" fill="#fff"/><circle cx="${mx + 0.7}" cy="${my + 0.4}" r=".35" fill="#fff"/><circle cx="${mx}" cy="${my + 1.2}" r=".5" fill="#ff8fb8"/>`;
    } else if (tile === 'x') {
      const [sx, sy] = cornerOf(map, c, r);
      layers.things += `<path d="M${mx + sx * 5.1} ${my + sy * 5.1}H${mx - sx * 5}L${mx + sx * 5.1} ${my - sy * 5}z" fill="#7a4526"/><path d="M${mx - sx * 5} ${my + sy * 5}L${mx + sx * 5} ${my - sy * 5}" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>`;
    }
    if (tileOf(c, r - 1) === '#') layers.edge += `M${x} ${y}h10`;
    if (tileOf(c, r + 1) === '#') layers.edge += `M${x} ${y + 10}h10`;
    if (tileOf(c - 1, r) === '#') layers.edge += `M${x} ${y}v10`;
    if (tileOf(c + 1, r) === '#') layers.edge += `M${x + 10} ${y}v10`;
  }));
  const [cup] = findAll(map, 'O');
  return `<svg viewBox="${COURSE_BOX}" aria-hidden="true"><path d="M0 0h160v90H0z" fill="#7a4526"/>
    <path d="${layers.grass}" fill="#6cb85a"/><path d="${layers.dark}" fill="#61ab50"/><path d="${layers.sand}" fill="#ecd08a"/><path d="${layers.dots}" stroke="#b8954a" stroke-width=".9" stroke-linecap="round"/>
    <path d="${layers.water}" fill="#2f86c9"/><path d="${layers.waves}" fill="none" stroke="#a9dcff" stroke-width=".8" stroke-linecap="round"/><path d="${layers.ice}" fill="#cdeef7"/><path d="${layers.shine}" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>
    ${layers.slope}${layers.things}<path d="${layers.edge}" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
    <circle cx="${cup.x}" cy="${cup.y}" r="${CUP}" fill="${INK}" stroke="#fff6e0" stroke-width=".6"/><path d="M${cup.x} ${cup.y}V${cup.y - 9}" stroke="#fff6e0" stroke-width=".9" stroke-linecap="round"/><path d="M${cup.x + 0.4} ${cup.y - 9.2}l5.6 2-5.6 2z" fill="#f2553d" stroke="${INK}" stroke-width=".4" stroke-linejoin="round"/></svg>`;
}

/** A ball to put on top of something as big as the course. It rolls along each shot once. */
export function golfBall(color: string, onKnock?: (what: Knock | 'putt') => void) {
  const el = h('div.golf-ball', { style: `width:${(200 * BALL) / COURSE.width}%;height:${(200 * BALL) / COURSE.height}%` }, h('i', { style: `background:${color}` }));
  const place = (x: number, y: number) => {
    el.style.transform = `translate(${((x - COURSE.x - BALL) / (2 * BALL)) * 100}%, ${((y - COURSE.y - BALL) / (2 * BALL)) * 100}%)`;
  };
  let shown = 0;
  let resting: Point | undefined;

  function roll({ n, path, knocks }: ShotView) {
    shown = n;
    const start = performance.now();
    const last = path.length / 2 - 1;
    const left = [...knocks];
    onKnock?.('putt');
    const frame = () => {
      if (!el.isConnected || shown !== n) return;
      const at = Math.min(last, ((performance.now() - start) / 1000) * RATE);
      const i = Math.floor(at);
      const next = Math.min(i + 1, last);
      const [x, y, toX, toY] = [path[2 * i], path[2 * i + 1], path[2 * next], path[2 * next + 1]];
      // A mole's tunnel is a jump, not a very fast roll.
      const part = Math.abs(toX - x) + Math.abs(toY - y) > 120 ? 0 : at - i;
      place((x + (toX - x) * part) / 10, (y + (toY - y) * part) / 10);
      while (left.length && left[0].at <= at + 1) {
        const { what } = left.shift()!;
        onKnock?.(what);
        if (what === 'splash' || what === 'cup') el.classList.add('golf-gone');
      }
      if (at < last) requestAnimationFrame(frame);
      else if (resting) rest(resting);
    };
    resting = undefined;
    frame();
  }
  function rest(at: Point) {
    resting = at;
    shown = 0;
    place(at.x, at.y);
  }
  return {
    el,
    /** `at` is where it lies without a shot. */
    set(at: Point, shot: ShotView | undefined, holed: boolean) {
      if (shot) {
        if (shot.n === shown) return;
        el.classList.remove('golf-gone');
        roll(shot);
      } else {
        rest(at);
        el.classList.toggle('golf-gone', holed);
      }
    },
  };
}
