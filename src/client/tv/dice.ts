import './dice.css';
import { matches, type DiceFinalTv, type DiceTv, type SeatView } from '../../games/dice/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { die } from '../lib/dice.ts';
import { h, replace } from '../lib/dom.ts';
import { PIANO } from './art.ts';
import { introScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';

const RADIUS = { x: 750, y: 290 };
const ORDINALS = ['', '1st', '2nd', '3rd'];
const plural = (n: number, word: string, many: string) => `${n} ${n === 1 ? word : many}`;

/** The first seat is on the left, and the rest follow clockwise. */
function place(i: number, count: number) {
  const angle = Math.PI + (2 * Math.PI * i) / count;
  return `left:${960 + RADIUS.x * Math.cos(angle)}px;top:${450 + RADIUS.y * Math.sin(angle)}px`;
}

function middle(state: TvState, d: DiceTv): (Node | string | false)[] {
  const nick = (id: string) => byId(state, id).nick;
  const all = `${plural(d.total, 'die', 'dice')} on the table`;
  if (!d.bid) return [h('div.dice-say', {}, `${nick(d.turn!)} starts`), h('div.dice-note', {}, all), h('div.dice-note', {}, 'Ones are wild')];
  const bid = h('div.dice-bid.display', {}, `${d.bid.count}×`, die(d.bid.face));
  if (d.phase === 'turn') {
    return [h('div.dice-say', {}, `${nick(d.bid.by)} says`), bid, h('div.dice-note', {}, all)];
  }
  if (d.phase === 'call') {
    return [h('div.dice-say', {}, `${nick(d.caller!)} says`), h('div.dice-liar.display', {}, 'Liar!'), h('div.dice-note', {}, `The bid by ${nick(d.bid.by)}: ${d.bid.count}\u00a0×`, die(d.bid.face))];
  }
  return [
    h('div.dice-say', {}, d.phase === 'verdict' ? (d.wasTrue ? 'The bid was true!' : 'It was a lie!') : 'We count'),
    h('div.dice-count.display', { class: `dice-count display ${d.counted >= d.bid.count ? 'enough' : ''}` }, String(d.counted)),
    h('div.dice-note', {}, `${nick(d.bid.by)} said ${d.bid.count}\u00a0×`, die(d.bid.face)),
  ];
}

const table: Scene = (root, first) => {
  const clock = timerBadge(root);
  const start = first.view.data as DiceTv;
  const center = h('div.dice-center');
  const cost = start.cost > 1 && h('b', {}, `A mistake costs ${start.cost} dice`);
  root.append(h('div.round-tag', {}, `Round ${start.round}`, cost), h('div.dice-table'), center);
  const seats = start.seats.map(({ id }, i) => {
    const p = byId(first, id);
    const face = avatar(p);
    const cup = h('div.dice-cup');
    const bid = h('div.dice-last');
    const el = h('div.dice-seat', { style: place(i, start.seats.length) }, face, h('div.nick', {}, p.nick), cup, bid);
    root.append(el);
    return { el, face, cup, bid };
  });
  let shown = '';

  const mood = (d: DiceTv, s: SeatView): Mood =>
    d.phase !== 'verdict' ? (d.phase === 'call' && d.bid?.by === s.id ? 'panic' : 'idle') : s.loses ? 'sad' : s.id === d.bid?.by || s.id === d.caller ? 'happy' : 'idle';

  return (state) => {
    const d = state.view.data as DiceTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d.phase, d.bid, d.counted, d.turn]);
    if (key !== shown) {
      shown = key;
      replace(center, ...middle(state, d));
    }
    let left = d.counted;
    d.seats.forEach((s, i) => {
      const { el, face, cup, bid } = seats[i];
      el.className = `dice-seat ${d.turn === s.id ? 'turn' : ''} ${s.out ? 'out' : ''} ${d.caller === s.id ? 'caller' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      setMood(face, mood(d, s));
      if (s.out) replace(cup, h('span.dice-ghost', {}, s.predicted && d.phase === 'call' ? 'Predicted' : `${s.predictions} right`));
      else {
        replace(cup, ...Array.from({ length: s.dice }, (_, n) => {
          const value = s.faces?.[n];
          const hit = value !== undefined && matches(value, d.bid!.face) && left-- > 0;
          return die(value, `${hit ? 'hit' : ''} ${n >= s.dice - (s.loses ?? 0) ? 'lost' : ''}`);
        }));
      }
      if (s.loses) replace(bid, `-${plural(s.loses, 'die', 'dice')}`);
      else if (s.bid && (d.phase === 'turn' || s.id === d.bid?.by)) replace(bid, `${s.bid.count}\u00a0×`, die(s.bid.face));
      else replace(bid);
      bid.classList.toggle('loses', !!s.loses);
      bid.classList.toggle('now', d.bid?.by === s.id);
    });
  };
};

const final: Scene = (root, first) => {
  const { places } = first.view.data as DiceFinalTv;
  const n = places.length;
  const row = h('div.finale', { style: `--n:${Math.max(4, n)}` });
  const members = places.map(({ id, place: rank, predictions }) => {
    const p = byId(first, id);
    const el = h('div.finalist', { class: `finalist ${rank === 1 ? 'winner' : ''}` }, avatar(p, rank === 1 ? 'happy' : 'idle'),
      h('div.pedestal', { style: `height:${190 + (130 * (n - rank)) / (n - 1)}px` },
        h('div.nick', {}, p.nick), h('div.real', {}, p.name), h('div.display', {}, ORDINALS[rank] ?? `${rank}th`),
        !!predictions && h('div.dice-seer', {}, `${predictions} right`)));
    row.append(el);
    return { id, el };
  });
  const best = Math.max(...places.map((p) => p.predictions));
  const seers = places.filter((p) => p.predictions === best).map((p) => byId(first, p.id).nick);
  root.append(h('h2.scene-title.display', {}, `${byId(first, places[0].id).nick} wins!`),
    h('div.dice-best', {}, best ? `Best predictions: ${seers.length === 1 ? `${seers[0]}, ` : ''}${best} right` : ''), row);
  confetti(root);
  return (state) => {
    const { falling, squashed } = state.view.data as DiceFinalTv;
    for (const { id, el } of members) {
      const face = el.firstChild as HTMLElement;
      if (id === falling && !el.querySelector('.piano')) {
        setMood(face, 'panic');
        el.append(h('div.piano', { html: PIANO, style: `bottom:${(el.lastElementChild as HTMLElement).offsetHeight - 6}px` }));
      }
      if (id === squashed && !el.classList.contains('squashed')) {
        el.classList.add('squashed');
        setMood(face, 'sad');
        root.classList.add('quake');
      }
    }
  };
};

export const diceScenes: Record<string, Scene> = {
  'dice:intro': introScene("Liar's Dice", [
    ['Look', 'Your dice are on your phone. Only you can see them.'],
    ['Bid', 'How many of one number are on the whole table? Go higher each time.'],
    ['Accuse', 'Do you smell a lie? Call it. Whoever is wrong loses a die.'],
  ]),
  'dice:table': table,
  'dice:final': final,
};
