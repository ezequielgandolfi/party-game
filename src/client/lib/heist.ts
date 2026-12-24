import type { LootKind } from '../../games/heist/view.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../tv/palette.ts';

const svg = (box: string, body: string) =>
  `<svg viewBox="${box}" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

/** One for each seat, for the aim and everything else that belongs to a person. */
export const TINTS = [SUN, SKY, PINK, MINT, '#ff8a5c', '#c3a2ff', '#b6e35a', '#fff6e0', '#4fe0e8', '#ff6b7f'];

const note = (value: number, light: string, dark: string) => svg('0 0 100 80', `<path d="M10 24l76-12 6 38-76 12z" fill="${dark}"/><path d="M6 28h84v42H6z" fill="${light}"/>
  <path d="M13 35h70v28H13z" fill="none" stroke="${dark}" stroke-width="2.5"/><path d="M42 28h13v42H42z" fill="${PAPER}" stroke-width="2"/>
  <text x="48" y="59" font-family="Chango" font-size="27" text-anchor="middle" fill="${INK}" stroke="${PAPER}" stroke-width="7" paint-order="stroke">$${value}k</text>`);

const CROWN = '<path d="M24 44q0-34 16-36 10 8 20 0 16 2 16 36z" fill="#3a3350"/><path d="M23 38q27 9 54 0v10q-27 9-54 0z" fill="#f2553d"/><path d="M4 50q14-8 20-5 26 10 52 0 6-3 20 5-10 16-46 16T4 50z" fill="#4d4569"/>';

export const lootArt: Record<LootKind, string> = {
  note5: note(5, '#a9d8c0', '#4e9276'),
  note10: note(10, '#7fd6a6', '#2f8f69'),
  note20: note(20, '#ffd76a', '#b9821a'),
  diamond: svg('0 0 100 80', '<path d="M26 10h48l20 23-44 42L6 33z" fill="#7fe3ff"/><path d="M26 10l12 23 12-23 12 23 12-23M38 33l12 42 12-42" fill="#c9f5ff"/><path d="M6 33h88" fill="none"/><path d="M84 6v12M78 12h12" stroke="#fff" stroke-width="4"/>'),
  painting: svg('0 0 100 80', `<path d="M8 6h84v68H8z" fill="#d99b2b"/><path d="M17 15h66v50H17z" fill="#8fc7d8"/><path d="M17 50q20-14 34-4t32-8v27H17z" fill="#6b9a54" stroke-width="2"/>
    <path d="M36 65q-4-14 6-17-8-6-5-18 4-11 14-11t14 11q3 12-5 18 11 3 7 17z" fill="#f2c39b"/><path d="M36 34q-2-19 15-19t15 19q-6-10-15-9t-15 9z" fill="#5a3b28" stroke-width="2"/><path d="M45 35v2M57 35v2" stroke-width="4"/><path d="M40 43q5-5 11 0 6-5 11 0-2 4-11 1-9 3-11-1z" fill="${INK}" stroke-width="1.5"/>`),
  kit: svg('0 0 100 80', '<path d="M36 18V9q0-4 4-4h20q4 0 4 4v9" fill="none" stroke-width="6"/><path d="M8 18h84v54H8z" fill="#fff6e0"/><path d="M8 18h84v10H8z" fill="#e4d8bb"/><path d="M42 33h16v11h11v14H58v11H42V58H31V44h11z" fill="#f2553d"/>'),
  bullet: svg('0 0 100 80', `<path d="M10 28h34v26H10z" fill="#8d9bb0"/><path d="M44 30l5 22 5-22 5 22 5-22" fill="none" stroke-width="4.5"/><path d="M62 24q0-14 16-12 18 3 18 26 0 24-18 24H70q-10 0-9-12z" fill="${TOMATO}"/><path d="M62 24q7 8 18 5" fill="none"/>`),
  hat: svg('0 0 100 80', `<g transform="translate(0 6)">${CROWN}</g>`),
};

/** Drawn over an avatar, in its 200x210 box. */
export const HAT = `<svg viewBox="0 0 200 210" aria-hidden="true"><g transform="translate(28 -52) scale(1.45)" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${CROWN}</g></svg>`;

export const GLOVE = svg('0 0 60 56', `<path d="M4 16h13v26H4z" fill="${PAPER}"/><path d="M17 12Q22 3 36 4q20 2 20 24 0 23-20 24H26q-10 0-9-12z" fill="${TOMATO}"/><path d="M18 24q12 10 22-1 3-10-8-10-10 0-14 6" fill="#ff8064"/>`);
export const SPRING = `<svg viewBox="0 0 200 30" preserveAspectRatio="none"><path d="M0 15${Array.from({ length: 20 }, (_, i) => `L${i * 10 + 5} ${i % 2 ? 27 : 3}`).join('')}L200 15" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M0 15${Array.from({ length: 20 }, (_, i) => `L${i * 10 + 5} ${i % 2 ? 27 : 3}`).join('')}L200 15" fill="none" stroke="#c3cedb" stroke-width="3.4" stroke-linejoin="round"/></svg>`;

