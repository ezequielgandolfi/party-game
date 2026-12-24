import { FIELD } from '../../games/dogs/levels.ts';
import { HEARTS, MEADOWS, MOST_STARS, PAWS, WOOL, type DogsEnd, type DogsTv, type Positions } from '../../games/dogs/view.ts';
import { avatar } from '../lib/avatar.ts';
import { BAD_SHEEP, BONE, DOG_COLORS, dogArt, meadowArt, STAR } from '../lib/dogs.ts';
import { h, replace } from '../lib/dom.ts';
import { SHEEP } from '../lib/sheep.ts';
import { introScene } from './common.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import './dogs.css';

/** A little longer than the time between two positions, so nothing stops in between. */
const GLIDE_MS = 130;

interface Walker {
  el: HTMLElement;
  at: [number, number];
  from: [number, number];
  to: [number, number];
  since: number;
  flags: number;
}
const walker = (el: HTMLElement): Walker => ({ el, at: [0, 0], from: [0, 0], to: [0, 0], since: 0, flags: -1 });

function put(w: Walker, x: number, y: number) {
  w.at = [x, y];
  w.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  w.el.style.zIndex = String(10 + Math.round(y / 10));
}

const stars = (count: number, of: number) => Array.from({ length: of }, (_, i) => h('i', { class: i < count ? '' : 'dogs-off', html: STAR }));

const meadow: Scene = (root, first) => {
  const d = first.view.data as DogsTv;
  let clock = first.view.timer && timerBadge(root);
  const flock = Array.from({ length: d.sheep }, (_, i) => walker(h('div.dogs-sheep', {}, h('div', { html: d.at[i * 3 + 2] & WOOL.bad ? BAD_SHEEP : SHEEP }))));
  const pack = d.dogs.map((id, i) => walker(h('div.dogs-dog', {}, h('div', { html: dogArt(DOG_COLORS[i]) }), h('b', { style: `background:${DOG_COLORS[i]}` }, d.dogs[0] === d.dogs[1] ? `Dog ${i + 1}` : byId(first, id).name), h('span.display', {}, 'Woof!'))));
  const flags = d.dogs.map((_, i) => h('div.dogs-goal', { style: `border-color:${DOG_COLORS[i]}` }));
  const field = h('div.dogs-field', { style: `width:${FIELD.width}px;height:${FIELD.height}px` }, h('div.dogs-ground', { html: meadowArt(d.ground) }), ...flags, ...flock.map((w) => w.el), ...pack.map((w) => w.el));
  const count = h('b.display');
  const need = h('span');
  const bones = h('div.dogs-bones');
  const banner = h('div.dogs-banner');
  // Not on top of the gate.
  const place = d.ground.pen.y + d.ground.pen.h / 2 < FIELD.height / 2 ? 'dogs-low' : '';
  root.append(field,
    h('div.dogs-side', {}, count, need, bones),
    h('div.dogs-title', {}, h('div.round-tag', {}, `Meadow ${d.number} of ${MEADOWS}`), h('h2.display', {}, d.ground.name)), banner);

  const show = (at: Positions, now?: number) => {
    const head = (w: Walker, x: number, y: number, f: number, names: Record<string, number>) => {
      if (f !== w.flags) for (const [name, bit] of Object.entries(names)) w.el.classList.toggle(`dogs-${name}`, Boolean(f & bit));
      w.flags = f;
      if (now === undefined) {
        put(w, x, y);
        w.to = [x, y];
      } else {
        w.from = w.at;
        w.to = [x, y];
        w.since = now;
      }
    };
    flock.forEach((w, i) => head(w, at[i * 3], at[i * 3 + 1], at[i * 3 + 2], WOOL));
    pack.forEach((w, i) => {
      const k = flock.length * 3 + i * 5;
      head(w, at[k], at[k + 1], at[k + 2], PAWS);
      flags[i].style.transform = `translate(${at[k + 3]}px, ${at[k + 4]}px)`;
      flags[i].classList.toggle('dogs-there', !(at[k + 2] & PAWS.runs));
    });
  };
  show(d.at);
  stream.listener = (at: Positions) => show(at, performance.now());
  const frame = () => {
    if (!root.isConnected) return;
    const now = performance.now();
    for (const w of [...flock, ...pack]) {
      if (w.at[0] === w.to[0] && w.at[1] === w.to[1]) continue;
      const t = Math.min(1, (now - w.since) / GLIDE_MS);
      put(w, w.from[0] + (w.to[0] - w.from[0]) * t, w.from[1] + (w.to[1] - w.from[1]) * t);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  let stage = '';
  return (state) => {
    const now = state.view.data as DogsTv;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    replace(count, `${now.home}`, h('small', {}, `of ${now.sheep}`));
    need.textContent = now.home >= now.need ? 'Enough! Now get them all.' : `At least ${now.need} have to go home`;
    count.classList.toggle('dogs-enough', now.home >= now.need);
    if (stage === now.stage) return;
    stage = now.stage;
    replace(bones, ...Array.from({ length: HEARTS }, (_, i) => h('i', { class: i < now.hearts ? '' : 'dogs-off', html: BONE })));
    banner.className = `dogs-banner ${place} ${stage === 'play' ? 'dogs-hide' : ''}`;
    if (stage === 'ready') replace(banner, h('b.display', {}, now.ground.name), h('p', {}, `Bring at least ${now.need} of ${now.sheep} sheep into the pen`));
    else if (stage === 'result') {
      replace(banner, h('b.display', {}, !now.stars ? 'Too few!' : now.home === now.sheep ? 'All home!' : `${now.home} of ${now.sheep}!`),
        now.stars ? h('div.dogs-stars', {}, ...stars(now.stars, MOST_STARS)) : h('p', {}, now.hearts ? 'One bone less. Try this meadow again.' : 'That was the last bone.'));
      if (now.stars === MOST_STARS) confetti(root, 30);
    }
  };
};

const final: Scene = (root, first) => {
  const d = first.view.data as DogsEnd;
  const most = MEADOWS * MOST_STARS;
  root.append(h('h2.scene-title.display', {}, d.won ? 'Good dogs!' : 'Bad dogs!'),
    h('div.dogs-total', {}, h('i', { html: STAR }), h('b.display', {}, `${d.stars}`), h('span', {}, `of ${most} stars. `, d.won ? `All ${MEADOWS} meadows are empty.` : `The sheep won in meadow ${d.number}. Try again from there with your phone.`)),
    h('div.dogs-team', {}, ...d.team.map(({ id, brought }) => {
      const p = byId(first, id);
      return h('div.dogs-member', {}, avatar(p, d.won ? 'happy' : 'sad'), h('b', {}, p.nick), h('span', {}, `${brought} sheep`));
    })),
    d.records.length ? h('div.podium-line', {}, `New record: ${d.records.map((id) => byId(first, id).nick).join(', ')}`) : '');
  if (d.won) confetti(root);
};

export const dogsScenes: Record<string, Scene> = {
  'dogs:intro': introScene('Good Dog, Bad Sheep', [
    ['Run', 'Drag on your phone to where your dog should go.'],
    ['Push', 'Sheep run away from dogs. Go behind them, not into them.'],
    ['Together', 'Get the flock into the pen before the time is up.'],
  ]),
  'dogs:meadow': meadow,
  'dogs:final': final,
};
