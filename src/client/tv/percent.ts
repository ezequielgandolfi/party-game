import { betsFor, BET_POINTS, CLIMB_MS, MUCH, MUCH_POINTS, type Bet, type Kind, type PercentTv, type Question } from '../../games/percent/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { BET_NAMES } from '../lib/percent.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { INK, MINT, PAPER, PINK, SUN, TOMATO } from './palette.ts';
import { byId, confetti, statusRow, stream, timerBadge, type Scene } from './scenes.ts';
import './percent.css';

const data = (s: TvState) => s.view.data as PercentTv;

const METAL = '#8f86b8';
const DARK = '#2c1c55';
const bolt = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="9" fill="${METAL}"/><path d="M${x - 5} ${y - 5}l10 10" stroke="${DARK}" stroke-width="4"/>`;
const lamp = (cls: string, y: number, color: string) => `<g class="percent-lamp ${cls}">
  <g class="percent-rays" stroke="${color}" stroke-width="9" stroke-linecap="round"><path d="M462 ${y - 78}v-24M402 ${y - 54}l-17-17M522 ${y - 54}l17-17"/></g>
  <path d="M412 ${y + 20}v-26a50 50 0 0 1 100 0v26z" fill="${color}"/><path d="M430 ${y}v-8a32 32 0 0 1 26-31" fill="none" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/>
  <rect x="398" y="${y + 18}" width="128" height="26" rx="8" fill="${METAL}"/></g>`;

const MACHINE = `<svg viewBox="0 0 550 830" aria-hidden="true">
  <path d="M384 300h90v250" fill="none" stroke="${METAL}" stroke-width="20" stroke-linejoin="round"/><path d="M462 164v136" stroke="${METAL}" stroke-width="20"/>
  ${lamp('top', 120, TOMATO)}${lamp('bottom', 570, TOMATO)}
  <rect x="164" y="18" width="202" height="46" rx="16" fill="${METAL}"/><rect x="214" y="0" width="102" height="26" rx="10" fill="${DARK}"/>
  <rect x="20" y="700" width="510" height="130" rx="22" fill="${DARK}"/><rect x="146" y="676" width="238" height="44" rx="12" fill="${METAL}"/>
  ${[[44, 724], [506, 724], [44, 806], [506, 806]].map(([x, y]) => bolt(x, y)).join('')}
  <circle cx="126" cy="766" r="42" fill="${PAPER}"/><path d="M96 780a34 34 0 0 1 60 0" fill="none" stroke="${INK}" stroke-width="6"/>
  <path class="percent-dial" d="M126 772v-30" stroke="${TOMATO}" stroke-width="7" stroke-linecap="round"/>
  <rect x="200" y="740" width="150" height="54" rx="10" fill="${INK}"/><path class="percent-beat" d="M208 768h34l10-18 16 36 14-28 8 10h52" fill="none" stroke="${MINT}" stroke-width="6" stroke-linejoin="round"/>
  ${[TOMATO, SUN, MINT].map((c, i) => `<circle class="percent-led" style="--i:${i}" cx="${396 + i * 38}" cy="768" r="13" fill="${c}"/>`).join('')}
