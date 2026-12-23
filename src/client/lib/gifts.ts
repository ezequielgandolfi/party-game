import { NAMES, type Gift } from '../../games/gifts/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const line = (d: string, width = 3, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/** Each present, for a 100x100 box. */
export const ART: Record<Gift, string> = {
  fish: `<rect x="4" y="16" width="92" height="70" rx="16" fill="#6e3f17"/><rect x="10" y="22" width="80" height="58" rx="11" fill="#b3743a"/>${line('M16 36h20M60 72h24M18 68h12', 2, '#8a5522')}
    <path d="M44 34q12-14 24-2l-4 8zM46 68q8 10 18 4l-6-8z" fill="#1d7f63"/><path d="M72 50l18-16q-4 16 0 32z" fill="#1d7f63"/><path d="M14 46c10-18 42-22 64 4-20 28-54 24-64 10l12-6z" fill="#3fc7a0"/><path d="M24 62c16 8 36 4 48-10-14 6-32 8-48 10z" fill="#c9ee9a"/>
    <path d="M14 46l14 8-14 6q-5-7 0-14z" fill="#7a1f2b"/>${line('M13 45l15 9-14 7', 4, '#ff8fb8')}${dot(33, 43, 7, '#fff')}${dot(32, 44, 3.4, INK)}${line('M46 44q5 8 0 16M56 44q5 7 1 14', 2.5, '#1d7f63')}
    <path d="M10 26V8l14-4v17" fill="none" stroke="${INK}" stroke-width="4"/><ellipse cx="7" cy="27" rx="6" ry="4.5" fill="${INK}"/><ellipse cx="21" cy="22" rx="6" ry="4.5" fill="${INK}"/>`,
  cover: `<rect x="32" y="74" width="36" height="22" rx="4" fill="#fff"/><ellipse cx="50" cy="95" rx="18" ry="4" fill="#d8d2c4"/><path d="M66 82h20v14q-10-5-20 0z" fill="#fff" stroke="#d8d2c4" stroke-width="2"/>
    <path d="M12 82c0-26 16-40 38-40s38 14 38 40q-6 7-12.500 0-6 7-12.500 0-6 7-13 0-6 7-13 0-6 7-12.500 0-6 7-12.500 0z" fill="#ff8fb8"/>${line('M18 68l7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 8-6', 3.500, '#fff6e0')}${line('M26 55l6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5', 3, '#c2417c')}
    <path d="M36 48q0-12 14-12t14 12z" fill="#c2417c"/>${line('M36 44q-14 2-12 14M64 44q14 2 12 14', 6, '#f2b48c')}${dot(50, 24, 14, '#f2b48c')}<path d="M34 26c-4-16 6-22 16-22s20 6 16 22q-4-12-16-12t-16 12z" fill="#ffc63a"/>${dot(33, 27, 5, '#ffc63a')}${dot(67, 27, 5, '#ffc63a')}
    ${dot(45, 24, 2.300, INK)}${dot(55, 24, 2.300, INK)}${line('M45 31q5 4 10 0', 2.500, '#b3202e')}${dot(41, 29, 2.500, '#f2857d')}${dot(59, 29, 2.500, '#f2857d')}`,
  doll: `<path d="M22 44C16 10 34 2 50 2s34 8 28 42l4 18H18z" fill="${INK}"/><path d="M30 58h40l16 36H14z" fill="#6a4fb3"/><path d="M14 94l5-10 7 8 8-9 8 9 8-9 8 9 8-9 8 9 7-8 5 10z" fill="#fff6e0"/>${line('M30 64L14 78M70 64l16 14', 7, '#ece6f2')}
    <path d="M36 58h28l-6 9-8-5-8 5z" fill="#fff6e0"/><circle cx="50" cy="36" r="23" fill="#ece6f2"/><path d="M27 34q3-20 23-20t23 20q-10-9-14-8l-3-5-4 6-6-5-4 6q-8 0-15 6z" fill="${INK}"/>
    ${dot(41, 38, 6.500, INK)}${dot(41, 38, 2.500, '#ff2d2d')}${dot(60, 38, 6.500, INK)}${dot(60, 38, 2.500, '#ff2d2d')}${line('M41 50h18M44 47.500v5M50 47.500v5M56 47.500v5', 2.500)}${line('M66 24l-5 5 4 3', 2, '#8d95a8')}${dot(34, 47, 3, '#ffb3cd')}${dot(67, 47, 3, '#ffb3cd')}
    <path d="M22 14l12 4 12-4v12l-12-4-12 4z" fill="#f2553d"/>${dot(34, 20, 3.500, '#a92c1c')}${dot(50, 76, 3, '#ffc63a')}${dot(50, 86, 3, '#ffc63a')}`,
  sock: `<path d="M32 6h32v42c0 9 7 12 18 18 14 8 9 27-7 27H50c-13 0-18-9-18-22z" fill="#fff6e0" stroke="#c9b98f" stroke-width="2"/><path d="M32 18h32v9H32zM32 36h32v9H32zM32 54h34q3 5 9 8l-7 8q-6-5-8-7H32z" fill="#f2553d"/><path d="M29 3h38v11H29z" fill="#5cb8ff"/>${line('M36 4v9M43 4v9M50 4v9M57 4v9', 2.500, '#1f6fb0')}
    <path d="M32 72q12-2 18 21-18 0-18-21z" fill="#5cb8ff"/><path d="M76 63c18 4 18 29 0 30-6-8-6-22 0-30z" fill="#5cb8ff"/><ellipse cx="81" cy="79" rx="6.500" ry="7.500" fill="${INK}"/><path d="M78 81q3-6 7-1 1 5-3 6-4 0-4-5z" fill="#f2b48c"/>
    <path d="M42 70l10-2 2 9-10 2z" fill="#3fc7a0"/>${line('M40 71l4 1M41 76l4 0M53 66l0 4M56 71l-4 1M46 81l0-4', 1.800)}${line('M88 52q-5-5 0-10t0-10M76 48q-5-5 0-10t0-10', 3, '#7fa32c')}`,
  cake: `<ellipse cx="50" cy="86" rx="46" ry="9" fill="#9dbdd2"/><ellipse cx="50" cy="83" rx="46" ry="8" fill="#eaf6ff"/><path d="M12 48q38-14 76 0v30q-38 13-76 0z" fill="#5e3315"/><ellipse cx="50" cy="48" rx="38" ry="12" fill="#8a5227"/><path d="M12 47c0-16 76-16 76 0 0 8-6 4-8 10s-9 5-11 0-7 0-9 6-10 5-12-1-8-3-10 1-9 5-11-3-15-3-15-13z" fill="#fff6e0"/>
    ${dot(24, 68, 4, '#d9343f')}${dot(40, 74, 3.500, '#3fc7a0')}${dot(56, 71, 4, '#d9343f')}${dot(73, 66, 3.500, '#ffc63a')}${dot(82, 60, 3, '#3fc7a0')}${dot(32, 44, 5, '#d9343f')}${dot(68, 43, 5, '#d9343f')}
    <path d="M22 4h56v25H22z" fill="#ffc63a"/><path d="M47 28h6v18h-6z" fill="#b97e08"/><text x="50" y="23.500" font-family="Chango" font-size="17" fill="${INK}" text-anchor="middle">1987</text>
    ${line('M84 40v22M84 40l12 10M84 40l-10 8M80 45q4 3 8-1M77 48q7 6 14 0', 1.500, '#8d95a8')}${line('M90 50v12', 1.200, '#8d95a8')}${dot(90, 65, 4, INK)}${line('M85 62l-3-2M85 66l-4 1M95 62l3-2M95 66l4 1', 1.500)}`,
  clown: `<path d="M50 2L30 16h40z" fill="none" stroke="#8a5522" stroke-width="3"/><rect x="6" y="12" width="88" height="86" rx="4" fill="#b97e08"/><rect x="10" y="16" width="80" height="78" rx="3" fill="#ffc63a"/><rect x="17" y="23" width="66" height="64" fill="#2d3a66"/>${[[13, 19], [87, 19], [13, 91], [87, 91]].map(([x, y]) => dot(x, y, 4, '#b97e08')).join('')}
    <path d="M28 87q4-14 22-14t22 14z" fill="#3fc7a0"/><path d="M34 74l8 8 8-7 8 7 8-8 2 9-10 4-8-5-8 5-10-4z" fill="#fff6e0"/>${[[27, 50], [25, 59], [32, 43], [73, 50], [75, 59], [68, 43]].map(([x, y]) => dot(x, y, 8, '#f2553d')).join('')}
    <ellipse cx="50" cy="55" rx="20" ry="22" fill="#fff"/><path d="M40 36l12-13 8 13z" fill="#ff8fb8"/>${dot(52, 24, 3.500, '#fff6e0')}<path d="M37 50l5-11 5 11-5 9zM53 50l5-11 5 11-5 9z" fill="#5cb8ff"/>${dot(42, 50, 3, INK)}${dot(58, 50, 3, INK)}${dot(50, 58, 6, '#d9343f')}
    <path d="M36 65q14 5 28 0-3 11-14 11t-14-11z" fill="#d9343f"/>${line('M39 68q11 3 22 0', 3, '#fff')}${line('M42 67.500v3M46 68.500v3M50 69v3M54 68.500v3M58 67.500v3', 1.200)}`,
  jumper: `<path d="M30 22L4 58l14 11 16-20zM70 22l26 36-14 11-16-20z" fill="#2f8f5f"/><path d="M4 58l14 11-4 5L0 63zM96 58L82 69l4 5 14-11z" fill="#f2553d"/><path d="M28 22q22 12 44 0l4 66H24z" fill="#3da56f"/><path d="M24 84h52v11H24z" fill="#f2553d"/>${line('M31 86v7M39 86v7M47 86v7M55 86v7M63 86v7M70 86v7', 2, '#a92c1c')}
    <path d="M36 21q14 14 28 0l-3-6q-11 7-22 0z" fill="#f2553d"/><path d="M58 66l28 18-7 13-28-16z" fill="#2f8f5f"/><path d="M83 80l8 5-9 15-8-5z" fill="#f2553d"/>
    ${line('M41 41l-6-9M38 37l-6 0M57 41l6-9M60 37l6 0', 3, '#fff6e0')}<path d="M37 45q12-10 24 0l-3 18q-9 8-18 0z" fill="#a0683c"/><path d="M38 46l-9-2 6 8zM60 46l9-2-6 8z" fill="#a0683c"/>${dot(44, 49, 4, '#fff')}${dot(54, 49, 4, '#fff')}${dot(45, 50, 1.900, INK)}${dot(53, 48, 1.900, INK)}${dot(49, 60, 5, '#ff2d2d')}
    ${line('M30 74l4-4 4 4 4-4 4 4', 2.500, '#fff6e0')}`,
  gnome: `<ellipse cx="50" cy="94" rx="36" ry="5" fill="#3d7a3a"/><path d="M30 82h17v12H24q0-8 6-12zM70 82H53v12h23q0-8-6-12z" fill="#4a2c10"/><path d="M26 60q24-14 48 0l4 25H22z" fill="#1f6fb0"/><path d="M22 76h56v7H22z" fill="${INK}"/><rect x="44" y="74" width="12" height="11" rx="2" fill="#ffc63a"/>
    ${line('M27 64l-6 12M73 64l6 12', 9, '#1f6fb0')}${dot(20, 79, 5, '#f2b48c')}${dot(80, 79, 5, '#f2b48c')}<path d="M30 40h40v14q-6 24-20 24T30 54z" fill="#fff6e0"/><path d="M33 38q17-9 34 0v11q-17 8-34 0z" fill="#f2b48c"/>
    <path d="M27 40Q38 6 60 1q-2 8 3 14 8 12 10 25-23-11-46 0z" fill="#f2553d"/>${line('M40 22q6-10 14-14', 3, '#ff9d8c')}${dot(43, 43, 3.200, '#fff')}${dot(57, 43, 3.200, '#fff')}${dot(43, 44, 1.800, INK)}${dot(57, 44, 1.800, INK)}${line('M37 38l9 3M63 38l-9 3', 3.500, '#d8cfb8')}<ellipse cx="50" cy="50" rx="7" ry="5.500" fill="#e8835e"/>
    <path d="M38 57q12-6 24 0-4 5-12 3-8 2-12-3z" fill="#d8cfb8"/>${line('M45 65q5-4 10 0', 2.500)}${line('M66 28l-5 4 3 4', 2, '#a92c1c')}`,
};

