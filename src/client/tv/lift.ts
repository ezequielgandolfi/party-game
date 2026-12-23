import { complaints, complaintsIn, LETTERS, type LiftTv } from '../../games/lift/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { face, passenger, sign } from '../lib/lift.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import '../lib/lift.css';
import './lift.css';

const PANEL = 785;

type Row = Record<'el' | 'look' | 'slot' | 'total' | 'plus', HTMLElement> & { shown: string };

function headline(state: TvState, d: LiftTv): [string, string] {
  const name = (id: string) => byId(state, id).name;
  const { now, blame } = d;
  const last = now?.lift === undefined ? undefined : d.lifts[now.lift][d.lifts[now.lift].length - 2];
  switch (d.phase) {
    case 'choose': return ['Everybody, choose a passenger', `It takes the lift with the closest lower number. ${d.places} fit in each.`];
    case 'reveal': return ['Here they come', d.left ? 'The lowest number walks in first.' : 'The last ones. The lowest number walks in first.'];
    case 'enter': return [`${now!.card} takes lift ${LETTERS[now!.lift!]}`, `The closest lower number is ${last}.`];
    case 'pick': return [`${name(now!.id)}, choose a lift!`, `${now!.card} is lower than every lift, so it empties one.`];
    case 'overload': return [`Lift ${LETTERS[now!.lift!]} is overloaded!`, `${now!.card} from ${name(now!.id)} is one too many.`];
    case 'blame': return [`${complaints(blame!.points)} for ${name(blame!.id)}`, blame!.why === 'full'
      ? `Everybody left lift ${LETTERS[blame!.lift]}, except ${now!.card}.` : `${now!.card} has lift ${LETTERS[blame!.lift]} for itself.`];
    default: return ['The rush hour is over', `${name(d.rows[0].id)} has the fewest complaints. That is good.`];
  }
}

const legend = () => h('div.lift-legend', {}, h('p', {}, 'More marks, more complaints'),
  h('div', {}, ...[1, 5, 10, 11, 55].map((n) => sign(n))));

