import { h } from './dom.ts';

/** A clue with its blanks, where the first one is the next to fill in. */
export function draftParts(draft: string) {
  let next = true;
  return draft.split(/(\{\w+\})/).filter(Boolean).map((part) => {
    if (!part.startsWith('{')) return part;
    const el = h('span', { class: `clues-blank ${next ? 'next' : ''}` });
    next = false;
    return el;
  });
}

/** A tile's text, with a gap for each blank. */
export const tileText = (tile: string) => tile.replace(/\{\w+\}/g, '…');
