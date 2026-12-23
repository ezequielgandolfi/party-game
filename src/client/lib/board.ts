import type { SpaceType } from '../../games/board/boards.ts';
import type { ItemId } from '../../games/board/content.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const TOMATO = '#f2553d';
const SUN = '#ffc63a';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const PINK = '#ff8fb8';

const svg = (art: string, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
const icon = (cls: string, art: string) => h('i', { class: `bd-art ${cls}`, html: svg(art) });
const line = (d: string, color: string, width: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Norbert is on every coin, because he made them himself. */
const COIN = `<circle cx="50" cy="55" r="42" fill="#b87a0c"/><circle cx="50" cy="49" r="42" fill="${SUN}"/><circle cx="50" cy="49" r="33" fill="#ffd971"/>
  <path d="M50 21v9" stroke="#b87a0c" stroke-width="4"/><circle cx="50" cy="20" r="4" fill="#b87a0c"/><rect x="29" y="30" width="42" height="36" rx="9" fill="#b87a0c"/>
  <circle cx="41" cy="44" r="6.5" fill="#ffd971"/><circle cx="59" cy="44" r="6.5" fill="#ffd971"/><path d="M40 58h20" stroke="#ffd971" stroke-width="4" stroke-linecap="round"/>`;

const TROPHY = `<path d="M28 20H10q-2 32 24 36M72 20h18q2 32-24 36" fill="none" stroke="#d99512" stroke-width="7" stroke-linecap="round"/><path d="M24 10h52q2 50-26 56Q22 60 24 10z" fill="${SUN}"/>
  <path d="M33 16q0 30 11 40" fill="none" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round"/><path d="M44 64h12l3 14H41z" fill="#d99512"/><rect x="28" y="77" width="44" height="15" rx="4" fill="#6b3f22"/>
  <rect x="37" y="81" width="26" height="6" rx="2" fill="${SUN}"/><rect x="42" y="25" width="22" height="19" rx="5" fill="#d99512"/><circle cx="48.500" cy="33" r="3.300" fill="${PAPER}"/><circle cx="57.500" cy="33" r="3.300" fill="${PAPER}"/><path d="M53 18v7" stroke="#d99512" stroke-width="3"/>`;

const TRAP = `<path d="M8 66q42 22 84 0v12q-42 20-84 0z" fill="#6f7788"/><path d="M12 64l8-26 9 25 8-30 10 31 9-31 9 30 9-26 9 25q-36 14-71 2z" fill="#dfe5ee"/><ellipse cx="50" cy="71" rx="17" ry="7" fill="${TOMATO}"/><path d="M8 66q42 20 84 0" fill="none" stroke="#454c5c" stroke-width="6"/>`;

const BANANA = `<path d="M46 14q10-4 12 4l-3 14q22 14 36 50-22-4-36-24 0 20-10 32-12-14-9-34-12 22-32 24 8-34 38-50z" fill="${SUN}"/><path d="M46 14q10-4 12 4l-2 8H46z" fill="#7a5a1c"/>${line('M52 34q2 14-6 22M54 36q12 10 18 24M46 36q-14 8-22 24', '#d99512', 4)}`;

const ITEM_ART: Record<ItemId, string> = {
  double: `<rect x="6" y="30" width="52" height="52" rx="12" fill="${TOMATO}" transform="rotate(-12 32 56)"/><text x="31" y="68" font-family="Chango" font-size="30" fill="${PAPER}" text-anchor="middle" transform="rotate(-12 32 56)">3</text>
    <rect x="42" y="14" width="52" height="52" rx="12" fill="${PAPER}" transform="rotate(10 68 40)"/><text x="68" y="52" font-family="Chango" font-size="30" fill="${INK}" text-anchor="middle" transform="rotate(10 68 40)">9</text>`,
  remote: `<g transform="rotate(18 50 50)"><rect x="29" y="6" width="42" height="88" rx="12" fill="#3c4258"/><rect x="35" y="12" width="30" height="20" rx="5" fill="#9df0d2"/><text x="50" y="28" font-family="Chango" font-size="15" fill="${INK}" text-anchor="middle">10</text>
    <circle cx="50" cy="46" r="8" fill="${TOMATO}"/><g fill="${PAPER}"><circle cx="39" cy="62" r="4"/><circle cx="50" cy="62" r="4"/><circle cx="61" cy="62" r="4"/><circle cx="39" cy="73" r="4"/><circle cx="50" cy="73" r="4"/><circle cx="61" cy="73" r="4"/><circle cx="50" cy="84" r="4"/></g></g>`,
  ticket: `<g transform="rotate(-10 50 50)"><path d="M6 26h88v14a10 10 0 0 0 0 20v14H6V60a10 10 0 0 0 0-20z" fill="${SKY}"/><path d="M72 28v44" stroke="${PAPER}" stroke-width="4" stroke-dasharray="6 6"/><rect x="18" y="37" width="44" height="22" rx="6" fill="${TOMATO}"/>
    <path d="M23 41h10v8H23zM36 41h10v8H36zM49 41h9v8h-9z" fill="${PAPER}"/><circle cx="29" cy="60" r="5" fill="${INK}"/><circle cx="51" cy="60" r="5" fill="${INK}"/></g>`,
  magnet: `<g transform="rotate(-20 50 50)"><path d="M16 88V48a34 34 0 0 1 68 0v40H62V48a12 12 0 0 0-24 0v40z" fill="${TOMATO}"/><path d="M16 70h22v18H16zM62 70h22v18H62z" fill="#dfe5ee"/><path d="M25 46a25 25 0 0 1 14-20" stroke="#ff9d8c" stroke-width="6" fill="none" stroke-linecap="round"/></g>`,
  banana: BANANA,
  glove: `<path d="M30 92V66Q14 54 12 40q8-6 16 8V18q7-8 13 0v22V10q7-7 13 0v30-27q7-7 13 0v32-20q7-6 12 0v36q0 20-13 31z" fill="${MINT}"/><rect x="27" y="80" width="42" height="14" rx="5" fill="#1f8f70"/><path d="M34 58q12 10 32 2" fill="none" stroke="#1f8f70" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 62q-3 12 0 16 5-2 4-14zM76 62q0 16 5 18 5-6 1-20z" fill="#9df0d2"/>`,
  swap: `<path d="M14 40a37 37 0 0 1 64-14l9-9 2 31-31-3 10-9A25 25 0 0 0 28 43z" fill="${PINK}"/><path d="M86 60a37 37 0 0 1-64 14l-9 9-2-31 31 3-10 9a25 25 0 0 0 40-7z" fill="${SKY}"/>`,
  sandwich: `<path d="M8 74h84q0 14-12 14H20Q8 88 8 74z" fill="#d9a05b"/><path d="M4 66q10-8 20 0t20 0 20 0 20 0 12 0v8H4z" fill="#7fbf4d"/><path d="M12 54h76v12H12z" fill="#b6c94a"/><path d="M12 54h76l-14 14-12-8-14 14-14-12-10 6z" fill="${SUN}"/><path d="M10 54q0-34 40-34t40 34z" fill="#eab774"/>
    <circle cx="36" cy="38" r="5" fill="#fff"/><circle cx="58" cy="38" r="5" fill="#fff"/><circle cx="36" cy="39" r="2.400" fill="${INK}"/><circle cx="58" cy="39" r="2.400" fill="${INK}"/>${line('M38 50q9-7 18 0', INK, 3)}${line('M24 14q-5-5 0-10M48 12q-5-5 0-10M72 14q-5-5 0-10', '#9bd45f', 4)}`,
  umbrella: `<path d="M50 14v66q0 12 11 12t11-10" fill="none" stroke="#6b3f22" stroke-width="6" stroke-linecap="round"/><path d="M6 54Q8 14 50 12q42 2 44 42-8-9-15 0-7-9-14 0-8-9-15 0-7-9-15 0-7-9-14 0-7-9-15 0z" fill="#8f6bd6"/><path d="M35 54q0-28 15-42 15 14 15 42-8-9-15 0-7-9-15 0z" fill="#b99af0"/>`,
};

const EVENT_ART: Record<string, string> = {
  float: `<path d="M10 80q40 12 80 0" stroke="${PAPER}" stroke-width="3" fill="none" stroke-dasharray="4 7"/><g transform="rotate(-24 40 40)"><rect x="26" y="26" width="28" height="30" rx="4" fill="${TOMATO}"/><path d="M54 32q12 0 12 9t-12 9" fill="none" stroke="${TOMATO}" stroke-width="5"/></g><circle cx="62" cy="18" r="6" fill="#8a5a34"/><circle cx="76" cy="30" r="4" fill="#8a5a34"/><circle cx="70" cy="44" r="3" fill="#8a5a34"/>${line('M22 74V60M16 66l6-7 6 7M50 78V66M44 72l6-7 6 7M78 74V60M72 66l6-7 6 7', SKY, 4)}`,
  airlock: `<circle cx="50" cy="50" r="44" fill="#6f7788"/><circle cx="50" cy="50" r="33" fill="${INK}"/><g fill="${PAPER}"><circle cx="38" cy="38" r="2"/><circle cx="62" cy="34" r="1.500"/><circle cx="66" cy="62" r="2.200"/><circle cx="36" cy="64" r="1.500"/></g><path d="M50 17v66M17 50h66" stroke="#9aa3b5" stroke-width="5"/><circle cx="50" cy="50" r="12" fill="${TOMATO}"/><g fill="#c3ccd8"><circle cx="50" cy="11" r="3"/><circle cx="50" cy="89" r="3"/><circle cx="11" cy="50" r="3"/><circle cx="89" cy="50" r="3"/></g>`,
  captain: `<path d="M12 44q0-26 38-26t38 26l-8 16H20z" fill="${PAPER}"/><path d="M18 56h64v14H18z" fill="#2a4a9a"/><path d="M14 72q36-10 72 0-10 16-36 16T14 72z" fill="${INK}"/><circle cx="50" cy="50" r="12" fill="${SUN}"/><path d="M50 42l2.400 5.500 6 .5-4.500 4 1.400 6L50 55l-5.300 3 1.400-6-4.500-4 6-.5z" fill="#b87a0c"/>`,
  meteor: `<path d="M4 6l50 34M20 2l42 30M2 24l40 28" stroke="${TOMATO}" stroke-width="7" stroke-linecap="round"/><circle cx="64" cy="64" r="29" fill="#d99512"/><circle cx="62" cy="61" r="26" fill="${SUN}"/><circle cx="54" cy="54" r="6" fill="#d99512"/><circle cx="73" cy="66" r="8" fill="#d99512"/><circle cx="56" cy="74" r="4" fill="#d99512"/>`,
  cashier: `<path d="M22 72V40q0-32 28-32t28 32v32l-9-7-9 9-10-9-10 9-9-9z" fill="${PAPER}"/><circle cx="41" cy="36" r="5" fill="${INK}"/><circle cx="60" cy="36" r="5" fill="${INK}"/><ellipse cx="50" cy="50" rx="6" ry="7" fill="${INK}"/><rect x="12" y="70" width="76" height="24" rx="5" fill="${TOMATO}"/><rect x="20" y="75" width="30" height="8" rx="2" fill="#9df0d2"/><path d="M58 76h22M58 84h22" stroke="${PAPER}" stroke-width="4" stroke-dasharray="5 3"/>`,
  sample: `<ellipse cx="50" cy="76" rx="44" ry="12" fill="#c3ccd8"/><ellipse cx="50" cy="73" rx="36" ry="8" fill="#eef2f7"/><path d="M26 70q2-26 24-26t24 26z" fill="#7fbf4d"/><circle cx="42" cy="58" r="4" fill="#fff"/><circle cx="58" cy="58" r="4" fill="#fff"/><circle cx="42" cy="59" r="2" fill="${INK}"/><circle cx="58" cy="59" r="2" fill="${INK}"/><path d="M50 44V14" stroke="#8a5a34" stroke-width="3"/><path d="M50 14h26l-7 8 7 8H50z" fill="${TOMATO}"/>`,
  trolley: `<path d="M6 16h14l12 48h46" fill="none" stroke="#9aa3b5" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 26h70l-10 32H31z" fill="#dfe5ee"/><path d="M38 26l4 32M54 26v32M70 26l-4 32M26 42h61" stroke="#9aa3b5" stroke-width="3"/><circle cx="42" cy="36" r="6" fill="${TOMATO}"/><circle cx="66" cy="36" r="6" fill="${TOMATO}"/><path d="M42 48h24l-4 6h-6l-3-4-3 4h-5z" fill="${INK}"/><circle cx="38" cy="78" r="8" fill="${INK}"/><circle cx="72" cy="78" r="8" fill="${INK}"/>`,
  shelf: `<path d="M12 8h76v84H12z" fill="#8a5a34"/><path d="M18 14h64v20H18zM18 40h64v20H18zM18 66h64v20H18z" fill="#4a2f1c"/><path d="M24 18h10v16H24zM60 46h12v14H60z" fill="${TOMATO}"/><path d="M40 22h12v12H40zM24 72h14v14H24z" fill="${MINT}"/><path d="M60 16h10v18H60zM44 70h8v16h-8z" fill="${SKY}"/><circle cx="33" cy="52" r="8" fill="${SUN}"/>${line('M4 50h-1M96 40v20M90 44l7-7M90 56l7 7', PAPER, 4)}`,
  erupt: `<path d="M4 92l28-50h36l28 50z" fill="#6d4a5a"/><path d="M32 42h36l6 12-9 14-8-10-7 18-9-20-8 8-7-10z" fill="${TOMATO}"/><path d="M36 40q-4-16-18-18M50 38q0-20-2-30M62 40q4-16 18-20" stroke="${SUN}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="16" cy="18" r="6" fill="${TOMATO}"/><circle cx="48" cy="8" r="6" fill="${TOMATO}"/><circle cx="84" cy="18" r="7" fill="${TOMATO}"/>`,
  tourists: `<path d="M16 96q0-34 34-34t34 34z" fill="${PINK}"/><circle cx="50" cy="42" r="22" fill="#f3c39a"/><path d="M14 32q36-12 72 0-10 8-36 8t-36-8z" fill="${SUN}"/><path d="M30 28q2-22 20-22t20 22q-20-6-40 0z" fill="${SUN}"/><rect x="30" y="40" width="17" height="11" rx="5" fill="${INK}"/><rect x="53" y="40" width="17" height="11" rx="5" fill="${INK}"/><path d="M42 57q8 6 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="34" y="70" width="32" height="20" rx="4" fill="${INK}"/><circle cx="50" cy="80" r="7" fill="${SKY}"/>`,
  wave: `<path d="M2 92V70Q8 18 54 14q30 0 36 26-14-12-26-4-14 10-4 28 10 14 38 12v16z" fill="#1f8fc9"/><path d="M54 14q30 0 36 26-14-12-26-4-9 7-7 18-14-4-10-20 2-12 7-20z" fill="${PAPER}"/><path d="M12 84q12-36 26-44M26 90q8-18 16-26" stroke="#7fd0f5" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  parrot: `<path d="M38 88q-22-32-2-60 14-18 32-8 14 10 8 30-8 26-26 38z" fill="${TOMATO}"/><path d="M44 80q-14-22 0-40 16 4 14 22-4 14-14 18z" fill="${SKY}"/><path d="M36 88l-12 10M44 86l-4 12" stroke="${MINT}" stroke-width="7" stroke-linecap="round"/><path d="M70 24q20 0 18 18-10-8-20-4z" fill="${SUN}"/><circle cx="60" cy="28" r="7" fill="#fff"/><circle cx="62" cy="29" r="3.500" fill="${INK}"/>`,
};

export const SPACE_COLORS: Record<SpaceType, [top: string, side: string]> = {
  start: [PAPER, '#c9bfa5'], coins: ['#ffcf55', '#b87a0c'], lose: ['#f2553d', '#96281a'], trap: ['#6a55a8', '#372a63'], shop: ['#3fc7a0', '#1c7a60'],
  duel: ['#ff8a3c', '#a84c12'], event: ['#ff8fb8', '#b04a74'], wheel: [PAPER, '#c9bfa5'], warp: ['#5cb8ff', '#2368a8'],
};

const SPACE_ICONS: Record<SpaceType, string> = {
  start: `<path d="M34 78V20" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M36 20h38l-9 14 9 14H36z" fill="${TOMATO}"/>`,
  coins: `<g transform="translate(20 17) scale(.6)">${COIN}</g>`,
  lose: `<path d="M50 24v32M34 44l16 18 16-18" fill="none" stroke="${PAPER}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
  trap: `<g transform="translate(18 10) scale(.64)">${TRAP}</g>`,
  shop: `<path d="M26 40h48l-5 32H31z" fill="${PAPER}"/><path d="M38 46V34q0-12 12-12t12 12v12" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/><path d="M42 56q8 8 16 0" fill="none" stroke="#1c7a60" stroke-width="5" stroke-linecap="round"/>`,
  duel: `<path d="M28 24l36 38M72 24L36 62" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/><path d="M56 68l14-14M44 68L30 54" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M66 64l8 8M34 64l-8 8" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
  event: `<path d="M34 36q0-16 16-16t16 15q0 9-9 14-7 4-7 10" fill="none" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="73" r="6.500" fill="${PAPER}"/>`,
  wheel: [TOMATO, SUN, MINT, SKY, PINK, '#8f6bd6'].map((c, i) => {
    const at = (k: number) => `${50 + 30 * Math.cos((k * Math.PI) / 3)} ${47 + 30 * Math.sin((k * Math.PI) / 3)}`;
    return `<path d="M50 47L${at(i)}A30 30 0 0 1 ${at(i + 1)}z" fill="${c}"/>`;
  }).join('') + `<circle cx="50" cy="47" r="7" fill="${INK}"/>`,
  warp: `<ellipse cx="50" cy="47" rx="27" ry="27" fill="#17305c"/><path d="M50 47q4-7 10-2 5 9-6 14-15 3-20-10-2-18 16-22 22-1 27 19" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>`,
};

export const spaceSvg = (type: SpaceType) => {
  const [top, side] = SPACE_COLORS[type];
  return `<ellipse cx="50" cy="60" rx="47" ry="40" fill="#000" opacity=".25"/><path d="M4 47v9a46 40 0 0 0 92 0v-9z" fill="${side}"/><ellipse cx="50" cy="47" rx="46" ry="40" fill="${top}"/>
    <ellipse cx="50" cy="47" rx="40" ry="34" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>${SPACE_ICONS[type]}`;
};

export const spaceArt = (type: SpaceType) => icon('bd-space-art', spaceSvg(type));
export const itemArt = (id: ItemId) => icon('bd-item-art', ITEM_ART[id]);
export const eventArt = (id: string) => icon('bd-event-art', EVENT_ART[id]);
export const coinArt = () => icon('bd-coin', COIN);
export const trophyArt = () => icon('bd-trophy', TROPHY);
export const trapArt = () => icon('bd-trap-art', TRAP);
export const bananaArt = () => icon('bd-banana-art', BANANA);

/** The stand of each piece, in the order of the players. */
export const STANDS = ['#f2553d', '#3f8cff', '#3fc7a0', '#ffc63a', '#b66bf0', '#ff8fb8', '#8c5a2e', '#f4f0ff'];

/** The die goes up to 10, so it has numbers instead of dots. */
export const NUMBERS = Array.from({ length: 10 }, (_, i) =>
  `<text x="50" y="69" font-family="Chango" font-size="${i > 8 ? 44 : 58}" fill="${INK}" text-anchor="middle">${i + 1}</text>`);
