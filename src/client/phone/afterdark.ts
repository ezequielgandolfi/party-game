import { GADGETS, WIDTH, HEIGHT, type Gadget, type MuseumPhone } from '../../games/afterdark/view.ts';
import { floorArt, gadgetArt, GUARD, lightsArt, mapSvg, middle, planArt, thingsArt, TINTS } from '../lib/afterdark.ts';
import { avatarSvg } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { HEART } from '../lib/cellar.ts';
import { inset } from '../tv/palette.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './afterdark.css';

const HINTS = { box: 'You will hide in the box.', duck: 'Where to?', skates: 'Where to?', drill: 'Through which wall?' };

const floor: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as MuseumPhone;
  const clock = first.view.timer && timeBar(root);
  let now = d;
  let using: Gadget | undefined;
  const looks = new Map(first.players.map((p) => [p.id, p.look]));
  const map = mapPicker({
    width: WIDTH * 100, height: HEIGHT * 100, art: mapSvg(floorArt(d)), size: 98, places: d.doors.map((_, id) => ({ id, ...middle(id), label: `Room ${id + 1}` })),
    onPick: (to) => ctx.act('go', { to, gadget: using }),
  });
  const layer = h('div.afterdark-over');
  map.el.firstElementChild!.insertBefore(layer, map.el.firstElementChild!.children[1]);
  const info = h('p.afterdark-info');
  const status = h('div.afterdark-status');
  const gadgets = h('div.afterdark-tools');
  const ready = h('button.afterdark-ready', { onclick: () => ctx.act('ready') }) as HTMLButtonElement;
  root.append(h('div.afterdark-body', {}, map.el, h('div.afterdark-foot', {}, status, info, h('div.afterdark-buttons', {}, gadgets, ready))));

  function pieces() {
    const guards = now.guards.map((g) => inset(GUARD, middle(g.at).x - 30, middle(g.at).y - 36, 60, 60)).join('');
    const thieves = now.thieves.map((t, i) => {
      const x = middle(t.at).x + (i % 2 ? 25 : -25);
      const y = middle(t.at).y + (i > 1 ? 26 : -20);
      const size = t.id === now.me ? 21 : 15;
      return `<circle cx="${x}" cy="${y}" r="${size + 5}" fill="${TINTS[i]}" stroke="#1d1a2f" stroke-width="4"/>${inset(avatarSvg(looks.get(t.id)!), x - size, y - size * 1.1, size * 2, size * 2.1)}`;
    }).join('');
    return guards + thieves;
  }

  function draw() {
    const me = now.thieves.find((t) => t.id === now.me)!;
    const { plan } = me;
    const planning = now.stage === 'plan' && !me.ready;
    if (!me.gadgets.includes(using!)) using = undefined;
    layer.innerHTML = mapSvg(lightsArt(now) + thingsArt(now) + pieces() + planArt(now, now.me));
    const rooms = Object.keys(now.reach).map(Number);
    const can = !planning ? [] : using === 'duck' ? now.doors.map((_, i) => i).filter((r) => r !== me.at) : using === 'box' ? [] : using ? now[using] : rooms;
    map.set({ can, picked: plan?.to, marks: using ? {} : Object.fromEntries(rooms.filter((r) => now.reach[r] > 1).map((r) => [r, 'afterdark-loud'])) });
    replace(status, h('span', { html: HEART.repeat(Math.max(0, now.hearts)) }), h('span', {}, `${now.roundsLeft} ${now.roundsLeft === 1 ? 'round' : 'rounds'} left`));
    info.textContent = now.stage === 'act' ? 'Shhh...' : now.stage !== 'plan' ? 'Look at the TV' : me.ready ? 'Waiting for the others' : using && plan?.gadget !== using ? HINTS[using]
      : plan?.gadget ? (plan.gadget === 'box' ? HINTS.box : `${GADGETS[plan.gadget].name}: it is silent${plan.gadget === 'duck' ? ', until it lands' : ''}.`)
        : !plan || plan.to === me.at ? 'Choose a room, or stay here.' : plan.loud ? 'You will run. A guard will come to look!' : 'You will sneak. Nobody hears it.';
    replace(gadgets, ...me.gadgets.map((g) => h('button', { 'aria-pressed': String(using === g), 'aria-label': GADGETS[g].name, disabled: !planning, html: gadgetArt[g], onclick: () => {
      using = using === g ? undefined : g;
      if (g === 'box') ctx.act('go', using ? { to: me.at, gadget: g } : { to: me.at });
      draw();
    } })));
    ready.textContent = me.ready ? 'Ready' : !plan || (plan.to === me.at && !plan.gadget) ? 'Stay here' : 'Go!';
    ready.disabled = !planning;
    map.resize();
  }
  return (state) => {
    clock?.set(state.view.timer);
    const was = now.stage;
    now = state.view.data as MuseumPhone;
    if (now.stage === 'plan' && was !== 'plan') using = undefined;
    draw();
  };
};

export const afterdarkScreens: Record<string, Screen> = {
  'afterdark:intro': introScreen,
  'afterdark:floor': floor,
  'afterdark:final': recordScreen('The guards did not write down your name'),
};
