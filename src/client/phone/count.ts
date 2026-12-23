import './count.css';
import type { CountPhone } from '../../games/count/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, message, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as CountPhone;

/** The next card takes the place of the last one, so a nervous double tap must not play it too. */
const LOCK_MS = 600;

const cardList = (cards: number[]) => h('div.count-cards', {}, ...cards.map((c) => h('b.display', {}, String(c))));

const ready: Screen = (root, first, ctx) => {
  const { cards, level, levels } = data(first);
  const button = h('button.big', { onclick: () => ctx.act('ready') }, 'I am ready');
  const wait = h('p.count-wait');
  root.append(h('h2', {}, `Level ${level} of ${levels}`),
    ...(cards.length ? [h('p', {}, cards.length > 1 ? 'Your secret cards:' : 'Your secret card:'), cardList(cards)] : [h('p.lead', {}, 'You have no cards in this level.')]),
    button, wait);
  return (state) => {
    if (!data(state).ready) return;
    button.hidden = true;
    wait.textContent = 'Hush now. Waiting for the others.';
  };
};

const NOTES: Record<CountPhone['stage'], string> = {
  play: '',
  oops: 'Oops! Wait a moment.',
  focus: 'Focus. The lowest cards are gone.',
  paused: 'Paused. A phone lost its connection.',
};

const play: Screen = (root, _first, ctx) => {
  const top = h('p.count-top');
  const later = h('div.count-later');
  let card = 0;
  let unlocked = 0;
  const button = h('button.count-play', { onclick: () => Date.now() >= unlocked && ctx.act('play', card) }) as HTMLButtonElement;
  const focus = h('button.quiet.count-focus', { onclick: () => ctx.act('focus') }) as HTMLButtonElement;
  root.append(top, button, later, focus);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.count-play, .count-later, .count-focus');
  return (state) => {
    const d = data(state);
    const playing = d.stage === 'play';
    top.textContent = NOTES[d.stage] || (d.top ? `On the table: ${d.top}` : 'The lowest card goes first.');
    if ((d.cards[0] ?? 0) !== card) {
      card = d.cards[0] ?? 0;
      unlocked = Date.now() + LOCK_MS;
    }
    button.disabled = !card || !playing;
    replace(button, ...(card ? [h('span', {}, 'Play'), h('b.display', {}, String(card))] : [h('span', {}, 'No cards left. Stay quiet.')]));
    replace(later, ...(d.cards.length > 1 ? [h('span', {}, 'Then'), ...d.cards.slice(1).map((c) => h('b', {}, String(c)))] : []));
    focus.disabled = !playing || !d.focus;
    focus.classList.toggle('picked', d.raised);
    focus.classList.toggle('count-asked', !d.raised && d.othersRaised > 0);
    focus.textContent = !d.focus ? 'No focus left' : d.raised ? 'Waiting for everybody. Cancel?'
      : d.othersRaised ? 'Somebody wants to focus. Join?' : `Ask to focus (${d.focus} left)`;
    fit();
  };
};

const final: Screen = (root, first, ctx) => {
  const { won, level } = data(first);
  root.append(h('p.lead', {}, won ? 'You did it. In silence!' : `The numbers won on level ${level}.`));
  if (!won) root.append(h('button.big', { onclick: () => ctx.act('retry') }, `Retry level ${level}`));
  if (first.me.vip) {
    const lobby = toLobby(ctx);
    if (!won) lobby.className = 'quiet';
    root.append(lobby);
  }
};

export const countScreens: Record<string, Screen> = {
  'count:intro': introScreen,
  'count:ready': ready,
  'count:play': play,
  'count:clear': message('Level done! You may breathe.'),
  'count:final': final,
};
