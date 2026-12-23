import { heroOf, itemOf, MONSTERS, monsterOf } from '../../games/dungeon/content.ts';
import { LIVES, TREASURES, type DungeonPhone } from '../../games/dungeon/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { CHEST, HEART, itemArt, monsterArt } from '../lib/dungeon.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './dungeon.css';

type Children = (Node | false | undefined)[];
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const say = (text: string, small?: string) => h('div.dg-say', {}, h('b', {}, text), small && h('span', {}, small));
const button = (cls: string, text: string, onclick: () => void, small?: string) => h('button', { class: `dg-button ${cls}`, onclick }, text, small && h('small', {}, small));

const purse = (d: DungeonPhone) => h('div.dg-purse', { 'aria-label': `${d.lives} of ${LIVES} lives, ${d.treasures} of ${TREASURES} treasures` },
  ...Array.from({ length: LIVES }, (_, i) => h('i', { class: i < d.lives ? '' : 'gone', html: HEART })),
  ...Array.from({ length: TREASURES }, (_, i) => h('i', { class: i < d.treasures ? '' : 'gone', html: CHEST })));

const itemInside = (id: string, beats: boolean) => [itemArt(id), h('div', {}, h('b', {}, itemOf(id).name), beats ? h('em', {}, 'Beats this one') : h('span', {}, itemOf(id).does))];

function equipment(d: DungeonPhone) {
  const health = heroOf(d.hero).hp + d.items.reduce((sum, id) => sum + (itemOf(id).hp ?? 0), 0);
  return h('div.dg-part.dg-equipment', {}, h('h3', {}, `Equipment left. Health: ${health}`),
    h('div.dg-items', {}, ...(d.items.length ? d.items.map((id) => h('div.dg-row', {}, ...itemInside(id, false))) : [h('p', {}, 'Nothing at all.')])));
}

/** Every copy of every monster is a dot: seen by this player, or still unknown. */
function monsters(d: DungeonPhone) {
  return h('div.dg-part.dg-monsters', {}, h('h3', {}, 'Monsters'),
    h('div.dg-kinds', {}, ...MONSTERS.map((m) => {
      const seen = d.saw.filter((s) => s.monster === m.id);
      const dots = Array.from({ length: m.copies }, (_, i) => h('i', { class: seen[i]?.where ?? '' }));
      return h('div', { class: `dg-kind ${seen.length === m.copies && seen.every((s) => s.where === 'out') ? 'none' : ''}` }, h('b', {}, String(m.strength)), monsterArt(m.id), h('div.dg-dots', {}, ...dots));
    })),
    h('p.dg-legend', {}, h('span', {}, h('i.in'), 'You hid it'), h('span', {}, h('i.out'), 'You kept it out'), h('span', {}, h('i'), 'Unknown')));
}

let tab: 'items' | 'monsters' = 'items';

/** On short screens only one of the two parts is visible. */
function facts(d: DungeonPhone, refit: () => void) {
  const parts = h('div.dg-facts');
  const tabs = (['items', 'monsters'] as const).map((id) => h('button.dg-tab', { onclick: () => choose(id) }, id === 'items' ? 'Equipment' : 'Monsters'));
  const choose = (id: typeof tab) => {
    tab = id;
    parts.dataset.tab = id;
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', String((i === 0) === (id === 'items'))));
    refit();
  };
  parts.append(h('div.dg-tabs', {}, ...tabs), equipment(d), monsters(d));
  choose(tab);
  return parts;
}

function decide(d: DungeonPhone, ctx: PhoneContext): Children {
  const m = monsterOf(d.drawn!);
  let chosen = '';
  const out = button('throw', '', () => chosen && ctx.act('out', chosen)) as HTMLButtonElement;
  const items = d.items.map((id) => h('button.dg-row', { onclick: () => choose(id) }, ...itemInside(id, !!itemOf(id).beats?.includes(m.id))));
  function choose(id: string) {
    chosen = id;
    items.forEach((el, i) => el.setAttribute('aria-pressed', String(d.items[i] === id)));
    out.disabled = !id;
    out.textContent = id ? 'Keep it out' : 'Choose what to throw';
  }
  choose('');
  return [
    h('div.dg-drawn', {}, monsterArt(m.id), h('div', {}, h('small', {}, 'Only you can see it'), h('b', {}, m.name), h('span', {}, `Strength ${m.strength}`))),
    d.items.length > 0 && h('div.dg-part.dg-equipment', {}, h('h3', {}, 'To keep it out, throw one away:'), h('div.dg-items', {}, ...items)),
    !d.items.length && h('p.dg-legend', {}, 'There is nothing left to throw away, so it has to go in.'),
    h('div.dg-buttons', {}, d.items.length > 0 && out, button('in', 'Into the dungeon', () => ctx.act('in'))),
  ];
}

