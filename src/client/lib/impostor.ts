import type { AnswerView } from '../../games/impostor/view.ts';
import type { PublicPlayer } from '../../shared/protocol.ts';
import { avatar } from './avatar.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const hair = (color: string, shapes: string) =>
  `<svg viewBox="0 0 120 54" aria-hidden="true"><g fill="${color}" stroke="${INK}" stroke-width="4" stroke-linejoin="round">${shapes}</g></svg>`;

/** Everybody on the wall wears one. Only that of an impostor comes off. */
export const MOUSTACHES = [
  hair('#7a4a21', '<path d="M60 20C46 6 26 12 20 24c-4 8-12 8-16 2-2 14 12 22 26 18 14-2 24-8 30-16 6 8 16 14 30 16 14 4 28-4 26-18-4 6-12 6-16-2-6-12-26-18-40-4z"/>'),
  hair('#3a3550', '<path d="M60 8C40 2 16 14 10 46c16-4 34-2 50-12 16 10 34 8 50 12C104 14 80 2 60 8z"/><path d="M34 22l-6 16M48 18l-2 14M86 22l6 16M72 18l2 14" fill="none" stroke-width="3"/>'),
  hair('#d9772b', '<path d="M60 10C40 2 16 10 8 26l12-2-6 12 12-4-2 13 14-9 4 11 8-12 10 9 10-9 8 12 4-11 14 9-2-13 12 4-6-12 12 2C104 10 80 2 60 10z"/>'),
  hair('#e4ddd0', '<path d="M60 14C50 4 34 6 28 16 22 27 8 24 6 10-2 30 12 46 30 40c14-2 24-6 30-12 6 6 16 10 30 12 18 6 32-10 24-30-2 14-16 17-22 6-6-10-22-12-32-2z"/>'),
  hair(INK, '<path d="M58 16C44 8 24 14 4 38c20-8 38-8 54-6zM62 16c14-8 34-2 54 22-20-8-38-8-54-6z"/>'),
];

export const moustacheOf = (players: PublicPlayer[], id: string) => MOUSTACHES[players.findIndex((p) => p.id === id) % MOUSTACHES.length];

/** The cover of the secret card, the same for everybody. */
export const SEAL = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#fff6e0" stroke="${INK}" stroke-width="5"/>
  <circle cx="28" cy="31" r="8" fill="${INK}"/><circle cx="52" cy="31" r="8" fill="${INK}"/><circle cx="30" cy="29" r="3" fill="#fff"/><circle cx="54" cy="29" r="3" fill="#fff"/>
  <path d="M40 48c-9-9-22-4-26 5 9 6 20 5 26-1 6 6 17 7 26 1-4-9-17-14-26-5z" fill="#7a4a21"/></svg>`;

export const LAMP = `<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M100 0v34" stroke="${INK}" stroke-width="10"/><path d="M80 30h40l46 58H34z" fill="#2c8c74" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
  <path d="M92 40L64 76" stroke="#7fd8bf" stroke-width="7" stroke-linecap="round"/><path d="M66 90a34 16 0 0 0 68 0z" fill="#fff3b8" stroke="${INK}" stroke-width="6"/></svg>`;

/** The glove of the law. Its thumb and finger meet at the left edge, in the middle. */
export const GLOVE = `<svg viewBox="0 0 460 140" aria-hidden="true"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
  <path d="M230 34h230v74H230z" fill="#24346b"/><path d="M206 24h42v94h-42z" fill="#ffc63a"/>
  <path d="M212 32c-40-26-84-22-112-12-32 8-62 20-94 44 2 12 14 14 26 8 26-14 44-18 62-16-24 10-52 14-82 14-14 6-8 20 4 22 30 4 54-2 74-8-6 20 8 34 32 34 34 2 62-2 90-10z" fill="#fff"/>
  </g><path d="M130 84c18-2 32-8 44-18" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></svg>`;

export const DROP = `<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 2c6 10 9 15 9 20a9 9 0 0 1-18 0c0-5 3-10 9-20z" fill="#8fd4ff" stroke="${INK}" stroke-width="3"/></svg>`;

/** An answer as it is shown to everybody: a text, or a face and a name. */
export function answerParts({ text, who }: AnswerView, players: PublicPlayer[]) {
  const person = players.find((p) => p.id === who);
  return person ? [avatar(person), h('span', {}, person.name)] : [text ?? ''];
}