const svg = (art: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`;

/** A present without its paper, as big as its `font-size`. */
export const present = (gift: Gift, cls = '') => h('i.gift', { class: `gift ${cls}`, html: svg(ART[gift]), 'data-gift': gift });

export const captioned = (gift: Gift) => [present(gift), h('b', {}, NAMES[gift].label)];

const PAPERS = [['#5cb8ff', '#1f6fb0', '#ffc63a'], ['#3fc7a0', '#1d7f63', '#f2553d'], ['#ffc63a', '#b97e08', '#6a4fb3'], ['#9b6bf2', '#5a30ad', '#a8d84a'], ['#fff6e0', '#c9b98f', '#f2553d']];
const PATTERNS = [
  (c: string) => [[24, 54], [40, 72], [24, 84], [68, 58], [80, 76], [66, 88]].map(([x, y]) => dot(x, y, 4, c)).join(''),
  (c: string) => line('M14 60l22-14M14 76l28-18M20 92l22-16M60 60l22-14M60 76l28-18M62 92l24-16', 4, c),
  (c: string) => [[26, 58], [32, 80], [72, 60], [76, 82]].map(([x, y]) => `<path d="M${x} ${y - 7}l2 5 5 0-4 4 2 5-5-3-5 3 2-5-4-4 5 0z" fill="${c}"/>`).join(''),
];

/** A wrapped present. Its lid is a group of its own, so it can open. The number decides the paper. */
export function wrapped(number: number, cls = '') {
  const [paper, dark, ribbon] = PAPERS[number % PAPERS.length];
  return h('i.gift.wrapped', { class: `gift wrapped ${cls}`, html: svg(`<ellipse cx="50" cy="96" rx="44" ry="4" fill="#000" opacity=".25"/>
    <g class="gift-box"><rect x="10" y="40" width="80" height="55" rx="4" fill="${paper}"/>${PATTERNS[number % PATTERNS.length](dark)}<path d="M43 40h14v55H43z" fill="${ribbon}"/><path d="M10 40h80v6H10z" fill="#000" opacity=".18"/></g>
    <g class="gift-lid"><rect x="5" y="27" width="90" height="16" rx="4" fill="${paper}"/><path d="M5 38h90v5H5z" fill="${dark}" opacity=".45"/><path d="M43 27h14v16H43z" fill="${ribbon}"/>
    <path d="M50 27C34 26 22 16 28 9s20 4 22 18zM50 27c16-1 28-11 22-18s-20 4-22 18z" fill="${ribbon}" stroke="${INK}" stroke-opacity=".25" stroke-width="2"/><path d="M50 26l-12-3 7-4zM50 26l12-3-7-4z" fill="#000" opacity=".2"/><circle cx="50" cy="26" r="5" fill="${ribbon}" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/></g>`) });
}