function pickName(d: DungeonPhone, ctx: PhoneContext): Children {
  const tag = (id: string) => {
    const seen = d.saw.filter((s) => s.monster === id);
    return seen.some((s) => s.where === 'in') ? 'You hid it' : seen.length === monsterOf(id as never).copies ? 'Kept out' : '';
  };
  return [say('Name a monster', 'It cannot hurt you in there'), h('div.dg-kinds.dg-pick', {}, ...MONSTERS.map((m) =>
    h('button.dg-kind', { onclick: () => ctx.act('name', m.id), 'aria-label': m.name }, h('b', {}, String(m.strength)), monsterArt(m.id), h('small', {}, tag(m.id) || m.name))))];
}

function body(state: PhoneState, d: DungeonPhone, ctx: PhoneContext, refit: () => void): Children {
  const mine = d.turn === state.me.id;
  const f = d.fight;
  const who = f ? nameOf(state, f.who) : '';
  const entering = f?.who === state.me.id;
  if (d.phase === 'choose' && d.drawn) return decide(d, ctx);
  if (d.phase === 'name' && mine) return pickName(d, ctx);
  if (d.phase === 'use' && f) {
    const m = monsterOf(f.monster!);
    if (!mine) return [say(`${who} has to decide`, `${m.name} takes ${m.strength} of ${f.health} health`), facts(d, refit)];
    return [
      h('div.dg-drawn', {}, monsterArt(m.id), h('div', {}, h('b', {}, m.name), h('span', {}, `Takes ${m.strength} of your ${f.health} health`))),
      h('p.dg-legend', {}, `${f.left} more inside`),
      h('div.dg-buttons.dg-column', {}, ...d.uses.map((id) => button('in', `Use the ${itemOf(id).name}`, () => ctx.act('use', id), itemOf(id).does)),
        button('throw', m.strength >= f.health ? 'Take it, and fall' : `Take it: -${m.strength} health`, () => ctx.act('take'))),
    ];
  }
  if (d.phase === 'alive') return [say(entering ? 'You did it! A treasure.' : `${who} came back with a treasure.`), purse(d)];
  if (d.phase === 'dead') return [say(entering ? (d.lives ? 'You lost a life. One more left.' : 'That was your last life.') : `${who} did not make it.`, entering ? undefined : 'Look innocent.'), purse(d)];
  if (f) {
    const waiting = d.saw.filter((s) => s.where === 'in' && !s.met).map((s) => monsterOf(s.monster).name);
    const mineInside = waiting.length ? `Still inside, from you: ${waiting.join(', ')}` : 'None of your monsters are inside now';
    return [say(entering ? 'You are in there!' : `${who} is in there!`, d.phase === 'enter' ? 'Look at the TV' : mineInside), facts(d, refit)];
  }
  if (d.out) return [say('You are out of the game', 'Enjoy the show')];
  if (d.phase === 'hero') return [say(heroOf(d.hero).name, 'This is what the hero has'), facts(d, refit)];
  if (d.phase === 'draw' && mine) {
    return [say('Your turn', d.canPass ? `${d.pile} in the dungeon` : 'It is empty, so you cannot pass yet'), facts(d, refit),
      h('div.dg-buttons', {}, d.canPass && button('throw', 'Pass', () => ctx.act('pass')), button('in', 'Draw a monster', () => ctx.act('draw')))];
  }
  if (d.passed) return [say('You passed. Safe!', 'Try not to give anything away'), facts(d, refit)];
  return [say(d.turn ? `${nameOf(state, d.turn)} is thinking` : 'Look at the TV', `${d.pile} in the dungeon, ${d.deck} left to draw`), facts(d, refit)];
}

const play: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.dg-body');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.dg-body, .dg-facts, .dg-part, .dg-items, .dg-kinds, .dg-row, .dg-kind');
  let shown = '';
  return (state) => {
    const d = state.view.data as DungeonPhone;
    clock.set(state.view.timer);
    root.classList.toggle('dg-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(box, ...body(state, d, ctx, fit));
    box.classList.toggle('dg-decide', d.phase === 'choose' && !!d.drawn && d.items.length > 0);
    box.classList.toggle('dg-result', d.phase === 'alive' || d.phase === 'dead' || (d.out && !d.fight));
    fit();
  };
};

export const dungeonScreens: Record<string, Screen> = {
  'dungeon:intro': introScreen,
  'dungeon:table': play,
  'dungeon:cave': play,
  'dungeon:final': podiumScreen('Rich, and still in one piece'),
};
