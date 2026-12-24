import type { SolitaireSeat, SolitaireTv } from '../../games/solitaire/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { cardArt, tableArt } from '../lib/solitaire.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './solitaire.css';

const clockOf = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function seatCard(first: TvState, { id }: SolitaireSeat, wide: boolean) {
  const p = byId(first, id);
  const face = avatar(p);
  const points = h('b.display');
  const cards = h('small');
  const board = h('div.solitaire-board');
  const note = h('div.solitaire-note.display');
  const el = h('div.solitaire-seat', {}, h('div.solitaire-who', {}, face, h('span', {}, p.nick), cards, points), board, note);
  let shown = '';
  return {
    el,
    update(state: TvState, s: SolitaireSeat, over: boolean) {
      const key = JSON.stringify([s.columns, s.home, s.waste, s.stock > 0]);
      if (key !== shown) {
        if (shown) audio.sfx('card');
        shown = key;
        board.innerHTML = tableArt(s, wide);
      }
      points.textContent = String(s.points);
      cards.textContent = `${s.home.reduce((sum, n) => sum + n, 0)} home`;
      note.textContent = s.state === 'done' ? `${s.first ? 'First! ' : 'Done! '}${clockOf(s.took ?? 0)}` : s.state === 'quit' ? 'Gave up' : over ? 'Too late' : '';
      el.className = `solitaire-seat solitaire-${s.state}${byId(state, id).connected ? '' : ' away'}`;
      setMood(face, s.state === 'done' ? 'happy' : s.state === 'quit' ? 'sad' : 'idle');
    },
  };
}

/** Everybody's cards jump off the table, like in the old days. */
const rain = () => h('div.solitaire-rain', {}, ...Array.from({ length: 26 }, (_, i) =>
  h('i', { html: cardArt((i * 7 + 5) % 52), style: `left:${(i * 37) % 96}%;animation-delay:${(i % 13) * 0.16}s;animation-duration:${2 + (i % 5) * 0.3}s` })));

const deal: Scene = (root, first) => {
  const d = first.view.data as SolitaireTv;
  const clock = first.view.timer && timerBadge(root);
  const n = d.seats.length;
  const seats = d.seats.map((s) => seatCard(first, s, n === 1 || n > 3));
  const hint = h('p');
  root.append(h('div.solitaire-head', {}, h('div.round-tag', {}, n > 1 ? 'The same cards for everybody' : 'Take your time'), hint),
    h('div.solitaire-seats', { 'data-count': n > 3 ? 'many' : n > 1 ? 'few' : 'one' }, ...seats.map((s) => s.el)));
  let done = d.seats.filter((s) => s.state === 'done').length;
  return (state) => {
    const now = state.view.data as SolitaireTv;
    clock?.set(state.view.timer);
    if (now.stage === 'over') root.querySelector('.timer')?.remove();
    hint.textContent = now.rush ? 'Somebody has finished. Hurry up!' : 'Bring every suit home, from the ace to the king';
    now.seats.forEach((s, i) => seats[i].update(state, s, now.stage === 'over'));
    const finished = now.seats.filter((s) => s.state === 'done').length;
    if (finished > done) {
      root.querySelector('.solitaire-rain')?.remove();
      root.append(rain());
    }
    done = finished;
  };
};

export const solitaireScenes: Record<string, Scene> = {
  'solitaire:intro': introScene("Norbert's Solitaire", [
    ['Stack', 'Red on black, black on red, always one lower.'],
    ['Go home', 'Each suit goes home in order, from the ace to the king.'],
    ['Be first', 'The same cards for everybody. They can be solved. Norbert checked.'],
  ]),
  'solitaire:deal': deal,
  'solitaire:final': recordScene('The cards are back in their box'),
};
