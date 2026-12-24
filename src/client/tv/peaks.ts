import { DEALS, type PeaksSeat, type PeaksTv } from '../../games/peaks/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { cardArt, peaksArt } from '../lib/peaks.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './peaks.css';

function seatCard(first: TvState, { id }: PeaksSeat, high: boolean) {
  const p = byId(first, id);
  const face = avatar(p);
  const score = h('b.display');
  const board = h('div.peaks-board');
  const top = h('div');
  const left = h('p');
  const streak = h('div.peaks-streak');
  const note = h('div.peaks-note.display');
  const el = h('div.peaks-seat', {}, h('div.peaks-who', {}, face, h('span', {}, p.nick), score), board, h('div.peaks-pile', {}, top, left), streak, note);
  let shown = '';
  let gone = 0;
  return {
    el,
    update(state: TvState, s: PeaksSeat, over: boolean) {
      const key = `${s.gone.length} ${s.top}`;
      if (key !== shown) {
        if (s.gone.length > gone) audio.sfx('card');
        gone = s.gone.length;
        shown = key;
        board.innerHTML = peaksArt(high, s.cards, s.gone);
        top.innerHTML = cardArt(s.top);
      }
      score.textContent = String(over ? s.score : s.score + s.points);
      left.textContent = `${s.left} left`;
      streak.textContent = `${s.streak} in a row`;
      streak.style.display = s.streak > 2 && s.state === 'climbing' ? '' : 'none';
      note.textContent = s.state === 'cleared' ? (s.first ? 'First!' : 'Cleared!') : over ? `+${s.points}` : s.state === 'stuck' ? 'Stuck' : '';
      el.className = `peaks-seat peaks-${s.state}${byId(state, s.id).connected ? '' : ' away'}`;
      setMood(face, s.state === 'cleared' ? 'happy' : s.state === 'stuck' ? 'sad' : 'idle');
    },
  };
}

const deal: Scene = (root, first) => {
  const d = first.view.data as PeaksTv;
  const clock = first.view.timer && timerBadge(root);
  const seats = d.seats.map((s) => seatCard(first, s, d.high));
  const n = seats.length;
  root.append(
    h('div.peaks-head', {}, h('div.round-tag', {}, `Deal ${d.round} of ${DEALS.length}`), h('p', {}, 'Take cards that are one higher or one lower')),
    h('div.peaks-seats', { 'data-count': n > 3 ? 'many' : n > 1 ? 'few' : 'one' }, ...seats.map((s) => s.el)));
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as PeaksTv;
    if (now.stage === 'over') root.querySelector('.timer')?.remove();
    now.seats.forEach((s, i) => seats[i].update(state, s, now.stage === 'over'));
  };
};

export const peaksScenes: Record<string, Scene> = {
  'peaks:intro': introScene('Three Peaks', [
    ['Take', 'Tap a free card that is one higher or one lower than yours.'],
    ['Go on', 'The more you take in a row, the more each one is worth.'],
    ['Turn over', 'Nothing fits? Turn over a new card. That ends your row.'],
  ]),
  'peaks:deal': deal,
  'peaks:final': recordScene('The mountains are flat'),
};
