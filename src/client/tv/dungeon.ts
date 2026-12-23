import { heroOf, itemOf, MONSTERS, monsterOf, type MonsterId } from '../../games/dungeon/content.ts';
import { LIVES, TREASURES, type DungeonTv, type FightView, type SeatView } from '../../games/dungeon/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { CARD_BACK, CHEST, HEART, heroArt, itemArt, monsterArt } from '../lib/dungeon.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './dungeon.css';

const torch = (x: number) => `<path d="M${x - 9} 250h18l-5 80h-8z" fill="#6d3f1a"/><path d="M${x - 17} 238h34v16h-34z" fill="#4b5263"/>
  <g class="dg-flame"><path d="M${x} 166q34 34 20 62-20 22-40 0-12-26 20-62z" fill="#ff9a3c"/><path d="M${x} 196q16 16 9 32-9 8-18 0-6-14 9-32z" fill="#ffc63a"/></g>`;

const ENTRANCE = `<svg viewBox="0 0 620 560" aria-hidden="true">
  <path d="M10 560Q-10 300 70 190 90 60 210 60 300-14 400 50q130-6 150 130 80 110 60 380z" fill="#6b7283"/>
  <path d="M34 560q-14-220 60-340 26-120 130-124 82-60 168-6 106-4 126 122 78 120 68 348z" fill="#8f96a6"/>
  <path d="M70 330l50-20M88 240l44 26M470 260l60-26M500 340l56 14M60 430l52-8M508 440l54-10M250 84l10 34M372 78l-8 38" stroke="#6b7283" stroke-width="9" stroke-linecap="round"/>
  <path d="M150 560V320q0-150 160-150t160 150v240z" fill="#0d0b17"/>
  <path d="M192 468h236l22 30H170zM210 432h200l16 28H194zM226 402h168l13 24H213z" fill="#2c2940"/><path d="M160 506h300l10 54H150z" fill="#3a3658"/>
  <path d="M164 262q26-58 74-78l6 62zM250 180q30-10 58-10l-20 70zM316 170q34 0 62 12l-26 60zM386 186q44 22 66 74l-62-8z" fill="#fff6e0"/>
  <g class="dg-eyes"><ellipse cx="238" cy="128" rx="34" ry="24" fill="#ffc63a"/><ellipse cx="382" cy="128" rx="34" ry="24" fill="#ffc63a"/><ellipse cx="242" cy="132" rx="9" ry="18" fill="#1d1a2f"/><ellipse cx="378" cy="132" rx="9" ry="18" fill="#1d1a2f"/></g>
  <path d="M196 96l76 22M424 96l-76 22" stroke="#4b5263" stroke-width="16" stroke-linecap="round"/><path d="M76 200q40-34 70-16-10 26-70 16zM474 160q50-6 62 30-40 10-62-30z" fill="#5fae4a"/>
  ${torch(84)}${torch(536)}</svg>`;

