import type { GameInfo, PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finder } from './finder.ts';
import { lookPicker } from './looks.ts';
import { store, type PhoneContext, type Screen } from './main.ts';

export const waiting: Screen = (root) => {
  root.append(h('p.lead', {}, 'A game is already running. You are in the next one!'));
};

const SWIPE_PX = 40;

const online = (state: PhoneState) => state.players.filter((p) => p.connected).length;

/** Why a game can't start now, if it can't. */
function problem(g: GameInfo, players: number) {
  if (players < g.min) return `Needs ${g.min - players} more ${g.min - players === 1 ? 'player' : 'players'}`;
  return players > g.max ? `${g.max} players at most` : '';
}

/** Moves the carousel on the TV and starts the game in its centre. */
function remote(ctx: PhoneContext) {
  const card = h('div.remote-card');
  const browse = (by: 1 | -1) => () => ctx.act('room:browse', by);
  let id = '';
  const play = h('button.remote-play', { onclick: () => ctx.act('room:start', id) }) as HTMLButtonElement;
  let open = false;
  const back = h('button.remote-key') as HTMLButtonElement;
  const next = h('button.remote-key') as HTMLButtonElement;
  back.addEventListener('click', () => (open ? ctx.act('room:scroll', -1) : browse(-1)()));
  next.addEventListener('click', () => (open ? ctx.act('room:scroll', 1) : browse(1)()));
  const rules = h('button.remote-rules', { onclick: () => ctx.act('room:rules', !open) });
  const keys = h('div.remote-keys', {}, back, play, next);
  const all = finder((chosen) => {
    ctx.act('room:pick', chosen);
    showList(false);
  });
  const toggle = h('button.chip', { onclick: () => showList(Boolean(all.el.hidden)) });
  const title = h('h2');
  const el = h('div.remote', {}, h('div.remote-top', {}, title, toggle), all.el, card, keys, rules);
  function showList(on: boolean) {
    all.el.hidden = !on;
    for (const part of [card, keys, rules]) part.hidden = on;
    title.textContent = on ? 'All games' : 'Your TV remote';
    toggle.textContent = on ? 'Back' : 'Find a game';
    if (on) el.scrollIntoView();
  }
  showList(false);
  let from: number | undefined;
  card.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointerup', (e) => {
    const moved = e.clientX - (from ?? e.clientX);
    from = undefined;
    if (Math.abs(moved) >= SWIPE_PX) browse(moved < 0 ? 1 : -1)();
  });
  card.addEventListener('pointercancel', () => (from = undefined));
  return {
    el,
    update(state: PhoneState) {
      const at = state.games.findIndex((g) => g.id === state.pick);
      const g = state.games[at];
      const why = problem(g, online(state));
      id = g.id;
      all.update(state);
      card.dataset.id = g.id;
      replace(card, h('small', {}, `${at + 1} of ${state.games.length}`), h('b.display', {}, g.name), h('span', {}, g.tagline),
        h('small', {}, why || `${g.min}-${g.max} players`));
      open = state.rules;
      el.classList.toggle('reading', open);
      back.textContent = open ? '▲' : '‹';
      next.textContent = open ? '▼' : '›';
      back.setAttribute('aria-label', open ? 'Scroll the rules up' : 'Previous game');
      next.setAttribute('aria-label', open ? 'Scroll the rules down' : 'Next game');
      rules.textContent = open ? 'Close the rules' : 'Show the rules on the TV';
      play.disabled = Boolean(why);
      play.textContent = !why ? 'Play' : online(state) < g.min ? 'Not yet' : 'Too many';
    },
  };
}

export const lobby: Screen = (root, _first, ctx) => {
  const face = h('div.hero-face');
  const names = h('div');
  const junior = h('input', { type: 'checkbox', onchange: () => ctx.act('room:junior', junior.checked) }) as HTMLInputElement;
  const looks = lookPicker((look) => {
    store.set('look', String(look));
    ctx.act('room:look', look);
  });
  const looksBox = h('div.looks-box', {}, h('h2', {}, 'Change your avatar'), looks.el);
  const control = remote(ctx);
  const status = h('p.lead');
  const people = h('div.people');
  root.append(h('div.hero', {}, face, names), looksBox, status, control.el,
    h('label.junior', {}, junior, h('span', {}, h('b', {}, 'Junior mode'), h('small', {}, 'Easier questions, words and controls, and more time'))), people);

  let shown = '';
  return (state) => {
    junior.checked = state.me.junior;
    const key = JSON.stringify([state.players, state.starting, state.pick, state.rules]);
    if (key === shown) return;
    shown = key;
    const { me, starting } = state;
    const others = state.players.filter((p) => p.id !== me.id);
    replace(face, avatar(me, 'happy'));
    replace(names, h('p', {}, `${me.name}, Norbert calls you`), h('h1.display', {}, me.nick));
    looks.el.classList.toggle('strip', me.vip);
    looks.update(me.look, others.map((p) => p.look));
    looksBox.hidden = Boolean(starting);
    control.el.hidden = !me.vip || Boolean(starting);
    status.hidden = me.vip && !starting;
    const vip = state.players.find((p) => p.vip)?.name ?? 'Someone';
    const pick = state.games.find((g) => g.id === state.pick)!.name;
    status.textContent = starting ? `Norbert is rehearsing for ${starting}` : `${vip} is picking a game. Now looking at ${pick}`;
    if (!me.vip || starting) replace(people);
    else {
      replace(people, others.length > 0 && h('h2', {}, 'Players'),
        ...others.map((p) => h('div.person', {}, avatar(p), h('span', {}, `${p.name}${p.connected ? '' : ' (away)'}`),
          h('button.chip', { onclick: () => ctx.act('room:kick', p.id) }, 'Remove'))),
        h('a.voice-link', { href: '/voice', target: '_blank' }, "Change Norbert's voice"));
    }
    control.update(state);
  };
};
