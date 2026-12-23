import { LINES, other, type FigureView, type Side, type TrolleyStream, type TrolleyTv } from '../../games/trolley/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { figure } from '../lib/trolley.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { INK, PAPER, SKY, SUN, TOMATO } from './palette.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import './trolley.css';

const GREY = '#9aa7b5';
const WOOD = '#a0622d';

const RAIL_Y = [325, 705];
/** Where the characters stand, between the fork and the tunnels. */
const PLACES = { left: 505, width: 1290 };
const FORK = { from: 300, bend: 420, to: 520, y: 575 };
const START_X = 176;
const END_X = 2160;
const FORK_MS = 700;
const SPEED = 1.15;
/** From this far on, everybody on that track sees it coming. */
const TURNED = 0.35;

const branch = (side: Side) => `M${FORK.from} ${FORK.y}C${FORK.bend} ${FORK.y} ${FORK.bend} ${RAIL_Y[side]} ${FORK.to} ${RAIL_Y[side]}H1960`;

const rails = (d: string) => `<path d="${d}" transform="translate(0 15)" stroke="#5c4636" stroke-width="16" stroke-dasharray="16 16"/>
  <path d="${d}" transform="translate(0 7)" stroke="${INK}" stroke-width="14"/><path d="${d}" transform="translate(0 4)" stroke="#c3cedb" stroke-width="7"/>`;

const pine = (x: number, y: number, size: number) => `<path d="M${x} ${y}l${size * 0.35} ${-size * 1.5} ${size * 0.35} ${size * 1.5}zM${x + size * 0.28} ${y - 4}h${size * 0.14}v14h${-size * 0.14}z"/>`;

const LAND = `<svg viewBox="0 0 1920 1080" aria-hidden="true">
  <defs><linearGradient id="tr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27304f"/><stop offset=".14" stop-color="#4b4272"/><stop offset=".26" stop-color="#a65a74"/><stop offset=".38" stop-color="#ee9c62"/></linearGradient></defs>
  <path d="M0 0h1920v1080H0z" fill="url(#tr-sky)"/>
  <circle cx="1160" cy="330" r="170" fill="#ffd98a" opacity=".28"/><circle cx="1160" cy="330" r="112" fill="#ffd98a" opacity=".55"/>
  ${[[90, 40], [420, 128], [700, 30], [985, 118], [1210, 36], [1430, 120], [1620, 30], [1880, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${PAPER}" opacity=".7"/>`).join('')}
  <path d="M0 440l150-130 90 80 180-190 170 180 130-90 190 130 170-110 220 120 180-150 190 130 250-90v420H0z" fill="#4a4170"/>
  <path d="M420 200l-52 55 30-8 22 22 26-20 26 8z" fill="#e6d9ea" opacity=".75"/>
  <path d="M0 640q240-120 520-50t560-20 460 10 380-40v540H0z" fill="#3b4a5c"/>
  <g fill="#2c3a4a">${[[60, 640, 60], [120, 650, 80], [260, 625, 54], [1500, 610, 70], [1570, 620, 52]].map(([x, y, s]) => pine(x, y, s)).join('')}</g>
  <path d="M470 350H1920V556H470z" fill="#6d5a6e"/><path d="M470 350H1920v20H470z" fill="#80697f"/>
  ${Array.from({ length: 8 }, (_, i) => `<path d="M${500 + i * 185} 560V460q72-90 144 0v100z" fill="#3b4a5c"/>`).join('')}
  <path d="M0 610Q160 580 330 596t170 128H1920v356H0z" fill="#4c6b52"/><path d="M0 880q420-60 900-26t1020-20v246H0z" fill="#3d5945"/>
  <g fill="none" stroke="#6b8f6c" stroke-width="5" stroke-linecap="round">${[[70, 905], [420, 865], [980, 895], [1240, 1030], [1560, 880], [1840, 990], [330, 1040], [820, 1050]].map(([x, y]) => `<path d="M${x} ${y}l-7-16M${x + 8} ${y}v-22M${x + 16} ${y}l7-15"/>`).join('')}</g>
</svg>`;

const RAILS = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none">
  ${rails(branch(0))}${rails(branch(1))}${rails(`M-60 ${FORK.y}H${FORK.from + 40}`)}
  <path class="tr-glow red" d="${branch(0)}" stroke="${TOMATO}"/><path class="tr-glow blue" d="${branch(1)}" stroke="${SKY}"/></g></svg>`;

