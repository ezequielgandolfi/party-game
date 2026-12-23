import { ANSWER_MAX, LAUGH, SPOKEN, type StoryPhone } from '../../games/story/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { ballotScreen } from './ballot.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './story.css';

const data = (s: PhoneState) => s.view.data as StoryPhone;
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const quoted = (kind: string, answer: string) => ((SPOKEN as string[]).includes(kind) ? `“${answer}”` : answer);

const write: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  let at = -1;
  const input = h('textarea', { maxlength: ANSWER_MAX, rows: 2, autocomplete: 'off' }) as HTMLTextAreaElement;
  const submit = () => input.value.trim() && ctx.act('write', { at, text: input.value });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    submit();
  });
  // The keyboard would close if tapping a button took the focus away between two questions.
  const keep = (e: Event) => e.preventDefault();
  const ask = h('div.st-ask');
  const form = h('div.st-form', {}, ask, input, h('div.st-send', {},
    h('button.big', { onmousedown: keep, onclick: submit }, 'Send'),
    h('button.quiet', { onmousedown: keep, onclick: () => ctx.act('suggest', { at }) }, 'Norbert, help')));
  root.append(form);
  const fit = fitScreen(root, '.st-form, .st-done');
  // Half a sentence is better than one of Norbert's.
  const last = setTimeout(submit, Math.max(0, (first.view.timer?.endsIn ?? 1e6) - 800));
  return (state) => {
    clock.set(state.view.timer);
    const { task, written } = data(state);
    if (!task) {
      if (!form.isConnected) return;
      clearTimeout(last);
      form.remove();
      root.append(h('div.st-done', {}, h('p.lead', {}, 'All written. This is what you did:'), ...written.map((text) => h('div.st-mine', {}, text))));
      fit();
      return;
    }
    if (task.at === at) return;
    at = task.at;
    input.value = '';
    input.placeholder = task.hint;
    input.setAttribute('aria-label', task.question);
    replace(ask, h('small', {}, `Question ${at + 1} of ${task.of}`), h('b', {}, task.question));
    fit();
  };
};

const tale: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const reads = h('div.st-role');
  const page = h('div.st-sheet');
  const laugh = h('button.st-laugh.display', { onclick: () => ctx.act('laugh') }, LAUGH) as HTMLButtonElement;
  const next = h('button.big.st-next', { onclick: () => ctx.act('next') }) as HTMLButtonElement;
  const buttons = h('div.st-buttons', {}, laugh, next);
  root.append(reads, page, buttons);
  const fit = fitScreen(root, '.st-sheet');
  let shown = '';
  return (state) => {
    const { tale: t, stage } = data(state);
    if (!t) return;
    const mine = t.reader === state.me.id;
    const live = stage === 'reading' || stage === 'shown';
    root.classList.toggle('st-live', mine && live);
    reads.textContent = !mine ? `${nameOf(state, t.reader)} reads this story`
      : stage === 'cover' ? 'You read this story out loud!'
        : live ? 'Read this out loud, now:' : stage === 'end' ? 'Well read. Take a bow.' : 'Norbert is reading. You are next.';
    const key = JSON.stringify([t.part?.text, t.part?.answer]);
    if (key !== shown) {
      shown = key;
      if (!t.part) replace(page, h('b.st-book-name', {}, t.title));
      else {
        replace(page, h('p.st-before', {}, t.part.text),
          t.part.answer === undefined ? h('p.st-dots', {}, '...') : h('p.st-ink', {}, quoted(t.part.kind, t.part.answer)));
      }
      fit();
    }
    next.hidden = !mine;
    next.disabled = stage !== 'shown';
    next.textContent = t.last ? 'The end' : 'Next';
    laugh.disabled = !t.heard || t.laughed || t.own;
    laugh.textContent = t.own ? 'Yours. Act surprised.' : t.laughed ? 'Laughed' : LAUGH;
    laugh.classList.toggle('done', t.own || t.laughed);
  };
};

const won = (some: (parts: number) => string, none: string): Screen => (root) => {
  let shown = false;
  root.append(h('p.lead', {}, 'Who wrote it? Look at the TV.'));
  return (state) => {
    const { won: w } = data(state);
    if (shown || !w) return;
    shown = true;
    replace(root, h('div.score', {}, h('p', {}, w.parts ? some(w.parts) : none), h('div.display', {}, `+${w.points}`)));
  };
};

export const storyScreens: Record<string, Screen> = {
  'story:intro': introScreen,
  'story:write': write,
  'story:tale': tale,
  'story:vote': ballotScreen('Which story was the best?', 'The others are choosing.'),
  'story:best': won((n) => (n === 1 ? 'You wrote one part of the best story' : `You wrote ${n} parts of the best story`), 'The best story did not need you.'),
  'story:lines': ballotScreen('The best line? Not one of your own.', 'You wrote all of these. Look modest.', ''),
  'story:award': won(() => 'You wrote the favourite line!', 'Your lines got this from the others'),
  'story:scores': scoresScreen('Unpublished, so far.'),
  'story:shelf': message('Look at the TV. All of this is your work.'),
  'story:final': finalScreen('A misunderstood artist.'),
};
