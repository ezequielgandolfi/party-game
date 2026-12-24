import { DAYS, earnings, put, total } from '../../games/vending/machine.ts';
import { describe, thing } from '../../games/vending/objects.ts';
import type { VendingPhone } from '../../games/vending/view.ts';
import { h, replace } from '../lib/dom.ts';
import { shelves, thingArt } from '../lib/vending.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import '../lib/vending.css';
import './vending.css';

const week: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  let now = first.view.data as VendingPhone;
  let offer: number | undefined;
  let place: number | undefined;
  let key = '';

  const glass = shelves((i) => {
    place = i;
    draw();
  });
  const map = mapPicker({ width: 400, height: 400, art: '', places: [], size: 0, onPick() {} });
  map.el.firstElementChild!.append(...glass.cells);
  const status = h('div.vending-status');
  const offers = h('div.vending-choices');
  const info = h('div.vending-info');
  const go = h('button.big.vending-go', { onclick: () => {
    if (offer === undefined) ctx.act('nothing');
    else if (place !== undefined) ctx.act('put', { offer, place });
  } }) as HTMLButtonElement;
  root.append(h('div.vending-body', {}, h('div.vending-side', {}, status, offers, info, go), map.el));
  const fit = fitScreen(root, '.vending-side, .vending-info');

  function draw() {
    const { me, stage } = now;
    const open = stage === 'choose' && me.move === undefined;
    const id = open && offer !== undefined ? now.offers[offer] : undefined;
    glass.set(me.machine, { coins: me.coins, gone: me.gone, picked: open ? place : undefined, ghost: id && place !== undefined ? { place, id } : undefined });
    replace(status, h('b', {}, `Day ${now.day + 1} of ${DAYS}`), h('span', {}, `${me.earned} of ${now.target} coins`));
    replace(offers, ...now.offers.map((o, i) => h('button.vending-choice', { class: `vending-choice ${i === offer && open ? 'vending-on' : ''}`, disabled: !open, 'aria-label': thing(o).name, onclick: () => {
      offer = i === offer ? undefined : i;
      place = undefined;
      draw();
    } }, h('i', { html: thingArt(o) }), h('b', {}, String(thing(o).worth)))));

    const old = place === undefined ? undefined : me.machine[place]?.id;
    const about = id ?? old;
    if (stage === 'rent') {
      replace(info, h('b', {}, me.enough ? 'Enough!' : 'Not enough'), me.enough ? 'Norbert is almost happy.' : me.taken ? `Norbert took away: ${thing(me.taken).name}.` : now.alone ? 'The machine is closed.' : '');
    } else if (stage === 'pay') replace(info, h('b', {}, `+${total(me.coins ?? [])} coins today`));
    else if (!open) replace(info, h('b', {}, 'Done'), 'Tomorrow there is another delivery.');
    else if (about) {
      const x = thing(about);
      replace(info, h('b', {}, x.name), h('small', {}, x.tags.join(' · ')), describe(x));
    } else replace(info, h('b', {}, 'Choose an object'), 'Then tap a place. Tap a thing in the machine to read about it.');

    go.disabled = !open || (offer !== undefined && place === undefined);
    const today = id && place !== undefined ? total(earnings(put(me.machine, place, id))) : 0;
    go.textContent = offer === undefined ? 'Add nothing today' : place === undefined ? 'Tap a place' : `${old ? 'Replace' : 'Put'} it: ${today} today`;
    go.classList.toggle('vending-quiet', offer === undefined);
    go.style.visibility = open ? '' : 'hidden';
    map.resize();
    fit();
  }

  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as VendingPhone;
    const fresh = `${now.week} ${now.day}`;
    if (key !== fresh) [key, offer, place] = [fresh, undefined, undefined];
    draw();
  };
};

export const vendingScreens: Record<string, Screen> = {
  'vending:intro': introScreen,
  'vending:week': week,
  'vending:final': recordScreen('The machine ate your coin'),
};