const CAVE = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h1920v1080H0z" fill="#1c1a2b"/>
  <path d="M0 0h1920v90l-60 50-50-60-90 110-60-100-120 60-60-70-140 90-70-90-150 50-60-60-130 100-80-90-140 70-70-80-120 110-70-100-130 60-60-70-90 120-90-90z" fill="#100e1b"/>
  <path d="M0 330q150-60 260 30t300-20 340 10 330-30 330 20 360-10v560H0z" fill="#272439"/><path d="M0 800q240-34 520-14t620-6 780 10v290H0z" fill="#3b3548"/><path d="M0 800q240-34 520-14t620-6 780 10v26q-420-26-780-8t-620 6-520 14z" fill="#544c64"/>
  <path d="M180 960h120M620 900h90M900 980h160M1300 900h130M1580 980h110" stroke="#2a2536" stroke-width="12" stroke-linecap="round"/></svg>`;

const DOORWAY = `<svg viewBox="0 0 380 500" aria-hidden="true"><path d="M0 500V190Q0 0 190 0t190 190v310z" fill="#6b7283"/><path d="M20 260h44M16 380h50M316 300h50M320 420h44M92 60l30 34M288 60l-30 34M190 6v44" stroke="#4b5263" stroke-width="9" stroke-linecap="round"/>
  <path d="M62 500V200Q62 58 190 58t128 142v300z" fill="#07060d"/><path d="M90 470h200l20 30H70z" fill="#2c2940"/>
  <g class="dg-lurk"><ellipse cx="150" cy="230" rx="22" ry="15" fill="#ffc63a"/><ellipse cx="232" cy="230" rx="22" ry="15" fill="#ffc63a"/><circle cx="153" cy="231" r="7" fill="#07060d"/><circle cx="229" cy="231" r="7" fill="#07060d"/></g></svg>`;

const plural = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
const icon = (html: string, cls = '') => h('i', { class: `dg-icon ${cls}`, html });

const purse = (s: SeatView) => h('div.dg-purse', {},
  ...Array.from({ length: LIVES }, (_, i) => icon(HEART, i < s.lives ? '' : 'gone')),
  ...Array.from({ length: TREASURES }, (_, i) => icon(CHEST, i < s.treasures ? 'chest' : 'chest gone')));

function tableTitle(state: TvState, d: DungeonTv): [string, string] {
  const name = (id: string) => byId(state, id).name;
  const hero = heroOf(d.hero);
  if (d.phase === 'hero') return [hero.name, hero.joke];
  if (d.phase === 'draw') return [`${name(d.turn!)}: draw or pass?`, d.pile ? 'The last one who has not passed goes in' : 'The dungeon is empty, so nobody can pass yet'];
  if (d.phase === 'choose') return [`${name(d.turn!)} has a monster`, 'Hide it in the dungeon, or keep it out by throwing away equipment'];
  const { kind, by, item } = d.event!;
  if (kind === 'pass') return [`${name(by)} passes`, 'Safe for this round'];
  if (kind === 'in') return [`${name(by)} hides a monster`, `${plural(d.pile, 'monster')} in the dungeon`];
  return [`${name(by)} throws away the ${itemOf(item!).name}`, 'A monster goes with it, and only they know which'];
}

const table: Scene = (root, first) => {
  const start = first.view.data as DungeonTv;
  const hero = heroOf(start.hero);
  const clock = timerBadge(root);
  const title = h('div.dg-title');
  const note = h('div.dg-note');
  const health = h('b.display');
  const heroBox = h('div.dg-hero-box', {}, heroArt(hero.id), h('div.dg-hero-name', {}, hero.name), h('div.dg-health', {}, icon(HEART), health, h('span', {}, 'health')));
  const tiles = hero.items.map((item, i) => ({ id: item.id, el: h('div.dg-tile', { style: `--i:${i}` }, itemArt(item.id), h('b', {}, item.name), h('span', {}, item.does)) }));
  const inside = h('b.display');
  const cards = h('div.dg-pile');
  const cave = h('div.dg-entrance', { html: ENTRANCE });
  const deckCard = h('div.dg-card', { html: CARD_BACK });
  const deck = h('div.dg-deck', {}, deckCard, h('div.dg-deck-text'));
  const seats = start.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const purseBox = h('div');
    const status = h('div.dg-status');
    const el = h('div.dg-seat', {}, face, h('div.dg-seat-text', {}, h('div.nick', {}, p.name), purseBox, status));
    return { id: s.id, face, purseBox, status, el };
  });
  root.append(h('div.round-tag', {}, `Round ${start.round}`), h('div.dg-top', {}, title, note), heroBox, h('div.dg-tiles', {}, ...tiles.map((t) => t.el)),
    cave, cards, h('div.dg-inside', {}, inside, h('span')), deck, h('div.dg-seats', { 'data-count': seats.length }, ...seats.map((s) => s.el)));
  let shownPhase = start.phase;
  let event = start.event?.n;
  return (state) => {
    const d = state.view.data as DungeonTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const [big, small] = tableTitle(state, d);
    title.textContent = big;
    note.textContent = small;
    health.textContent = String(hero.hp + d.items.reduce((sum, id) => sum + (itemOf(id).hp ?? 0), 0));
    for (const t of tiles) t.el.classList.toggle('gone', !d.items.includes(t.id));
    inside.textContent = String(d.pile);
    inside.nextElementSibling!.textContent = d.pile === 1 ? 'monster inside' : 'monsters inside';
    replace(deck.lastElementChild!, h('b.display', {}, String(d.deck)), 'left to draw');
    if (cards.childElementCount !== d.pile) replace(cards, ...Array.from({ length: d.pile }, (_, i) => h('div.dg-card', { style: `--i:${i};--n:${d.pile}`, html: CARD_BACK })));
    for (const s of seats) {
      const v = d.seats.find((x) => x.id === s.id)!;
      const turn = d.turn === s.id;
      s.el.className = `dg-seat ${turn ? 'turn' : ''} ${v.passed ? 'passed' : ''} ${v.out ? 'out' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      replace(s.purseBox, purse(v));
      s.status.textContent = v.out ? 'Out of the game' : v.passed ? 'Passed' : turn ? (d.phase === 'choose' ? 'Holds a monster' : 'Thinking') : 'Still in';
      setMood(s.face, v.passed ? 'happy' : turn && d.pile > 4 ? 'panic' : v.out ? 'sad' : 'idle');
    }
    const from = (id: string) => seats.find((s) => s.id === id)!.face;
    const flying = () => h('div.dg-card.big', { html: CARD_BACK });
    if (d.phase === 'choose' && shownPhase === 'draw') void fly(root, flying(), deckCard, from(d.turn!), 600);
    if (d.event && d.event.n !== event) {
      const { kind, by, item } = d.event;
      if (kind === 'in') void fly(root, flying(), from(by), cards, 800).then(() => replay(cave, 'gulp'));
      if (kind === 'out') void fly(root, h('div.dg-thrown', {}, itemArt(item!)), tiles.find((t) => t.id === item)!.el, from(by), 900);
    }
    event = d.event?.n;
    shownPhase = d.phase;
  };
};