const hand = '<circle cx="24" cy="50" r="12" fill="#fff6e0"/><path d="M22 41q8 1 11 5M20 52q7-1 12 2" fill="none" stroke-width="2.5"/>';
const gun = (body: string) => svg('0 0 120 70', body + hand);
/** Silly guns that point to the right, with the end of the barrel at 116, 26. */
export const GUNS = [
  // A water pistol
  gun(`<path d="M16 28h20l-4 34H12z" fill="#ff9a3c"/><path d="M8 14h78l8 6h20v12H92l-6 6H40q-3 8-12 4L8 34z" fill="${MINT}"/><path d="M36 2h36v12H36z" fill="#bfeeff"/><path d="M44 2v12M106 18v16" fill="none"/><path d="M22 20h34" stroke="${PAPER}" stroke-width="4"/>`),
  // A banana
  gun(`<path d="M10 62q-6-34 22-46 30-10 84 2l-2 14q-44-2-62 8-20 10-26 26z" fill="${SUN}"/><path d="M26 30q24-14 82-6" fill="none" stroke="#c98d10"/><path d="M112 16l6-3v20l-5-2zM10 62l16 4-3 4-12-3z" fill="#7a4b22"/>`),
  // A trumpet
  gun('<path d="M18 30h18l-6 32H12z" fill="#7a4b22"/><path d="M6 20h70q22 0 40-16v44Q98 32 76 32H6z" fill="#ffcf55"/><path d="M38 20V6M52 20V6M66 20V6" stroke-width="7"/><path d="M34 5h8M48 5h8M62 5h8" stroke="#f2553d" stroke-width="6"/>'),
  // A hair dryer
  gun(`<path d="M20 30h18l-2 34H16z" fill="#b8447a"/><circle cx="40" cy="24" r="22" fill="${PINK}"/><path d="M52 10h48l16-4v40l-16-4H56z" fill="${PINK}"/><path d="M100 8v34" fill="none"/><path d="M31 15l18 18M49 15L31 33" stroke="${PAPER}" stroke-width="4"/>`),
  // A rocket
  gun(`<path d="M20 30h18l-5 32H14z" fill="#66758c"/><path d="M4 8l22 6v24L4 44l8-18z" fill="${TOMATO}"/><path d="M22 10h72q16 6 22 16-6 10-22 16H22z" fill="#eaf6ff"/><circle cx="62" cy="25" r="9" fill="${SKY}"/><path d="M92 10q8 16 0 32" fill="none"/>`),
];

/** What each wound leaves behind, drawn over an avatar: soot, plasters, and a bandage with a lump. */
export const WOUND_ART = [
  '<path d="M34 118q-10-22 12-28 4-18 22-10 18-6 20 12 16 10 2 24 0 18-20 14-20 10-36-12z" fill="#2a2430" opacity=".72"/><path d="M50 100q14-8 28 2M46 112q12 8 26 2" stroke="#2a2430" stroke-width="5" opacity=".6"/><path d="M30 60l-12-10M44 48l-6-16" stroke="#8d95a8" stroke-width="6" stroke-linecap="round"/>',
  '<g stroke="#a87a4a" stroke-width="3"><rect x="112" y="126" width="62" height="22" rx="10" fill="#f2c79b" transform="rotate(-24 143 137)"/><rect x="112" y="126" width="62" height="22" rx="10" fill="#f7d7b4" transform="rotate(58 143 137)"/></g><g fill="#ffc63a" stroke="#1d1a2f" stroke-width="3"><path class="heist-star" d="M160 24l6 13 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2z"/><path class="heist-star" d="M36 6l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z"/></g>',
].map((art) => `<svg viewBox="0 0 200 210" aria-hidden="true">${art}</svg>`);

