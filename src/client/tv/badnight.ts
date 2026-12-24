import { MIDDLE, type Slot } from '../../games/badnight/night.ts';
import { ROLE, type Role } from '../../games/badnight/roles.ts';
import type { BadnightTv, ReplayTv } from '../../games/badnight/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { house, MOON, portrait, REMAINS, roleCard, SHEEP_ART, SHUTTERS, SKYLINE } from '../lib/badnight.ts';
import { h, replace } from '../lib/dom.ts';
import { accuseBoard } from './accuse.ts';
import { sfx } from './audio.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './badnight.css';

const data = (s: TvState) => s.view.data as BadnightTv;

const STARS = Array.from({ length: 40 }, (_, i) => `<circle class="badnight-star" style="animation-delay:${-(i % 7) * 0.6}s" cx="${(i * 487) % 1920}" cy="${(i * 263) % 620}" r="${2 + (i % 3)}" fill="#ffe9a8"/>`).join('');

/** The sky behind everything, with the village at the bottom. */
const sky = (time: 'dusk' | 'night' | 'dawn' | 'day', ...more: HTMLElement[]) =>
  h(`div.badnight-sky.badnight-${time}`, {}, time !== 'day' && time !== 'dawn' && h('i.badnight-stars', { html: `<svg viewBox="0 0 1920 1080">${STARS}</svg>` }), ...more,
    h('i.badnight-skyline', { html: SKYLINE }));

const copies = (cards: Role[], role: Role) => cards.filter((c) => c === role).length;

/** Every role in play once, with what it does. */
const roleList = (cards: Role[]) => {
  const roles = [...new Set(cards)];
  return h('div.badnight-roles', { 'data-size': roles.length <= 6 ? 'large' : roles.length <= 9 ? 'medium' : 'small', style: `--rows:${Math.ceil(roles.length / 3)};--all:${roles.length}` },
    ...roles.map((r, i) => h('div.badnight-role', { 'data-side': ROLE[r].side, style: `--i:${i}` }, h('i', { html: portrait(r) }),
      h('p', {}, h('b', {}, ROLE[r].name, copies(cards, r) > 1 && h('em', {}, `x${copies(cards, r)}`)), h('span', {}, ROLE[r].power)))));
};

const deal: Scene = (root, first) => {
  const d = data(first);
  const faces = d.seats.map((id) => ({ id, el: h('div.badnight-reader', {}, avatar(byId(first, id))) }));
  root.append(sky('dusk'), h('div.badnight-head', {}, h('h2.display', {}, `Night ${d.night} of ${d.nights}`),
    h('p', {}, `These ${d.cards.length} cards are in play. 3 of them are in the middle.`)),
  h('div.badnight-readers', {}, ...faces.map((f) => f.el)), roleList(d.cards));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    for (const { id, el } of faces) el.classList.toggle('badnight-ready', data(state).ready.includes(id));
  };
};

const night: Scene = (root, first) => {
  const moon = h('div.badnight-moon', { html: MOON });
  const show = h('div.badnight-show');
  root.append(sky('night', moon), show);
  let shown: string | undefined = 'nothing';
  return (state) => {
    const { call, called, calls, night: number } = data(state);
    const way = Math.min(1, called / (calls + 1));
    moon.style.transform = `translate(${110 + 1330 * way}px, ${130 - Math.sin(way * Math.PI) * 100}px)`;
    const key = call ?? (called ? 'over' : 'start');
    if (key === shown) return;
    shown = key;
    if (!call) {
      replace(show, h('div.badnight-hush', {}, h('b.display', {}, called ? 'Nearly morning' : `Night ${number}`),
        h('p', {}, called ? 'Whoever is still awake, please finish.' : 'Your phone tells you what to do.')));
      return;
    }
    replace(show, h('div.badnight-actor', { html: portrait(call, false) }),
      h('div.badnight-part', { 'data-side': ROLE[call].side }, h('b.display', {}, ROLE[call].name), h('p', {}, ROLE[call].power)));
  };
};

