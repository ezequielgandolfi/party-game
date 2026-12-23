import './rooms.css';
import type { RoomsPhone } from '../../games/rooms/view.ts';
import { h, replace } from '../lib/dom.ts';
import { COIN, monster } from '../lib/rooms.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';

const DANGER = {
  none: 'No monster can chase you yet. The next room is safe.',
  low: 'The next room is probably fine.',
  medium: 'Careful. A monster could come back.',
  high: 'Very dangerous! A monster may well come back.',
};

const loot = (label: string, n: number) =>
  h('div.rooms-loot', {}, h('small', {}, label), h('div.display', {}, h('i', { html: COIN }), String(n)));

function body(d: RoomsPhone, ctx: PhoneContext): (HTMLElement | false)[] {
  if (!d.inside && d.saved === undefined) return [h('p.lead', {}, 'Look at the TV.')];
  if (d.phase === 'scared' && d.inside) {
    return [h('p.lead.rooms-shout.display', {}, 'Run!'), h('p.lead', {}, d.lost ? `You dropped your bag, with ${d.lost} coins in it.` : 'At least your bag was empty.')];
  }
  if (!d.inside) {
    return [loot('You are home with', d.saved!), h('p.lead', {}, 'It is safe. Now watch the others.')];
  }
  if (d.phase === 'open') return [h('p.lead', {}, 'A door opens. Look at the TV.')];
  const met = h('div.rooms-met', {}, h('small', {}, d.met.length ? 'Do not meet these again:' : 'No monsters so far.'),
    !!d.met.length && h('div.rooms-faces', {}, ...d.met.map((m) => h('i', { html: monster(m) }))));
  const info = h('div.rooms-info', {}, h('div.rooms-two', {}, loot('Your bag', d.carried), loot('On the floor', d.floor)), met);
  if (d.phase !== 'choose') return [info, h('p.lead', {}, 'You stay. Good luck.')];
  const button = (value: 'leave' | 'stay', title: string, text: string) =>
    h('button.rooms-choice', { class: `rooms-choice ${value} ${d.choice === value ? 'picked' : ''}`, disabled: !!d.choice, onclick: () => ctx.act('choose', value) },
      h('b', {}, title), h('span', {}, text));
  return [info, h('div.rooms-ask', {},
    d.danger && h('p.rooms-danger', { 'data-danger': d.danger }, DANGER[d.danger]),
    h('div.rooms-choices', {},
      button('leave', 'Leave', 'Keep the bag, and share the floor.'),
      button('stay', 'One more room', 'More treasure. Or a monster.')),
    h('p.rooms-note', {}, d.choice ? 'Chosen. Keep it secret.' : 'No choice in time means you leave.'))];
}

const explore: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.rooms-body');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.rooms-body, .rooms-info, .rooms-ask, .rooms-choice');
  let shown = '';
  return (state) => {
    const d = state.view.data as RoomsPhone;
    clock.set(state.view.timer);
    root.classList.toggle('rooms-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(box, ...body(d, ctx).filter((el): el is HTMLElement => !!el));
    fit();
  };
};

export const roomsScreens: Record<string, Screen> = {
  'rooms:intro': introScreen,
  'rooms:explore': explore,
  'rooms:scores': scoresScreen('Nothing from this house'),
  'rooms:final': finalScreen('What an adventure'),
};
