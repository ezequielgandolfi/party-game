import type { CardView, DialTv, NeedleView } from '../../games/dial/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { CENTRE, degrees, dialSvg, pointAt } from '../lib/dial.ts';
import { h } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';
import './dial.css';

const data = (s: TvState) => s.view.data as DialTv;

const write: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(h('div.question', {}, 'Write a clue for your secret spot'), h('div.prompt', {}, 'It is on your phone. Hide it from the others'), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

const head = (state: TvState, c: CardView) => [
  h('div.dial-from', {}, `Clue ${c.number} of ${c.of}, from ${byId(state, c.giver).name}`),
  h('div.dial-clue', { 'data-size': c.clue.length > 20 ? 'long' : 'short' }, c.clue),
];
const ends = (c: CardView) => [h('div.dial-end.left', {}, c.left), h('div.dial-end.right', {}, c.right)];

const guess: Scene = (root, first) => {
  const c = data(first).card!;
  const count = h('div.dial-count');
  root.append(...head(first, c), h('div.dial-big', {}, h('div.dial-face', { html: dialSvg() }), h('div.dial-needle.searching')), ...ends(c), count);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    const guessers = state.players.length - 1;
    const done = data(state).done.filter((id) => id !== c.giver).length;
    count.textContent = `${done} of ${guessers} are ready`;
  };
};

const LEVELS = [425, 325, 225, 130];
const APART = 104;

/** Puts each face on its needle, as far out as possible without covering another one. */
function place(needles: NeedleView[]) {
  const taken: { x: number; y: number }[] = [];
  return [...needles].sort((a, b) => a.at - b.at).map((n) => {
    const spots = LEVELS.map((r) => pointAt(n.at, r));
    const room = spots.map((s) => Math.min(...taken.map((t) => Math.hypot(t.x - s.x, t.y - s.y)), Infinity));
    const free = room.findIndex((r) => r >= APART);
    const spot = spots[free >= 0 ? free : room.indexOf(Math.max(...room))];
    taken.push(spot);
    return { ...n, ...spot };
  });
}

const reveal: Scene = (root, first) => {
  const c = data(first).card!;
  const face = h('div.dial-face', { html: dialSvg() });
  const big = h('div.dial-big', {}, face);
  const pins = place(data(first).needles).map((n, i) => {
    const { x, y } = n;
    const length = Math.hypot(x - CENTRE.x, y - CENTRE.y);
    const who = byId(first, n.id);
    const picture = avatar(who);
    const points = h('div.dial-points');
    const pin = h('div.dial-pin', { style: `left:${x}px;top:${y}px;--i:${i}` }, picture, h('div.dial-name', {}, who.name), points);
    big.append(h('div.dial-needle', { style: `height:${length}px;transform:rotate(${degrees(n.at)}deg)` }), pin);
    return { id: n.id, picture, points };
  });
  const giver = h('div.dial-count');
  root.append(...head(first, c), big, ...ends(c), giver);
  if (!pins.length) giver.textContent = 'Nobody touched the dial';
  let shown = false;
  return (state) => {
    const d = data(state);
    if (d.target === undefined || shown) return;
    shown = true;
    face.innerHTML = dialSvg(d.target);
    for (const n of d.needles) {
      const pin = pins.find((p) => p.id === n.id)!;
      setMood(pin.picture, n.points ? 'happy' : 'sad');
      pin.points.textContent = n.points ? `+${n.points}` : '';
    }
    if (pins.length) giver.textContent = `${byId(state, c.giver).name} gets +${d.giverPoints} for the clue`;
    if (d.giverPoints >= 600) confetti(root, 40);
  };
};

export const dialScenes: Record<string, Scene> = {
  'dial:intro': introScene('Hot or Not Quite', [
    ['Hint', 'You see a secret spot between two opposites. Write a clue for it.'],
    ['Turn', 'Read the clues of the others, and set your dial to match.'],
    ['Score', 'The closer the dials, the more points. For the clue as well.'],
  ]),
  'dial:write': write,
  'dial:guess': guess,
  'dial:reveal': reveal,
  'dial:scores': scoresScene('Getting warmer'),
  'dial:final': finalScene,
};
