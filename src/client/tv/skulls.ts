import { WINS, type SkullsTv } from '../../games/skulls/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { disc } from '../lib/skulls.ts';
import { introScene, podiumScene, seatAt } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './skulls.css';

function middle(state: TvState, d: SkullsTv): Node[] {
  const name = (id: string) => byId(state, id).name;
  const say = (text: string) => h('div.skulls-say', {}, text);
  const note = (text: string) => h('div.skulls-note', {}, text);
  const big = (text: string, cls = '') => h('div.skulls-big.display', { class: `skulls-big display ${cls}` }, text);
  const discs = `${d.total} discs on the table`;
  switch (d.phase) {
    case 'place': return [say('Everybody, put down a disc'), note('A flower or the skull? Tell nobody.')];
    case 'turn': return d.bid
      ? [say(`${name(d.bid.by)} can find`), big(String(d.bid.count)), note(`flowers among ${discs}`)]
      : [say(`${name(d.turn!)}: one more disc, or a bid?`), note(discs)];
    case 'flip': return [say(`${name(d.bid!.by)} turns over`), big(`${d.flipped} of ${d.bid!.count}`), note(d.turn && state.view.timer ? 'Pick a stack' : 'Own discs go first')];
    case 'success': return [say(name(d.bid!.by)), big('All flowers!', 'good'), note(`${d.bid!.count} of ${d.bid!.count}`)];
    default: return [say(d.trap === d.bid!.by ? `${name(d.trap)} hit their own` : `${name(d.trap!)} hid a`), big('Skull!', 'bad'), note(`${name(d.bid!.by)} loses a disc`)];
  }
}

const table: Scene = (root, first) => {
  const start = first.view.data as SkullsTv;
  const clock = timerBadge(root);
  const center = h('div.skulls-center');
  root.append(h('div.round-tag', {}, `Round ${start.round}`), h('div.skulls-table'), center);
  const seats = start.seats.map(({ id }, i) => {
    const p = byId(first, id);
    const face = avatar(p);
    const mat = h('div.skulls-mat');
    const note = h('div.skulls-last');
    const el = h('div.skulls-seat', { style: seatAt(i, start.seats.length) }, h('div.skulls-face', {}, face), h('div.nick', {}, p.name), mat, note);
    root.append(el);
    return { el, face, mat, note };
  });
  let shown = '';
  return (state) => {
    const d = state.view.data as SkullsTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d.phase, d.bid, d.flipped, d.turn, d.total, !!state.view.timer]);
    if (key !== shown) {
      if (d.phase === 'success' && !shown.startsWith('["success')) confetti(root, 50);
      shown = key;
      replace(center, ...middle(state, d));
    }
    d.seats.forEach((s, i) => {
      const { el, face, mat, note } = seats[i];
      const isBidder = d.bid?.by === s.id;
      el.className = `skulls-seat ${d.turn === s.id ? 'turn' : ''} ${s.out ? 'out' : ''} ${s.passed ? 'passed' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      const mood: Mood = d.phase === 'success' && isBidder ? 'happy' : d.trap ? (isBidder ? 'sad' : d.trap === s.id ? 'happy' : 'idle') : d.phase === 'flip' && isBidder ? 'panic' : 'idle';
      setMood(face, mood);
      const wanted = JSON.stringify([s.mat, s.hand, s.wins]);
      if (mat.dataset.shown !== wanted) {
        mat.dataset.shown = wanted;
        replace(mat, ...s.mat.map((m) => disc(m, m === 'down' ? '' : 'up')), ...Array.from({ length: s.hand }, () => h('i.skulls-hand')));
      }
      replace(note, s.out ? 'Out' : s.passed ? 'Pass' : s.ready ? 'Ready' : s.bid ? `Bid ${s.bid}` : '', ...Array.from({ length: s.wins }, () => h('em')));
      note.classList.toggle('now', isBidder);
    });
  };
};

export const skullsScenes: Record<string, Scene> = {
  'skulls:intro': introScene('Skulls', [
    ['Hide', 'You have three flowers and a skull. Put them face down, one by one.'],
    ['Bid', 'How many discs can you turn over and find only flowers?'],
    ['Flip', `Your own go first. A skull costs you a disc. ${WINS} good bids win.`],
  ]),
  'skulls:table': table,
  'skulls:final': podiumScene,
};
