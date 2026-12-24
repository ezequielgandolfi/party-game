import { COLS, GOALS, isDead, ROWS, START, type Kind, type Mine, type Tile, type Trick } from '../../games/tunnel/mine.ts';

const INK = '#1d1a2f';
export const CELL = 100;
export const MINE = { width: COLS * CELL, height: ROWS * CELL };
export const GOAL_NAMES: Record<number, string> = { [GOALS[0]]: 'top', [GOALS[1]]: 'middle', [GOALS[2]]: 'bottom' };

const ENDS: Record<string, [number, number]> = { n: [50, 0], e: [100, 50], s: [50, 100], w: [0, 50] };
const boulder = (x: number, y: number, r: number) => `<path d="M${x - r} ${y + r * 0.5}L${x - r * 0.7} ${y - r * 0.6} ${x + r * 0.1} ${y - r} ${x + r * 0.9} ${y - r * 0.4} ${x + r} ${y + r * 0.6} ${x} ${y + r}z" fill="#8d8796" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;

/** A piece of tunnel in a box of 100x100. */
function tileInside(tile: Tile) {
  const dead = isDead(tile);
  const arms = [...'nesw'].filter((s) => tile.includes(s)).map((s) => {
    const [x, y] = ENDS[s];
    return dead ? `M${x} ${y}L${50 + (x - 50) * 0.42} ${50 + (y - 50) * 0.42}` : `M${x} ${y}L50 50`;
  }).join('');
  const line = (color: string, width: number, more = '') => `<path d="${arms}" stroke="${color}" stroke-width="${width}" fill="none" ${more}/>`;
  return `<path d="M0 0h100v100H0z" fill="#7a5a44"/><path d="M14 16l8 5M80 12l7 6M16 84l9-3M82 84l6-7" stroke="#5f4434" stroke-width="6" stroke-linecap="round"/>
    ${line(INK, 50, 'stroke-linecap="round"')}${line('#e6c892', 40, 'stroke-linecap="round"')}${line('#a27b4c', 22, 'stroke-dasharray="5 9"')}
    ${dead ? boulder(38, 56, 17) + boulder(62, 54, 16) + boulder(50, 38, 15) : ''}`;
}

const GOLD = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M12 82l8-22h26l8 22zM46 82l8-22h26l8 22zM29 60l8-22h26l8 22z" fill="#ffc63a"/><path d="M42 46h16M24 68h14M60 68h14" stroke="#fff" fill="none"/></g>`;
const QUESTION = `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M12 30h76v56H12z" fill="#c98a4b"/><path d="M8 18h84v18H8z" fill="#e0a566"/></g><path d="M38 54q0-12 12-12t12 11q0 7-12 12v5" fill="none" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="79" r="4.5" fill="#fff6e0"/>`;
const LADDER = `<g stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M34 6v66M66 6v66" stroke-width="11"/><path d="M34 6v66M66 6v66M34 18h32M34 34h32M34 50h32M34 66h32" stroke="#3fc7a0"/></g>`;
const DRILL = `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M20 26h34v24H20z" fill="#f2553d"/><path d="M26 50h14l4 30H28z" fill="#f2553d"/><path d="M54 30h10v16H54z" fill="#c9d6e2"/><path d="M64 33l28 5-28 5z" fill="#c9d6e2"/></g>`;