const hole = (y: number) => `<path d="M1812 ${y + 6}V${y - 130}q6-60 60-66h60v202z" fill="${INK}"/>`;
const TUNNELS_BACK = `<svg viewBox="0 0 1920 1080" aria-hidden="true">${RAIL_Y.map(hole).join('')}</svg>`;
const TUNNELS = `<svg viewBox="0 0 1920 1080" aria-hidden="true">${RAIL_Y.map((y, i) => `<path d="M1872 ${y + 12}V${y - 118}q4-40 48-46v176z" fill="#4a3d58"/>
  <path d="M1794 ${y + 12}V${y - 132}q8-76 82-82h60v26h-54q-50 6-54 60v128z" fill="${i ? '#4f86b8' : '#c2503f'}" stroke="${INK}" stroke-width="5"/>
  <path d="M1796 ${y - 60}h32M1796 ${y - 110}h32M1806 ${y - 160}l30 16M1840 ${y - 200}l14 28" stroke="${INK}" stroke-width="4"/>`).join('')}</svg>`;

export const TROLLEY = `<svg viewBox="0 0 300 206" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M112 34L78-6h52" fill="none" stroke-width="7"/>
  <circle cx="82" cy="180" r="24" fill="#5b5870"/><circle cx="216" cy="180" r="24" fill="#5b5870"/><circle cx="82" cy="180" r="8" fill="${SUN}"/><circle cx="216" cy="180" r="8" fill="${SUN}"/>
  <path d="M22 38h226q36 4 42 60l4 62q0 10-10 10H22q-12 0-12-12V50q0-12 12-12z" fill="${SUN}"/>
  <path d="M10 116h282l2 44q0 10-10 10H22q-12 0-12-12z" fill="${TOMATO}"/><path d="M10 116h282" stroke-width="7"/>
  <path d="M4 40q4-18 24-18h210q24 0 34 22z" fill="${TOMATO}"/><path d="M40 56h112v50H40z" fill="#bfe3f2"/>
  <path d="M170 18q0-20 16-20t16 20z" fill="${GREY}"/><circle cx="186" cy="20" r="5" fill="${INK}"/>
  <circle cx="196" cy="84" r="25" fill="#fff"/><circle cx="254" cy="84" r="23" fill="#fff"/><g class="tr-pupils"><circle cx="203" cy="86" r="10" fill="${INK}"/><circle cx="261" cy="86" r="9.5" fill="${INK}"/></g>
  <path class="tr-grin" d="M184 132h96q-6 28-48 28t-48-28z" fill="${PAPER}"/><path class="tr-grin" d="M208 133v23M232 133v26M256 133v23"/>
  <path d="M290 154h16v14h-20z" fill="${GREY}"/></g></svg>`;

const LEVER = `<svg viewBox="-70 -70 280 140" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M0-9h130v18H0z" fill="${GREY}"/><circle cx="140" cy="0" r="30" fill="${SUN}"/><path d="M126-12q6-10 16-10" fill="none" stroke="${PAPER}"/><circle r="32" fill="#5b5870"/><circle r="11" fill="${SUN}"/></g></svg>`;

/** What is left of somebody who flew away. */
const SHOES = `<svg viewBox="0 0 120 80" aria-hidden="true"><g class="tr-smoke" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"><path d="M36 40q-10-10 0-18t0-18M84 40q-10-10 0-18t0-18"/></g><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" fill="${WOOD}"><path d="M20 50h18q4 12 20 13 4 2 2 11H18z"/><path d="M68 50h18q4 12 20 13 4 2 2 11H66z"/></g></svg>`;
const STAR = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-19Q2-2 19 0 2 2 0 19-2 2-19 0-2-2 0-19z" fill="${PAPER}"/></svg>`;

const data = (s: TvState) => s.view.data as TrolleyTv;

