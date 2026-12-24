import { DAYS, TARGETS } from '../../games/vending/machine.ts';
import { describe, thing } from '../../games/vending/objects.ts';
import type { VendingSeat, VendingTv } from '../../games/vending/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { shelves, thingArt } from '../lib/vending.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import '../lib/vending.css';
import './vending.css';

function machineCard(first: TvState, { id }: VendingSeat) {
  const p = byId(first, id);
  const face = avatar(p);
  const glass = shelves();
  const fill = h('i');
  const week = h('span');
  const total = h('b.display');
  const note = h('div.vending-note.display');
  const el = h('div.vending-machine', {}, h('div.vending-who', {}, face, h('span', {}, p.nick), total),
    h('div.vending-glass', {}, ...glass.cells, note), h('div.vending-meter', {}, fill, week));
  return {
    el,
    update(state: TvState, d: VendingTv, s: VendingSeat) {
      glass.set(s.machine, { coins: s.coins, gone: s.gone });
      fill.style.transform = `scaleX(${Math.min(1, s.earned / d.target)})`;
      week.textContent = `${s.earned} of ${d.target}`;
      total.textContent = String(s.total);
      const ready = d.stage === 'choose' && s.move !== undefined;
      replace(note, ...(s.enough ? ['Enough!'] : s.enough === false
        ? s.taken ? ['Not enough', h('div.vending-taken', { html: thingArt(s.taken) }), h('small', {}, 'Norbert takes this')] : ['Closed'] : []));
      note.hidden = s.enough === undefined;
      el.className = `vending-machine ${ready ? 'vending-ready' : ''} ${s.earned >= d.target ? 'vending-full' : ''} ${byId(state, id).connected ? '' : 'away'}`;
      setMood(face, s.enough === false ? 'sad' : s.enough || ready ? 'happy' : 'idle');
    },
  };
}

const week: Scene = (root, first) => {
  const d = first.view.data as VendingTv;
  const clock = first.view.timer && timerBadge(root);
  const day = h('div.vending-day.display');
  const offers = h('div.vending-offers');
  const seats = d.seats.map((s) => machineCard(first, s));
  root.append(
    h('div.vending-head', {}, h('div.round-tag', {}, `Week ${d.week + 1} of ${TARGETS.length}`), day),
    h('div.vending-target', {}, 'This week, a machine must earn', h('b.display', {}, String(d.target))),
    h('div.vending-floor', { 'data-count': seats.length }, ...seats.map((s) => s.el), seats.length < 3 && offers));
  let shown = '';
  return (state) => {
    const now = state.view.data as VendingTv;
    clock?.set(state.view.timer);
    day.textContent = `Day ${now.day + 1} of ${DAYS}`;
    if (shown !== now.offers.join()) {
      shown = now.offers.join();
      replace(offers, h('p', {}, 'Today\'s delivery'), ...now.offers.map((id) => {
        const x = thing(id);
        return h('div.vending-offer', {}, h('i', { html: thingArt(id) }), h('div', {}, h('b', {}, x.name), h('small', {}, [`Worth ${x.worth}`, ...x.tags].join(' · ')), describe(x)));
      }));
    }
    now.seats.forEach((s, i) => seats[i].update(state, now, s));
  };
};

export const vendingScenes: Record<string, Scene> = {
  'vending:intro': introScene('The Vending Machine', [
    ['Fill', 'Each day, put one odd object in your machine.'],
    ['Combine', 'Objects help, ruin or eat the ones next to them.'],
    ['Earn', 'Every week, the machine must earn more than before.'],
  ]),
  'vending:week': week,
  'vending:final': recordScene('Out of order'),
};
