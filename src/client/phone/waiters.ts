import { CARDS, portions, type HandCard, type WaitersPhone } from '../../games/waiters/view.ts';
import { cellsOf, COLS, MOP, PLACES, preview, ROWS, type CardKind, type Preview } from '../../games/waiters/world.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { bowl, cardIcon, floorArt, plainTable, smallBot, smallMop } from '../lib/waiters.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { planner } from './plan.ts';
import './waiters.css';

const middle = (n: number) => n * 100 + 50;
const at = (x: number, y: number, art: string, extra = '') => `<g transform="translate(${middle(x)} ${middle(y)})" ${extra}>${art}</g>`;

/** The way of a plan, with a number where each card ends. */
function route(p: Preview, seat: number, look: number) {
  const points = p.legs.flat().map(([x, y]) => `${middle(x)},${middle(y)}`).join(' ');
  const stops = p.legs.map((leg, i) => ({ cell: leg[leg.length - 1], n: i + 1 })).filter((s, i, all) => !all[i + 1] || String(all[i + 1].cell) !== String(s.cell));
  const { x, y, dir, soup, down } = p.end;
  return `<polyline points="${points}" fill="none" stroke="#fff" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/>
    <polyline points="${points}" fill="none" stroke="#1d1a2f" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1 28"/>
    ${down ? '' : at(x, y, smallBot(seat, look, dir, soup), 'class="wt-ghost"')}
    ${stops.map(({ cell: [sx, sy], n }) => `<g transform="translate(${sx * 100 + 82} ${sy * 100 + 20})"><circle r="25" fill="#1d1a2f"/><text y="13" font-family="Chango" font-size="34" text-anchor="middle" fill="#fff">${n}</text></g>`).join('')}`;
}

function hint(d: WaitersPhone, me: { soup: number; table?: number }, kinds: CardKind[], p: Preview | undefined): [string, string] {
  if (!p) return [me.soup ? `Bring your soup next to table ${me.table}` : 'No soup! Go over a red mat', ''];
  const extra = CARDS[kinds[kinds.length - 1]].hint;
  if (p.fell) return ['Careful, you fall into the cellar!', 'bad'];
  if (p.points) return [`You serve table ${me.table}: ${portions(p.points)}!`, 'good'];
  if (p.mop) return ['Moppy will be in your way', 'bad'];
  if (p.spills) return [`You bump into something, and spill ${p.spills}`, 'bad'];
  if (p.bumps) return ['You bump into something', 'bad'];
  if (extra) return [extra, ''];
  if (p.filled) return ['You get a full bowl', 'good'];
  if (p.slips) return ['You slip on the wet floor', ''];
  return [p.end.soup ? `Now go next to table ${me.table}` : 'Go over a red mat for soup', ''];
}

function news(d: WaitersPhone, down: boolean): string {
  if (d.phase === 'plan') return 'Your plan is ready. Now wait for the others.';
  if (down) return 'You are in the cellar. You come back next round.';
  if (d.news.includes('served')) return 'Your guest is happy!';
  if (d.news.includes('filled')) return 'A full bowl. Off you go!';
  if (d.news.includes('bump')) return 'Ouch! You bumped into something.';
  if (d.news.includes('pushed')) return 'Hey! Somebody pushed you.';
  return 'Look at the TV!';
}

const cardOf = ({ id, kind }: HandCard) => ({ id, label: CARDS[kind].label, art: cardIcon(kind), color: CARDS[kind].color });