function headline(state: TvState, d: TrolleyTv): [title: string, note: string] {
  const name = (id: string) => byId(state, id).name;
  const driver = name(d.driver);
  const fresh = d.newest ? ([0, 1] as const).map((side) => ({ side, f: d.tracks[side].find((f) => f.id === d.newest) })).find(({ f }) => f) : undefined;
  switch (d.stage) {
    case 'cast': return [`${driver} drives`, 'Teams, put somebody lovely on your own track, and somebody awful on the other'];
    case 'board':
      if (!fresh) return ['Here they come', 'Somebody is standing on the rails'];
      return [`On the ${LINES[fresh.side]}`, `${name(fresh.f!.by)} ${fresh.f!.terrible ? 'sent somebody terrible' : 'hopes that you like this one'}`];
    case 'detail': return ['Nobody is that simple', 'Teams, add a detail to somebody on the rails'];
    case 'pin': return ['One more thing...', fresh ? `${name(fresh.f!.detail!.by)} knows something about them` : 'It may change everything'];
    case 'talk': return [`${LINES[d.speaker!]}, speak!`, `Tell ${driver} out loud to hit the ${LINES[other(d.speaker!)]} instead`];
    case 'free': return ['Everybody at once!', `Keep arguing, and secretly guess what ${driver} will do`];
    case 'lever': return [`${driver}, choose`, 'Which track does the trolley hit?'];
    case 'go': return ['Too late now', `The trolley takes the ${LINES[d.hit!]}`];
    case 'crash': {
      const victim = d.tracks[d.hit!].find((f) => f.id === d.victim);
      return victim ? ['Farewell', victim.text] : ['Ding ding!', `Here it comes, on the ${LINES[d.hit!]}`];
    }
    case 'result': return [`The ${LINES[other(d.hit!)]} is safe`, `The ${LINES[d.hit!]} is now very empty`];
  }
}

/** A point of the way of the trolley, and how steep it is there. `t` goes from 0 to 1 in the fork. */
function inFork(side: Side, t: number): { x: number; y: number; turn: number } {
  const u = 1 - t;
  const x = u ** 3 * FORK.from + 3 * u * u * t * FORK.bend + 3 * u * t * t * FORK.bend + t ** 3 * FORK.to;
  const y = FORK.y * (u ** 3 + 3 * u * u * t) + RAIL_Y[side] * (t ** 3 + 3 * u * t * t);
  return { x, y, turn: (side ? 1 : -1) * 30 * Math.sin(Math.PI * t) };
}

const pose = (x: number, y: number, turn = 0) => `translate(${x - 150}px, ${y - 200}px) rotate(${turn}deg)`;

function ride(trolley: HTMLElement, side: Side) {
  const straight = (END_X - FORK.to) / SPEED;
  const total = FORK_MS + straight;
  const steps = Array.from({ length: 11 }, (_, i) => {
    const { x, y, turn } = inFork(side, i / 10);
    return { transform: pose(x, y, turn), offset: (FORK_MS * (0.3 + 0.07 * i)) / total };
  });
  trolley.animate([{ transform: pose(START_X, FORK.y), offset: 0 }, ...steps, { transform: pose(END_X, RAIL_Y[side]), offset: 1 }], { duration: total, fill: 'forwards' });
}

