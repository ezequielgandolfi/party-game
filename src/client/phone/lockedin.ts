import { DOOR, HINT_POINTS, ITEMS, ROOMS, type ItemId, type LockedPhone } from '../../games/lockedin/view.ts';
import { h, replace } from '../lib/dom.ts';
import { doorArt, furnitureArt, itemArt, padlock } from '../lib/lockedin.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './lockedin.css';

const room: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  let now = first.view.data as LockedPhone;
  /** One of the three pages, or the id of the furniture or door that is open. */
  let page: 'search' | 'bag' | 'notes' | number = 'search';
  let typed = '';
  let held: ItemId | undefined;
  let read = 0;
  let drawn = '';
  const show = (next: typeof page) => {
    page = next;
    typed = '';
    held = undefined;
    draw();
  };
  const tabs = ([['search', 'Search'], ['bag', 'Bag'], ['notes', 'Notes']] as const).map(([id, text]) => ({ id, text, el: h('button', { onclick: () => show(id) }) }));
  const body = h('div.lockedin-body');
  root.append(h('div.lockedin-tabs', {}, ...tabs.map((t) => t.el)), body);

  const notes = () => now.spots.flatMap((s) => s.found?.notes ?? []);

  const search = () => h('div.lockedin-list', { style: `--rows:${Math.ceil((now.spots.length + 1) / 2)};--wide:${Math.ceil((now.spots.length + 1) / 4)}` },
    ...now.spots.map((s) => h('button', { class: `lockedin-place lockedin-${s.state}`, onclick: () => {
      if (s.state === 'closed') ctx.act('search', s.id);
      show(s.id);
    } }, h('i', { html: furnitureArt(s) }), s.state === 'code' || s.state === 'locked' ? h('u', { html: padlock(s.state === 'code') }) : '', h('span', {}, s.name))),
    h('button.lockedin-place', { onclick: () => show(DOOR) }, h('i', { html: doorArt(false) }), h('u', { html: padlock(true) }), h('span', {}, 'door')));

  const itemButton = (item: ItemId, on: () => void, pressed = false) =>
    h('button.lockedin-item', { 'aria-pressed': String(pressed), onclick: on }, h('i', { html: itemArt[item] }), h('span', {}, ITEMS[item]));

  function bag() {
    const hint = h('button.lockedin-hint', { onclick: () => ctx.act('hint') }, `Ask Norbert (-${HINT_POINTS})`) as HTMLButtonElement;
    hint.disabled = !!now.hint;
    return h('div.lockedin-page', {}, h('p', {}, now.hint ?? (now.bag.length > 1 ? (held ? 'And what goes with it?' : 'Everybody shares this bag. Tap two things to put them together.') : now.bag.length ? 'Everybody shares this bag.' : 'The bag is empty. Everybody shares it.')),
      h('div.lockedin-items', {}, ...now.bag.map((item) => itemButton(item, () => {
        if (!held) held = item;
        else {
          if (held !== item) ctx.act('combine', [held, item]);
          held = undefined;
        }
        draw(true);
      }, held === item))), hint);
  }

  const noteList = () => h('div.lockedin-page.lockedin-scroll', {}, !now.alone && notes().length > 0 && h('p', {}, 'Only you can see these. Read them out loud.'), ...(notes().length ? notes().map((n) => h('div.lockedin-note', {}, n))
    : [h('p', {}, 'No notes yet.')]));

  function keypad(id: number, name: string, digits: number) {
    const press = (key: string) => {
      typed = key === '<' ? typed.slice(0, -1) : typed.length < digits ? typed + key : typed;
      if (typed.length === digits && key !== '<') {
        ctx.act('code', { spot: id, code: typed });
        setTimeout(() => {
          typed = '';
          if (root.isConnected) draw(true);
        }, 700);
      }
      draw(true);
    };
    return h('div.lockedin-page', {}, h('div.lockedin-typed', {}, h('span', {}, name), ...Array.from({ length: digits }, (_, i) => h('b', {}, typed[i] ?? ''))),
      h('div.lockedin-keys', {}, ...'123456789'.split('').map((k) => h('button', { onclick: () => press(k) }, k)),
        h('button.lockedin-back', { onclick: () => show('search') }, 'Back'), h('button', { onclick: () => press('0') }, '0'), h('button', { 'aria-label': 'Delete', onclick: () => press('<') }, '←')));
  }

  function place(id: number) {
    if (id === DOOR) return keypad(DOOR, 'The door', now.digits);
    const spot = now.spots.find((s) => s.id === id);
    if (!spot) return search();
    if (spot.state === 'code') return keypad(id, `The ${spot.name}`, now.codes[id]);
    const back = h('button.lockedin-hint', { onclick: () => show('search') }, 'Back');
    const title = h('div.lockedin-head', {}, h('i', { html: furnitureArt(spot) }), h('b', {}, `The ${spot.name}`));
    if (spot.state === 'locked') {
      return h('div.lockedin-page', {}, title, h('p', {}, `${spot.trouble} ${now.bag.length ? 'What do you use?' : 'The bag has nothing for it yet.'}`),
        h('div.lockedin-items', {}, ...now.bag.map((item) => itemButton(item, () => ctx.act('use', { item, spot: id })))), back);
    }
    const found = spot.found;
    return h('div.lockedin-page', {}, title, h('div.lockedin-scroll', {}, found?.joke && h('p', {}, found.joke),
      !!found?.items.length && h('div.lockedin-items', {}, ...found.items.map((item) => h('div.lockedin-item', {}, h('i', { html: itemArt[item] }), h('span', {}, ITEMS[item])))),
      ...(found?.notes ?? []).map((n) => h('div.lockedin-note', {}, n))), back);
  }

  function draw(force = false) {
    const count = notes().length;
    if (page === 'notes') read = count;
    tabs.forEach(({ id, text, el }) => {
      el.textContent = id === 'bag' && now.bag.length ? `${text} (${now.bag.length})` : id === 'notes' && count ? `${text} (${count})` : text;
      el.setAttribute('aria-pressed', String(page === id || (id === 'search' && typeof page === 'number')));
      el.classList.toggle('lockedin-new', id === 'notes' && count > read);
    });
    if (now.stage !== 'search') {
      replace(root, h('div.score', {}, h('p', {}, now.stage === 'out' ? 'The door is open!' : 'Too late'), h('div.display', {}, String(now.score)), h('p', {}, now.round < ROOMS ? 'There is another room behind it.' : 'That was the last room.')));
      return;
    }
    // Only what this page shows, so that the others never redraw a button under somebody's finger.
    const spot = now.spots.find((s) => s.id === page);
    const key = JSON.stringify([page, page === 'search' ? now.spots : page === 'bag' ? [now.bag, now.hint] : page === 'notes' ? notes() : [spot, spot?.state === 'locked' && now.bag]]);
    if (key === drawn && !force) return;
    drawn = key;
    replace(body, page === 'search' ? search() : page === 'bag' ? bag() : page === 'notes' ? noteList() : place(page));
  }

  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as LockedPhone;
    if (held && !now.bag.includes(held)) held = undefined;
    draw();
  };
};

export const lockedinScreens: Record<string, Screen> = {
  'lockedin:intro': introScreen,
  'lockedin:room': room,
  'lockedin:final': recordScreen('Norbert has already locked the door behind you'),
};
