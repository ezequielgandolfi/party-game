import { NORBERT, type RollView } from '../../games/roll/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { PIECES } from '../lib/brakes.ts';
import { h } from '../lib/dom.ts';
import { rungAt, wallArt } from '../lib/roll.ts';
import { tumblingDie } from '../lib/tumble.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './roll.css';

const faceOf = (state: TvState, id: string) => (id === NORBERT ? (h('div', { html: PIECES[0].art }).firstChild as HTMLElement) : avatar(byId(state, id)));
const nickOf = (state: TvState, id: string) => (id === NORBERT ? 'Norbert' : byId(state, id).nick);
const list = (ladders: number[]) => ladders.map((l) => l + 2).join(' and ');

const climb: Scene = (root, first) => {
  const d = first.view.data as RollView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const wall = h('div.roll-wall');
  const back = h('div');
  const title = h('h2.display');
  const text = h('div.roll-text');
  const dice = [0, 1, 2, 3].map(() => tumblingDie());
  const rows = d.seats.map((s) => {
    const count = h('b.display');
    return { count, el: h('div.roll-row', {}, faceOf(first, s.id), h('span', {}, nickOf(first, s.id)), count) };
  });
  wall.append(back);
  root.append(wall, h('div.roll-side', {}, title, h('div.roll-dice', {}, ...dice.map((x) => x.el)), text, ...rows.map((r) => r.el)));

  const pieces = new Map<string, HTMLElement>();
  let closed = '';
  let rolls = -1;
  /** Everybody stays on the wall as long as they are on a ladder. */
  function place(state: TvState, now: RollView) {
    const wanted = new Map<string, { ladder: number; height: number; active: boolean }>();
    const climbers = new Map(now.now);
    for (const s of now.seats) {
      s.safe.forEach((height, ladder) => {
        const active = s.id === now.who && climbers.has(ladder) && ['roll', 'choose', 'decide'].includes(now.stage);
        const at = active ? climbers.get(ladder)! : height;
        if (at && (!now.owners[ladder] || now.owners[ladder] === s.id)) wanted.set(`${s.id} ${ladder}`, { ladder, height: at, active });
      });
    }
    for (const [key, el] of pieces) {
      if (wanted.has(key)) continue;
      el.remove();
      pieces.delete(key);
    }
    const taken = new Map<string, number>();
    for (const [key, { ladder, height, active }] of wanted) {
      let el = pieces.get(key);
      const { x, y } = rungAt(ladder, height);
      if (!el) {
        el = h('div.roll-piece', { style: `transform:translate(${x - 25}px, ${rungAt(ladder, 0).y - 50}px)` }, faceOf(state, key.split(' ')[0]));
        pieces.set(key, el);
        wall.append(el);
        void el.offsetWidth;
      }
      const spot = `${ladder} ${height}`;
      const beside = taken.get(spot) ?? 0;
      taken.set(spot, beside + 1);
      el.classList.toggle('roll-now', active);
      el.style.transform = `translate(${x - 25 + [0, -20, 20, -34, 34, 10][beside]}px, ${y - 54 + (beside > 2 ? 12 : 0)}px)`;
    }
  }
  return (state) => {
    const now = state.view.data as RollView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const key = now.owners.join();
    if (key !== closed) {
      closed = key;
      back.innerHTML = wallArt(now.owners.map(Boolean));
    }
    if (now.rolls !== rolls) {
      dice.forEach((x, i) => (now.stage === 'roll' && rolls >= 0 ? void x.roll(now.dice[i] - 1, 800 + i * 120) : x.set(now.dice[i] - 1)));
      rolls = now.rolls;
    }
    title.textContent = nickOf(state, now.who);
    text.textContent = {
      roll: 'Rolling...', choose: `Choose: ${now.choices.map(list).join(', or ')}`, decide: `Climbed ${list(now.picked ?? [])}. One more roll?`, fall: 'Nothing fits. Down you go!', safe: 'Safe, for now', won: 'All the way up!',
    }[now.stage];
    place(state, now);
    now.seats.forEach((s, i) => {
      rows[i].count.textContent = `${s.ladders} of ${now.goal}`;
      rows[i].el.classList.toggle('roll-turn', s.id === now.who);
      rows[i].el.classList.toggle('away', s.id !== NORBERT && !byId(state, s.id).connected);
    });
  };
};

export const rollScenes: Record<string, Scene> = {
  'roll:intro': introScene('One More Roll', [
    ['Pair up', 'Four dice make two pairs. Each pair climbs the ladder with its sum.'],
    ['Go on', 'Roll again as often as you like, with 3 climbers per turn.'],
    ['Or stop', 'If nothing fits, you lose everything you climbed in this turn.'],
  ]),
  'roll:climb': climb,
  'roll:final': recordScene('Everybody is off the wall'),
};
