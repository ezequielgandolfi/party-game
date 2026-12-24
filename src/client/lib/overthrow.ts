import { rankOf, suitOf } from '../../games/overthrow/fight.ts';
import { COLORS, SUITS } from './peaks.ts';

const INK = '#1d1a2f';
const GOLD = '#ffc63a';
/** For each suit: the robe, its shade and the skin. */
const LOOKS = [['#34508c', '#22375f', '#d9a679'], ['#d43a26', '#8f2417', '#f6cfa9'], ['#2f7a4a', '#1d5231', '#a86f4a'], ['#d98a1f', '#97590c', '#f0bd90']];
const EPITHETS = [
  ['He digs holes, and other people fall into them', 'He sells portraits of himself, to himself', 'He borrows things and returns the pieces', 'He counts your money, out loud'],
  ['She has not smiled since the last war', 'She loves everybody who agrees with her', 'She hits first and asks for a chair later', 'She wears your pension on her head'],
  ['He buried the last gardener who said no', 'He hugs people until they sign', 'He owns a club. You are not a member', 'He has a golden toilet and no paper'],
];
export const RANK_NAMES = ['Jack', 'Queen', 'King'];
export const SUIT_NAMES = ['Spades', 'Hearts', 'Clubs', 'Diamonds'];
/** What each suit does with the number on the card. */
export const POWERS = ['weaker attack', 'cards come back', 'double damage', 'new cards for all'];
export const royalName = (royal: number) => `${RANK_NAMES[rankOf(royal) - 10]} of ${SUIT_NAMES[suitOf(royal)]}`;
export const epithetOf = (royal: number) => EPITHETS[rankOf(royal) - 10][suitOf(royal)];

export const suitArt = (suit: number, fill = COLORS[suit]) => `<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="${fill}">${SUITS[suit]}</g></svg>`;
export const TORCH = `<svg viewBox="0 0 40 70" aria-hidden="true"><path d="M15 34h10l-2 34h-6z" fill="#8a5a33" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path class="overthrow-flame" d="M20 2q16 14 12 24-3 9-12 9t-12-9q-1-6 5-10 1 5 4 5 4-8 3-19z" fill="#ff8a3a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 18q7 7 4 12-4 4-8 0-2-4 4-12z" fill="${GOLD}"/></svg>`;

const crown = (y: number, wide: number, tall: number) => {
  const l = 100 - wide / 2;
  return `<path d="M${l} ${y}l-6 ${-tall} ${wide / 4 + 3} ${tall * 0.5} ${wide / 4 + 3} ${-tall * 0.95} ${wide / 4 + 3} ${tall * 0.95} ${wide / 4 + 3} ${-tall * 0.5} -6 ${tall}z" fill="${GOLD}"/>`;
};
const HEADGEAR = [
  (c: string) => `<path d="M52 66q-4-34 48-36t50 34q-48-14-98 2z" fill="${c}"/><path d="M138 42q34-34 44-12-6 22-40 26z" fill="#fff6e0"/>`,
  () => crown(58, 84, 40),
  () => `${crown(58, 104, 52)}<circle cx="100" cy="2" r="7" fill="#d43a26"/>`,
];
const HAIR = [
  (c: string) => `<path d="M54 62q-12 40 2 58l12-6V60zM146 62q12 40-2 58l-12-6V60z" fill="${c}"/>`,
  (c: string) => `<path d="M100 38q-66 0-62 66 2 40 20 52l20-12h44l20 12q18-12 20-52 4-66-62-66z" fill="${c}"/>`,
  (c: string) => `<path d="M58 60q-10 24-2 44l10-6V60zM142 60q10 24 2 44l-10-6V60z" fill="${c}"/>`,
];
const FACE = [
  `<path d="M82 116q18 10 36-2" fill="none"/><path d="M76 106q12-10 24-2 12-8 24 2" fill="none" stroke-width="5"/>`,
  `<path d="M88 118q12-10 24 0-12 12-24 0z" fill="#d43a26"/>`,
  `<path d="M58 98q2 62 42 66 40-4 42-66-20 14-42 14t-42-14z" fill="#e9e2d2"/><path d="M84 124q16 8 32 0" fill="none"/>`,
];
const EXTRA = [
  `<circle cx="120" cy="86" r="17" fill="#cfe6ff" fill-opacity=".4"/><path d="M134 96l10 44" fill="none"/>`,
  `<g stroke="none" fill="#ff8d7a" opacity=".7"><circle cx="66" cy="104" r="9"/><circle cx="134" cy="104" r="9"/></g>`,
  `<path d="M132 70l14 22M144 72l-10 18" fill="none" stroke-width="4"/>`,
  `<circle cx="50" cy="118" r="7" fill="${GOLD}"/><circle cx="150" cy="118" r="7" fill="${GOLD}"/>`,
];

/** Somebody in the way of the people, from the waist up. */
export function royalArt(royal: number) {
  const rank = rankOf(royal) - 10;
  const suit = suitOf(royal);
  const [robe, shade, skin] = LOOKS[suit];
  const hair = ['#5a3a22', '#e2b34a', '#2b2433', '#a8452a'][(suit + rank) % 4];
  return `<svg viewBox="0 0 200 240" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    ${HAIR[rank](hair)}
    <path d="M22 240q-2-76 50-86h56q52 10 50 86z" fill="${robe}"/><path d="M72 154l28 40 28-40z" fill="#fff6e0"/>
    <path d="M22 240q-2-76 50-86l10 14q-24 30-20 72zM178 240q2-76-50-86l-10 14q24 30 20 72z" fill="${rank === 2 ? '#fff6e0' : shade}"/>
    <path d="M56 84q0-38 44-38t44 38q0 58-44 62-44-4-44-62z" fill="${skin}"/>
    ${FACE[rank]}${EXTRA[suit]}
    <circle cx="80" cy="86" r="10" fill="#fff"/><circle cx="120" cy="86" r="10" fill="#fff"/>
    <path d="M66 70l24 8M134 70l-24 8" fill="none" stroke-width="6"/><path d="M100 90q8 12-2 14" fill="none"/>
    ${HEADGEAR[rank](robe)}</g>
    <g class="overthrow-eyes" fill="${INK}"><circle cx="82" cy="88" r="5"/><circle cx="118" cy="88" r="5"/></g>
    <g transform="translate(80 192) scale(2)" fill="${COLORS[suit]}" stroke="#fff6e0" stroke-width="1.4">${SUITS[suit]}</g></svg>`;
}
