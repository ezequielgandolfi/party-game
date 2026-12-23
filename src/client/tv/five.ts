import type { FiveSeat, FiveTv } from '../../games/five/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { ART } from '../lib/five.ts';
import * as audio from './audio.ts';
import { introScene, podiumScene } from './common.ts';
import { byId, type Scene } from './scenes.ts';
import { LIVES, STREAK } from '../../games/five/view.ts';
import './five.css';

const SPEEDS = ['Easy', 'Quick', 'Fast', 'Very fast', 'Silly', 'Cruel', 'Impossible'];

function mood(seat: FiveSeat) {
  if (seat.result) return seat.result === 'win' ? 'happy' : 'sad';
  return seat.lives === 1 ? 'panic' : 'idle';
}

const arena: Scene = (root, first) => {
  const round = h('div.round-tag');
  const text = h('div.five-shout.display');
  const fuse = h('i');
  const bar = h('div.five-bar', {}, fuse);
  const n = first.players.length;
  const seats = first.players.map((p) => {
    const face = avatar(p);
    const hearts = h('div.five-hearts');
    const mark = h('div.five-mark.display');
    return { id: p.id, face, hearts, mark, el: h('div.five-seat', {}, mark, face, h('div.nick', {}, p.nick), h('div.real', {}, p.name), hearts) };
  });
  root.append(round, text, bar, h('div.five-seats', { style: `--n:${Math.min(n, 5)}`, 'data-count': n > 5 ? 'many' : 'few' }, ...seats.map((s) => s.el)));
  let shown = '';
  return (state: TvState) => {
    const d = state.view.data as FiveTv;
    const key = `${d.round}${d.stage}`;
    if (key !== shown) {
      shown = key;
      root.dataset.stage = d.stage;
      audio.tempo(1 + d.speed * 0.07);
      replace(round, `Challenge ${d.round}`, h('b', {}, SPEEDS[Math.min(d.speed, SPEEDS.length - 1)]));
      if (d.stage === 'ready') {
        text.textContent = d.text;
        replay(text, 'fresh');
      }
      fuse.style.transition = 'none';
      fuse.style.transform = d.stage === 'result' ? 'scaleX(0)' : 'scaleX(1)';
      if (state.view.timer) {
        void fuse.offsetWidth;
        fuse.style.transition = `transform ${state.view.timer.endsIn}ms linear`;
        fuse.style.transform = 'scaleX(0)';
      }
    }
    d.seats.forEach((s, i) => {
      const { el, face, hearts, mark } = seats[i];
      el.className = `five-seat ${s.lives ? '' : 'out'} ${s.back ? 'back' : ''} ${byId(state, s.id).connected ? '' : 'away'} ${d.stage === 'result' && s.result === 'fail' && s.lives < LIVES ? 'hurt' : ''}`;
      setMood(face, mood(s));
      const now = `${s.lives}-${s.streak}`;
      if (hearts.dataset.now !== now) {
        hearts.dataset.now = now;
        if (s.lives) replace(hearts, ...Array.from({ length: LIVES }, (_, at) => h('i', { class: at < s.lives ? '' : 'gone', html: ART.heart })));
        else replace(hearts, h('span', {}, s.streak ? `${s.streak} of ${STREAK} to return` : 'Out'));
      }
      mark.className = `five-mark display ${s.result ?? ''}`;
      mark.textContent = s.back ? 'Back!' : s.result === 'win' ? 'Yes' : s.result ? 'No' : '';
    });
  };
};

export const fiveScenes: Record<string, Scene> = {
  'five:intro': introScene('Five Seconds', [
    ['Read', 'A tiny challenge appears on your phone. Do what it says.'],
    ['Do it', 'You have five seconds. Later, you have less.'],
    ['Survive', 'You have three lives. The last one standing wins.'],
  ]),
  'five:arena': arena,
  'five:final': podiumScene,
};
