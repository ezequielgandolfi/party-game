import type { ShipTv } from '../../games/ship/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { Clock } from '../lib/clock.ts';
import { h, replay } from '../lib/dom.ts';
import { PLANET, ROCK, SHIP, SHIP_WINDOWS } from './art.ts';
import { confetti, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as ShipTv;

function vessel(state: TvState) {
  const el = h('div.vessel', { html: SHIP });
  // With fewer than four players the crew sits in the middle windows.
  const seats = state.players.length <= 2 ? [1, 2] : [0, 1, 2, 3];
  const crew = state.players.map((p, i) => {
    const face = avatar(p);
    face.classList.add('passenger');
    face.style.left = `${SHIP_WINDOWS[seats[i]] - 44}px`;
    el.append(face);
    return face;
  });
  return { el, crew };
}

const damageLevel = (d: ShipTv) => Math.ceil(((d.maxHull - d.hull) / d.maxHull) * 5);

export const shipIntro: Scene = (root, first) => {
  const { el } = vessel(first);
  const step = (n: number, text: string) => h('div.ship-rule', { style: `--i:${n}` }, text);
  root.append(
    h('div.stars'),
    h('h1.game-title.display', {}, 'Ship Happens'),
    h('div.ship-spot.intro', {}, el),
    h('div.ship-rules', {},
      step(1, 'Read your order OUT LOUD'), step(2, 'Listen for YOUR controls'), step(3, 'Keep the ship in one piece')),
  );
};

export const shipFly: Scene = (root, first) => {
  const { el, crew } = vessel(first);
  const hull = h('div.hull');
  for (let i = 0; i < data(first).maxHull; i++) hull.append(h('i'));
  const marker = h('div.route-ship');
  const shield = h('div.shield');
  const rocks = h('div.rocks', {}, ...Array.from({ length: 6 }, (_, i) =>
    h('div.rock', { html: ROCK, style: `top:${i * 130 - 60}px;animation-delay:${-i * 0.47}s;width:${90 + ((i * 53) % 110)}px` })));
  const banner = h('div.meteor-banner.display');
  const spot = h('div.ship-spot', {}, el, shield);
  root.append(
    h('div.stars.fast'),
    h('div.ship-top', {},
      h('div.sector.display', {}, `Sector ${data(first).sector} of ${data(first).sectors}`),
      h('div.hull-box', {}, h('span', {}, 'Hull'), hull)),
    h('div.route', {}, h('div.route-line'), marker, h('div.route-planet', { html: PLANET })),
    spot, rocks, banner,
  );
  if (data(first).twist === 'flip') el.classList.add('flipped');
  const clock = new Clock(banner, (left) => {
    banner.textContent = `Tap your shield! ${Math.ceil(left / 1000)}`;
  });
  let hits = data(first).hits;
  return (state) => {
    const d = data(state);
    [...hull.children].forEach((c, i) => c.classList.toggle('gone', i >= d.hull));
    hull.classList.toggle('low', d.hull <= 3);
    marker.style.transform = `translateX(${Math.min(1, d.progress / d.goal) * 1300}px)`;
    el.dataset.damage = String(damageLevel(d));
    root.classList.toggle('meteors', Boolean(d.meteor));
    clock.set(d.meteor);
    shield.style.opacity = String(d.meteor ? 0.15 + 0.85 * (d.shields.length / state.players.length) : 0);
    crew.forEach((face, i) => {
      const p = state.players[i];
      setMood(face, d.meteor ? (d.shields.includes(p.id) ? 'happy' : 'panic') : d.hull <= 3 ? 'panic' : 'idle');
      face.classList.toggle('away', !p.connected);
    });
    if (d.hits !== hits) {
      hits = d.hits;
      replay(root, 'quake');
    }
  };
};

export const shipClear: Scene = (root, first) => {
  const d = data(first);
  const { el, crew } = vessel(first);
  crew.forEach((c) => setMood(c, 'happy'));
  el.dataset.damage = String(damageLevel(d));
  root.append(h('div.stars.warp'), h('h2.scene-title.display', {}, `Sector ${d.sector - 1} cleared!`),
    h('div.ship-spot', {}, el), h('div.ship-note', {}, `Hull patched to ${d.hull} of ${d.maxHull}. Everyone gets new controls.`));
};

export const shipWon: Scene = (root, first) => {
  const d = data(first);
  const { el, crew } = vessel(first);
  crew.forEach((c) => setMood(c, 'happy'));
  el.dataset.damage = String(damageLevel(d));
  root.append(h('div.stars'), h('div.big-planet', { html: PLANET }), h('h2.scene-title.display', {}, 'You made it!'),
    h('div.ship-spot.landing', {}, el),
    h('div.rating', {}, ...[1, 2, 3].map((n) => h('span', { class: n <= d.stars ? 'on' : '', style: `--i:${n}` }, '★'))));
  confetti(root);
};

export const shipLost: Scene = (root, first) => {
  const d = data(first);
  root.append(h('div.stars'), h('h2.scene-title.display', {}, 'Kaboom.'),
    h('div.debris', {}, ...first.players.map((p, i) => {
      const face = avatar(p, 'sad');
      face.style.cssText += `;--i:${i}`;
      return h('div.floater', { style: `--i:${i}` }, face, h('div.nick', {}, p.nick));
    })),
    h('div.ship-note', {}, `You reached sector ${d.sector} of ${d.sectors}. Try it again from your phone.`));
};
