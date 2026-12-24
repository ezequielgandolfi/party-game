import { SIZE, type Puzzle } from '../../games/brakes/ice.ts';
import { h } from './dom.ts';
import './brakes.css';

const INK = '#1d1a2f';
const ROBOT = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><circle cx="32" cy="90" r="7" fill="#ffc63a"/><circle cx="68" cy="90" r="7" fill="#ffc63a"/><path d="M50 20V8" stroke-linecap="round"/><circle cx="50" cy="8" r="5" fill="#f2553d"/>
  <rect x="26" y="66" width="48" height="20" rx="5" fill="#6c8097"/><rect x="12" y="20" width="76" height="52" rx="13" fill="#a3b6c9"/></g><circle cx="35" cy="42" r="12" fill="#fff"/><circle cx="65" cy="42" r="12" fill="#fff"/><circle cx="35" cy="45" r="5" fill="${INK}"/><circle cx="65" cy="45" r="5" fill="${INK}"/>
  <path d="M22 29h26v10H22zM52 29h26v10H52z" fill="#8297ab"/><rect x="33" y="58" width="34" height="8" rx="3" fill="${INK}"/></svg>`;
const GOOSE = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M42 86v8h-10M60 86v8H50" fill="none" stroke="#f08a24" stroke-width="6"/><path d="M34 22q0-14 14-14t14 14v24q24 0 30-10 4 50-40 50-28 0-28-24 0-12 10-16z" fill="#fff6e0"/><path d="M36 20L10 28l26 8z" fill="#f08a24"/></g><circle cx="47" cy="22" r="4" fill="${INK}"/><path d="M40 14l12 3" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M50 62q14 8 26-4" fill="none" stroke="#c9b98f" stroke-width="5"/></svg>`;
export const PIECES = [{ name: 'Norbert', art: ROBOT }, { name: 'The goose', art: GOOSE }];

const T = 100;
const at = (cell: number) => [(cell % SIZE) * T, Math.floor(cell / SIZE) * T];

/** The floor with its walls, without the pieces. */
export function floorArt({ walls, jam, exit }: Puzzle) {
  const side = SIZE * T;
  const tiles = walls.map((_, i) => ((i % SIZE) + Math.floor(i / SIZE)) % 2).map((dark, i) => {
    const [x, y] = at(i);
    return dark ? `<path d="M${x} ${y}h${T}v${T}h-${T}z"/>` : '';
  }).join('');
  const lines = walls.map((bits, i) => {
    const [x, y] = at(i);
    return `${bits & 2 ? `M${x + T} ${y}v${T}` : ''}${bits & 4 ? `M${x} ${y + T}h${T}` : ''}`;
  }).join('');
  const [ex, ey] = at(exit);
  return `<svg viewBox="-12 -12 ${side + 24} ${side + 24}" aria-hidden="true"><path d="M0 0h${side}v${side}H0z" fill="#d8ecf2"/><g fill="#c3dfe8">${tiles}</g>
    <g transform="translate(${ex} ${ey})"><path d="M6 6h88v88H6z" fill="#3fc7a0" stroke="${INK}" stroke-width="6"/><path d="M26 94V22h48v72z" fill="#1d7f63" stroke="${INK}" stroke-width="5"/><circle cx="64" cy="60" r="5" fill="#ffc63a"/></g>
    ${jam.map((cell) => {
      const [x, y] = at(cell);
      return `<path transform="translate(${x} ${y})" d="M50 10q22-4 26 14 20 6 12 28 8 24-14 28-10 18-28 8-26 6-28-16-18-14-2-30 2-26 34-32z" fill="#c43a64" stroke="#7d1838" stroke-width="5"/><ellipse cx="${x + 40}" cy="${y + 34}" rx="10" ry="6" fill="#f4a3ba"/>`;
    }).join('')}
    <path d="${lines}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="${lines}" fill="none" stroke="#f2553d" stroke-width="7" stroke-linecap="round"/>
    <path d="M0 0h${side}v${side}H0z" fill="none" stroke="${INK}" stroke-width="20"/></svg>`;
}

/** The pieces on a floor. Put `els` inside something that is as big as the drawing. */
export function pieces(puzzle: Puzzle) {
  const els = puzzle.start.map((_, i) => h('div.brakes-piece', { html: PIECES[i].art, 'data-piece': i }));
  let now = puzzle.start;
  // The drawing has a margin around the cells.
  const full = SIZE * T + 24;
  const place = (el: HTMLElement, cell: number) => {
    const [x, y] = at(cell);
    el.style.transform = `translate(${x}%, ${y}%)`;
  };
  for (const [i, el] of els.entries()) {
    const size = (100 * T) / full;
    el.style.cssText = `left:${1200 / full}%;top:${1200 / full}%;width:${size}%;height:${size}%`;
    place(el, now[i]);
  }
  return {
    els,
    /** Slides them there, and returns the ms that it takes. */
    set(next: number[], quick = false) {
      let longest = 0;
      next.forEach((cell, i) => {
        const [x, y] = at(cell);
        const [fromX, fromY] = at(now[i]);
        const ms = quick ? 0 : Math.round(90 + (Math.abs(x - fromX) + Math.abs(y - fromY)) * 0.42);
        els[i].style.transition = cell === now[i] || quick ? 'none' : `transform ${ms}ms cubic-bezier(.5, 0, .9, .8)`;
        place(els[i], cell);
        if (cell !== now[i]) longest = Math.max(longest, ms);
      });
      now = next;
      return longest;
    },
  };
}
