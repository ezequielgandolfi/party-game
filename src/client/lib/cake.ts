import type { Icon } from '../../games/crime/cards.ts';
import { KINDS } from '../../games/cake/view.ts';
import { icon, portrait } from './crime.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';

const FACES: [seed: number, female: boolean][] = [
  [11, true], [23, false], [8, false], [40, false], [1, true], [38, false], [31, true], [30, false], [19, false], [29, false], [5, true], [16, false],
];
export const faceOf = (suspect: number) => portrait({ seed: FACES[suspect][0], female: FACES[suspect][1] });

const svg = (art: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
const p = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const c = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

const PLACES: Record<string, string> = {
  attic: p('M50 8L4 56h92z', '#c8402f') + p('M18 52v40h64V52L50 20z', '#e8c38f') + c(50, 54, 13, '#8fd0ee') + p('M50 41v26M37 54h26M34 92V78h32v14'),
  library: p('M10 8h80v84H10z', '#8a5a34') + p('M18 16h64v28H18zM18 54h64v30H18z', '#5a3820') + p('M22 44V22h10v22zM44 44V20h8v24z', '#e8b23a') + p('M32 44V18h12v26zM22 84V60h12v24z', '#5b8fd0') + p('M54 44l12-24 9 5-10 19zM36 84V64h10v20zM60 84V58h12v26z', '#c8402f'),
  kitchen: p('M14 44h72v34q0 14-14 14H28q-14 0-14-14z', '#8fa3b5') + p('M10 34h80v10H10z', '#b4c2cf') + c(50, 26, 8, '#c8402f') + p('M14 54H4v12h10M86 54h10v12H86') + p('M34 16q-8-6 0-12M66 16q8-6 0-12'),
  garden: p('M50 94V46', PAPER) + p('M50 78Q20 80 16 54q30 0 34 24zM50 84q30 0 32-26-28 2-32 26z', '#5fa84f') + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="12" rx="10" ry="13" fill="#f09ab4" transform="rotate(${a} 50 30)"/>`).join('') + c(50, 30, 10, '#ffc63a'),
  cellar: p('M22 10h56q16 40 0 80H22Q6 50 22 10z', '#a86a3a') + p('M17 26h66M12 44h76M12 58h76M17 76h66') + c(50, 51, 9, '#e8b23a'),
  bath: p('M22 50V20q0-12 12-12t12 12') + p('M36 20h20l4 10H32z', '#b4c2cf') + p('M4 50h92v10q0 24-24 24H28Q4 84 4 60z', PAPER) + p('M24 84l-6 10M76 84l6 10') + c(64, 46, 9, '#cfe9ef') + c(78, 42, 7, '#cfe9ef') + c(52, 42, 6, '#cfe9ef'),
  garage: p('M4 68q0-18 16-20l12-22h36l14 22q16 2 16 20v10H4z', '#5b8fd0') + p('M30 48l8-14h10v14zM56 48V34h8l8 14z', '#cfe9ef') + c(26, 78, 12, INK) + c(74, 78, 12, INK) + c(26, 78, 4, PAPER) + c(74, 78, 4, PAPER),
  ballroom: p('M50 2v14') + c(50, 52, 36, '#b9a3e8') + p('M15 44h70M15 62h70M36 19q-14 32 0 66M64 19q14 32 0 66M50 16v72') + p('M36 34h14v10H34zM50 62h16l-3 14H50z', PAPER),
};
const STAINS: Record<string, string> = { mustard: '#ffc63a', jam: '#d8304a', ink: '#3f5fd0', gravy: '#8a5228', glue: '#f4f7ff', slime: '#7ad03a', soot: '#3b3648', paint: '#ff8a2e' };
const stain = (color: string) => p('M50 12q10 20 22 20 18 0 16 16-2 10-10 14 10 18-8 20-10 0-16-8-10 14-22 6-8-6-2-16-20 4-22-10 0-14 18-14 18-4 24-28z', color) + c(84, 22, 6, color) + c(14, 24, 5, color);

export function valueIcon(kind: number, value: number) {
  const { id, names } = KINDS[kind];
  const name = names[value];
  return id === 'place' ? svg(PLACES[name]) : id === 'stain' ? svg(stain(STAINS[name])) : icon(name as Icon);
}

export const PLATE = svg(`<ellipse cx="50" cy="62" rx="46" ry="26" fill="${PAPER}"/><ellipse cx="50" cy="60" rx="30" ry="15" fill="#e6d9bb"/>${c(42, 58, 4, '#8a5228')}${c(56, 64, 3, '#8a5228')}${c(60, 55, 3, '#f09ab4')}`);