const table: Scene = (root, first) => {
  const start = first.view.data as LiftTv;
  const clock = timerBadge(root);
  const title = h('div.lift-title.display');
  const why = h('div.lift-why');
  const left = h('b');
  const shafts = start.lifts.map((_, i) => {
    const next = h('div.lift-next');
    const cells = Array.from({ length: start.places + 1 }, () => h('div.lift-cell'));
    const cost = h('div.lift-cost');
    const free = h('div.lift-free');
    const cabin = h('div.lift-cabin', {}, free, h('div.lift-cells', {}, ...cells), h('i.lift-door'), h('i.lift-door'));
    const el = h('div.lift-shaft', {}, h('div.lift-panel', {}, h('b.display', {}, LETTERS[i]), next), h('div.lift-car', {}, h('i.lift-cable'), cabin, cost));
    return { el, next, cells, cost, free, cabin, shown: '' };
  });
  const count = start.rows.length;
  const roomy = count <= 4;
  const height = Math.min(count === 2 ? 235 : 196, PANEL / count);
  const rows = new Map(start.rows.map(({ id }): [string, Row] => {
    const p = byId(first, id);
    const look = avatar(p);
    const slot = h('div.lift-slot');
    const total = h('b.display');
    const plus = h('em.display');
    const el = h('div.lift-row', { style: `height:${height - 8}px` }, look, h('div.lift-name', {}, p.name), slot, h('div.lift-total', {}, total, plus));
    return [id, { el, look, slot, total, plus, shown: '' }];
  }));

  root.append(
    title, why,
    h('div.lift-day', {}, h('span', {}, `Rush hour ${start.round} of ${start.rounds}`), left),
    h('div.lift-house', { 'data-lifts': start.lifts.length, 'data-places': start.places }, h('div.lift-roof'), ...shafts.map((s) => s.el)),
    h('div.lift-head', {}, 'Complaints'),
    h('div.lift-rows', { class: `lift-rows ${roomy ? 'roomy' : ''}`, style: `--row:${height}px` }, ...[...rows.values()].map((r) => r.el)),
  );
  if (count < 4) root.append(legend());

  const arrive = (what: number, d: LiftTv, from: Element, to: HTMLElement, ms: number) => {
    to.classList.add('coming');
    void fly(root, h('div.lift-walker', {}, passenger(what, d.faces)), from, to, ms).then(() => to.classList.remove('coming'));
  };

  let step = '';
  return (state) => {
    const d = state.view.data as LiftTv;
    const { now, blame } = d;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.dataset.phase = d.phase;

    const key = [d.phase, d.left, now?.card].join();
    const fresh = key !== step;
    const live = fresh && step !== '';
    step = key;
    if (fresh) {
      const [text, note] = headline(state, d);
      replace(title, text);
      replace(why, note);
      title.classList.toggle('long', text.length > 27);
      if (live) replay(title, 'fresh');
      replace(left, d.left ? `${d.left} passenger${d.left > 1 ? 's' : ''} left each` : 'Last passengers');
    }

    const mover = now && rows.get(now.id)!;
    d.lifts.forEach((people, i) => {
      const s = shafts[i];
      const extra = d.phase === 'overload' && now!.lift === i ? now!.card : undefined;
      const wanted = JSON.stringify([people, extra]);
      s.el.classList.toggle('alarm', extra !== undefined);
      s.el.classList.toggle('full', people.length === d.places);
      s.el.classList.toggle('target', now?.lift === i && d.phase !== 'choose');
      s.el.classList.toggle('open', d.phase === 'pick');
      if (s.shown === wanted) return;
      const before = s.shown ? (JSON.parse(s.shown)[0] as number[]) : [];
      s.shown = wanted;
      if (live && blame?.lift === i && d.phase === 'blame') {
        const owner = rows.get(blame.id)!;
        before.forEach((n, at) => setTimeout(() => root.isConnected && void fly(root, h('div.lift-walker', {}, passenger(n, d.faces)), s.cells[at], owner.total, 650), at * 90));
      }
      s.cells.forEach((cell, at) => {
        const n = at === d.places ? extra : people[at];
        replace(cell, n !== undefined && passenger(n, d.faces, at === people.length - 1 && extra === undefined ? 'last' : ''));
      });
      replace(s.next, h('span', {}, 'above'), h('b.display', {}, String(people[people.length - 1])));
      const room = d.places - people.length;
      replace(s.free, extra !== undefined ? 'Too many!' : room ? `${room} free` : 'Full');
      replace(s.cost, complaints(complaintsIn(people)));
      if (!before.length && live) replay(s.cabin, 'opening');
      if (live && mover && now.lift === i) {
        const cell = s.cells[extra === undefined ? people.length - 1 : d.places];
        if (d.phase === 'enter' || d.phase === 'overload' || (d.phase === 'blame' && blame!.why === 'low')) arrive(now.card, d, mover.slot, cell, 600);
      }
    });

    d.rows.forEach((r, at) => {
      const row = rows.get(r.id)!;
      const blamed = blame?.id === r.id;
      row.el.style.transform = `translateY(${at * height}px)`;
      row.el.className = `lift-row ${now?.id === r.id ? 'now' : ''} ${blamed ? 'blamed' : ''} ${byId(state, r.id).connected ? '' : 'away'} ${r.lift !== undefined && now?.id !== r.id ? 'gone' : ''}`;
      setMood(row.look, blamed ? 'sad' : now?.id === r.id && (d.phase === 'overload' || d.phase === 'pick') ? 'panic' : d.phase === 'end' && !at ? 'happy' : 'idle');
      const wanted = JSON.stringify([r.card, r.lift, r.ready, d.phase === 'choose']);
      if (row.shown !== wanted) {
        row.shown = wanted;
        const [letter] = r.lift === undefined ? [''] : LETTERS[r.lift];
        replace(row.slot, r.card !== undefined
          ? h('div.lift-ticket', {}, face(r.card, d.faces), sign(r.card), letter && h('b.lift-went', {}, letter))
          : d.phase === 'choose' && h('div.lift-wait', { class: `lift-wait ${r.ready ? 'ready' : ''}` }, r.ready ? 'Ready' : 'Choosing'));
      }
      replace(row.total, String(r.total));
      replace(row.plus, blamed && `+${blame!.points}`);
    });
  };
};

export const liftScenes: Record<string, Scene> = {
  'lift:intro': (root, first) => introScene('Full Lift', [
    ['Choose', 'Everybody secretly sends a passenger. The lowest number walks in first.'],
    ['Follow', 'Each takes the lift with the closest lower number. If all are higher, you empty a lift.'],
    ['Squeeze', `${(first.view.data as LiftTv).places} fit in a lift. Send one too many and you get all their complaints. The fewest win.`],
  ])(root, first),
  'lift:table': table,
  'lift:final': podiumScene,
};
