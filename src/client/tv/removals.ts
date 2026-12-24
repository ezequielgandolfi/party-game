import { BROKEN_COST, HIGHEST_BONUS, PLATFORMS, type Aim, type RemovalsTv } from '../../games/removals/view.ts';
import { PIECES_PER_FLOOR } from '../../games/removals/pieces.ts';
import { setMood, avatar } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { liftView } from '../lib/removals.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, stream, timerBadge, type Scene } from './scenes.ts';
import './removals.css';

const FLOORS = ['Ground floor', 'Second floor', 'Top floor'];
/** The space for all lifts, up to where the clock is. */
const WIDTH = 1660;
const HEIGHT = 700;
const GAP = 14;

const floor: Scene = (root, first) => {
  const d = first.view.data as RemovalsTv;
  const clock = first.view.timer && timerBadge(root);
  const width = Math.min(620, WIDTH / d.lifts.length - GAP);
  const lifts = d.lifts.map(({ id }) => {
    const p = byId(first, id);
    const view = liftView({ onKnock: (hard) => audio.sfx(hard > 0.5 ? 'stomp' : 'pop'), onBreak: () => audio.sfx('crash') });
    view.size(width - 8, HEIGHT, 70);
    const face = avatar(p);
    const tall = h('b.display');
    const text = h('span');
    const el = h('div.removals-shaft', { style: `width:${width}px;margin-right:${GAP}px` },
      h('div.removals-plate', {}, face, h('div', {}, h('b', {}, p.nick), text), tall),
      h('div.removals-hole', { style: `height:${HEIGHT}px` }, h('div.removals-wall'), view.el));
    view.el.style.height = `${HEIGHT}px`;
    return { view, face, tall, text, el };
  });
  root.append(
    h('div.removals-row', { 'data-tight': d.lifts.length > 3 }, ...lifts.map((l) => l.el)),
    h('div.removals-title', {}, h('div.round-tag', {}, `Lift ${d.floor} of ${PLATFORMS.length}`), h('h2.display', {}, FLOORS[d.floor - 1])));
  stream.listener = ([i, x, turn]: Aim) => lifts[i]?.view.aim(x, turn);

  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as RemovalsTv;
    root.dataset.stage = now.stage;
    if (now.stage !== 'stack') root.querySelector('.timer')?.remove();
    now.lifts.forEach((l, i) => {
      const { view, face, tall, text, el } = lifts[i];
      view.set(l, now.stage === 'stack' && !l.done);
      tall.textContent = now.stage === 'result' ? `+${l.gained}` : `${l.height}`;
      const broken = l.broken ? `${l.broken} broken` : '';
      text.textContent = now.stage === 'result' ? `${l.height} cm${l.broken ? `, −${l.broken * BROKEN_COST}` : ''}${l.best && now.lifts.length > 1 ? `, +${HIGHEST_BONUS}` : ''}`
        : l.done ? `Closed${broken && `, ${broken}`}` : broken || `${PIECES_PER_FLOOR - l.load.length} of ${PIECES_PER_FLOOR}`;
      el.classList.toggle('removals-best', l.best && now.stage === 'result');
      el.classList.toggle('away', !byId(state, l.id).connected);
      setMood(face, now.stage === 'ride' ? 'panic' : now.stage === 'result' ? (l.best ? 'happy' : l.gained ? 'idle' : 'sad') : 'idle');
    });
  };
};

export const removalsScenes: Record<string, Scene> = {
  'removals:intro': introScene('Wobbly Removals', [
    ['Aim', 'Drag the furniture on your phone. Turn it, and let it go.'],
    ['Stack', 'The higher your pile, the more points. What falls off costs some.'],
    ['Hold on', 'Then the lift starts. Only what still stands counts.'],
  ]),
  'removals:floor': floor,
  'removals:final': recordScene('Everything has been moved'),
};
