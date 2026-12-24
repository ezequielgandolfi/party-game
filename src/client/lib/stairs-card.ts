import { cardOf, describe, nameOfCard, styleOf } from '../../games/stairs/cards.ts';
import { h } from './dom.ts';
import { cardArt } from './stairs.ts';
import './stairs-card.css';

/** Its size follows `font-size`. The text can be the one with the numbers of the fight. */
export const stairsCard = (id: string, text = describe(id)) =>
  h('div.stairs-card', { 'data-style': styleOf(id) }, h('b.stairs-cost.display', {}, String(cardOf(id)?.cost ?? '✕')), h('div.stairs-art', { html: cardArt(id) }),
    h('div.stairs-title', {}, nameOfCard(id)), h('div.stairs-says', {}, text));
