import { FLAGS, SHELF, type ItemId, type Scenery, type SpotTv } from '../../games/lockedin/view.ts';
import { KINDS } from '../../games/spot/rooms.ts';
import { icon } from './crime.ts';
import { ART } from './spot.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const GOLD = '#ffc63a';
const WOOD = '#a86a3a';
const STEEL = '#b4c2cf';

const svg = (art: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
const p = (d: string, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const thick = (d: string, color: string, w: number) => p(d, 'none', `stroke-width="${w + 8}"`) + p(d, 'none', `stroke="${color}" stroke-width="${w}"`);

const key = (color: string) => svg(`<g transform="rotate(-40 50 50)">${p('M44 44h48v13h-7v12h-10V57h-8v9h-9v-9H44z', color)}<circle cx="27" cy="50" r="20" fill="${color}"/><circle cx="27" cy="50" r="8" fill="${PAPER}"/></g>`);
const TORCH = p('M8 40h50v24H8z', '#e2452f') + p('M58 40l20-14v52L58 64z', STEEL) + p('M22 40v-7h14v7', GOLD);
const STICK = thick('M12 90L70 30', WOOD, 8);
const magnet = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-34 30V-4q0-32 34-32T34-4v34H14V-4q0-14-14-14T-14-4v34z', '#e2452f')}${p('M-34 12h20v18h-20zM14 12h20v18H14z', PAPER)}</g>`;
const BRUSH = p('M42 6h16v46H42z', WOOD) + p('M28 50h44v14H28z', '#5b8fd0') + p('M30 64h40l5 26H25z', '#f4e3b0') + p('M40 68v18M50 68v18M60 68v18');
const bubbles = [[24, 84, 12], [44, 94, 9], [62, 88, 12], [80, 80, 9], [82, 60, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y - 6}" r="${r}" fill="#dff2ff" stroke-width="3"/>`).join('');
const COIL = thick('M50 18c30 0 36 18 20 26S28 46 28 58s26 14 44 8 14 24-12 24', '#d8aa68', 9);
const hook = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${thick('M0-34v44q0 20-20 20T-40 8M0 10q0 20 20 20T40 8', STEEL, 8)}</g>`;

export const itemArt: Record<ItemId, string> = {
  redKey: key('#e2452f'), blueKey: key('#4a90e8'), greenKey: key('#43b05c'),
  oil: svg(p('M30 34h34v54q0 6-6 6H36q-6 0-6-6z', '#3f8f6b') + p('M38 34V20h18v14M56 24l26-14 4 8-30 20', GOLD) + p('M36 52h22v20H36z', PAPER)),
  cheese: icon('cheese'), glove: icon('glove'), hammer: icon('hammer'), umbrella: icon('umbrella'), coin: icon('coin'),
  torch: svg(TORCH), battery: svg(p('M28 22h44v68H28z', '#43b05c') + p('M42 10h16v12H42z', STEEL) + p('M28 22h44v18H28z', GOLD) + p('M50 50v24M38 62h24', 'none', 'stroke-width="6"')),
  light: svg(p('M78 26l20-16v84L78 78z', '#fff1a8', 'stroke-width="2"') + TORCH), stick: svg(STICK), magnet: svg(magnet(50, 54, 1.15)), rod: svg(STICK + `<g transform="rotate(45 74 26)">${magnet(74, 24, 0.72)}</g>`),
  brush: svg(BRUSH), soap: svg(p('M10 46q0-16 16-16h48q16 0 16 16v18q0 16-16 16H26q-16 0-16-16z', '#ff8fb8') + p('M28 46h44v18H28z', '#ffc4da') + '<circle cx="80" cy="22" r="9" fill="#dff2ff"/><circle cx="62" cy="14" r="6" fill="#dff2ff"/>'), scrub: svg(BRUSH + bubbles),
  rope: svg(COIL), hook: svg(hook(50, 48, 1)), grapple: svg(thick('M20 94C0 60 60 70 50 34', '#d8aa68', 7) + hook(56, 34, 0.75)),
};

/** A piece of furniture, as wide or as high as its box allows. */
export function furnitureArt({ kind, color }: Pick<SpotTv, 'kind' | 'color'>) {
  const { w, h } = KINDS[kind];
  return `<svg viewBox="-8 -8 ${w + 16} ${h + 16}" aria-hidden="true"><g stroke="${INK}" stroke-width="${Math.max(w, h) / 60 + 2}" stroke-linejoin="round" stroke-linecap="round">${ART[kind](color)}</g></svg>`;
}

/** The wall of the room, 1330x190: a clock, four flags and a shelf. */
export function wallArt({ clock: { hour, minute }, flags, shelf }: Scenery) {
  const hand = (turn: number, length: number, width: number) => `<path d="M88 88V${88 - length}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" transform="rotate(${turn * 360} 88 88)"/>`;
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M88 18v${i % 3 ? 8 : 15}" stroke="${INK}" stroke-width="${i % 3 ? 4 : 7}" transform="rotate(${i * 30} 88 88)"/>`).join('');
  const cloths = flags.map((f, i) => `<path d="M${222 + i * 84} 22v148" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${226 + i * 84} 28h62l-14 26 14 26h-62z" fill="${FLAGS[f].color}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`).join('');
  const things = shelf.map((s, i) => icon(SHELF[s]).replace('<svg ', `<svg x="${590 + i * (720 / shelf.length)}" y="70" width="${Math.min(74, 700 / shelf.length)}" height="74" `)).join('');
  return `<svg viewBox="0 0 1330 190" aria-hidden="true"><circle cx="88" cy="88" r="80" fill="${PAPER}" stroke="${INK}" stroke-width="10"/>${ticks}${hand((hour % 12) / 12 + minute / 720, 40, 12)}${hand(minute / 60, 60, 7)}<circle cx="88" cy="88" r="8" fill="#e2452f"/>${cloths}
    ${things}<path d="M570 146h754v18H570z" fill="${WOOD}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`;
}

export const padlock = (code: boolean) => `<svg viewBox="0 0 60 70" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M16 32V20q0-14 14-14t14 14v12" fill="none" stroke-width="13"/><path d="M16 32V20q0-14 14-14t14 14v12" fill="none" stroke="${STEEL}" stroke-width="5"/><rect x="5" y="30" width="50" height="36" rx="7" fill="${code ? '#62bcff' : GOLD}"/>${code
  ? `<g fill="${INK}" stroke="none"><circle cx="19" cy="42" r="3.6"/><circle cx="30" cy="42" r="3.6"/><circle cx="41" cy="42" r="3.6"/><circle cx="19" cy="54" r="3.6"/><circle cx="30" cy="54" r="3.6"/><circle cx="41" cy="54" r="3.6"/></g>` : `<path d="M30 44v10" stroke-width="8" stroke-linecap="round"/>`}</g></svg>`;

export const doorArt = (open: boolean) => `<svg viewBox="0 0 220 300" aria-hidden="true"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M10 294V10h200v284z" fill="${open ? '#fff1a8' : '#5a3820'}"/>${open
  ? `<path d="M24 294V24l70 30v252z" fill="#8a5a34"/><circle cx="80" cy="180" r="8" fill="${GOLD}"/>`
  : `<path d="M28 294V28h164v266z" fill="#a86a3a"/><path d="M50 52h120v84H50zM50 200h120v72H50z" fill="#8a5230"/><rect x="124" y="146" width="52" height="46" rx="8" fill="#62bcff"/><path d="M137 160h26M137 176h26" stroke-dasharray="1 12" stroke-width="8" stroke-linecap="round"/>`}</g></svg>`;
