import { CATS, COLS, FINDS, MOODS, ROOMS, ROWS, type CrumbsTv, type Frame } from '../../games/crumbs/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { BATTERY, catArt, findArt, FLUFF, roomArt, SCARED_CAT, TILE, VACUUM } from '../lib/crumbs.ts';
import { h, replace } from '../lib/dom.ts';
import { tempo } from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { confetti, stream, type Scene } from './scenes.ts';
import './crumbs.css';

/** A little longer than the time between two frames, so nothing stops in between. */
const GLIDE_MS = 70;
const TURBO_TEMPO = 1.35;
const DEGREES = [-90, 180, 90, 0];
const LOOKS = [[0, -5], [-5, 0], [0, 5], [5, 0]];
/** The last things that were found. More don't fit. */
const SHOWN_FINDS = 6;

interface Walker {
  el: HTMLElement;
  at: [number, number];
  from: [number, number];
  to: [number, number];
  since: number;
}
const walker = (el: HTMLElement): Walker => ({ el, at: [0, 0], from: [0, 0], to: [0, 0], since: 0 });
const pixels = (n: number) => (n / 100 + 0.5) * TILE;
const corner = (index: number) => ({ x: (index % COLS) * TILE, y: Math.floor(index / COLS) * TILE });

function put(w: Walker, x: number, y: number) {
  w.at = [x, y];
  w.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

const room: Scene = (root, first) => {
  const d = first.view.data as CrumbsTv;
  const [player] = first.players;
  const [width, height] = [COLS * TILE, ROWS * TILE];
  const canvas = h('canvas', { width, height }) as HTMLCanvasElement;
  const dust = canvas.getContext('2d')!;
  const disc = h('div.crumbs-disc', { html: VACUUM });
  const face = avatar(player);
  const hero = walker(h('div.crumbs-hero', {}, disc, face));
  const cats = CATS.map((_, i) => ({
    ...walker(h('div.crumbs-cat', {}, h('div.crumbs-hunts', { html: catArt(i) }), h('div.crumbs-scared', { html: SCARED_CAT }), h('div.crumbs-fluff', { html: FLUFF }))), dir: -1, mood: -1,
  }));
  const batteries = new Map(d.batteries.map((index) => {
    const { x, y } = corner(index);
    return [index, h('div.crumbs-battery', { style: `left:${x - 4}px;top:${y - 4}px`, html: BATTERY })];
  }));
  const find = h('div.crumbs-find', { style: `left:${16 * TILE - 8}px;top:${11 * TILE - 8}px` });
  const banner = h('div.crumbs-banner.display');
  const field = h('div.crumbs-field', { style: `width:${width}px;height:${height}px` }, h('div.crumbs-room', { html: roomArt(d.walls, ROOMS[(d.number - 1) % ROOMS.length]) }), canvas,
    ...batteries.values(), find, ...cats.map((c) => c.el), hero.el, banner);
  const score = h('div.crumbs-score.display');
  const lives = h('div.crumbs-lives');
  const found = h('div.crumbs-found');
  root.append(field, h('div.crumbs-side', {}, h('div.round-tag', {}, `Room ${d.number}`), h('h2.display', {}, d.room), score, lives,
    h('div.crumbs-names', {}, ...CATS.map((c, i) => h('div', {}, h('i', { html: catArt(i) }), h('span', {}, h('b', {}, c.name), c.habit)))), found));

  const sweep = (index: number) => {
    const { x, y } = corner(index);
    dust.clearRect(x, y, TILE, TILE);
    batteries.get(index)?.remove();
    batteries.delete(index);
  };
  const scatter = (crumbs: number[]) => {
    dust.clearRect(0, 0, width, height);
    dust.fillStyle = '#ffe2a6';
    for (const index of crumbs) {
      const { x, y } = corner(index);
      dust.beginPath();
      dust.arc(x + TILE / 2, y + TILE / 2, 5 + (index % 3) * 0.7, 0, 2 * Math.PI);
      dust.fill();
    }
  };

  function go(w: Walker, x: number, y: number, now?: number) {
    const [px, py] = [pixels(x), pixels(y)];
    w.to = [px, py];
    // A tunnel leads to the other side at once.
    if (now === undefined || Math.abs(px - w.at[0]) + Math.abs(py - w.at[1]) > 3 * TILE) put(w, px, py);
    w.from = w.at;
    w.since = now ?? 0;
  }
  function show({ at, score: points, turbo, ate, won }: Frame, now?: number) {
    go(hero, at[0], at[1], now);
    disc.style.transform = `rotate(${DEGREES[at[2]]}deg)`;
    cats.forEach((cat, i) => {
      const [x, y, dir, mood] = at.slice(3 + i * 4, 7 + i * 4);
      go(cat, x, y, now);
      if (mood !== cat.mood) cat.el.className = `crumbs-cat crumbs-is-${MOODS[mood]}`;
      if (dir !== cat.dir) cat.el.querySelector('.crumbs-eyes')!.setAttribute('transform', `translate(${LOOKS[dir].join(' ')})`);
      Object.assign(cat, { dir, mood });
    });
    if (field.classList.contains('crumbs-turbo') !== turbo) {
      field.classList.toggle('crumbs-turbo', turbo);
      tempo(turbo ? TURBO_TEMPO : 1);
    }
    score.textContent = String(points);
    if (ate !== undefined) sweep(ate);
    if (won) {
      const label = h('div.crumbs-won.display', { style: `left:${pixels(won.at.x * 100) - 150}px;top:${pixels(won.at.y * 100) - 30}px` }, String(won.points));
      field.append(label);
      setTimeout(() => label.remove(), 1100);
    }
  }
  show(d.frame);
  stream.listener = (frame: Frame) => show(frame, performance.now());

  const frame = () => {
    if (!root.isConnected) return;
    const now = performance.now();
    for (const w of [hero, ...cats]) {
      if (w.at[0] === w.to[0] && w.at[1] === w.to[1]) continue;
      const t = Math.min(1, (now - w.since) / GLIDE_MS);
      put(w, w.from[0] + (w.to[0] - w.from[0]) * t, w.from[1] + (w.to[1] - w.from[1]) * t);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  let stage = '';
  return (state) => {
    const now = state.view.data as CrumbsTv;
    scatter(now.crumbs);
    for (const index of [...batteries.keys()]) if (!now.batteries.includes(index)) sweep(index);
    if (now.stage !== 'play') show(now.frame);
    find.className = `crumbs-find ${now.find ? '' : 'crumbs-none'}`;
    find.innerHTML = now.find ? findArt(now.find) : '';
    replace(lives, ...Array.from({ length: now.lives }, () => h('i', { html: VACUUM })));
    replace(found, ...now.found.slice(-SHOWN_FINDS).map((id) => h('i', { title: FINDS.find((f) => f.id === id)!.name, html: findArt(id) })));
    if (stage === now.stage) return;
    stage = now.stage;
    if (stage !== 'play') tempo(1);
    banner.classList.toggle('crumbs-none', stage === 'play');
    banner.textContent = stage === 'ready' ? 'Ready?' : stage === 'clean' ? 'Clean!' : now.lives ? 'Caught!' : 'Game over';
    hero.el.classList.toggle('crumbs-caught', stage === 'caught');
    setMood(face, stage === 'caught' ? 'panic' : stage === 'clean' ? 'happy' : 'idle');
    if (stage === 'clean') confetti(root, 30);
  };
};

export const crumbsScenes: Record<string, Scene> = {
  'crumbs:intro': introScene('Crumbs!', [
    ['Clean', 'You ride a vacuum cleaner. Steer with the stick on your phone, and get every crumb.'],
    ['Run', 'Four cats hate that noise. Do not let them catch you.'],
    ['Charge', 'With a battery you are stronger than a cat. For a few seconds.'],
  ]),
  'crumbs:room': room,
  'crumbs:final': recordScene('The bag is full'),
};
