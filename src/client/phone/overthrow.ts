import { isPlay, powersOf, sumOf } from '../../games/overthrow/fight.ts';
import type { OverthrowPhone } from '../../games/overthrow/view.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { royalArt, royalName, SUIT_NAMES } from '../lib/overthrow.ts';
import { cardName } from '../lib/peaks.ts';
import { cardArt } from '../lib/solitaire.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './overthrow.css';

/** What the chosen cards would do, or why they can't be played together. */
function forecast({ royals: [royal], health, step, threat }: OverthrowPhone, cards: number[]) {
  if (step === 'pay') return cards.length ? `Worth ${sumOf(cards)} of ${threat}` : `Throw away cards worth ${threat} or more`;
  if (!cards.length) return 'One card, or several with the same number';
  if (!isPlay(cards)) return 'Only cards with the same number, or an ace with one other card';
  const { damage, suits, sum } = powersOf(cards, royal);
  const left = health - damage;
  const extras = [suits.includes(0) && `attack −${sum}`, suits.includes(1) && `${sum} cards back`, suits.includes(3) && `${sum} new cards`].filter(Boolean);
  const end = !left ? 'Exactly! Joins you' : left < 0 ? 'Falls!' : `${damage} damage${suits.includes(2) ? ' (double)' : ''}`;
  return [end, ...extras].join(', ');
}

const fight: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector<HTMLElement>('.time-bar')!;
  let now = first.view.data as OverthrowPhone;
  let chosen: number[] = [];
  let key = '';
  const face = h('div.overthrow-face');
  const name = h('b');
  const facts = h('span');
  const top = h('div.overthrow-top', {}, face, h('div', {}, name, facts));
  const hand = h('div.overthrow-hand');
  const text = h('p.overthrow-text');
  const button = h('button.overthrow-go', { onclick: () => ctx.act(now.step, chosen) }) as HTMLButtonElement;
  root.append(top, hand, text, button);
  const fit = fitScreen(root, '.overthrow-hand, .overthrow-top');

  function draw() {
    const mine = now.active === first.me.id && (now.step === 'strike' || now.step === 'pay');
    chosen = mine ? chosen.filter((c) => now.hand.includes(c)) : [];
    [...hand.children].forEach((el, i) => el.setAttribute('aria-pressed', String(chosen.includes(now.hand[i]))));
    text.textContent = mine ? forecast(now, chosen) : now.step === 'over' ? (now.won ? 'You did it. All of you.' : 'It was a nice revolution') : 'Look at the TV and give advice';
    button.style.visibility = mine ? '' : 'hidden';
    button.textContent = now.step === 'pay' ? 'Throw them away' : 'Attack';
    button.disabled = now.step === 'pay' ? sumOf(chosen) < now.threat : !isPlay(chosen);
    fit();
  }
  function choose(card: number) {
    if (now.active !== first.me.id) return;
    chosen = chosen.includes(card) ? chosen.filter((c) => c !== card) : [...chosen, card];
    draw();
  }
  let wasMine = false;
  return (state) => {
    now = state.view.data as OverthrowPhone;
    bar.style.visibility = state.view.timer ? '' : 'hidden';
    clock.set(state.view.timer);
    const [royal] = now.royals;
    if (royal !== undefined) {
      face.innerHTML = royalArt(royal);
      name.textContent = royalName(royal);
      facts.textContent = `${Math.max(0, now.health)} health, hits with ${now.threat}. ${SUIT_NAMES[Math.floor(royal / 13)]} have no power.`;
    } else top.hidden = true;
    const next = `${now.step} ${now.active} ${now.hand.join()}`;
    if (next !== key) {
      if (!key.endsWith(` ${now.hand.join()}`)) {
        replace(hand, ...now.hand.map((c) => h('button.overthrow-card', { html: cardArt(c), 'aria-label': cardName(c), onclick: () => choose(c) })));
        hand.dataset.count = now.hand.length === 4 || now.hand.length > 6 ? 'many' : 'few';
      }
      chosen = [];
      key = next;
    }
    const mine = now.active === first.me.id;
    root.classList.toggle('overthrow-wait', !mine);
    if (mine && !wasMine) replay(hand, 'overthrow-wake');
    wasMine = mine;
    draw();
  };
};

export const overthrowScreens: Record<string, Screen> = {
  'overthrow:intro': introScreen,
  'overthrow:fight': fight,
  'overthrow:final': recordScreen('The people forgot your name'),
};