function caveTitle(state: TvState, d: DungeonTv, f: FightView): [string, string] {
  const who = byId(state, f.who).name;
  const m = f.monster && monsterOf(f.monster);
  const item = f.item && itemOf(f.item);
  switch (d.phase) {
    case 'enter': return [`${who} has to go in!`, `${f.full} health against ${plural(f.left, 'monster')}`];
    case 'name': return [`${who}, name a monster`, 'If it is in there, it is already beaten'];
    case 'door': return f.health <= 4 ? ['Something is coming...', `Only ${f.health} health left`] : f.met.length ? ['Who is next?', `${f.health} health left`] : ['The door opens...', `${plural(f.left, 'monster')} inside`];
    case 'meet': return [m!.name, `Strength ${m!.strength}`];
    case 'use': return [`${who}: use something?`, `${m!.name} would take ${m!.strength} of your ${f.health} health`];
    case 'alive': return [`${who} survives!`, 'One treasure, and here is who put what in the dungeon'];
    case 'dead': return [`${who} is beaten!`, 'One life lost, and here is who put what in the dungeon'];
    default:
      if (d.result === 'hurt') return [f.health ? 'Ouch!' : 'Oh no...', `Nothing stops ${m!.name}: ${f.change} health`];
      if (d.result === 'revived') return ['Back from the dead!', `${item && item.name}: +${f.change} health`];
      if (d.result === 'swapped') return ['Swapped!', `Goodbye, ${m!.name}. Somebody else is coming.`];
      return ['Beaten!', `${item && item.name} beats ${m!.name}${f.change ? `: +${f.change} health` : ''}`];
  }
}

const badge = (id: MonsterId) => h('div.dg-strength.display', {}, String(monsterOf(id).strength));

