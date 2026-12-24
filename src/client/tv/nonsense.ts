import { ACTIONS, DAY_POINTS, KINDS, NEWS_MS, PANIC, PLACES, ROLES, SAMPLES, seatAt, WIN_POINTS, type EpidemicView, type News } from '../../games/nonsense/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replay } from '../lib/dom.ts';
import { TINTS } from '../lib/heist.ts';
import { COLORS, groupSvg, landArt, mapSvg, namesArt, roleArt, townArt } from '../lib/nonsense.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { put, walk } from './pieces.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './nonsense.css';

const SCALE = 1.45;
const OVER = { turn: '', news: '', won: 'Everybody is boring again!', lost: 'Total nonsense!', late: 'Out of days' };

const map: Scene = (root, first) => {
  const d = first.view.data as EpidemicView;
  const clock = first.view.timer && timerBadge(root);
  const spot = (town: number, seat: number) => {
    const { x, y } = seatAt(town, seat);
    return { x: x * SCALE, y: y * SCALE };
  };
  const towns = PLACES.map(({ x, y }) => h('div.nonsense-town', { style: `left:${x * SCALE}px;top:${y * SCALE}px` }));
  const pawns = d.people.map((p, i) => {
    const face = avatar(byId(first, p.id));
    const el = h('div.nonsense-pawn', { style: `--tint:${TINTS[i]}` }, face);
    put(el, spot(p.at, i));
    return { el, face, at: p.at };
  });
  const pings = h('div');
  const board = h('div.nonsense-map', {}, h('div', { html: mapSvg(landArt(d)) }), ...towns, h('div.nonsense-names', { html: mapSvg(namesArt(d.names, 21)) }), ...pawns.map((p) => p.el), pings);
  const panic = Array.from({ length: PANIC }, () => h('i'));
  const days = h('p.nonsense-days');
  const cures = KINDS.map((k, i) => {
    const dots = Array.from({ length: SAMPLES }, () => h('i'));
    return { dots, el: h('div.nonsense-cure', { style: `--kind:${COLORS[i]}` }, h('span', { html: groupSvg(i) }), h('div', {}, h('b', {}, k.name), h('div.nonsense-dots', {}, ...dots))) };
  });
  const rows = d.people.map((p, i) => {
    const doing = h('small');
    const samples = h('span.nonsense-samples');
    const score = h('b.display');
    return { doing, samples, score, el: h('div.nonsense-row', { style: `--tint:${TINTS[i]}` }, avatar(byId(first, p.id)), h('i.nonsense-role', { html: roleArt[p.role] }), h('div', {}, h('b', {}, byId(first, p.id).nick), doing), samples, score) };
  });
  const over = h('div.nonsense-over.display');
  root.append(board, h('div.nonsense-side', {}, h('div.nonsense-panic', {}, h('b', {}, 'Panic'), ...panic), days, h('div.nonsense-cures', {}, ...cures.map((c) => c.el)), ...rows.map((r) => r.el)), over);

  let told = d.news[d.news.length - 1]?.n ?? 0;
  let waiting = 0;
  const shown = d.towns.map(() => '');
  const drawTown = (now: EpidemicView, i: number) => {
    const key = now.towns[i].join();
    if (shown[i] === key) return;
    shown[i] = key;
    towns[i].innerHTML = `<svg viewBox="-60 -90 120 150" aria-hidden="true">${townArt(now.towns[i], false)}</svg>`;
  };
  const tell = (now: EpidemicView, news: News) => {
    drawTown(now, news.town);
    if (news.type === 'calm') return;
    towns[news.town].dataset.news = news.type;
    replay(towns[news.town], 'nonsense-pulse');
    audio.sfx(news.type === 'spread' ? 'boing' : news.type === 'bad' ? 'crash' : 'pop');
  };

  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as EpidemicView;
    const fresh = now.news.filter((n) => n.n > told);
    told = Math.max(told, ...now.news.map((n) => n.n));
    if (now.stage === 'news' && fresh.length) {
      // Each town changes when its news comes, and all others at the end.
      waiting++;
      fresh.forEach((news, i) => setTimeout(() => root.isConnected && tell(now, news), i * NEWS_MS));
      setTimeout(() => {
        waiting--;
        if (root.isConnected) now.towns.forEach((_, i) => drawTown(now, i));
      }, fresh.length * NEWS_MS);
    } else if (!waiting || now.stage !== 'news') now.towns.forEach((_, i) => drawTown(now, i));

    now.people.forEach((p, i) => {
      const pawn = pawns[i];
      if (pawn.at !== p.at) void walk(pawn.el, [spot(pawn.at, i), spot(p.at, i)], { ms: 600, hop: 40 });
      pawn.at = p.at;
      const active = now.active === p.id;
      pawn.el.classList.toggle('nonsense-active', active);
      setMood(pawn.face, now.stage === 'won' ? 'happy' : now.stage === 'lost' || now.stage === 'late' ? 'panic' : 'idle');
      const { doing, samples, score, el } = rows[i];
      doing.textContent = active ? `${now.actions} of ${ACTIONS} actions left` : ROLES[p.role].name;
      samples.innerHTML = p.samples.flatMap((n, kind) => Array(n).fill(groupSvg(kind))).join('');
      score.textContent = String(p.score);
      el.classList.toggle('nonsense-active', active);
      el.classList.toggle('away', !byId(state, p.id).connected);
    });
    panic.forEach((el, i) => el.classList.toggle('nonsense-on', i < now.panic));
    days.textContent = `${now.daysLeft} ${now.daysLeft === 1 ? 'day' : 'days'} left. ${now.badIn === 1 ? 'Bad news tonight!' : `Bad news in ${now.badIn} nights.`}`;
    cures.forEach(({ dots, el }, kind) => {
      dots.forEach((dot, i) => dot.classList.toggle('nonsense-on', i < now.lab[kind]));
      el.classList.toggle('nonsense-cured', now.cured[kind]);
    });
    pings.innerHTML = now.pings.map(({ id, town }) => {
      const seat = now.people.findIndex((p) => p.id === id);
      return `<div class="nonsense-ping" style="left:${PLACES[town].x * SCALE}px;top:${PLACES[town].y * SCALE}px;--tint:${TINTS[seat]};--seat:${seat}"></div>`;
    }).join('');
    if (OVER[now.stage] && !over.textContent) {
      root.querySelector('.timer')?.remove();
      over.textContent = OVER[now.stage];
      if (now.stage === 'won') {
        over.append(h('small', {}, `+${WIN_POINTS + DAY_POINTS * now.daysLeft} for everybody`));
        confetti(root, 40);
      }
    }
  };
};

export const nonsenseScenes: Record<string, Scene> = {
  'nonsense:intro': introScene('The Nonsense Epidemic', [
    ['Go', 'You have 4 actions per turn. Each road costs one.'],
    ['Calm', 'Calming a group costs one too, and gives you a sample.'],
    ['Cure', 'Bring 5 samples of a kind to the institute. Cure all four kinds.'],
  ]),
  'nonsense:map': map,
  'nonsense:final': recordScene('The epidemic is over'),
};