const dawn: Scene = (root, first) => {
  const d = data(first);
  const news = h('div.badnight-news');
  root.append(sky('dawn', h('div.badnight-sun')), h('div.badnight-poster', {}, h('b.display', {}, 'Missing'), h('i', { html: SHEEP_ART }), h('strong', {}, d.sheep!), h('p', {}, 'Property of the mayor')), news);
  let shown = '';
  return (state) => {
    const { stage, gossip } = data(state);
    if (stage === shown) return;
    shown = stage!;
    if (stage === 'sheep') {
      replace(news, h('b.badnight-morning.display', {}, 'Good morning!'), h('i.badnight-remains', { html: REMAINS }), h('p', {}, 'This is all that we found.'));
      return;
    }
    const { text, top, votes } = gossip!;
    const answered = stage === 'answer';
    replace(news, h('small', {}, 'You were all asked in bed'), h('b.badnight-question', {}, text),
      h('div.badnight-named', { 'data-many': top.length > 4 }, ...(answered && top.length
        ? top.map((id) => h('div', {}, avatar(byId(state, id), 'panic'), h('b', {}, byId(state, id).name)))
        : [h('span.display', {}, answered ? 'Nobody knows' : '?')])),
      answered && top.length > 0 && h('p', {}, votes === 1 ? '1 vote each' : top.length > 1 ? `${votes} votes each` : `${votes} votes`));
  };
};

const talk: Scene = (root, first) => {
  const d = data(first);
  const count = d.seats.length;
  const homes = d.seats.map((id, i) => {
    const sign = h('div.badnight-sign');
    const el = h('div.badnight-home', {}, h('i.badnight-house', { html: house(i) }), h('div.badnight-window', {}, h('i', { html: SHUTTERS }), avatar(byId(first, id))),
      h('b.badnight-name', {}, byId(first, id).name), sign, h('div.badnight-tick', {}, 'Ready'));
    return { id, el, sign, shown: 'none' as string | undefined };
  });
  root.append(sky('day'), h('h2.badnight-title.display', {}, 'Who ate the sheep?'),
    h('div.badnight-street', { 'data-count': count, style: `--home:${count === 3 ? 39 : count === 4 ? 29 : 24}px` }, ...homes.map((x) => x.el)),
    h('div.badnight-side', {}, h('h3', {}, 'In play, 3 of them in the middle'), roleList(d.cards)));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    const { claims, ready, cards } = data(state);
    const all = Object.values(claims);
    for (const home of homes) {
      const claim = claims[home.id];
      const crowded = Boolean(claim) && all.filter((c) => c === claim).length > copies(cards, claim);
      home.el.classList.toggle('badnight-ready', ready.includes(home.id));
      home.el.classList.toggle('badnight-crowded', crowded);
      if (home.shown === claim) continue;
      home.shown = claim;
      replace(home.sign, ...(claim ? [h('i', { html: portrait(claim) }), h('span', {}, h('small', {}, 'says'), h('b', {}, ROLE[claim].name))] : [h('em', {}, 'says nothing')]));
      home.sign.dataset.side = claim ? ROLE[claim].side : '';
    }
  };
};

const vote: Scene = (root, first) => {
  const board = accuseBoard(first.players);
  const title = h('h2.scene-title.display');
  const { claims, seats } = data(first);
  const said = h('div.badnight-said.accuse-board', { 'data-size': seats.length > 6 ? 'small' : seats.length > 4 ? 'medium' : 'large' },
    ...first.players.map(({ id }) => h('div.badnight-chip', { 'data-side': claims[id] && ROLE[claims[id]].side }, claims[id] ? h('i', { html: portrait(claims[id]) }) : false, h('b', {}, claims[id] ? ROLE[claims[id]].name : 'said nothing'))),
    h('div.badnight-chip.badnight-none'));
  const rule = h('p.badnight-rule', {}, 'Whoever has the most votes is thrown out, with 2 votes or more.');
  root.append(sky('dusk'), title, rule, h('div.badnight-board', {}, board.el, said));
  const clock = timerBadge(root);
  return (state) => {
    const { vote: votes, out } = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('badnight-counting', votes!.shown);
    title.textContent = votes!.shown ? 'The votes' : 'Who has to leave?';
    board.set(votes!, out);
  };
};

/** Where the middle of a card is, by its place on the table. */
function layout(count: number) {
  const em = count <= 4 ? 34 : count <= 6 ? 31 : count <= 8 ? 29 : 28;
  const step = Math.min(330, 1800 / count);
  const people = 192 + em * 7;
  const row = people + 162 + em * 3.5;
  return {
    em, step, people, was: 162 + em * 7 + 9,
    at: (slot: Slot) => (slot < count ? [960 + (slot - (count - 1) / 2) * step, row] : [960 + (slot - count - (MIDDLE - 1) / 2) * (em * 5 + 46), 180 + em * 3.5]),
  };
}

const SWAP_MS = 1300;
const SWAP_AFTER_MS = 900;

