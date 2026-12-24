import { CASES, HINT_POINTS, KINDS, NO, SUSPECTS, YES, type CakeCase } from '../../games/cake/view.ts';
import { faceOf, valueIcon } from '../lib/cake.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen } from './common.ts';
import type { Screen } from './main.ts';
import './cake.css';

const shortName = (suspect: number) => SUSPECTS[suspect].split(' ')[1];

const notebook: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as CakeCase;
  const kinds = d.values.length;
  let now = d;
  /** A kind, the clues, or the accusation. */
  let page: number | 'clues' | 'accuse' = 0;
  let shown: number | 'clues' | 'accuse' = 0;
  const open = (next: typeof page) => {
    page = next;
    draw();
  };
  const tabs = [...d.values.map((_, k) => ({ id: k as typeof page, text: KINDS[k].title })), { id: 'clues' as const, text: 'Clues' }]
    .map(({ id, text }) => ({ id, el: h('button', { onclick: () => open(id) }, text) }));
  const found = KINDS[d.evidence.kind].evidence(KINDS[d.evidence.kind].names[d.values[d.evidence.kind][d.evidence.value]]);
  const evidence = h('p.cake-found');
  const sheet = h('div.cake-sheet');
  const hint = h('button.cake-hint', { onclick: () => ctx.act('hint') }, `Hint (-${HINT_POINTS})`) as HTMLButtonElement;
  const accuse = h('button.cake-accuse', { onclick: () => open(page === 'accuse' ? 0 : 'accuse') });
  const foot = h('div.cake-foot', {}, hint, accuse);
  root.append(h('div.cake-body', {}, h('div.cake-side', {}, h('div.cake-tabs', {}, ...tabs.map((t) => t.el)), evidence), sheet, foot));

  function grid(kind: number) {
    const notes = now.notes[kind];
    const tap = (s: number, v: number) => {
      const mark = notes[s][v] === 0 ? NO : notes[s][v] === NO ? YES : 0;
      ctx.act('note', [kind, s, v, mark]);
      if (mark === YES) notes.forEach((row, o) => row.forEach((m, w) => m === YES && (o === s || w === v) && (row[w] = 0)));
      notes[s][v] = mark;
      draw();
    };
    return h('div.cake-grid', { style: `--n:${d.suspects.length}` }, h('span'),
      ...d.values[kind].map((v) => h('div.cake-head', {}, h('i', { html: valueIcon(kind, v) }), KINDS[kind].names[v])),
      ...d.suspects.flatMap((suspect, s) => [
        h('div.cake-who', {}, h('i', { html: faceOf(suspect) }), `${s + 1} ${shortName(suspect)}`),
        ...notes[s].map((mark, v) => {
          const implied = !mark && (notes[s].includes(YES) || notes.some((row) => row[v] === YES));
          return h('button', { 'aria-label': `${SUSPECTS[suspect]}, ${KINDS[kind].names[d.values[kind][v]]}`, class: `cake-cell ${mark === YES ? 'cake-yes' : mark === NO ? 'cake-no' : implied ? 'cake-implied' : ''}`, onclick: () => tap(s, v) },
            mark === YES ? '✓' : mark === NO || implied ? '✕' : '');
        }),
      ]));
  }

  const clueList = () => h('div.cake-cluelist', {}, ...now.clues.map((c, i) =>
    h('button', { class: c.used ? 'cake-used' : '', onclick: () => ctx.act('clue', i) }, h('b', {}, String(i + 1)), h('span', {}, c.text))));

  const lineUp = () => h('div.cake-lineup', {}, ...d.suspects.map((suspect, s) =>
    h('button', { disabled: now.innocent.includes(s), onclick: () => ctx.act('accuse', s) }, h('i', { html: faceOf(suspect) }), h('span', {}, SUSPECTS[suspect]))));

  function draw() {
    if (now.result) {
      const { culprit, caught, points } = now.result;
      replace(root, h('div.score', {}, h('p', {}, caught ? 'You caught the thief!' : `It was ${SUSPECTS[d.suspects[culprit]]}`), h('div.display', {}, `+${points}`)),
        h('button.big', { onclick: () => ctx.act('next') }, now.round < CASES.length ? 'Next case' : 'See the result'));
      return;
    }
    tabs.forEach((t) => t.el.setAttribute('aria-pressed', String(t.id === page)));
    accuse.textContent = page === 'accuse' ? 'Back' : 'Name the thief';
    evidence.textContent = page === 'accuse' && now.innocent.length ? 'One more chance. Who was it?' : found;
    hint.disabled = now.notes.slice(0, kinds).every((rows) => rows.every((row) => row.includes(YES)));
    const scrolled = sheet.firstElementChild?.scrollTop ?? 0;
    replace(sheet, page === 'clues' ? clueList() : page === 'accuse' ? lineUp() : grid(page));
    sheet.firstElementChild!.scrollTop = page === shown ? scrolled : 0;
    shown = page;
  }
  return (state) => {
    const before = now.innocent.length;
    now = state.view.data as CakeCase;
    if (now.innocent.length > before) page = 0;
    draw();
  };
};

export const cakeScreens: Record<string, Screen> = {
  'cake:intro': introScreen,
  'cake:case': notebook,
  'cake:final': recordScreen('No crumbs on you'),
};
