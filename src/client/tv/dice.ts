import './dice.css';
import { matches, type DiceTv, type SeatView } from '../../games/dice/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { die } from '../lib/dice.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, podiumScene, seatAt } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';

const plural = (n: number, word: string, many: string) => `${n} ${n === 1 ? word : many}`;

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
    const el = h('div.dice-seat', { style: seatAt(i, start.seats.length) }, face, h('div.nick', {}, p.nick), cup, bid);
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

export const diceScenes: Record<string, Scene> = {
  'dice:intro': introScene("Liar's Dice", [
    ['Look', 'Your dice are on your phone. Only you can see them.'],
    ['Bid', 'How many of one number are on the whole table? Go higher each time.'],
    ['Accuse', 'Do you smell a lie? Call it. Whoever is wrong loses a die.'],
  ]),
  'dice:table': table,
  'dice:final': podiumScene,
};