export const PLASTER = svg('0 0 40 40', '<rect x="1" y="12" width="38" height="16" rx="8" fill="#ff9d6b" transform="rotate(-40 20 20)"/><path d="M15 25l10-10" stroke="#fff6e0" stroke-width="7"/>');
export const FEATHER = svg('0 0 40 40', '<path d="M5 36q2-16 12-25Q26 3 36 4q2 12-7 21-9 8-18 6z" fill="#fff6e0"/><path d="M5 36L28 12M17 24l-1-8M22 18l9 1" fill="none" stroke-width="2.4"/>');
export const GEM = svg('0 0 40 40', '<path d="M11 6h18l9 11-18 19L2 17z" fill="#7fe3ff"/><path d="M2 17h36M11 6l9 30 9-30" fill="none" stroke-width="2"/>');
export const FRAME = svg('0 0 40 40', '<path d="M3 5h34v30H3z" fill="#d99b2b"/><path d="M9 11h22v18H9z" fill="#8fc7d8"/><path d="M9 25q8-8 13-2t9-2v8H9z" fill="#6b9a54" stroke-width="1.5"/>');
export const SHEET = svg('0 0 40 40', `<path d="M6 36V18Q6 3 20 3t14 15v18l-5-4-4 4-5-4-5 4-4-4z" fill="#eaf6ff"/><circle cx="15" cy="17" r="2.5" fill="${INK}"/><circle cx="25" cy="17" r="2.5" fill="${INK}"/><path d="M17 24q3 4 6 0" fill="none"/>`);

/** The sheet of a ghost, around the face of its avatar. */
export const GHOST = '<svg viewBox="0 0 200 210" aria-hidden="true"><path fill-rule="evenodd" d="M8 226V96Q8-8 100-8t92 104v130l-24-20-22 20-23-20-23 20-23-20-22 20-23-20zM100 44c-42 0-62 20-62 56s22 68 62 68 62-32 62-68-20-56-62-56z" fill="#eaf6ff" stroke="#8fb0cc" stroke-width="5" opacity=".94"/></svg>';
/** In front of whoever ducks. */
export const CRATE = svg('0 0 200 130', '<path d="M8 10h184v116H8z" fill="#a8703c"/><path d="M8 10h184v20H8zM8 106h184v20H8z" fill="#c78a4e"/><path d="M8 10h22v116H8zM170 10h22v116h-22z" fill="#c78a4e"/><path d="M32 104L160 32l8 0v10L44 106z" fill="#c78a4e"/><path d="M19 20v.5M181 20v.5M19 116v.5M181 116v.5" stroke-width="7"/>');

const flagWith = (text: string, fill: string, ink: string) => svg('0 0 170 120', `<path d="M14 118V8" stroke-width="8"/><path d="M14 118V8" stroke="#d9a86c" stroke-width="3"/><path d="M18 10q38-12 72 2t70 0v56q-34 12-70 0t-72 0z" fill="${fill}"/><text x="89" y="54" font-family="Chango" font-size="34" text-anchor="middle" fill="${ink}" stroke="none">${text}</text>`);
export const CLICK_FLAG = flagWith('CLICK', PAPER, TOMATO);
export const BOO = svg('0 0 170 120', `<path d="M20 116V52Q22 4 84 4t66 48v64l-18-12-16 12-16-12-16 12-16-12-16 12-16-12z" fill="#c9f7d8"/><circle cx="62" cy="42" r="7" fill="${INK}"/><circle cx="106" cy="42" r="7" fill="${INK}"/><text x="84" y="92" font-family="Chango" font-size="36" text-anchor="middle" fill="#1f6b4a" stroke="none">BOO</text>`);
export const POW = svg('0 0 200 200', `<path d="M100 6l18 42 40-28-8 48 46 2-38 32 34 34-48 0 6 48-38-28-22 40-16-44-44 22 14-46-46-10 40-26-26-40 48 8z" fill="${SUN}"/><path d="M100 44l10 26 26-14-6 28 26 6-24 16 14 24-28-4-4 26-18-20-20 18-2-28-28 2 18-22-22-18 28-6-6-26 24 14z" fill="${PAPER}" stroke-width="2"/>`);

