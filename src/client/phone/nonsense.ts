import { HEIGHT, KINDS, LAB, PLACES, ROLES, seatAt, WIDTH, type EpidemicPhone } from '../../games/nonsense/view.ts';
import { avatarSvg } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { TINTS } from '../lib/heist.ts';
import { groupSvg, landArt, mapSvg, namesArt, roleArt, townArt } from '../lib/nonsense.ts';
import { inset } from '../tv/palette.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './nonsense.css';

const map: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as EpidemicPhone;
  const clock = first.view.timer && timeBar(root);
  const looks = new Map(first.players.map((p) => [p.id, p.look]));
  const nicks = new Map(first.players.map((p) => [p.id, p.nick]));
  let mine = false;
  const picker = mapPicker({
    width: WIDTH, height: HEIGHT, art: mapSvg(landArt(d)), size: 112, places: PLACES.map(({ x, y }, id) => ({ id, x, y, label: d.names[id] })),
    onPick: (town) => ctx.act(mine ? 'go' : 'ping', town),
  });
  const layer = h('div.nonsense-layer');
  picker.el.firstElementChild!.insertBefore(layer, picker.el.firstElementChild!.children[1]);
  const status = h('div.nonsense-status');
  const info = h('p.nonsense-info');
  const buttons = h('div.nonsense-buttons');
  root.append(h('div.nonsense-body', {}, picker.el, h('div.nonsense-foot', {}, status, info, buttons)));

  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as EpidemicPhone;
    const seat = now.people.findIndex((p) => p.id === now.me);
    const me = now.people[seat];
    mine = now.active === now.me;
    layer.innerHTML = mapSvg(now.towns.map((town, i) => `<g transform="translate(${PLACES[i].x} ${PLACES[i].y})">${townArt(town, true)}</g>`).join('') + namesArt(d.names, 25) + now.people.map((p, i) => {
      const { x, y } = seatAt(p.at, i);
      const size = i === seat ? 22 : 15;
      return `<circle cx="${x}" cy="${y}" r="${size + 4}" fill="${TINTS[i]}" stroke="#1d1a2f" stroke-width="4"/>${inset(avatarSvg(looks.get(p.id)!), x - size, y - size * 1.1, size * 2, size * 2.1)}`;
    }).join(''));
    const playing = now.stage === 'turn' && !!now.active;
    picker.set({ can: !playing ? [] : mine ? Object.keys(now.costs).map(Number) : PLACES.map((_, i) => i), picked: now.pings.find((p) => p.id === now.me)?.town, marks: mine ? {} : Object.fromEntries(PLACES.map((_, i) => [i, 'nonsense-quiet'])) });
    replace(status, h('i', { html: roleArt[me.role] }), h('b', {}, ROLES[me.role].name), h('span', { html: me.samples.flatMap((n, kind) => Array(n).fill(groupSvg(kind))).join('') }));
    info.textContent = now.stage === 'news' ? 'News from the towns...' : now.stage !== 'turn' ? 'Look at the TV' : mine ? `${now.actions} ${now.actions === 1 ? 'action' : 'actions'} left. Tap a town to go.`
      : `${now.active ? `${nicks.get(now.active)} is busy. ` : ''}${ROLES[me.role].text}`;
    info.classList.toggle('nonsense-long', !mine && now.stage === 'turn');
    const here = now.towns[me.at];
    replace(buttons, ...(mine ? [
      ...here.flatMap((n, kind) => (n ? [h('button.nonsense-calm', { onclick: () => ctx.act('calm', kind) }, h('i', { html: groupSvg(kind) }), h('span', {}, KINDS[kind].name === 'Moustaches' ? 'Shave' : 'Calm'))] : [])),
      me.samples.some(Boolean) && (me.at === LAB || me.role === 'postie') && h('button.nonsense-calm', { onclick: () => ctx.act('deliver') }, me.at === LAB ? 'Hand in' : 'Send'),
      h('button.nonsense-done', { onclick: () => ctx.act('done') }, 'End turn'),
    ] : []));
    picker.resize();
  };
};

export const nonsenseScreens: Record<string, Screen> = {
  'nonsense:intro': introScreen,
  'nonsense:map': map,
  'nonsense:final': recordScreen('You stayed serious'),
};
