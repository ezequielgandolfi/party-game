import { CASES, KINDS, SUSPECTS, YES, type CakeCase } from '../../games/cake/view.ts';
import { faceOf, PLATE, valueIcon } from '../lib/cake.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import type { Scene } from './scenes.ts';
import './cake.css';

const board: Scene = (root, first) => {
  const d = first.view.data as CakeCase;
  const { evidence, values } = d;
  const score = h('b.display');
  const verdict = h('div.cake-verdict.display');
  const people = d.suspects.map((s, i) => {
    const slots = values.map(() => h('div.cake-slot'));
    return { slots, el: h('div.cake-suspect', { style: `--i:${i}` }, h('div.cake-face', { html: faceOf(s) }), h('div.cake-name', {}, h('i', {}, String(i + 1)), SUSPECTS[s]), h('div.cake-slots', {}, ...slots)) };
  });
  const clues = d.clues.map((c, i) => h('li', {}, h('i', {}, String(i + 1)), h('span', {}, c.text)));
  root.append(
    h('div.cake-top', {}, h('div.round-tag', {}, `Case ${d.round} of ${CASES.length}`),
      h('div.cake-evidence', {}, h('i', { html: PLATE }), KINDS[evidence.kind].evidence(KINDS[evidence.kind].names[values[evidence.kind][evidence.value]])), h('div.cake-score', {}, 'Score ', score)),
    h('div.cake-line', {}, ...people.map((p) => p.el)), h('ol.cake-clues', {}, ...clues), verdict);
  return (state) => {
    const now = state.view.data as CakeCase;
    score.textContent = String(now.score);
    now.clues.forEach((c, i) => clues[i].classList.toggle('cake-used', c.used));
    people.forEach(({ slots, el }, s) => {
      el.classList.toggle('cake-innocent', now.innocent.includes(s) || (!!now.result && now.result.culprit !== s));
      el.classList.toggle('cake-culprit', now.result?.culprit === s);
      slots.forEach((slot, k) => {
        const value = now.result ? now.result.solution[k][s] : now.notes[k][s].indexOf(YES);
        const key = String(value);
        if (slot.dataset.key === key) return;
        slot.dataset.key = key;
        const index = values[k][value];
        replace(slot, h('i', { html: value < 0 ? '' : valueIcon(k, index) }, value < 0 && '?'), h('small', {}, value < 0 ? KINDS[k].title : KINDS[k].names[index]));
      });
    });
    if (now.result && !verdict.textContent) {
      replace(verdict, now.result.caught ? 'Caught!' : 'Got away!', h('small', {}, `+${now.result.points}`));
      root.classList.add('cake-closed');
    }
  };
};

export const cakeScenes: Record<string, Scene> = {
  'cake:intro': introScene('Who Ate the Cake?', [
    ['Read', 'Every clue on the TV is true. Together they prove everything.'],
    ['Take notes', 'On your phone, cross out what is impossible and tick what is sure.'],
    ['Accuse', 'See what lay next to the empty plate, and name whoever it points to.'],
  ]),
  'cake:case': board,
  'cake:final': recordScene('Case closed'),
};