const floor: Screen = (root, first, ctx) => {
  const place = PLACES.find((p) => p.id === (first.view.data as WaitersPhone).place)!;
  const clock = timeBar(root);
  const map = h('div.wt-map');
  const note = h('p.wt-note');
  const status = h('div.wt-status');
  const box = h('div.wt-side');
  const ground = floorArt(place);
  let state: PhoneState = first;
  const plan = planner({ slots: 4, send: 'Send the plan', submit: (ids) => ctx.act('plan', ids), onChange: (ids) => { draw(ids); ctx.act('draft', ids); fit(); } });
  root.append(h('div.wt-play', {}, map, box));
  document.body.classList.add('full');
  const fit = fitScreen(root, '.wt-play, .wt-side, .plan, .plan-hand, .plan-card, .plan-slot, .wt-note, .wt-done');

  function draw(ids: string[]) {
    const d = state.view.data as WaitersPhone;
    const me = d.bots.find((b) => b.id === state.me.id)!;
    const mop = d.bots.find((b) => b.id === MOP);
    const kinds = ids.map((id) => d.hand.find((c) => c.id === id)!.kind);
    const way = kinds.length && d.phase === 'plan' ? preview(place, me, mop, kinds) : undefined;
    const looks = (id: string) => state.players.find((p) => p.id === id)!.look;
    const tables = [1, 2, 3, 4, 5, 6].map((n) => {
      const [[x, y]] = cellsOf(place, String(n));
      const mine = me.table === n;
      return `<g transform="translate(${x * 100} ${y * 100})">${mine && me.soup ? '<circle class="wt-target" cx="50" cy="50" r="58" fill="#fff"/>' : ''}${plainTable(n, mine ? [me.seat] : [], mine)}</g>`;
    }).join('');
    const mats = me.soup ? '' : cellsOf(place, 'm').map(([x, y]) => `<g transform="translate(${x * 100} ${y * 100})"><rect class="wt-target" x="4" y="4" width="92" height="92" rx="12" fill="none" stroke="#fff" stroke-width="14"/></g>`).join('');
    const bots = d.bots.filter((b) => !b.down).sort((a) => (a === me ? 1 : -1)).map((b) =>
      at(b.x, b.y, `${b === me ? '<circle r="60" fill="#fff" opacity=".8"/>' : ''}${b.id === MOP ? smallMop(b.dir) : smallBot(b.seat, looks(b.id), b.dir, b.soup)}`, b === me ? '' : 'opacity=".8"')).join('');
    map.innerHTML = `<svg viewBox="-8 -8 ${COLS * 100 + 16} ${ROWS * 100 + 16}"><rect x="-8" y="-8" width="916" height="616" rx="14" fill="#1d1a2f"/>${ground}${tables}${mats}${bots}${way ? route(way, me.seat, looks(me.id)) : ''}</svg>`;
    const [text, tone] = hint(d, me, kinds, way);
    note.textContent = text;
    note.className = `wt-note ${tone}`;
  }

  let shown = '';
  return (next) => {
    state = next;
    const d = next.view.data as WaitersPhone;
    clock.set(next.view.timer);
    root.classList.toggle('wt-idle', !next.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const me = d.bots.find((b) => b.id === next.me.id)!;
    if (d.phase === 'plan' && !d.sent) {
      plan.set(d.hand.map(cardOf));
      if (box.firstChild !== note) replace(box, note, plan.el);
      draw([]);
    } else {
      draw(d.sent ?? []);
      const cards = (d.sent ?? []).map((id, i) => {
        const { kind } = d.hand.find((c) => c.id === id)!;
        return h('div', { class: `wt-mine ${i === d.step ? 'now' : i < d.step ? 'past' : ''}`, style: `background:${CARDS[kind].color}` }, h('i', { html: cardIcon(kind) }), CARDS[kind].label);
      });
      replace(status, h('i', { html: bowl(me.soup) }), h('span', {}, me.down ? 'In the cellar' : me.soup ? `${portions(me.soup)} for table ${me.table}` : 'Empty'), h('b', {}, `${d.points} of ${d.goal}`));
      replace(box, h('div.wt-done', {}, h('p.wt-news', {}, news(d, !!me.down)), h('div.wt-row4', {}, ...cards), status));
    }
    fit();
  };
};

export const waitersScreens: Record<string, Screen> = {
  'waiters:intro': introScreen,
  'waiters:floor': floor,
  'waiters:final': finalScreen('The kitchen is closed'),
};