const crate = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0h200v180H0z" fill="#5c4230"/>
  <path d="M0 0h200v24H0zM0 156h200v24H0zM0 0h24v180H0zM176 0h24v180h-24z" fill="#76563c"/><path d="M24 150L160 24h16v14L42 156H24z" fill="#76563c"/></g>`;

/** The warehouse at night, for the whole TV. */
export const warehouse = () => `<svg viewBox="0 0 1920 1080" aria-hidden="true"><defs>
  <radialGradient id="heist-light" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".62"/><stop offset=".55" stop-color="#e79a4c" stop-opacity=".26"/><stop offset="1" stop-color="#e79a4c" stop-opacity="0"/></radialGradient>
  <linearGradient id="heist-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1a33"/><stop offset="1" stop-color="#3a3151"/></linearGradient></defs>
  <path d="M0 0h1920v400H0z" fill="url(#heist-wall)"/>
  <path d="${Array.from({ length: 48 }, (_, i) => `M${i * 40 + 20} 0v400`).join('')}" stroke="#15142a" stroke-width="5" opacity=".5"/>
  <path d="M0 400h1920v680H0z" fill="#41303a"/>
  <path d="${[-9, -7, -5, -3, -1, 1, 3, 5, 7, 9].map((i) => `M${960 + i * 130} 400L${960 + i * 420} 1080`).join('')}M0 470H1920M0 570H1920M0 710H1920M0 890H1920" stroke="#32242f" stroke-width="5" fill="none"/>
  <g stroke="#100f20" stroke-width="7" stroke-linejoin="round"><path d="M70 172h270v170H70z" fill="#29406e"/><circle cx="262" cy="222" r="34" fill="#fff3c4" stroke="none"/><circle cx="247" cy="214" r="30" fill="#29406e" stroke="none"/><path d="M160 172v170M250 172v170M70 257h270" fill="none"/></g>
  <path d="M70 342l270 0 190 130H200z" fill="#7f9bd8" opacity=".1"/>
  <g stroke="#120f1e" stroke-width="7" stroke-linejoin="round">
    <path d="M1490 190q4-24 30-24h260q26 0 30 24l14 250h-348z" fill="#b8473a"/><path d="M1524 200h252l8 190h-268z" fill="#191526"/><path d="M1560 388v-62h60v62zM1626 388v-90h66v90zM1700 388v-54h52v54z" fill="#6b4c35" stroke-width="5"/>
    <path d="M1522 200l-92-24-8 236 96-18z" fill="#cf5746"/><path d="M1778 200l92-24 8 236-96-18z" fill="#cf5746"/><path d="M1444 198l58 14-4 70-58-6zM1856 198l-58 14 4 70 58-6z" fill="#8fb6d8"/>
    <path d="M1476 438h348v22h-348z" fill="#7a2b24"/><path d="M1504 460h56v42h-56zM1740 460h56v42h-56z" fill="#15121f"/><circle cx="1490" cy="418" r="11" fill="${SUN}" stroke-width="4"/><circle cx="1810" cy="418" r="11" fill="${SUN}" stroke-width="4"/>
    <g stroke-width="5">${crate(396, 262, 0.95)}${crate(566, 312, 0.66)}${crate(430, 128, 0.72)}</g>
    <g stroke-width="6">${crate(-60, 870, 1.35)}${crate(1690, 880, 1.15)}</g></g>
  <ellipse cx="960" cy="510" rx="900" ry="440" fill="url(#heist-light)"/></svg>`;

export const LAMP = svg('0 0 300 260', '<path d="M150 0v130" stroke-width="7"/><path d="M60 196q14-70 90-70t90 70z" fill="#3fc7a0"/><path d="M88 184q12-40 52-44" fill="none" stroke="#b9f2df" stroke-width="7"/><path d="M118 197h64q-4 30-32 30t-32-30z" fill="#fff3c4"/>');
