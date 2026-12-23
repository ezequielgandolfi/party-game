import type { AgentsPhoneBoard, CardView, FinalView, TeamsView } from '../../games/agents/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const PASS = -1;
const board = (s: PhoneState) => s.view.data as AgentsPhoneBoard;

const teams: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const list = h('div.team-list');
  const swap = h('button.quiet', { onclick: () => ctx.act('swap') }, 'Switch teams');
  const chief = h('button.quiet', { onclick: () => ctx.act('chief') });
  const ready = h('button.big', { onclick: () => ctx.act('ready') }) as HTMLButtonElement;
  root.append(list, h('div.clue-buttons', {}, chief, swap), ready);
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const d = state.view.data as TeamsView;
    const key = JSON.stringify([d.teams, d.ready]);
    if (key === shown) return;
    shown = key;
    const { me } = state;
    const mine = d.teams.find((t) => t.members.includes(me.id))!;
    replace(list, ...d.teams.map((t, i) => h('div.team-card', { 'data-side': i }, h('b', {}, t.name),
      ...t.members.map((id) => h('span', {}, `${state.players.find((p) => p.id === id)?.name ?? '?'}${id === t.chief ? ' (chief)' : ''}`)))));
    chief.textContent = mine.chief === me.id ? 'I do not want to be chief' : 'I want to be the chief';
    ready.textContent = d.ready.includes(me.id) ? 'Waiting for the others' : 'Ready';
    ready.disabled = d.ready.includes(me.id);
  };
};

function wordGrid(cards: CardView[], onTap?: (i: number) => void) {
  const cells = cards.map((c, i) => h('button.word', { onclick: () => onTap?.(i), disabled: !onTap }, c.word) as HTMLButtonElement);
  return {
    el: h('div.words', { 'data-count': cards.length }, ...cells),
    update(now: CardView[], me?: string) {
      now.forEach((c, i) => {
        const cell = cells[i];
        if (c.side === undefined) cell.removeAttribute('data-side');
        else cell.dataset.side = String(c.side);
        cell.classList.toggle('used', c.revealed);
        cell.classList.toggle('picked', Boolean(me && c.votes.includes(me)));
        if (onTap) cell.disabled = c.revealed;
      });
    },
  };
}

/** The chief keeps the secret map all the time, and a form covers it to write the clue. */
const chief: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const line = h('div.words-title');
  const grid = wordGrid(board(first).cards);
  const open = h('button.big', { onclick: () => toggle(true) }, 'Give a clue') as HTMLButtonElement;
  const map = h('div.map', {}, line, grid.el, open);

  let count = 1;
  const input = h('input', { maxlength: 20, placeholder: 'One word', autocomplete: 'off', 'aria-label': 'Clue, one word' }) as HTMLInputElement;
  const amount = h('b');
  const change = (by: number) => {
    count = Math.max(1, Math.min(9, count + by));
    amount.textContent = `for ${count}`;
  };
  change(0);
  const mine = h('p.own-words');
  const form = h('form.clue-form', { onsubmit: (e: Event) => {
    e.preventDefault();
    if (input.value.trim()) ctx.act('clue', { text: input.value, count });
  } }, input,
  h('div.stepper', {}, h('button.quiet', { type: 'button', 'aria-label': 'Fewer', onclick: () => change(-1) }, '-'), amount,
    h('button.quiet', { type: 'button', 'aria-label': 'More', onclick: () => change(1) }, '+')),
  h('div.clue-buttons', {}, h('button.quiet', { type: 'button', onclick: () => toggle(false) }, 'See the map'), h('button.big', { type: 'submit' }, 'Send')),
  mine);
  root.append(map, form);
  const refit = fitScreen(root, '.words, .word');

  function toggle(writing: boolean) {
    root.classList.toggle('writing', writing);
    document.body.classList.toggle('full', !writing);
    if (writing) input.focus();
    else {
      input.blur();
      refit();
    }
  }
  toggle(false);
  let turn = false;
  return (state) => {
    const d = board(state);
    clock.set(state.view.timer);
    grid.update(d.cards);
    const now = d.myTurn && d.phase === 'clue' && Boolean(state.view.timer);
    if (turn !== now) {
      if (turn) {
        input.value = '';
        count = 1;
        change(0);
        toggle(false);
      }
      turn = now;
    }
    open.disabled = !now;
    open.textContent = now ? 'Give a clue' : d.myTurn ? 'They are guessing. Say nothing!' : 'The other team plays';
    line.textContent = d.clue && !now ? `Clue: ${d.clue.text} ${d.clue.count}` : `Find a clue for ${d.mode === 'coop' ? 'the green' : 'your'} words, avoid the trap`;
    mine.textContent = `Yours: ${d.cards.filter((c) => c.side === d.team && !c.revealed).map((c) => c.word).join(', ')}. Trap: ${d.cards.find((c) => c.side === 'trap')?.word}.`;
  };
};

const guess: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const line = h('div.words-title');
  const grid = wordGrid(board(first).cards, (i) => ctx.act('point', i));
  const pass = h('button.quiet', { onclick: () => ctx.act('point', PASS) }, 'Stop here') as HTMLButtonElement;
  root.append(h('div.map', {}, line, grid.el, pass));
  document.body.classList.add('full');
  fitScreen(root, '.words, .word');
  return (state) => {
    const d = board(state);
    clock.set(state.view.timer);
    grid.update(d.cards, state.me.id);
    line.textContent = `${d.clue?.text} ${d.clue?.count}`;
    pass.disabled = !d.clue || d.guessesLeft > d.clue.count;
    pass.classList.toggle('picked', d.passing.includes(state.me.id));
  };
};

const wait: Screen = (root, first) => {
  const d = board(first);
  root.append(h('p.lead', {}, d.phase === 'guess' ? 'The other team is guessing. Look worried when they are wrong.'
    : d.myTurn ? 'Your chief is thinking of a clue. Look at the TV.' : 'The other team is looking for a clue.'));
};

const over: Screen = (root, first) => {
  const d = board(first);
  root.append(h('p.lead', {}, d.winner === d.team ? 'You did it! Look at the TV.' : 'Oh dear. Look at the TV.'));
};

const final: Screen = (root, first, ctx) => {
  const d = first.view.data as FinalView;
  root.append(h('p.lead', {}, d.mode === 'coop' ? `You completed ${d.won} of ${d.boards} missions.` : `${d.teams[d.winner as 0 | 1].name} wins!`),
    h('button.big', { onclick: () => ctx.act('again') }, 'Play again'));
  if (!first.me.vip) return;
  const leave = toLobby(ctx);
  leave.className = 'quiet';
  root.append(leave);
};

export const agentsScreens: Record<string, Screen> = {
  'agents:intro': introScreen,
  'agents:teams': teams,
  'agents:chief': chief,
  'agents:guess': guess,
  'agents:wait': wait,
  'agents:over': over,
  'agents:final': final,
};
