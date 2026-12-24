import { neighbours, SIDE, type Pair, type Tile, type Town } from '../../games/town/plan.ts';

const INK = '#1d1a2f';
export const TILE_NAMES: Record<Tile, string> = { r: 'Road', h: 'House', p: 'Park', s: 'Shop', f: 'Factory', w: 'Pond' };
/** What each tile is worth, for the phone and the TV. */
export const TILE_RULES: Record<Tile, string> = {
  h: '3 by a road, or 1. Each factory next to it: −2', s: '2 for each house next to it', p: '1 for each different thing next to it', f: '4, always', w: '1, and 1 more for each pond next to it', r: '1 per tile of your longest road',
};
const GROUND: Record<Tile, string> = { r: '#8a8f99', h: '#a8d47a', p: '#6fbf5a', s: '#f3d9a4', f: '#b7a99a', w: '#a8d47a' };

const ART: Record<Exclude<Tile, 'r'>, string> = {
  h: '<path d="M20 48h60v40H20z" fill="#fff6e0"/><path d="M12 50L50 16l38 34z" fill="#f2553d"/><path d="M42 62h16v26H42z" fill="#8a4a2a"/><path d="M26 56h11v11H26zM63 56h11v11H63z" fill="#5cb8ff"/><path d="M66 18h9v16h-9z" fill="#8a4a2a"/>',
  p: '<path d="M30 60h7v24h-7zM68 66h7v20h-7z" fill="#8a4a2a"/><circle cx="33" cy="42" r="23" fill="#2f8f4a"/><circle cx="71" cy="54" r="17" fill="#3da65a"/><circle cx="26" cy="36" r="4" fill="#f2553d"/><circle cx="42" cy="46" r="4" fill="#f2553d"/><path d="M44 82h20M46 82v8M62 82v8" stroke-width="5"/>',
  s: '<path d="M16 40h68v48H16z" fill="#fff6e0"/><path d="M10 20h80l6 24H4z" fill="#fff"/><path d="M10 20h16l-3 24H4zM42 20h16v24H42zM74 20h16l6 24H77z" fill="#f2553d"/><path d="M24 54h30v20H24z" fill="#5cb8ff"/><path d="M62 54h15v34H62z" fill="#2f7fd6"/>',
  f: '<path d="M10 88V52l20-12v12l20-12v12l20-12v48z" fill="#c2553d"/><path d="M70 88V20h16v68z" fill="#8f3a2a"/><path d="M66 14h24v10H66z" fill="#5a2a22"/><path d="M18 64h10v10H18zM36 64h10v10H36z" fill="#ffc63a"/><path d="M78 10q-6-8-16-4-10-6-16 4" fill="none" stroke="#6b6b78" stroke-width="7"/>',
  w: '<path d="M50 14q30-2 36 22 10 24-10 40-24 16-48 6Q4 72 10 44 18 16 50 14z" fill="#4fb0e8"/><path d="M34 52q0-12 11-12t11 10q14 2 18-6 2 22-20 22-20 0-20-14z" fill="#ffc63a"/><circle cx="44" cy="46" r="3" fill="#1d1a2f" stroke="none"/><path d="M34 48l-10 4 10 4z" fill="#f08a24"/><path d="M20 72q8 5 16 0M58 76q8 5 16 0" fill="none" stroke="#fff" stroke-width="4"/>',
};

/** A road reaches out to the roads around it. */
function road(town: Town, cell: number) {
  const [x, y] = [cell % SIDE, Math.floor(cell / SIDE)];
  const arms = neighbours(cell).filter((n) => town[n] === 'r').map((n) => {
    const [dx, dy] = [(n % SIDE) - x, Math.floor(n / SIDE) - y];
    return `M50 50L${50 + dx * 50} ${50 + dy * 50}`;
  });
  const lines = arms.length ? arms.join('') : 'M22 50H78';
  return `<path d="${lines}" stroke="#4a4e5a" stroke-width="54" fill="none" stroke-linecap="round"/><path d="${lines}" stroke="#fff6e0" stroke-width="6" stroke-dasharray="12 11" fill="none"/>`;
}

const tile = (t: Tile, inside: string) => `<path d="M0 0h100v100H0z" fill="${GROUND[t]}"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inside}</g>`;

export interface TownMarks {
  /** Tiles that a player is still thinking about. */
  ghost?: number[];
  fresh?: number[];
}

export function townArt(town: Town, { ghost = [], fresh = [] }: TownMarks = {}) {
  const side = SIDE * 100;
  const tiles = [...town].map((t, i) => {
    const [x, y] = [(i % SIDE) * 100, Math.floor(i / SIDE) * 100];
    if (t === '.') return `<path d="M${x + 5} ${y + 5}h90v90h-90z" fill="#e9dcb8" opacity=".5"/>`;
    const inside = t === 'r' ? road(town, i) : ART[t as Exclude<Tile, 'r'>];
    const mark = ghost.includes(i) ? `<path d="M5 5h90v90H5z" fill="none" stroke="#ffc63a" stroke-width="10"/>` : fresh.includes(i) ? `<path d="M4 4h92v92H4z" fill="none" stroke="#fff" stroke-width="7"/>` : '';
    return `<g transform="translate(${x} ${y})" class="${ghost.includes(i) ? 'town-ghost' : fresh.includes(i) ? 'town-new' : ''}">${tile(t as Tile, inside)}${mark}</g>`;
  }).join('');
  const grid = Array.from({ length: SIDE - 1 }, (_, i) => `M${(i + 1) * 100} 0v${side}M0 ${(i + 1) * 100}h${side}`).join('');
  return `<svg viewBox="0 0 ${side} ${side}" aria-hidden="true"><path d="M0 0h${side}v${side}H0z" fill="#cbb98c"/>${tiles}<path d="${grid}" stroke="${INK}" stroke-width="3" opacity=".35"/></svg>`;
}

export const tileArt = (t: Tile) => `<svg viewBox="0 0 100 100" aria-hidden="true">${tile(t, t === 'r' ? road('r', 0) : ART[t])}</svg>`;

/** Two tiles side by side. */
export const pairArt = (pair: Pair) => {
  const row = pair.padEnd(SIDE * SIDE, '.');
  const [a, b] = [...pair].map((t, i) => tile(t as Tile, t === 'r' ? road(row, i) : ART[t as Exclude<Tile, 'r'>]));
  return `<svg viewBox="0 0 200 100" aria-hidden="true">${a}<g transform="translate(100 0)">${b}</g><path d="M100 0v100" stroke="${INK}" stroke-width="3" opacity=".4"/></svg>`;
};
