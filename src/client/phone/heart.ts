import type { GameInfo } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { HEART } from '../lib/heart.ts';
import type { PhoneContext } from './main.ts';

export const press = (el: HTMLElement, on: boolean) => {
  el.classList.toggle('on', on);
  el.setAttribute('aria-pressed', String(on));
};

/** Adds a game to the favorites, or removes it. */
export const heart = (ctx: PhoneContext, game: GameInfo, on: boolean) => {
  const el = h('button.heart', { 'aria-label': `Favorite: ${game.name}`, html: HEART, onclick: () => ctx.act('room:favorite', game.id) });
  press(el, on);
  return el;
};
