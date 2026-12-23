import { card, type CardFace } from '../lib/cards.ts';
import { h, replace } from '../lib/dom.ts';
import './hand.css';

export interface HandCard extends CardFace {
  id: string;
  /** Can't be played now. */
  off?: boolean;
}

interface HandOptions {
  /** Text of the button that plays the chosen card. */
  confirm: string | ((chosen: HandCard) => string);
  play(id: string): void;
  /** Called when the choice changes, to show more about it. */
  onChoose?(chosen: HandCard | undefined): void;
}

/**
 * The player's cards. The first tap chooses one and the button plays it, so a slip of the thumb costs nothing. In a
 * `full` scene, add '.hand-cards' to what `fitScreen` checks, and call its function after `set`.
 */
export function handOfCards({ confirm, play, onChoose }: HandOptions) {
  let cards: HandCard[] = [];
  let chosen: string | undefined;
  let canPlay = false;
  const list = h('div.hand-cards');
  const button = h('button.hand-play', { onclick: () => chosen && canPlay && play(chosen) }) as HTMLButtonElement;
  const el = h('div.hand', {}, list, button);

  function mark() {
    const now = cards.find((c) => c.id === chosen && !c.off);
    if (!now) chosen = undefined;
    [...list.children].forEach((b, i) => {
      b.classList.toggle('chosen', cards[i].id === chosen);
      b.setAttribute('aria-pressed', String(cards[i].id === chosen));
    });
    button.hidden = !canPlay;
    button.disabled = !now;
    button.textContent = !now ? 'Choose a card' : typeof confirm === 'string' ? confirm : confirm(now);
    onChoose?.(now);
  }

  return {
    el,
    /** Without `playable`, the cards are only to look at. */
    set(next: HandCard[], playable: boolean) {
      cards = next;
      canPlay = playable;
      list.dataset.count = String(next.length);
      list.style.setProperty('--cols', String(next.length <= 4 ? Math.max(2, next.length) : Math.ceil(next.length / 2)));
      replace(list, ...next.map((c) =>
        h('button.hand-card', { disabled: !playable || c.off, onclick: () => { chosen = c.id; mark(); } }, card(c))));
      mark();
    },
  };
}
