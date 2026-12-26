import { PARTIES, SORTS, type PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { sizeOf, styleOf } from '../lib/find.ts';
import { HEART } from '../lib/heart.ts';
import { finder } from './finder.ts';
import { heart, press } from './heart.ts';
import { lookPicker } from './looks.ts';
import { store, type PhoneContext, type Screen } from './main.ts';

export const waiting: Screen = (root) => {
  root.append(h('p.lead', {}, 'A game is already running. You are in the next one!'));
};

const SWIPE_PX = 40;

const online = (state: PhoneState) => state.players.filter((p) => p.connected).length;

/** Changes the player's name. The server answers with the new one, or says why not. */
function renamer(ctx: PhoneContext) {
  const input = h('input', { maxlength: 12, autocomplete: 'off', 'aria-label': 'Your new name', enterkeyhint: 'done' }) as HTMLInputElement;
  const form = h('form.rename', { hidden: true, onsubmit: (e: Event) => {
    e.preventDefault();
    ctx.act('room:name', input.value);
    input.blur();
  } }, input, h('button.chip', {}, 'Save')) as HTMLFormElement;
  const open = h('button.chip.rename-open', { type: 'button', onclick: () => show(Boolean(form.hidden)) });
  let name = '';
  function show(on: boolean) {
    form.hidden = !on;
    open.textContent = on ? 'Keep my name' : 'Change my name';
    if (!on) return;
    input.value = name;
    input.focus();
    input.select();
  }
  show(false);
  return {
    form,
    open,
    update(now: string) {
      if (name && name !== now) {
        store.set('name', now);
        show(false);
      }
      name = now;
    },
  };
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
  const all = finder(ctx, (chosen) => {
    ctx.act('room:pick', chosen);
    showList(false);
  });
  const toggle = h('button.chip', { onclick: () => showList(Boolean(all.el.hidden)) });
  const title = h('h2');
  const favorites = h('button.filter.filter-heart', { onclick: () => ctx.act('room:only', 'favorites') }, h('i', { html: HEART }), 'Favorites');
  const playable = h('button.filter', { onclick: () => ctx.act('room:only', 'playable') });
  const sort = h('select.filter', { 'aria-label': 'Order of the games', onchange: () => ctx.act('room:sort', sort.value) },
    ...Object.entries(SORTS).map(([value, label]) => h('option', { value }, label))) as HTMLSelectElement;
  const favorite = h('div.remote-heart');
  const box = h('div.remote-box', {}, card, favorite);
  const el = h('div.remote', {}, h('div.remote-top', {}, title, toggle), h('div.filters', {}, favorites, playable, sort), all.el, box, keys, rules);
  function showList(on: boolean) {
    all.el.hidden = !on;
    for (const part of [box, keys, rules]) part.hidden = on;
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
      const { shown, onlyFavorites } = state;
      const g = state.games.find((one) => one.id === state.pick)!;
      const people = online(state);
      const none = !shown.length;
      const fits = people >= g.min && people <= g.max;
      id = g.id;
      all.update(state);
      card.dataset.id = g.id;
      press(favorites, onlyFavorites);
      press(playable, state.onlyPlayable);
      sort.value = state.sort;
      const crowd = `${people} ${people === 1 ? 'player' : 'players'}`;
      playable.textContent = `For ${crowd}`;
      replace(favorite, !none && heart(ctx, g, state.favorites.includes(g.id)));
      if (none) replace(card, h('b.display', {}, 'Nothing here'), h('span', {}, onlyFavorites && !state.favorites.length
        ? 'You have no favorites yet. Turn this off, and tap the heart of a game that you like.' : `No ${onlyFavorites ? 'favorite' : 'game'} is for ${crowd}.`));
      else replace(card, h('small', {}, `${shown.indexOf(g.id) + 1} of ${shown.length}`), h('b.display', {}, g.name), h('span', {}, g.tagline), h('small.origin', {}, `Inspired by ${g.inspiredBy}`),
        h('div.tags', {}, h('b', {}, sizeOf(g)), h('em', {}, PARTIES[g.party]), ...styleOf(g).map((label) => h('i', {}, label))));
      open = state.rules;
      el.classList.toggle('reading', open);
      back.textContent = open ? '▲' : '‹';
      next.textContent = open ? '▼' : '›';
      back.setAttribute('aria-label', open ? 'Scroll the rules up' : 'Previous game');
      next.setAttribute('aria-label', open ? 'Scroll the rules down' : 'Next game');
      rules.textContent = open ? 'Close the rules' : 'Show the rules on the TV';
      back.disabled = next.disabled = none;
      rules.hidden = none || Boolean(box.hidden);
      play.disabled = !fits || none;
      play.textContent = none || fits ? 'Play' : people < g.min ? 'Not yet' : 'Too many';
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
  const rename = renamer(ctx);
  const control = remote(ctx);
  const status = h('p.lead');
  const people = h('div.people');
  root.append(h('div.hero', {}, face, h('div', {}, names, rename.open)), rename.form, looksBox, status, control.el,
    h('label.junior', {}, junior, h('span', {}, h('b', {}, 'Junior mode'), h('small', {}, 'Easier questions, words and controls, and more time'))), people);

  let shown = '';
  return (state) => {
    junior.checked = state.me.junior;
    const key = JSON.stringify([state.players, state.starting, state.pick, state.rules, state.shown, state.favorites, state.onlyFavorites, state.onlyPlayable, state.sort]);
    if (key === shown) return;
    shown = key;
    const { me, starting } = state;
    const others = state.players.filter((p) => p.id !== me.id);
    replace(face, avatar(me, 'happy'));
    replace(names, h('p', {}, `${me.name}, Norbert calls you`), h('h1.display', {}, me.nick));
    looks.el.classList.toggle('strip', me.vip);
    looks.update(me.look, others.map((p) => p.look));
    rename.update(me.name);
    rename.open.hidden = Boolean(starting);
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
          h('div.person-keys', {},
            p.connected && !p.virtual && h('button.chip', { 'aria-label': `Make ${p.name} the host`, onclick: () => ctx.act('room:lead', p.id) }, 'Make host'),
            h('button.chip', { 'aria-label': `Remove ${p.name}`, onclick: () => ctx.act('room:kick', p.id) }, 'Remove')))),
        h('a.voice-link', { href: '/voice', target: '_blank' }, "Change Norbert's voice"));
    }
    control.update(state);
  };
};
