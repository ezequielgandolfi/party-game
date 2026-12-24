import { FULL, HEIGHT, LAB, PLACES, ROADS, WIDTH, type EpidemicView, type KindId, type RoleId } from '../../games/nonsense/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
export const COLORS = ['#ffc63a', '#ff9466', '#62bcff', '#ff85c2'];

const line = (d: string, width = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = `<circle cx="-6" cy="-4" r="2.4" fill="${INK}"/><circle cx="6" cy="-4" r="2.4" fill="${INK}"/>`;
const HEAD: Record<KindId, string> = {
  giggles: `${line('M-10-5q3-5 7 0M3-5q4-5 7 0')}<path d="M-9 2q9 3 18 0-1 10-9 10T-9 2z" fill="${INK}"/>`,
  moustaches: `${eyes}<path d="M0 3q-6-5-9 0-3 3-6 1 1 7 8 6 5-1 7-4 2 3 7 4 7 1 8-6-3 2-6-1-3-5-9 0z" fill="${INK}"/>`,
  yodelling: `${line('M-10-6l7 2M10-6l-7 2')}<ellipse cx="0" cy="6" rx="5" ry="6.5" fill="${INK}"/>`,
  dancing: `${eyes}${line('M-6 5q6 6 12 0')}${line('M-15 10l-7 6M15 10l7-8M-14-10l-6-7', 4)}`,
};
/** One group of silly people, around 0, 0 with a radius of 17. */
const KIND_IDS: KindId[] = ['giggles', 'moustaches', 'yodelling', 'dancing'];
export const groupArt = (kind: number) => `<circle r="16" fill="${COLORS[kind]}" stroke="${INK}" stroke-width="3"/>${HEAD[KIND_IDS[kind]]}`;
export const groupSvg = (kind: number) => `<svg viewBox="-23 -20 46 40" aria-hidden="true">${groupArt(kind)}</svg>`;

export const mapSvg = (body: string) => `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${body}</svg>`;

const house = (roof: string) => `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M-25-1h20v21h-20z" fill="#e8dcc0"/><path d="M-29 1l14-14L-1 1z" fill="${roof}"/><path d="M-3-9h27v29H-3z" fill="${PAPER}"/><path d="M-8-7l18-18L29-7z" fill="${roof}"/><path d="M6 6h9v14H6z" fill="${INK}"/></g>`;
const INSTITUTE = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M-46 28v-50h92v50z" fill="#dfe8ee"/><path d="M-54-20L0-52l54 32z" fill="#8fa3b5"/><path d="M-36-18v46M-14-18v46M14-18v46M36-18v46" stroke-width="7"/><path d="M-54 28H54v10H-54z" fill="#8fa3b5"/><circle cy="-31" r="8" fill="#ff4d6d"/></g>`;

/** The land, the roads and the towns, without their names. */
export function landArt({ kinds }: Pick<EpidemicView, 'kinds'>) {
  const corners = [[-10, -15], [370, -15], [-10, 275], [370, 275]].map(([x, y], i) =>
    `<path d="M${x} ${y}h360v300h-360z" fill="${COLORS[kinds[i * 4]]}" opacity=".42"/>`).join('');
  const roads = ROADS.map(([a, b]) => `M${PLACES[a].x} ${PLACES[a].y}L${PLACES[b].x} ${PLACES[b].y}`).join('');
  const towns = PLACES.map(({ x, y }, i) => {
    return `<g transform="translate(${x} ${y})">${i === LAB ? INSTITUTE : house(COLORS[kinds[i]])}</g>`;
  }).join('');
  return `<path d="M0 0h${WIDTH}v${HEIGHT}H0z" fill="#fbf3da"/>${corners}<path d="${roads}" stroke="${INK}" stroke-width="15" stroke-linecap="round" opacity=".55"/><path d="${roads}" stroke="#fffdf4" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 13"/>${towns}`;
}

export const namesArt = (names: string[], size: number) => PLACES.map(({ x, y }, i) =>
  `<text x="${x}" y="${y + (i === LAB ? 44 : 24) + size * 0.8}" font-family="Grandstander, sans-serif" font-weight="800" font-size="${size}" text-anchor="middle" fill="${PAPER}" stroke="${INK}" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${names[i]}</text>`).join('');

/** The groups in one town, side by side above it, or as one face with a number. */
export function townArt(town: number[], small: boolean) {
  const full = town.some((n) => n >= FULL) ? `<circle cy="2" r="44" fill="none" stroke="#ff3b4e" stroke-width="7" stroke-dasharray="16 9"/>` : '';
  const kinds = town.flatMap((n, kind) => (n ? [{ n, kind }] : []));
  if (small) {
    return full + kinds.map(({ n, kind }, i) => `<g transform="translate(${(i - (kinds.length - 1) / 2) * 42} -34)"><circle r="21" fill="${COLORS[kind]}" stroke="${INK}" stroke-width="4"/>
      <text y="11" font-family="Chango" font-size="30" text-anchor="middle" fill="${INK}">${n}</text></g>`).join('');
  }
  const groups = kinds.flatMap(({ n, kind }) => Array(n).fill(kind) as number[]);
  return full + groups.map((kind, i) => {
    const row = Math.floor(i / 3);
    const inRow = Math.min(3, groups.length - row * 3);
    return `<g transform="translate(${((i % 3) - (inRow - 1) / 2) * 34} ${-32 - row * 30})">${groupArt(kind)}</g>`;
  }).join('');
}

const role = (art: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
export const roleArt: Record<RoleId, string> = {
  nurse: role(`<path d="M10 62Q14 22 50 22t40 40q-40-16-80 0z" fill="${PAPER}"/><path d="M42 30h16M50 22v16" stroke="#e2452f" stroke-width="9"/><path d="M14 66q36-16 72 0v16q-36-14-72 0z" fill="#dfe8ee"/>`),
  pilot: role(`<path d="M44 8q12 0 12 30l38 24v10L56 62v18l12 9v7l-18-5-18 5v-7l12-9V62L6 72V62l38-24z" fill="#dfe8ee" transform="rotate(35 50 50)"/>`),
  postie: role(`<path d="M8 26h84v52H8z" fill="${PAPER}"/><path d="M8 26l42 32 42-32" fill="none"/><circle cx="50" cy="60" r="11" fill="#e2452f"/>`),
  librarian: role(`<path d="M50 28Q32 14 8 20v58q24-6 42 8 18-14 42-8V20q-24-6-42 8z" fill="#8fd0ee"/><path d="M50 28v58M20 36q10-2 20 3M20 50q10-2 20 3M80 36q-10-2-20 3M80 50q-10-2-20 3" fill="none" stroke-width="4"/>`),
};