/** All the cards of the table, which fly when they change places. */
function table(root: HTMLElement, { dealt }: ReplayTv, count: number) {
  const { em, at } = layout(count);
  const cards = dealt.map((role, i) => ({ el: roleCard(role, i < count ? '' : 'badnight-mid'), slot: -1 }));
  root.append(h('div.badnight-table', { style: `font-size:${em}px` }, ...cards.map((c) => c.el)));
  const spot = ([x, y]: number[], size = 1) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${size})`;
  return (now: ReplayTv) => {
    now.places.forEach((card, slot) => {
      const c = cards[card];
      c.el.classList.toggle('badnight-shut', !now.up.includes(slot));
      c.el.classList.toggle('badnight-seen', Boolean(now.event?.at.includes(slot)));
      if (c.slot === slot) return;
      const [from, to] = [at(Math.max(0, c.slot)), at(slot)];
      const moving = c.slot >= 0;
      const up = from[1] === to[1] ? (from[0] < to[0] ? -190 : 130) : 0;
      c.slot = slot;
      c.el.style.transform = spot(to);
      if (!moving) return;
      c.el.animate([{ transform: spot(from) }, { transform: spot([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + up], 1.2) }, { transform: spot(to) }],
        { duration: SWAP_MS, delay: SWAP_AFTER_MS, easing: 'ease-in-out', fill: 'backwards' });
    });
  };
}

const CAPTION: Record<string, [string, string]> = {
  dealt: ['This is who you were', 'These cards were dealt before the night.'],
  covered: ['Then it got dark', 'Watch the cards.'],
  turning: ['This is who you are', 'Only the card that you have now counts.'],
  dog: ['The dog of the Shepherd!', 'Whoever the Shepherd voted for has to leave too.'],
};

const reveal: Scene = (root, first) => {
  const d = data(first);
  const count = d.seats.length;
  const { em, step, people: top, was: chip } = layout(count);
  const caption = h('div.badnight-caption');
  const people = d.seats.map((id, i) => {
    const face = avatar(byId(first, id));
    const mark = h('div.badnight-mark');
    const was = d.replay!.dealt[i];
    const el = h('div.badnight-person', { style: `left:${960 + (i - (count - 1) / 2) * step - step / 2}px;top:${top}px;width:${step}px` }, face, mark, h('b', {}, byId(first, id).name),
      h('div.badnight-was', { 'data-side': ROLE[was].side, style: `top:${chip}px` }, h('small', {}, 'was'), ROLE[was].name));
    return { id, el, face, mark };
  });
  root.append(sky('night'), caption, h('div.badnight-people', { 'data-many': count > 7 }, ...people.map((p) => p.el)), h('div.badnight-middle', { style: `top:${160 + em * 3.5}px;right:${960 + em * 7.5 + 76}px` }, 'In the middle'));
  const move = table(root, d.replay!, count);
  let shown = '';
  return (state) => {
    const { stage, replay, out, verdict, scores } = data(state);
    root.dataset.stage = stage;
    move(replay!);
    const key = `${stage} ${replay!.at}`;
    if (key === shown) return;
    const animate = Boolean(shown);
    shown = key;
    const swap = replay!.event && ['rob', 'mix', 'sleepwalk'].includes(replay!.event.kind);
    if (animate && swap) setTimeout(() => root.isConnected && sfx('whoosh'), SWAP_AFTER_MS);
    if (verdict) replace(caption, h('b.display', {}, verdict.title), h('p', {}, verdict.why));
    else if (replay!.event) replace(caption, h('p.badnight-deed', {}, replay!.event.text));
    else replace(caption, h('b.display', {}, CAPTION[stage!][0]), h('p', {}, CAPTION[stage!][1]));
    people.forEach(({ id, el, face, mark }, slot) => {
      const gained = verdict ? scores!.find((s) => s.id === id)!.gained : 0;
      const won = verdict?.winners.includes(id);
      const leaving = out.includes(id);
      el.classList.toggle('badnight-acts', Boolean(replay!.event?.by.includes(slot)));
      el.classList.toggle('badnight-won', Boolean(won));
      setMood(face, verdict ? (won ? 'happy' : 'sad') : leaving && stage !== 'dealt' ? 'panic' : 'idle');
      replace(mark, leaving && h('span', {}, 'Out'), gained > 0 && h('em.display', {}, `+${gained}`));
    });
    if (verdict?.winners.length) confetti(root, 40);
  };
};

export const badnightScenes: Record<string, Scene> = {
  'badnight:intro': introScene('One Bad Night', [
    ['Sleep', 'Your phone gives you a secret role. At night, cards change places.'],
    ['Argue', 'Say who you are and what you saw. Or say something else.'],
    ['Vote', 'Throw somebody out. If it is a werewolf, the village wins.'],
  ]),
  'badnight:deal': deal,
  'badnight:night': night,
  'badnight:dawn': dawn,
  'badnight:talk': talk,
  'badnight:vote': vote,
  'badnight:reveal': reveal,
  'badnight:scores': scoresScene('Written on the barn'),
  'badnight:final': finalScene,
};
