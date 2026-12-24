import { ANGRY, GOOSE, HIDDEN, SIGN } from '../../games/geese/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const COLORS = ['', '#2f6fc9', '#2c7f3a', '#d43a26', '#6b3fa8', '#a5572a', '#147a78', INK, INK];
const BIRD = `<g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"><path d="M13 13q0-8 6-8t6 7v7q8 0 12-4 2 19-14 19-12 0-12-10 0-6 4-8z" fill="#fff"/><path d="M13 11L3 14l10 4z" fill="#f08a24"/></g>`;
const GRASS = '<path d="M1 1h38v38H1z" fill="#4f9a4a"/><path d="M1 33h38v6H1z" fill="#3f8240"/><path d="M9 27l3-8 3 8M23 19l3-8 3 8" fill="none" stroke="#86c96f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
const EARTH = '<path d="M1 1h38v38H1z" fill="#ecd9a8"/>';

/** A place in the field, for a 40x40 box. */
export function cellArt(cell: number) {
  if (cell === HIDDEN) return GRASS;
  if (cell === SIGN) return `${GRASS}<path d="M20 36V20" stroke="#5a3822" stroke-width="4"/><path d="M5 5h30v17H5z" fill="#ffc63a" stroke="${INK}" stroke-width="2"/><path d="M20 8v7M20 18.5v.1" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  if (cell === GOOSE) return `${GRASS}${BIRD}<circle cx="19" cy="11" r="1.6" fill="${INK}"/>`;
  if (cell === ANGRY) return `<path d="M1 1h38v38H1z" fill="#d43a26"/>${BIRD}<circle cx="19" cy="12" r="1.8" fill="${INK}"/><path d="M15 7l7 3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  return `${EARTH}${cell ? `<text x="20" y="30" text-anchor="middle" font-family="Chango" font-size="26" fill="${COLORS[cell]}">${cell}</text>` : ''}`;
}

/** The whole field, which fills its box. With `onTap`, each place is a button. */
export function fieldGrid(width: number, height: number, onTap?: (cell: number) => void) {
  const shown: number[] = [];
  const cells = Array.from({ length: width * height }, (_, c) => h(onTap ? 'button' : 'i', {
    style: `position:absolute;padding:0;background:none;left:${(100 * (c % width)) / width}%;top:${(100 * Math.floor(c / width)) / height}%;width:${100 / width}%;height:${100 / height}%`,
    onclick: onTap && (() => onTap(c)), 'aria-label': onTap && `Place ${c + 1}`,
  }));
  return {
    cells,
    set(now: number[]) {
      now.forEach((cell, c) => {
        if (shown[c] === cell) return;
        const isNew = shown[c] !== undefined;
        shown[c] = cell;
        cells[c].innerHTML = `<svg viewBox="0 0 40 40" style="display:block;width:100%;height:100%" aria-hidden="true">${cellArt(cell)}</svg>`;
        cells[c].classList.toggle('geese-new', isNew);
      });
    },
  };
}

export const HEART = `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M50 88L12 48C-6 26 14-2 36 6q10 4 14 16Q54 10 64 6c22-8 42 20 24 42z" fill="#f2553d" stroke="${INK}" stroke-width="6"/></svg>`;