const TRICK_ART: Record<Trick, string> = {
  break: `${DRILL}<path d="M22 20l58 62M80 20L22 82" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M22 20l58 62M80 20L22 82" stroke="#ffc63a" stroke-width="9" stroke-linecap="round"/>`,
  fix: `<g transform="rotate(45 50 50)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M42 36h16v56q-8 8-16 0z" fill="#3fc7a0"/><path d="M34 6v18l8 14h16l8-14V6l-9 6v12H43V12z" fill="#c9d6e2"/></g>`,
  map: `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M10 26l26-10 28 10 26-10v58L64 84 36 74 10 84z" fill="#fff6e0"/><path d="M36 16v58M64 26v58" stroke-width="3"/></g><path d="M20 64q12-22 24-8t26-14" fill="none" stroke="#5cb8ff" stroke-width="6" stroke-dasharray="9 8"/><path d="M68 32l14 14M82 32L68 46" stroke="#f2553d" stroke-width="7" stroke-linecap="round"/>`,
  rock: `${boulder(50, 40, 28)}${boulder(26, 72, 15)}${boulder(74, 74, 17)}<path d="M20 12v14M80 10v16M50 2v6" stroke="#fff6e0" stroke-width="5" stroke-linecap="round"/>`,
};
export const TRICK_NAMES: Record<Trick, string> = { break: 'Break', fix: 'Repair', map: 'Map', rock: 'Rockfall' };

const box = (inside: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inside}</svg>`;
export const kindArt = (kind: Kind) => box(TRICK_ART[kind as Trick] ?? tileInside(kind));
export const DRILL_ART = box(DRILL);
export const BROKEN_ART = box(TRICK_ART.break);
export const GOLD_ART = box(`<circle cx="50" cy="50" r="48" fill="#3f8f6a"/>${GOLD}`);
export const BRIBE_ART = box(`<circle cx="50" cy="50" r="48" fill="#8f2a3a"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M16 40h68v40H16z" fill="#fff6e0"/><path d="M28 24h44v34H28z" fill="#6fbf5a"/><circle cx="50" cy="38" r="8" fill="#fff6e0"/><path d="M16 40l34 26 34-26v40H16z" fill="#f3e2b8"/></g>`);
export const SEAL = box(`<circle cx="50" cy="50" r="44" fill="#ffc63a" stroke="${INK}" stroke-width="6"/><path d="M30 70L60 40" stroke="#a0622d" stroke-width="10" stroke-linecap="round"/><path d="M38 30q26-8 36 26" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`);

interface MineMarks {
  stones: number[];
  found?: number;
  /** Where something can be done. */
  can?: number[];
  ghost?: { cell: number; tile?: Tile };
  fresh?: number;
}

export function mineArt(mine: Mine, { stones, found, can = [], ghost, fresh }: MineMarks) {
  const cells = mine.map((dug, i) => {
    const tile = ghost?.cell === i && ghost.tile ? ghost.tile : dug;
    const [x, y] = [(i % COLS) * CELL, Math.floor(i / COLS) * CELL];
    const goal = GOALS.includes(i);
    const inside = tile ? tileInside(tile) + (i === START ? LADDER : i === found ? GOLD : stones.includes(i) ? boulder(50, 52, 24) : '')
      : `<path d="M3 3h94v94H3z" fill="#35271f"/><path d="M${20 + (i * 37) % 50} ${24 + (i * 23) % 40}l9 3M${60 - (i * 17) % 40} ${76 - (i * 11) % 30}l-8 4" stroke="#4a382c" stroke-width="6" stroke-linecap="round"/>${goal ? QUESTION : ''}`;
    const mark = ghost?.cell === i ? '<path d="M5 5h90v90H5z" fill="none" stroke="#ffc63a" stroke-width="10"/>'
      : can.includes(i) ? '<path d="M7 7h86v86H7z" fill="#ffc63a" fill-opacity=".28" stroke="#ffc63a" stroke-width="7" stroke-dasharray="16 11"/>'
        : fresh === i ? '<path d="M4 4h92v92H4z" fill="none" stroke="#fff6e0" stroke-width="8"/>' : '';
    return `<g transform="translate(${x} ${y})">${inside}${mark}</g>`;
  });
  return `<svg viewBox="0 0 ${MINE.width} ${MINE.height}" aria-hidden="true"><path d="M0 0h${MINE.width}v${MINE.height}H0z" fill="#241a15"/>${cells.join('')}</svg>`;
}