/** For animations that would otherwise hide an endless one on the same element. */
function once(el: HTMLElement, cls: string, ms: number) {
  replay(el, cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

const hitAt = (x: number) => FORK_MS + Math.max(0, x - 120 - FORK.to) / SPEED;

function plaque(state: TvState, side: Side, team: string[]) {
  const rows = team.map((id) => {
    const p = byId(state, id);
    const face = avatar(p);
    const gain = h('i.tr-gain');
    return { id, face, gain, el: h('div.tr-member', {}, face, h('b', {}, p.name), gain) };
  });
  const el = h('div.tr-plaque', { 'data-side': side, 'data-many': team.length > 3, 'data-few': team.length < 3 }, h('div.tr-line.display', {}, LINES[side]), h('div.tr-members', {}, ...rows.map((r) => r.el)));
  return { el, rows };
}

function resultBoard(state: TvState, d: TrolleyTv) {
  const { guessed, guessers, driverPoints } = d.result!;
  const saved = other(d.hit!);
  const faces = (ids: string[]) => h('div.tr-faces', { 'data-many': ids.length > 5 }, ...ids.map((id) => avatar(byId(state, id), 'happy')));
  const part = (title: string, points: string, body: HTMLElement, note: string) =>
    h('div.tr-part', {}, h('h3', {}, title), body, h('div.tr-points.display', {}, points), h('p', {}, note));
  const driver = byId(state, d.driver);
  return h('div.tr-result', { style: `top:${RAIL_Y[d.hit!] - 178}px` },
    part(`The ${LINES[saved]}`, '+1000', faces(d.teams[saved]), 'for a track in one piece'),
    part('Saw it coming', guessed.length ? '+200' : '0', guessed.length ? faces(guessed) : h('div.tr-nobody', {}, 'Nobody'), 'for guessing the driver'),
    part(`${driver.name}, the driver`, driverPoints ? `+${driverPoints}` : '0', h('div.tr-faces', {}, avatar(driver, driverPoints ? 'happy' : 'sad')),
      guessers ? `${guessed.length} of ${guessers} expected this` : 'Nobody guessed anything'));
}

const round: Scene = (root, first) => {
  const d0 = data(first);
  const driver = byId(first, d0.driver);
  const width = PLACES.width / d0.places;
  const placeX = (i: number) => PLACES.left + width * (i + 0.5);
  const title = h('div.tr-title.display');
  const note = h('div.tr-note');
  const strips = [0, 1].map((side) => h('div.tr-strip', { 'data-side': side, 'data-count': d0.places }));
  const plaques = ([0, 1] as const).map((side) => plaque(first, side, d0.teams[side]));
  const seat = avatar(driver);
  const cab = h('div.tr-cab', {}, h('div.tr-driver', {}, seat), h('div', { html: TROLLEY }));
  const trolley = h('div.tr-trolley', { style: `transform:${pose(START_X, FORK.y)}` }, cab);
  const lever = h('div.tr-lever', { html: LEVER });
  const mood = h('div.tr-mood');
  const shouts = h('div.tr-shouts');
  const sky = h('div.tr-layer');
  root.append(h('div.tr-layer', { html: LAND }), h('div.tr-layer', { html: TUNNELS_BACK }), h('div.tr-layer', { html: RAILS }), ...strips, ...plaques.map((p) => p.el),
    lever, trolley, h('div.tr-layer', { html: TUNNELS }), sky, h('div.tr-round', {}, `Round ${d0.number} of ${d0.of}`), title, note, mood, shouts);
  const clock = timerBadge(root);

  const shown = new Map<string, { el: HTMLElement; body: HTMLElement; sign: HTMLElement; side: Side; x: number; detail?: boolean }>();
  let crashed = false;
  let objected = 0;
  const lastWave = [0, 0];

  function aim(v: number, choosing: boolean) {
    lever.style.transform = `rotate(${v * 48}deg)`;
    root.style.setProperty('--red', String(Math.max(0, -v)));
    root.style.setProperty('--blue', String(Math.max(0, v)));
    cab.style.setProperty('--look', `${v * 9}px`);
    strips.forEach((strip, side) => {
      const scared = choosing && (side ? v : -v) >= TURNED;
      strip.classList.toggle('aimed', scared);
    });
    for (const { body, side } of shown.values()) body.classList.toggle('panic', choosing && (side ? v : -v) >= TURNED);
  }

  stream.listener = ({ lever: v, bell, wave }: TrolleyStream) => {
    if (v !== undefined) aim(v, true);
    if (bell) once(cab, 'ringing', 600);
    if (wave !== undefined && performance.now() - lastWave[wave] > 350) {
      lastWave[wave] = performance.now();
      once(strips[wave], 'waving', 400);
    }
  };

  function draw(f: FigureView, side: Side, i: number) {
    let one = shown.get(f.id);
    if (!one) {
      const x = placeX(i);
      const body = figure(f, f.terrible, 'tr-body');
      const sign = h('div.tr-sign', {}, h('div.tr-name', { class: `tr-name ${f.terrible ? 'terrible' : ''}` }, f.text));
      const el = h('div.tr-one', { style: `left:${x - width / 2}px;width:${width}px;top:${RAIL_Y[side] - 178}px` }, body, sign);
      one = { el, body, sign, side, x };
      shown.set(f.id, one);
      strips[side].append(el);
    }
    if (f.detail && !one.detail) {
      one.detail = true;
      one.sign.append(h('div.tr-detail', {}, `...${f.detail.text}`));
      replay(one.body, 'startled');
    }
  }

  function crash(hit: Side, animated: boolean) {
    crashed = true;
    strips[hit].classList.add('hit');
    if (!animated) {
      trolley.style.display = 'none';
      for (const { el, body, side } of shown.values()) {
        if (side !== hit) continue;
        body.style.visibility = 'hidden';
        el.append(h('div.tr-shoes', { html: SHOES }));
      }
      return;
    }
    ride(trolley, hit);
    setTimeout(() => root.isConnected && replay(root, 'tr-quake'), FORK_MS);
    for (const { el, body, side, x } of shown.values()) {
      if (side !== hit) continue;
      const delay = hitAt(x);
      const far = Math.min(1800, x + 160 + Math.random() * 380) - x;
      const high = 70 + Math.random() * 60 - RAIL_Y[side];
      const spin = (Math.random() < 0.5 ? -1 : 1) * (720 + Math.random() * 540);
      body.classList.add('panic');
      body.animate([
        { transform: 'none', easing: 'ease-out' },
        { transform: `translate(${far * 0.5}px, ${high * 0.75}px) rotate(${spin * 0.5}deg) scale(1.25)`, offset: 0.45, easing: 'ease-in' },
        { transform: `translate(${far}px, ${high + 60}px) rotate(${spin}deg) scale(.04)` },
      ], { delay, duration: 1150, fill: 'forwards' });
      const star = h('div.tr-star', { html: STAR, style: `left:${x + far}px;top:${RAIL_Y[side] - 40 + high}px;animation-delay:${delay + 1100}ms` });
      sky.append(star, h('div.tr-boom', { style: `left:${x}px;top:${RAIL_Y[side] - 90}px;animation-delay:${delay - 60}ms` }, h('i')));
      el.append(h('div.tr-shoes', { html: SHOES, style: `animation-delay:${delay + 150}ms` }));
    }
  }

  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.dataset.stage = d.stage;
    root.classList.toggle('timed', !!state.view.timer);
    const [big, small] = headline(state, d);
    title.textContent = big;
    note.textContent = small;
    d.tracks.forEach((track, side) => track.forEach((f, i) => draw(f, side as Side, i)));
    for (const [id, { el }] of shown) {
      el.classList.toggle('newest', id === d.newest);
      el.classList.toggle('victim', id === d.victim);
    }
    if (mood.dataset.mood !== (d.mood ?? '')) {
      mood.dataset.mood = d.mood ?? '';
      replace(mood, h('div.tr-says', {}, d.mood ? `"${d.mood}."` : 'The driver is thinking...'), h('div.tr-who', {}, avatar(driver), h('b', {}, driver.name)));
    }
    if (d.stage !== 'crash' && d.stage !== 'result') aim(d.lever, d.stage === 'lever' || d.stage === 'go');

    const after = d.stage === 'result';
    plaques.forEach(({ el, rows }, side) => {
      el.classList.toggle('speaking', d.speaker === side);
      el.classList.toggle('quiet', d.speaker !== undefined && d.speaker !== side);
      for (const { id, face, gain, el: row } of rows) {
        row.classList.toggle('done', d.done.includes(id));
        const gained = after ? d.scores.find((s) => s.id === id)!.gained : 0;
        gain.textContent = gained ? `+${gained}` : '';
        setMood(face, after ? (side === d.hit ? 'sad' : 'happy') : d.stage === 'go' || d.stage === 'crash' ? (side === d.hit ? 'panic' : 'happy') : d.speaker === side ? 'happy' : 'idle');
      }
    });
    setMood(seat, ['go', 'crash'].includes(d.stage) ? 'panic' : 'idle');

    if (d.objections.length < objected) replace(shouts);
    for (const id of d.objections.slice(objected)) shouts.append(h('div.tr-shout.display', { style: `--at:${(d.objections.indexOf(id) * 37) % 100}` }, 'Objection!', h('span', {}, byId(state, id).name)));
    objected = d.objections.length;

    if (d.hit !== undefined && !crashed && (d.stage === 'crash' || after)) crash(d.hit, !after && !d.victim);
    if (after && !root.querySelector('.tr-result')) {
      strips[d.hit!].classList.add('cleared');
      strips[other(d.hit!)].classList.add('safe');
      root.append(resultBoard(state, d));
      confetti(root, 30);
    }
  };
};

export const trolleyScenes: Record<string, Scene> = {
  'trolley:intro': (root, state) => {
    introScene('Wrong Track', [
      ['Protect', 'Lovely characters go on your own track. Awful ones go on the other.'],
      ['Argue', 'Tell the driver, out loud, why the other track has to go.'],
      ['Pull', 'The driver hits one track. The team on the other one scores.'],
    ])(root, state);
    root.append(h('div.tr-intro', {}, h('div', { html: TROLLEY })));
  },
  'trolley:round': round,
  'trolley:scores': scoresScene('At the depot'),
  'trolley:final': finalScene,
};
