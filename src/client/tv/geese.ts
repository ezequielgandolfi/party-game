import { FIELDS, HEARTS, type GeeseTv } from '../../games/geese/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replay } from '../lib/dom.ts';
import { fieldGrid, HEART } from '../lib/geese.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './geese.css';

const field: Scene = (root, first) => {
  const d = first.view.data as GeeseTv;
  const clock = first.view.timer && timerBadge(root);
  const grid = fieldGrid(d.width, d.height);
  // As high as the screen allows, above Norbert.
  const side = Math.min(900, (800 * d.width) / d.height);
  const hearts = Array.from({ length: HEARTS }, () => h('i', { html: HEART }));
  const left = h('p.geese-left');
  const over = h('div.geese-over.display');
  const rows = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const bites = h('small');
    const score = h('b.display');
    return { face, bites, score, el: h('div.geese-row', {}, face, h('span', {}, p.nick), bites, score) };
  });
  root.append(h('div.geese-field', { style: `width:${side + 12}px;height:${(side * d.height) / d.width + 12}px;left:${270 + (900 - side) / 2}px` }, ...grid.cells), over,
    h('div.geese-side', {}, h('div.round-tag', {}, `Field ${d.round} of ${FIELDS.length}`), h('div.geese-hearts', {}, ...hearts), left, ...rows.map((r) => r.el)));
  let bitten = d.bitten?.n ?? 0;
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as GeeseTv;
    const playing = now.stage === 'play';
    if (!playing) root.querySelector('.timer')?.remove();
    grid.set(now.cells);
    hearts.forEach((el, i) => el.classList.toggle('geese-lost', i >= now.hearts));
    left.textContent = playing ? `${now.left} ${now.left === 1 ? 'goose' : 'geese'} without a sign. The numbers count the ones around them.` : '';
    over.textContent = { play: '', cleared: 'Across!', lost: 'Honk!', late: 'Too slow' }[now.stage];
    now.seats.forEach((s, i) => {
      const { face, bites, score, el } = rows[i];
      bites.textContent = s.bites ? `${s.bites} ${s.bites === 1 ? 'bite' : 'bites'}` : '';
      score.textContent = String(s.score);
      el.classList.toggle('away', !byId(state, s.id).connected);
      if (now.bitten && now.bitten.n > bitten && now.bitten.who === s.id) replay(el, 'geese-hurt');
      setMood(face, now.stage === 'cleared' ? 'happy' : now.stage === 'lost' ? 'panic' : 'idle');
    });
    bitten = now.bitten?.n ?? 0;
  };
};

export const geeseScenes: Record<string, Scene> = {
  'geese:intro': introScene('Mind the Geese', [
    ['Walk', 'Tap a patch of grass. All of you cross the same field.'],
    ['Count', 'A number says how many geese are hiding right around it.'],
    ['Warn', 'You know where one is? Put a sign there. You never have to guess.'],
  ]),
  'geese:field': field,
  'geese:final': recordScene('The geese are asleep'),
};