</svg>`;

const flask = (x: number, color: string, i: number) => `<g transform="translate(${x} 0)">
  <path d="M-30 20h60M-22 20v90L-96 250q-14 34 24 34H72q38 0 24-34L22 110V20" fill="rgba(255,246,224,.16)" stroke="${PAPER}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M-60 190h120l30 58q10 26-18 26H-72q-28 0-18-26z" fill="${color}"/>
  ${[-30, 6, 36].map((cx, n) => `<circle class="percent-fizz" style="--i:${i * 3 + n}" cx="${cx}" cy="240" r="${11 - n * 2}" fill="${PAPER}"/>`).join('')}</g>`;
const FLASKS = `<svg viewBox="0 0 900 300" aria-hidden="true">${[SUN, MINT, PINK].map((c, i) => flask(170 + i * 280, c, i)).join('')}
  <path d="M192 60q140-70 258 0M472 60q140-70 258 0" fill="none" stroke="${METAL}" stroke-width="12"/></svg>`;

const WAVE = `<svg viewBox="0 0 320 24" preserveAspectRatio="none"><path d="M0 14q20-18 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v10H0z" fill="currentColor"/></svg>`;

/** The big tube. Its liquid shows a percentage, and a pointer marks the guess. */
function machine(root: HTMLElement) {
  const liquid = h('div.percent-liquid', {}, h('div.percent-wave', { html: WAVE }), ...[0, 1, 2, 3, 4, 5].map((i) => h('i.percent-bubble', { style: `--i:${i}` })));
  const pointer = h('div.percent-pointer', { hidden: true }, h('i'));
  const zones = h('div.percent-zones');
  const ticks = h('div.percent-ticks');
  const el = h('div.percent-machine', {}, h('div.percent-art', { html: MACHINE }), h('div.percent-tube', {}, liquid, h('div.percent-shine')), ticks, zones, pointer);
  root.append(el);
  const tick = (values: number[]) => replace(ticks, ...values.map((v) => h('span', { style: `top:${100 - v}%` }, `${v}`)));
  tick([0, 25, 50, 75, 100]);
  const fill = (percent: number) => {
    liquid.style.transform = `translateY(${100 - percent}%)`;
    liquid.classList.toggle('empty', percent <= 0);
  };
  fill(0);
  return {
    el,
    fill,
    steps: (q: Question) => q.steps && q.steps.length < 9 && tick(q.steps),
    real: () => el.classList.add('real'),
    mark(guess: number, kind: Kind) {
      pointer.hidden = false;
      pointer.style.transform = `translateY(${(100 - guess) * 6.2}px)`;
      const zone = (from: number, to: number, cls: string) => to > from && h(`div.${cls}`, { style: `top:${100 - to}%;height:${to - from}%` });
      const [high, low] = kind === 'room' ? [100, 0] : [Math.min(100, guess + MUCH), Math.max(0, guess - MUCH)];
      replace(zones, zone(high, 100, 'much'), zone(guess, high, 'up'), zone(low, guess, 'down'), zone(0, low, 'much'));
    },
    alarm(guess: number, truth: number, kind: Kind) {
      if (kind === 'world' && Math.abs(truth - guess) >= MUCH) el.classList.add(truth > guess ? 'alarm-top' : 'alarm-bottom');
    },
    /** Rises with a few false stops, one of them at the guess. */
    climb(guess: number, truth: number, onValue: (value: number) => void) {
      const [a, b] = [truth * 0.5, truth > guess ? guess : truth * 0.86].sort((x, y) => x - y);
      const path = [[0, 0], [0.3, a], [0.44, a], [0.66, b], [0.86, b], [1, truth]];
      const start = performance.now();
      const step = () => {
        if (!el.isConnected || el.dataset.done) return;
        const t = Math.min(1, (performance.now() - start) / (CLIMB_MS - 500));
        const at = Math.max(1, path.findIndex(([time]) => time >= t));
        const [[t0, v0], [t1, v1]] = [path[at - 1], path[at]];
        const part = (t - t0) / (t1 - t0);
        const value = v0 + (v1 - v0) * part * (2 - part);
        fill(value);
        onValue(Math.round(value));
        if (t < 1) requestAnimationFrame(step);
      };
      step();
    },
    stop: () => void (el.dataset.done = 'yes'),
  };
}

const head = (q: Question, kind: Kind) => h('div.percent-head', {},
  h('div.percent-kind', { 'data-kind': kind }, kind === 'room' ? 'About this room' : 'About the world', h('span', {}, `Question ${q.number} of ${q.of}`)),
  h('div.percent-question', { 'data-size': q.text.length > 95 ? 'long' : 'short' }, q.text),
  kind === 'room' && h('div.percent-sub', {}, 'What percentage of you said yes?'));

const answers: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(h('div.question', {}, 'Tell the truth, in secret'),
    h('div.prompt', {}, 'Answer on your phone. Later you guess how many said yes'), h('div.percent-flasks', { html: FLASKS }), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).ready);
  };
};

const guess: Scene = (root, first) => {
  const { question: q, kind } = data(first) as Required<PercentTv>;
  const expert = byId(first, q.expert);
  const number = h('div.percent-live.display', {}, '?');
  root.append(head(q, kind), h('div.percent-expert', {}, h('div.percent-coat', {}, avatar(expert)), h('div.percent-tag', {}, 'Expert'), h('b', {}, expert.name)),
    h('div.percent-now', {}, h('div', {}, 'My guess is'), number, h('div.percent-shout', {}, 'Everybody else: give loud advice')));
  const tube = machine(root);
  tube.steps(q);
  const clock = timerBadge(root);
  const show = (value: number | undefined) => {
    if (value === undefined) return;
    number.textContent = `${value}%`;
    tube.fill(value);
    tube.mark(value, kind);
  };
  stream.listener = ({ at }: { at: number }) => show(at);
  return (state) => {
    clock.set(state.view.timer);
    show(data(state).guess);
  };
};

const worth = (bet: Bet) => (bet.startsWith('much') ? MUCH_POINTS : BET_POINTS);

/** One floor per bet, the highest on top. */
function floors(kind: Kind, guess: number) {
  const list = betsFor(kind, guess).map((bet) => {
    const crowd = h('div.percent-crowd');
    return { bet, crowd, el: h('div.percent-floor', { 'data-bet': bet }, h('div.percent-floor-name', {}, h('b', {}, BET_NAMES[bet]), h('span', {}, `${worth(bet)}`)), crowd) };
  });
  return { list, el: h('div.percent-floors', { 'data-count': list.length }, ...list.map((f) => f.el)) };
}

/** The expert, the guess, and a plate below it. */
function panel(state: TvState, { question, guess, machine: byMachine }: PercentTv, plate: HTMLElement) {
  const expert = byId(state, question!.expert);
  const face = avatar(expert);
  const points = h('div.percent-gain');
  const el = h('div.percent-panel', {},
    h('div.percent-who', {}, face, h('div', {}, h('div.percent-tag', {}, 'Expert'), h('b', {}, expert.name), points)),
    h('div.percent-plate', {}, h('span', {}, byMachine ? 'Guess of the machine' : 'The guess'), h('div.display', {}, `${guess}%`)), plate);
  return { el, face, points };
}

const bet: Scene = (root, first) => {
  const d = data(first) as Required<PercentTv>;
  const { question: q, kind } = d;
  const faces = first.players.filter((p) => p.id !== q.expert).map((p) => ({ id: p.id, el: h('div.percent-bettor', {}, avatar(p)) }));
  const count = h('span');
  root.append(head(q, kind), panel(first, d, h('div.percent-bettors', {}, count, h('div', {}, ...faces.map((f) => f.el)))).el, floors(kind, d.guess).el);
  const tube = machine(root);
  tube.steps(q);
  tube.fill(d.guess);
  tube.mark(d.guess, kind);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    const { ready } = data(state);
    count.textContent = `${ready.length} of ${faces.length} bets are in`;
    for (const { id, el } of faces) {
      const done = ready.includes(id);
      el.classList.toggle('done', done);
      setMood(el.firstChild as HTMLElement, done ? 'happy' : 'idle');
    }
  };
};

const FLOOR_WIDTH = 540;
const FACE_WIDTH = 100;

const reveal: Scene = (root, first) => {
  const d = data(first) as Required<PercentTv>;
  const { question: q, kind } = d;
  const number = h('div.display', {}, '?');
  const source = h('div.percent-source');
  const side = panel(first, d, h('div.percent-plate.truth', {}, h('span', {}, 'The truth'), number, source));
  const { list, el } = floors(kind, d.guess);
  const people = d.bets.filter((b) => b.bet).map((b, i) => {
    const floor = list.find((f) => f.bet === b.bet)!;
    const total = d.bets.filter((o) => o.bet === b.bet).length;
    const face = avatar(byId(first, b.id));
    const points = h('div.percent-won');
    const overlap = floor.crowd.children.length ? Math.min(8, (FLOOR_WIDTH - FACE_WIDTH) / (total - 1) - FACE_WIDTH) : 0;
    floor.crowd.append(h('div.percent-person', { style: `--i:${i};margin-left:${overlap}px` }, face, points));
    return { id: b.id, face, points };
  });
  root.append(head(q, kind), side.el, el);
  const tube = machine(root);
  tube.steps(q);
  tube.mark(d.guess, kind);
  let stage = '';
  return (state) => {
    const now = data(state);
    if (now.stage === stage) return;
    stage = now.stage!;
    if (stage === 'sides') return;
    tube.real();
    if (stage === 'climb') {
      people.forEach((p) => setMood(p.face, 'panic'));
      tube.climb(now.guess!, now.truth!, (value) => (number.textContent = `${value}%`));
      return;
    }
    tube.stop();
    tube.fill(now.truth!);
    tube.alarm(now.guess!, now.truth!, kind);
    number.textContent = `${now.truth}%`;
    source.textContent = now.source!.startsWith('Exact') ? now.source! : `Source: ${now.source}`;
    source.dataset.size = now.source!.length > 40 ? 'long' : 'short';
    for (const f of list) f.el.classList.add(now.bets.some((b) => b.bet === f.bet && b.points) ? 'right' : 'wrong');
    for (const b of now.bets) {
      const person = people.find((p) => p.id === b.id);
      if (!person) continue;
      setMood(person.face, b.points ? 'happy' : 'sad');
      if (b.points) person.points.textContent = `+${b.points}`;
    }
    setMood(side.face, now.expertPoints ? 'happy' : 'sad');
    side.points.textContent = now.expertPoints ? `+${now.expertPoints}` : 'No points';
    if (now.expertPoints >= 1000) confetti(root, 40);
  };
};

const rank: Scene = (root, first) => {
  const opening = data(first).stage === undefined && first.view.scene.includes('open');
  const count = h('div.percent-count');
  const cards = data(first).statements.map((s, i) => {
    const fill = h('i.percent-fill');
    const number = h('div.percent-number.display');
    const source = h('div.percent-from');
    const pickers = h('div.percent-pickers');
    return { fill, number, source, pickers, open: false, el: h('div.percent-card', { style: `--i:${i}` }, fill, h('div.percent-text', {}, s.text), number, source, pickers) };
  });
  root.append(h('div.percent-title.display', {}, opening ? 'From low to high' : 'Pick the three highest'),
    h('div.percent-rule', {}, '500 points for each one, and 500 more for all three'), h('div.percent-cards', {}, ...cards.map((c) => c.el)), count);
  const clock = opening ? undefined : timerBadge(root);
  return (state) => {
    const d = data(state);
    clock?.set(state.view.timer);
    if (!opening) count.textContent = `${d.ready.length} of ${state.players.length} have picked`;
    d.statements.forEach((s, i) => {
      const card = cards[i];
      if (s.percent === undefined || card.open) return;
      card.open = true;
      card.el.classList.add('open', s.place! <= 3 ? 'top' : 'low');
      card.fill.style.transform = `scaleX(${s.percent / 100})`;
      card.number.textContent = `${s.percent}%`;
      card.source.textContent = s.source!;
      card.pickers.append(...s.pickers.map((id) => avatar(byId(state, id), s.place! <= 3 ? 'happy' : 'sad')));
      if (s.place === 1) confetti(root, 40);
    });
  };
};

export const percentScenes: Record<string, Scene> = {
  'percent:intro': introScene('Percent Panic', [
    ['Guess', 'One of you is the expert, and sets a percentage on the phone.'],
    ['Bet', 'Is the real number higher or lower? Much higher or lower pays double.'],
    ['Panic', 'The tube fills up to the truth. The best guess and the right bets score.'],
  ]),
  'percent:answers': answers,
  'percent:guess': guess,
  'percent:bet': bet,
  'percent:reveal': reveal,
  'percent:scores': scoresScene('Laboratory report'),
  'percent:rank': rank,
  'percent:open': rank,
  'percent:final': finalScene,
};
