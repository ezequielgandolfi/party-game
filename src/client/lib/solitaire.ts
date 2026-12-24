import { rankOf, suitOf } from '../../games/solitaire/table.ts';
import type { TableView } from '../../games/solitaire/view.ts';
import { COLORS, RANKS, SUITS } from './peaks.ts';

const INK = '#1d1a2f';
export const CARD = { width: 60, height: 84 };

const base = (fill: string) => `<rect x="1.5" y="1.5" width="57" height="81" rx="7" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
const face = (card: number) => {
  const suit = suitOf(card);
  return `${base('#fff6e0')}<g fill="${COLORS[suit]}"><text x="6" y="22" font-family="Chango" font-size="21">${RANKS[rankOf(card)]}</text>
    <g transform="translate(38 5) scale(.8)">${SUITS[suit]}</g><g transform="translate(14 36) scale(1.6)">${SUITS[suit]}</g></g>`;
};
/** A moustache, since these are Norbert's cards. */
const BACK = `${base('#7a2f5e')}<rect x="7" y="7" width="46" height="70" rx="4" fill="none" stroke="#fff6e0" stroke-width="2" opacity=".5"/>
  <path d="M30 40q-6-8-13-3-4 4-9 1 3 10 13 9 7-1 9-5 2 4 9 5 10 1 13-9-5 3-9-1-7-5-13 3z" fill="#fff6e0"/>`;
const slot = (suit?: number) => `<rect x="2" y="2" width="56" height="80" rx="7" fill="rgba(0,0,0,.18)" stroke="#fff6e0" stroke-opacity=".45" stroke-width="2.5"/>
  ${suit === undefined ? '' : `<g transform="translate(14 26) scale(1.6)" fill="#fff6e0" opacity=".45">${SUITS[suit]}</g>`}`;
const svg = (inner: string) => `<svg viewBox="0 0 ${CARD.width} ${CARD.height}" aria-hidden="true">${inner}</svg>`;

export const cardArt = (card: number | null) => svg(card === null ? BACK : face(card));
export const slotArt = (suit?: number) => svg(slot(suit));

/** How far apart the cards of a column are, so it fits in this height. `most` is the part of a covered card that shows. */
export function fan(down: number, up: number, height: number, card: number, most = 0.31) {
  const shut = Math.min(card * 0.11, (height - card) / 20);
  const open = up > 1 ? Math.min(card * most, (height - card - down * shut) / (up - 1)) : 0;
  return { shut, open };
}

/** A whole table in one drawing. The wide one has the stock and the homes at its sides. */
export function tableArt({ columns, home, stock, waste }: TableView, wide: boolean) {
  const step = CARD.width + 6;
  const height = wide ? 330 : 440;
  const left = wide ? step + 16 : 0;
  const top = wide ? 0 : CARD.height + 14;
  const put = (x: number, y: number, inner: string) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${inner}</g>`;
  const right = left + 7 * step + 10;
  const homes = home.map((n, suit) => put(wide ? right : suit * step, wide ? suit * (CARD.height - 2) : 0, n ? face(suit * 13 + n - 1) : slot(suit)));
  const wasteAt = wide ? { x: 0, y: CARD.height + 14 } : { x: 5 * step, y: 0 };
  const piles = columns.map(({ down, up }, i) => {
    const x = left + i * step;
    if (!down && !up.length) return put(x, top, slot());
    const { shut, open } = fan(down, up.length, height - top, CARD.height);
    return Array.from({ length: down }, (_, k) => put(x, top + k * shut, BACK)).join('') + up.map((card, k) => put(x, top + down * shut + k * open, face(card))).join('');
  });
  return `<svg viewBox="0 0 ${wide ? right + CARD.width : 7 * step - 6} ${height}" aria-hidden="true">${homes.join('')}${put(wide ? 0 : 6 * step, 0, stock ? BACK : slot())}${
    put(wasteAt.x, wasteAt.y, waste.length ? face(waste[waste.length - 1]) : slot())}${piles.join('')}</svg>`;
}
