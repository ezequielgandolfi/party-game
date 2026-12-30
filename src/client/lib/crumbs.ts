import { COLS, ROWS, type FindId } from '../../games/crumbs/view.ts';

const INK = '#1d1a2f';
/** The pixels of one place on the TV. */
export const TILE = 48;
const svg = (size: string, art: string) => `<svg viewBox="${size}" aria-hidden="true"><g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;

/** Seen from above, on its way to the right. */
export const VACUUM = svg('0 0 100 100', `<path d="M78 22l16-9M84 34l15-4M78 78l16 9M84 66l15 4" stroke="#fff6e0" stroke-width="5"/><circle cx="50" cy="50" r="42" fill="#e9edf7" stroke-width="6"/><path d="M68 12a42 42 0 0 1 0 76q-12-38 0-76z" fill="#f2553d" stroke-width="5"/><circle cx="42" cy="50" r="25" fill="#c3cbe0" stroke-width="4"/>`);
export const BATTERY = svg('0 0 60 60', '<path d="M22 6h16v8H22z" fill="#c3cbe0" stroke-width="4"/><path d="M14 13h32v42H14z" fill="#3fc7a0" stroke-width="5"/><path d="M33 19L22 36h8l-3 14 12-18h-8z" fill="#ffc63a" stroke-width="3"/>');

const CAT_COLORS: [fur: string, dark: string][] = [['#ff9b3d', '#c9601a'], ['#fff6e0', '#e8a9b8'], ['#98a4ba', '#5d6880'], ['#a06a4a', '#64402c']];
const stripes = (dark: string) => `<path d="M50 20v13M38 23l3 10M62 23l-3 10M12 56l12 2M12 68l12-3M88 56l-12 2M88 68l-12-3" fill="none" stroke="${dark}" stroke-width="5"/>`;
const EXTRAS = [
  stripes('#c9601a'),
  '<path d="M50 14c-12-14-24-6-20 4s14 6 20-2c6 8 16 12 20 2s-8-18-20-4z" fill="#f2553d" stroke-width="4"/>',
  '<circle cx="35" cy="53" r="17" fill="none" stroke-width="4.5"/><circle cx="65" cy="53" r="17" fill="none" stroke-width="4.5"/>',
  '<path d="M14 82q36 20 72 0l-3 10q-33 14-66 0z" fill="#5cb8ff" stroke-width="4"/>',
];
const EYES = '<g class="crumbs-eyes"><circle cx="35" cy="53" r="6.5" fill="#1d1a2f" stroke="none"/><circle cx="65" cy="53" r="6.5" fill="#1d1a2f" stroke="none"/></g>';

export function catArt(i: number) {
  const [fur, dark] = CAT_COLORS[i];
  return svg('0 0 100 100', `<path d="M14 46L12 8l26 16h24L88 8l-2 38q8 46-36 48-44-2-36-48z" fill="${fur}" stroke-width="6"/><path d="M20 20l3 16 9-9zM80 20l-3 16-9-9z" fill="${dark}" stroke="none"/>
    <circle cx="35" cy="53" r="13" fill="#fff" stroke-width="4"/><circle cx="65" cy="53" r="13" fill="#fff" stroke-width="4"/>${EXTRAS[i]}${EYES}<path d="M45 68h10l-5 6z" fill="${INK}" stroke-width="2"/><path d="M50 75q-6 8-13 3M50 75q6 8 13 3" fill="none" stroke-width="4"/>`);
}
export const SCARED_CAT = svg('0 0 100 100', `<path d="M14 40L8 6l22 14 8-8 12 9 12-9 8 8L92 6l-6 34 10 8-8 10 8 12-13 5-3 14-14-3-16 9-16-9-14 3-3-14-13-5 8-12-8-10z" fill="#7fb6ff" stroke-width="6"/>
  <circle cx="35" cy="48" r="13" fill="#fff" stroke-width="4"/><circle cx="65" cy="48" r="13" fill="#fff" stroke-width="4"/><circle cx="35" cy="48" r="3.5" fill="${INK}"/><circle cx="65" cy="48" r="3.5" fill="${INK}"/><path d="M32 74l7-6 7 6 7-6 7 6 7-6" fill="none" stroke-width="5"/>`);
export const FLUFF = svg('0 0 100 100', `<path d="M50 24l9 7 11-3 3 11 11 5-4 10 5 10-11 5-3 11-12-2-9 7-9-7-12 2-3-11-11-5 5-10-4-10 11-5 3-11 11 3z" fill="#cfc6d8" stroke-width="4"/><circle cx="39" cy="50" r="10" fill="#fff" stroke-width="4"/><circle cx="62" cy="50" r="10" fill="#fff" stroke-width="4"/><circle cx="39" cy="52" r="4" fill="${INK}"/><circle cx="62" cy="52" r="4" fill="${INK}"/>`);

const FIND_ART: Record<FindId, string> = {
  sock: '<path d="M30 8h34v40l22 16q10 12-4 22-12 6-24-2L34 66q-6-6-4-16z" fill="#f2553d" stroke-width="6"/><path d="M30 8h34v14H30z" fill="#fff6e0" stroke-width="5"/><path d="M32 36h30M34 50h30" stroke="#ffc63a" stroke-width="7"/>',
  spoon: '<path d="M44 50h12l4 40q-10 8-20 0z" fill="#c3cbe0" stroke-width="5"/><ellipse cx="50" cy="30" rx="20" ry="26" fill="#e9edf7" stroke-width="6"/><path d="M42 20q-4 10 0 20" fill="none" stroke="#fff" stroke-width="6"/>',
  duck: '<path d="M14 54q14 6 24-4-10-34 18-38 26 0 22 32 14 10 8 26-10 22-44 20-30-2-28-36z" fill="#ffc63a" stroke-width="6"/><path d="M76 28l18 4-16 10z" fill="#f2553d" stroke-width="5"/><circle cx="62" cy="28" r="5" fill="#1d1a2f"/><path d="M36 62q14 14 28 0" fill="none" stroke-width="5"/>',
  key: '<circle cx="32" cy="32" r="22" fill="#ffc63a" stroke-width="6"/><circle cx="32" cy="32" r="8" fill="#1d1a2f"/><path d="M46 50l8-8 38 38-8 8-8-8-7 7-8-8 7-7z" fill="#ffc63a" stroke-width="5"/>',
  glasses: '<circle cx="28" cy="54" r="20" fill="#bfe6ff" stroke-width="8"/><circle cx="72" cy="54" r="20" fill="#bfe6ff" stroke-width="8"/><path d="M46 50q4-6 8 0M9 48L4 30M91 48l5-18" fill="none" stroke-width="7"/>',
  teeth: '<path d="M10 44q0-28 40-28t40 28l-8 8H18z" fill="#ff8fa8" stroke-width="6"/><path d="M14 58l6-4h60l6 4q0 28-36 28T14 58z" fill="#ff8fa8" stroke-width="6"/><path d="M20 38h60v14H20zM22 58h56v12H22z" fill="#fff" stroke-width="4"/><path d="M35 38v14M50 38v14M65 38v14M36 58v12M50 58v12M64 58v12" stroke-width="4"/>',
  ring: '<circle cx="50" cy="62" r="26" fill="none" stroke-width="18"/><circle cx="50" cy="62" r="26" fill="none" stroke="#ffc63a" stroke-width="9"/><path d="M34 14h32l10 12-26 22-26-22z" fill="#9df0ff" stroke-width="5"/><path d="M24 26h52M42 26l8 20 8-20" fill="none" stroke-width="3"/>',
};
export const findArt = (id: FindId) => svg('0 0 100 100', FIND_ART[id]);

const middle = (n: number) => (n + 0.5) * TILE;

/** The walls as pipes along their middle, so the corridors stay wide. */
export function roomArt(walls: string, { floor, wall, edge }: { floor: string; wall: string; edge: string }) {
  const inBasket = (x: number, y: number) => x > 12 && x < 20 && y > 6 && y < 10;
  const isWall = (x: number, y: number) => x < COLS && y < ROWS && walls[y * COLS + x] === '#' && !inBasket(x, y) && !(x === 16 && y === 6);
  let pipes = '';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!isWall(x, y)) continue;
      const at = `M${middle(x)} ${middle(y)}`;
      if (isWall(x + 1, y)) pipes += `${at}h${TILE}`;
      if (isWall(x, y + 1)) pipes += `${at}v${TILE}`;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isWall(x + dx, y + dy))) pipes += `${at}h.1`;
    }
  }
  const [width, height] = [COLS * TILE, ROWS * TILE];
  const [left, top] = [middle(12), middle(6)];
  return `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><path d="M${TILE / 2} ${TILE / 2}h${width - TILE}v${height - TILE}H${TILE / 2}z" fill="${floor}"/>
    <path d="M${left} ${top}h${8 * TILE}v${4 * TILE}H${left}z" fill="#8a5a34"/><path d="M${left + 30} ${top + 34}h${8 * TILE - 60}v${4 * TILE - 64}H${left + 30}z" fill="#d9a86a" stroke="#d9a86a" stroke-width="16" stroke-linejoin="round"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${pipes}" stroke="${edge}" stroke-width="26"/><path d="${pipes}" stroke="${wall}" stroke-width="17"/><path d="M${middle(15) + 20} ${top}h${2 * TILE - 40}" stroke="#ffc63a" stroke-width="9" stroke-dasharray="4 15"/></g></svg>`;
}