const cave: Scene = (root, first) => {
  const start = first.view.data as DungeonTv;
  const clock = timerBadge(root);
  const title = h('div.dg-title');
  const note = h('div.dg-note');
  const strip = h('div.dg-strip');
  const number = h('b.display');
  const heart = h('div.dg-heart', { html: HEART }, number);
  const hero = h('div.dg-fighter', {}, heroArt(start.hero));
  const p = byId(first, start.fight!.who);
  const face = avatar(p);
  const spot = h('div.dg-spot');
  const left = h('div.dg-left');
  const met = h('div.dg-met');
  const recap = h('div.dg-recap');
  const float = h('div.dg-float-text.display');
  root.append(h('div.dg-cave', { html: CAVE }), h('div.dg-danger'), h('div.round-tag', {}, `Round ${start.round}`), h('div.dg-top', {}, title, note), strip, heart, hero,
    h('div.dg-owner', {}, face, h('div.nick', {}, p.name)), h('div.dg-doorway', { html: DOORWAY }), spot, left, met, recap, float);
  let shown = '';
  return (state) => {
    const d = state.view.data as DungeonTv;
    const f = d.fight!;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d.phase, d.result, f.met.length, f.health]);
    if (key === shown) return;
    shown = key;
    const over = d.phase === 'alive' || d.phase === 'dead';
    const [big, small] = caveTitle(state, d, f);
    title.textContent = big;
    note.textContent = small;
    number.textContent = String(f.health);
    root.classList.toggle('dg-low', !over && d.phase !== 'enter' && f.health <= 4);
    root.classList.toggle('dg-over', over);
    root.classList.toggle('dg-empty-cave', !f.left);
    replace(strip, ...d.items.map((id) => {
      const item = itemOf(id);
      const state = f.item === id ? 'acts' : f.used.includes(id) ? 'gone' : '';
      return h('div', { class: `dg-tool ${state}` }, itemArt(id), h('span', {}, item.power === 'name' && f.named ? `Beats ${monsterOf(f.named).name}` : item.does));
    }), !d.items.length && h('div.dg-empty', {}, 'No equipment left. Good luck.'));
    left.textContent = over ? '' : f.left ? `${f.left} still inside` : 'Nobody left inside';
    hero.className = `dg-fighter ${d.phase === 'dead' || (d.result === 'hurt' && !f.health) ? 'down' : d.result === 'hurt' ? 'hit' : d.result === 'beaten' ? 'strike' : d.phase === 'alive' ? 'party' : ''}`;
    setMood(face, d.phase === 'alive' || d.result === 'beaten' || d.result === 'revived' ? 'happy' : d.phase === 'dead' ? 'sad' : f.health <= 4 || d.result === 'hurt' ? 'panic' : 'idle');
    replace(met, ...f.met.slice(0, f.monster ? -1 : undefined).map((id) => monsterArt(id)));

    const change = d.phase === 'hit' && f.change;
    float.textContent = change ? `${change > 0 ? '+' : ''}${change}` : '';
    float.className = `dg-float-text display ${change && change > 0 ? 'good' : ''}`;
    if (change) replay(float, 'rise');

    if (d.phase === 'name') replace(spot, h('div.dg-lineup', {}, ...MONSTERS.map((m) => h('div', {}, monsterArt(m.id), h('b', {}, m.name)))));
    else if (f.monster && !over) {
      const kind = d.phase === 'meet' ? 'comes' : d.result ?? '';
      replace(spot, h('div', { class: `dg-foe ${kind}` }, monsterArt(f.monster), badge(f.monster)),
        d.result === 'beaten' && h('div.dg-weapon', {}, itemArt(f.item!)));
    } else replace(spot);
    if (d.result === 'hurt') replay(root, 'quake');

    if (over && d.inside) {
      replace(recap, h('div.dg-ledger', {}, ...d.seats.map((s) => h('div', { class: s.id === f.who ? 'now' : '' }, avatar(byId(state, s.id)), h('div', {}, h('div.nick', {}, byId(state, s.id).name), purse(s))))),
        h('div.dg-cards', { 'data-many': d.inside.length > 7 }, ...d.inside.map(({ monster, by, met }, i) => h('div', { class: `dg-face ${met ? '' : 'unmet'}`, style: `--i:${i}` },
          badge(monster), monsterArt(monster), h('b', {}, monsterOf(monster).name), h('div.dg-by', {}, byId(state, by).name)))));
      if (d.phase === 'alive') {
        replace(spot, h('div.dg-prize', { html: CHEST }));
        confetti(root, 60);
      }
    }
  };
};

export const dungeonScenes: Record<string, Scene> = {
  'dungeon:intro': introScene('After You', [
    ['Fill', 'Draw a monster in secret. Hide it in the dungeon, or keep it out by throwing away equipment.'],
    ['Pass', 'Too dangerous? Pass. The last one who has not passed must go in.'],
    ['Survive', `${TREASURES} treasures win. Fail ${LIVES} times and you are out.`],
  ]),
  'dungeon:table': table,
  'dungeon:cave': cave,
  'dungeon:final': podiumScene,
};
