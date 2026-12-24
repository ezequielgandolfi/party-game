import { CARDS, optionsFor, type How, type Option } from '../../games/cellar/deck.ts';
import type { CellarPhone } from '../../games/cellar/view.ts';
import { CARD_COLORS, cellarArt, HEART, weaponArt } from '../lib/cellar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './cellar.css';

const ENDS = {
  dead: ['Eaten', 'The points for your monsters stay with you.'],
  out: ['You got out!', 'With all your remaining hearts.'],
  late: ['Lights out', 'You are still down there. Norbert has gone home.'],
  in: ['', ''],
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

const dive: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  const hearts = h('b.display');
  const weapon = h('div.cellar-arm');
  const left = h('div.cellar-left');
  const stats = h('div.cellar-bar', {}, h('div.cellar-hearts', {}, h('span', { html: HEART }), hearts), weapon, left);
  const cards = h('div.cellar-cards');
  const foot = h('div.cellar-foot');
  root.append(stats, cards, foot);
  const fit = fitScreen(root, '.cellar-card, .cellar-foot');
  let chosen: number | undefined;
  let last = first;
  let told = (first.view.data as CellarPhone).me.deed?.n ?? 0;

  const play = (card: number, how: How) => {
    chosen = undefined;
    ctx.act('play', { card, how });
  };
  const label = ({ how, hearts: change }: Option, hurts: boolean) =>
    how === 'take' ? 'Take' : how === 'eat' ? (change ? signed(change) : 'No effect') : hurts ? `Eats you (${signed(change)})` : change ? signed(change) : 'No harm';

  function draw() {
    const d = last.view.data as CellarPhone;
    const { me } = d;
    hearts.textContent = String(me.health);
    replace(weapon, ...(me.weapon
      ? [h('span', { html: weaponArt(me.weapon.name) }), h('b.display', {}, String(me.weapon.value)), h('small', {}, me.weapon.last ? `below ${me.weapon.last}` : 'like new')]
      : [h('small', {}, 'No weapon')]));
    replace(left, h('b', {}, String(d.left)), h('small', {}, 'cards left'));
    if (me.state !== 'in') {
      const [title, text] = ENDS[me.state];
      cards.className = 'cellar-done';
      replace(cards, h('div.display', {}, title), h('p', {}, text), h('p', {}, h('b', {}, `${me.points} points`)));
      replace(foot);
      return;
    }
    const dive = { weapon: me.weapon, health: me.health, most: me.most, eaten: d.eaten, mood: d.mood };
    if (!me.room.includes(chosen!)) chosen = undefined;
    replace(cards, ...me.room.map((id) => {
      const { name, value, kind } = CARDS[id];
      const options = optionsFor(dive, id);
      const [best] = options;
      const fatal = me.health + best.hearts <= 0;
      return h('button.cellar-card', {
        style: `background:${CARD_COLORS[kind]}`, 'aria-pressed': String(id === chosen),
        onclick: () => {
          if (options.length === 1 && !fatal) return play(id, best.how);
          chosen = id;
          draw();
        },
      }, h('b.cellar-value.display', {}, String(value)), h('span.cellar-pic', { html: cellarArt(id) }), h('span.cellar-name', {}, name),
      h('span', { class: `cellar-cost ${fatal ? 'cellar-fatal' : best.hearts < 0 ? 'cellar-minus' : ''}` }, label(best, fatal)));
    }));
    if (chosen !== undefined) {
      const id = chosen;
      replace(foot, ...optionsFor(dive, id).map((o) => h('button.cellar-do', { onclick: () => play(id, o.how) },
        h('span', {}, o.how === 'weapon' ? 'Use the weapon' : 'Bare hands'), h('b', {}, label(o, me.health + o.hearts <= 0)))),
      h('button.cellar-back', { 'aria-label': 'Back', onclick: () => { chosen = undefined; draw(); } }, '✕'));
    } else {
      replace(foot, d.canRun ? h('button.cellar-run', { onclick: () => ctx.act('run') }, 'Run away')
        : h('p', {}, me.room.length > 1 && d.left ? 'Deal with all but one' : 'The way out is close'));
    }
    fit();
  }
  return (state) => {
    last = state;
    clock?.set(state.view.timer);
    const { deed } = (state.view.data as CellarPhone).me;
    if (deed && deed.n !== told) {
      told = deed.n;
      if (deed.hearts) replay(stats, deed.hearts < 0 ? 'cellar-ouch' : 'cellar-yum');
      if (deed.hearts <= -8) navigator.vibrate?.(120);
    }
    draw();
  };
};

export const cellarScreens: Record<string, Screen> = {
  'cellar:intro': introScreen,
  'cellar:dive': dive,
  'cellar:final': recordScreen('The cellar enjoyed your visit'),
};
