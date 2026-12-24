import type { Help } from '../../games/disappoint/view.ts';

const INK = '#1d1a2f';
const svg = (inner: string) => `<svg viewBox="0 0 60 60" aria-hidden="true">${inner}</svg>`;
const person = (x: number, y: number, color: string) => `<path d="M${x - 11} ${y + 24}q0-15 11-15t11 15z" fill="${color}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="8" fill="${color}" stroke="${INK}" stroke-width="3"/>`;

export const HELP_ART: Record<Help, string> = {
  half: svg(`<circle cx="30" cy="30" r="24" fill="#ffc63a" stroke="${INK}" stroke-width="4"/><path d="M30 6a24 24 0 0 1 0 48z" fill="${INK}"/><path d="M16 22v16M12 27l4-5" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M38 26q2-5 6-3t-1 8l-6 7h10" stroke="#fff6e0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`),
  friend: svg(`<path d="M10 18Q30 2 50 18l-3 10-11-3-1-7q-5-2-10 0l-1 7-11 3z" fill="#f2553d" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M16 50q0-20 14-20t14 20z" fill="#f2553d" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="30" cy="42" r="6" fill="#fff6e0" stroke="${INK}" stroke-width="3"/>`),
  audience: svg(person(15, 20, '#5cb8ff') + person(45, 20, '#3fc7a0') + person(30, 27, '#ffc63a')),
};
