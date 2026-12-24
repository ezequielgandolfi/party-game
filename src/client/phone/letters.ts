import { lettersFor } from '../../games/letters/ladder.ts';
import { LEVELS, type LettersPhone } from '../../games/letters/view.ts';
import { h, replace } from '../lib/dom.ts';
import { tiles } from '../lib/letters.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './letters.css';

const word: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as LettersPhone;
  const clock = first.view.timer && timeBar(root);
  let words = [d.from];
  let at: number | undefined;
  let done = d.done;
  let best: LettersPhone = d;

  const way = h('div.letters-way');
  const mine = h('div.letters-now');
  const choices = h('div.letters-choices');
  const note = h('div.letters-note');
  const undo = h('button', { onclick: () => back(words.length - 1) }, 'Undo') as HTMLButtonElement;
  const again = h('button', { onclick: () => back(1) }, 'Start over') as HTMLButtonElement;
  const finish = h('button', { onclick: () => ctx.act('done') }) as HTMLButtonElement;
  const body = h('div.letters-body', {}, h('div.letters-goal', {}, h('span', {}, 'Make'), tiles(d.to)), way, mine, choices, note, h('div.letters-keys', {}, undo, again, finish));
  root.append(body);

  const current = () => words[words.length - 1];
  function back(count: number) {
    words = words.slice(0, count);
    at = undefined;
    body.classList.remove('letters-hit');
    draw();
  }
  function change(letter: string) {
    const now = current();
    words.push(now.slice(0, at) + letter + now.slice(at! + 1));
    at = undefined;
    draw();
    if (current() !== d.to) return;
    navigator.vibrate?.(60);
    body.classList.add('letters-hit');
    const found = words;
    setTimeout(() => {
      ctx.act('route', found.slice(1));
      if (root.isConnected && words === found) back(1);
    }, 900);
  }
  function draw() {
    const now = current();
    const arrived = now === d.to;
    const steps = words.length - 1;
    replace(way, h('span', {}, words.length > 1 ? words.slice(0, -1).map((w) => w.toUpperCase()).join(' → ') + ' →' : ''));
    replace(mine, ...[...now].map((l, i) => h(`button${l === d.to[i] ? '.letters-right' : ''}`, {
      'aria-pressed': String(i === at), disabled: done || arrived, onclick: () => {
        at = i === at ? undefined : i;
        draw();
      },
    }, l.toUpperCase())));
    const options = at === undefined ? [] : lettersFor(now, at);
    replace(choices, ...(arrived || done ? [h('p', {}, done ? 'Look at the TV' : 'You made it!')]
      : at === undefined ? [h('p', {}, 'Tap the letter you want to change')]
      : options.length ? options.map((l) => h('button', { onclick: () => change(l) }, l.toUpperCase())) : [h('p', {}, 'No other word fits here')]));
    note.textContent = best.perfect ? `${best.best} is the shortest way!` : best.best ? `${steps} now. Your best is ${best.best}.` : `${steps} ${steps === 1 ? 'step' : 'steps'}`;
    undo.disabled = again.disabled = done || arrived || !steps;
    finish.disabled = done;
    finish.textContent = done ? 'Done' : best.best ? 'Good enough' : 'Give up';
  }
  return (state) => {
    clock?.set(state.view.timer);
    best = state.view.data as LettersPhone;
    done = best.done;
    body.classList.toggle('letters-perfect', best.perfect);
    draw();
  };
};

const over: Screen = (root, first) => {
  const d = first.view.data as LettersPhone;
  root.append(h('div.score', {}, h('p', {}, d.best ? `You needed ${d.best} steps` : `${d.from.toUpperCase()} is still ${d.from.toUpperCase()}`), h('div.display', {}, `+${d.gained}`),
    h('p', {}, d.perfect ? 'It cannot be shorter' : `The shortest way has ${d.shortest}`), d.round < LEVELS.length && h('p', {}, 'Look at the TV')));
};

export const lettersScreens: Record<string, Screen> = {
  'letters:intro': introScreen,
  'letters:word': word,
  'letters:replay': over,
  'letters:final': recordScreen('Every letter counts'),
};
