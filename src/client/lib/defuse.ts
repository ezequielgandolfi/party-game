import type { Colour, Direction, Kind } from '../../games/defuse/view.ts';
import { h } from './dom.ts';

const svg = (body: string, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
const line = (d: string, width = 9) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d: string) => `<path d="${d}" fill="currentColor"/>`;
const dot = (x: number, y: number, r: number, hole = false) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hole ? 'var(--paper)' : 'currentColor'}"/>`;

const PICTURES: Record<string, string> = {
  star: solid('M50 8l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 40l31-4z'),
  moon: solid('M64 8a43 43 0 1 0 28 62A37 37 0 0 1 64 8z'),
  heart: solid('M50 90C18 64 8 50 8 34 8 12 38 6 50 28 62 6 92 12 92 34c0 16-10 30-42 56z'),
  bell: solid('M50 8c5 0 8 3 8 8 14 4 22 15 22 30 0 18 4 24 12 30H8c8-6 12-12 12-30 0-15 8-26 22-30 0-5 3-8 8-8z') + dot(50, 85, 9),
  fish: solid('M6 50c16-28 46-32 66-8l22-18v52L72 58C52 82 22 78 6 50z') + dot(28, 45, 5, true),
  key: `<circle cx="27" cy="50" r="17" fill="none" stroke="currentColor" stroke-width="11"/>${line('M46 50h46M76 50v18M90 50v14', 11)}`,
  cup: solid('M12 24h58v38c0 14-9 22-22 22H34c-13 0-22-8-22-22z') + line('M72 36c22-6 22 28 0 26') + line('M10 92h62', 7),
  tree: solid('M50 6l26 32H64l22 30H14l22-30H24zM42 70h16v24H42z'),
  house: solid('M50 8l44 40H82v44H18V48H6z') + '<path d="M42 62h16v30H42z" fill="var(--paper)"/>',
  umbrella: solid('M50 10c26 0 44 18 44 42-10-9-20-9-29 0-9-9-21-9-30 0-9-9-19-9-29 0 0-24 18-42 44-42z') + line('M50 48v32c0 14-18 14-18 0', 7),
  mushroom: solid('M50 10c26 0 44 18 44 42H6c0-24 18-42 44-42zM36 56h28l5 36H31z') + dot(34, 34, 7, true) + dot(62, 28, 8, true),
  ghost: solid('M50 8c22 0 34 16 34 38v46L70 80 60 92 50 80 40 92 30 80 16 92V46C16 24 28 8 50 8z') + dot(38, 42, 6, true) + dot(62, 42, 6, true),
  anchor: `<circle cx="50" cy="17" r="9" fill="none" stroke="currentColor" stroke-width="7"/>${line('M50 28v60M32 40h36M12 58c4 20 18 30 38 30s34-10 38-30')}`,
  lightning: solid('M60 4L18 56h26L34 96l48-56H54z'),
  flower: dot(50, 24, 17) + dot(76, 44, 17) + dot(66, 74, 17) + dot(34, 74, 17) + dot(24, 44, 17) + dot(50, 51, 13, true),
  glasses: '<g fill="none" stroke="currentColor" stroke-width="8"><circle cx="26" cy="56" r="18"/><circle cx="74" cy="56" r="18"/><path d="M44 52c4-5 8-5 12 0M9 50L16 28M91 50l-7-22"/></g>',
};

const KINDS: Record<Kind, string> = {
  wires: line('M8 24h20c20 0 20 12 40 12h24M8 50h84M8 78h24c18 0 18-14 36-14h24', 8),
  pictures: PICTURES.star,
  code: [20, 50, 80].map((y) => [20, 50, 80].map((x) => dot(x, y, 11)).join('')).join(''),
  dial: `<circle cx="50" cy="54" r="34" fill="none" stroke="currentColor" stroke-width="9"/>${line('M50 54l16-20')}${line('M50 6v4')}`,
  colours: '<path d="M12 12h34v34H12z" fill="#f2553d"/><path d="M54 12h34v34H54z" fill="#5cb8ff"/><path d="M12 54h34v34H12z" fill="#ffc63a"/><path d="M54 54h34v34H54z" fill="#3fc7a0"/>',
  maze: line('M10 10h80v80H34M10 10v80M34 90V58h32M34 34h32v24', 8),
};

export const picture = (name: string, label = true) =>
  h('span.df-picture', { role: 'img', 'aria-label': name }, h('i', { html: svg(PICTURES[name]) }), label && h('small', {}, name));

export const kindIcon = (kind: Kind) => h('i.df-icon', { html: svg(KINDS[kind]) });

export const colourChip = (colour: Colour, tag = 'span', props: Record<string, unknown> = {}) =>
  h(`${tag}.df-colour`, { 'data-colour': colour, ...props }, colour);

export const ARROWS: Record<Direction, string> = { up: '↑', left: '←', down: '↓', right: '→' };

/** The grid of a maze, with letters for columns and numbers for rows. Only the manual knows the walls. */
export function mazeGrid(size: number, { at, goal, walls }: { at?: number; goal?: number; walls?: { right: number[]; below: number[] } }) {
  const corner = (cell: number) => [14 + (cell % size) * 20, 14 + Math.floor(cell / size) * 20];
  const cells = Array.from({ length: size * size }, (_, cell) => {
    const [x, y] = corner(cell);
    return `<rect x="${x + 0.5}" y="${y + 0.5}" width="19" height="19" fill="var(--paper)" stroke="#c9bfa5" stroke-width=".8"/>`;
  });
  const names = Array.from({ length: size }, (_, i) =>
    `<text x="${24 + i * 20}" y="10">${'ABCDE'[i]}</text><text x="6" y="${28 + i * 20}">${i + 1}</text>`);
  const wall = (cell: number, below: boolean) => {
    const [x, y] = corner(cell);
    return below ? `M${x} ${y + 20}h20` : `M${x + 20} ${y}v20`;
  };
  const span = size * 20;
  const lines = walls && `<path d="M14 14h${span}v${span}h-${span}z${walls.right.map((c) => wall(c, false)).join('')}${walls.below.map((c) => wall(c, true)).join('')}" ` +
    'fill="none" stroke="var(--tomato)" stroke-width="3.4" stroke-linecap="round"/>';
  const mark = (cell: number | undefined, body: string) => {
    if (cell === undefined) return '';
    const [x, y] = corner(cell);
    return `<g transform="translate(${x} ${y})">${body}</g>`;
  };
  const star = '<path d="M10 2l2.4 5.2 5.6.7-4.2 3.8 1.1 5.6-4.9-2.7-4.9 2.7 1.1-5.6L2 7.9l5.6-.7z" fill="var(--sun)" stroke="var(--ink)" stroke-width="1.2"/>';
  const you = '<circle cx="10" cy="10" r="6.5" fill="var(--tomato)" stroke="var(--ink)" stroke-width="1.2"/>';
  return h('div.df-maze', { html: svg(cells.join('') + names.join('') + (lines || '') + mark(goal, star) + mark(at, you), `0 0 ${span + 17} ${span + 17}`) });
}
