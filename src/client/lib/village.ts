import type { Power, Role, Side } from '../../games/village/view.ts';

const INK = '#1d1a2f';
const CREAM = '#fff6e0';
const BEAK = '#ff9a3c';
export const GREEN = '#3f8f4e';
export const PURPLE = '#7b41b3';

const svg = (box: string, art: string) => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
const shift = (x: number, y: number, size: number, art: string, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;

/** In a 100x100 box. */
const teapot = `<g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M70 48c18-8 22 20 2 22" fill="none" stroke-width="10"/><path d="M70 48c18-8 22 20 2 22" fill="none" stroke="${CREAM}" stroke-width="4"/>
  <path d="M32 66C20 62 24 48 13 45l5-7c14 2 13 14 22 16z" fill="${CREAM}"/><path d="M28 56c0-14 10-20 23-20s23 6 23 20-8 22-23 22-23-8-23-22z" fill="${CREAM}"/>
  <path d="M36 38c2-8 28-8 30 0z" fill="${CREAM}"/><circle cx="51" cy="28" r="4" fill="${BEAK}"/><path d="M44 60c4-7 12-3 7 4-5-7 3-11 7-4 2 5-7 9-7 9s-9-4-7-9z" fill="#e0563f" stroke="none"/></g>`;

const gooseHead = `<g stroke-linecap="round" stroke-linejoin="round"><path d="M52 34C70 44 54 62 68 88" fill="none" stroke="${INK}" stroke-width="29"/>
  <path d="M34 26L9 37q-3 5 3 7l26 4z" fill="${BEAK}" stroke="${INK}" stroke-width="4"/><circle cx="48" cy="33" r="17" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>
  <path d="M52 34C70 44 54 62 68 88" fill="none" stroke="${CREAM}" stroke-width="22"/><path d="M12 41l20 0" stroke="${INK}" stroke-width="3"/>
  <circle cx="44" cy="32" r="5" fill="${INK}"/><path d="M36 24l13 4" stroke="${INK}" stroke-width="4"/></g>`;

const star = Array.from({ length: 20 }, (_, i) => {
  const r = i % 2 ? 40 : 49;
  const a = (Math.PI * i) / 10;
  return `${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`;
}).join('L');

/** A round teapot or a spiky goose, so nobody needs the colours. */
export const SEAL: Record<Side, string> = {
  village: svg('0 0 100 100', `<circle cx="50" cy="50" r="48" fill="${GREEN}"/><circle cx="50" cy="50" r="41" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-dasharray="5 4"/>${teapot}`),
  goose: svg('0 0 100 100', `<path d="M${star}z" fill="${PURPLE}"/>${shift(11, 9, 0.8, gooseHead)}`),
};
export const SIDE_NAMES: Record<Side, string> = { village: 'Village law', goose: 'Goose law' };
export const ROLE_NAMES: Record<Role, string> = { villager: 'Villager', friend: 'Friend of the goose', gander: 'The Grand Gander' };

const hat = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M26 70L22 20q28-12 56 0l-4 50z" fill="#5650a3"/><path d="M25 52l50 0-1 18H26z" fill="#e0563f"/><ellipse cx="50" cy="72" rx="44" ry="11" fill="#5650a3"/>
  <circle cx="50" cy="61" r="9" fill="#ffc63a"/></g>`;
const quill = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M22 84C26 50 44 18 84 10c2 34-20 58-52 62z" fill="${CREAM}"/><path d="M14 92C28 62 44 40 70 24" fill="none"/><path d="M60 28l4 18M46 42l6 16" fill="none"/></g>`;
const flame = `<path d="M50 6c4 22 30 28 30 56 0 20-14 32-30 32S20 82 20 62c0-14 8-20 10-32 8 4 10 10 12 16 6-10 10-24 8-40z" fill="#f2553d" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 50c2 12 14 14 14 28 0 8-6 12-14 12s-14-4-14-12c0-12 12-16 14-28z" fill="#ffc63a"/>`;
const suitcase = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M36 34v-12h28v12" fill="none" stroke-width="7"/><rect x="10" y="32" width="80" height="54" rx="8" fill="#b5713a"/><path d="M26 32v54M74 32v54" stroke-width="7" stroke="#7a4722"/><circle cx="50" cy="60" r="10" fill="${CREAM}"/><path d="M45 60h10" stroke-width="3"/></g>`;
const nest = `<g stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="32" cy="46" rx="13" ry="18" fill="${CREAM}"/><ellipse cx="68" cy="46" rx="13" ry="18" fill="${CREAM}"/><ellipse cx="50" cy="42" rx="14" ry="20" fill="#ffd96b"/>
  <path d="M8 52q42 22 84 0-2 38-42 38T8 52z" fill="#9a6b3b"/><path d="M16 66l24 10M30 82l26-14M52 84l30-20M66 82l-22-22" fill="none" stroke="#5f3d1c"/></g>`;
const lens = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M64 64l24 24" stroke-width="15"/><path d="M64 64l24 24" stroke="#b5713a" stroke-width="8"/><circle cx="42" cy="42" r="31" fill="#cfeaff"/>
  <path d="M28 60c2-20 12-34 30-38 2 18-8 30-24 32z" fill="${CREAM}" stroke-width="3"/><path d="M26 62C32 48 42 36 52 30" fill="none" stroke-width="3"/></g>`;

export const HAT = svg('0 0 100 100', hat);
export const QUILL = svg('0 0 100 100', quill);
export const FLAME = svg('0 0 100 100', flame);
export const SUITCASE = svg('0 0 100 100', suitcase);
export const POWER_ART: Record<Power, string> = { inspect: svg('0 0 100 100', lens), peek: svg('0 0 100 100', nest), hat: HAT, banish: SUITCASE };

export const YES = svg('0 0 60 60', `<circle cx="30" cy="30" r="27" fill="${CREAM}"/><path d="M16 31l10 11 19-23" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`);
export const NO = svg('0 0 60 60', `<rect x="5" y="5" width="50" height="50" rx="8" fill="${INK}" stroke="${CREAM}" stroke-width="4"/><path d="M19 19l22 22M41 19L19 41" stroke="${CREAM}" stroke-width="8" stroke-linecap="round"/>`);
export const NOT_GANDER = svg('0 0 100 100', `<circle cx="50" cy="50" r="46" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${shift(18, 14, 0.7, gooseHead)}<path d="M20 80L80 20" stroke="${INK}" stroke-width="15"/><path d="M20 80L80 20" stroke="#f2553d" stroke-width="8"/>`);

/** The closed side of everything secret: the same for everybody. */
export const ENVELOPE = svg('0 0 100 100', `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><rect x="6" y="20" width="88" height="62" rx="6" fill="${CREAM}"/><path d="M8 24l42 34 42-34M8 80l32-28M92 80L60 52" fill="none"/><circle cx="50" cy="56" r="13" fill="#e0563f"/></g>`);
export const CARD_BACK = svg('0 0 100 140', `<rect x="3" y="3" width="94" height="134" rx="10" fill="#a8763f" stroke="${INK}" stroke-width="5"/><rect x="13" y="13" width="74" height="114" rx="5" fill="none" stroke="${CREAM}" stroke-width="3"/><path d="M50 36l22 34-22 34-22-34z" fill="${CREAM}"/><path d="M50 52l12 18-12 18-12-18z" fill="#a8763f"/>`);

/** The Goose itself, in a 300x360 box, on its pedestal. */
const goose = `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M60 300h180l16 56H44z" fill="#6f6a86"/><path d="M118 292l-8 14M176 292l8 14" stroke="${BEAK}" stroke-width="14"/>
  <path d="M150 292c-74 0-108-34-104-78 2-22 16-34 30-28 14-40 58-50 84-34 22 14 38 14 58-6 14 80-6 146-68 146z" fill="${CREAM}"/>
  <path d="M96 214c30 34 78 32 104-6 0 44-28 60-56 58s-46-20-48-52z" fill="#e6d8b8"/>
  <path d="M128 176c-30-40-10-70-22-104-6-34 40-48 54-18 14 34-14 66 12 106z" fill="${CREAM}"/>
  <path d="M106 58L52 74q-6 8 4 12l54 8z" fill="${BEAK}"/><path d="M60 80l44-2" stroke-width="4"/>
  <path d="M104 34l4-32 16 16 12-20 10 20 18-12-6 32q-28-12-54-4z" fill="#ffc63a"/></g>
  <circle class="village-eye" cx="126" cy="62" r="9" fill="${INK}"/><path d="M110 46l24 8" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
export const IDOL = svg('0 0 300 360', goose);

const candle = (x: number, y: number, from: number, tall = 60) => `<g data-from="${from}" transform="translate(${x} ${y})"><circle class="village-glow" cy="${-tall - 16}" r="60" fill="#ffc63a" opacity=".22"/><path d="M-11 0v${-tall}q11-7 22 0V0z" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>
  <path d="M-11 ${-tall + 4}q3 18 7 4 4 26 8 2 4 12 7-4" fill="#e6d8b8"/><path class="village-flame" d="M0 ${-tall - 36}q13 20 0 32-13-12 0-32z" fill="#ffb02e" stroke="#f2553d" stroke-width="3"/><path d="M-20 0h40v10h-40z" fill="#b5873a" stroke="${INK}" stroke-width="4"/></g>`;
const robe = (x: number, from: number, color: string) => `<g data-from="${from}" transform="translate(${x} 60)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M0-14v18" stroke-width="8"/><path d="M0 0c-24 4-34 30-32 54l-22 130q54 20 108 0L32 54C34 30 24 4 0 0z" fill="${color}"/><path d="M0 20c-14 4-18 22-16 36q16 10 32 0c2-14-2-32-16-36z" fill="#120f20"/><path d="M-10 68l-14 114M10 68l14 114" fill="none" opacity=".5"/></g>`;
const print = (x: number, y: number, turn: number, from: number) => `<path data-from="${from}" transform="translate(${x} ${y}) rotate(${turn})" d="M0 26C-4 8-22-4-28-22l16 6 12-18 12 18 16-6C22-4 4 8 0 26z" fill="#2a1a12" opacity=".5"/>`;
const eyesIn = (x: number, y: number, from: number) => `<g data-from="${from}" transform="translate(${x} ${y})"><g class="village-eyes"><circle cx="-14" r="8" fill="#ffd84d"/><circle cx="14" r="8" fill="#ffd84d"/><circle cx="-13" r="3" fill="${INK}"/><circle cx="15" r="3" fill="${INK}"/></g></g>`;

/** The hall on the TV. What has `data-from` only shows from that number of goose laws. */
export const HALL = svg('0 0 1920 1080', `
  <path d="M0 0h1920v700H0z" fill="#8e9a5e"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 124 - 8} 0h52v700h-52z" fill="#98a468"/>`).join('')}
  <path data-from="1" d="M0 0h1920v700H0z" fill="#3b2a5c" opacity=".3"/><path data-from="3" d="M0 0h1920v700H0z" fill="#2a1546" opacity=".42"/><path data-from="5" d="M0 0h1920v700H0z" fill="#3a0f2a" opacity=".45"/>
  <path d="M0 560h1920v150H0z" fill="#6b4630"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 152 + 12} 582h124v104H${i * 152 + 12}z" fill="#7b5238" stroke="#54351f" stroke-width="5"/>`).join('')}<path d="M0 546h1920v20H0z" fill="#8f6342"/>
  <path d="M0 706h1920v374H0z" fill="#a67a4c"/><path d="M0 760h1920M0 830h1920M0 920h1920M0 1020h1920" stroke="#8b6238" stroke-width="5"/><path d="M200 706l-120 374M560 706l-80 374M960 706v374M1360 706l80 374M1720 706l120 374" stroke="#8b6238" stroke-width="4"/>
  <path data-from="3" d="M0 706h1920v374H0z" fill="#2a1546" opacity=".34"/>
  <g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M800 306V130q0-126 160-126t160 126v176z" fill="#7fc4e8"/><g stroke="none"><path data-from="1" d="M804 302V130q0-122 156-122t156 122v172z" fill="#6a5a9c"/><path data-from="3" d="M804 302V130q0-122 156-122t156 122v172z" fill="#3a2458"/><path data-from="5" d="M804 302V130q0-122 156-122t156 122v172z" fill="#7a1f3a"/>
  <circle cx="1054" cy="92" r="30" fill="#ffe08a"/><path d="M804 302v-46q70-34 156-20t156-10v76z" fill="#4c8a4a"/><path d="M860 264q44-10 92 0t92-4" stroke="#7fc4e8" stroke-width="12" fill="none"/></g></g>
  <g class="village-idol"><g transform="translate(870 88) scale(.6)">${goose}</g></g>
  <path d="M800 306V130q0-126 160-126t160 126v176z" fill="none" stroke="#5a3822" stroke-width="18"/><path d="M780 300h360v22H780z" fill="#8f6342" stroke="${INK}" stroke-width="5"/>
  <path d="M500 44h270M1150 44h270" stroke="#5a3822" stroke-width="12" stroke-linecap="round"/>
  <g transform="translate(560 58)"><path d="M0 0q20 40 60 40t60-40q20 40 60 40" fill="none" stroke="${CREAM}" stroke-width="4"/>${[18, 60, 102, 140].map((x, i) => `<path d="M${x - 14} ${[24, 40, 24, 24][i]}h28l-14 30z" fill="${['#f2553d', '#ffc63a', '#3fc7a0', '#5cb8ff'][i]}"/>`).join('')}</g>
  ${robe(560, 2, '#4b2a78')}${robe(1230, 3, '#5a2f8c')}${robe(690, 4, '#3d2263')}${robe(1360, 5, '#6b2f5c')}
  ${candle(815, 300, 1, 44)}${candle(1105, 300, 2, 56)}${candle(1470, 760, 3, 96)}${candle(450, 770, 3, 84)}${candle(400, 790, 4, 60)}${candle(1530, 786, 4, 66)}${candle(1580, 800, 5, 100)}${candle(340, 806, 5, 110)}
  ${print(620, 960, 30, 2)}${print(720, 1000, 24, 2)}${print(1240, 950, -20, 3)}${print(1350, 1010, -34, 3)}${eyesIn(90, 640, 4)}${eyesIn(1810, 660, 4)}${eyesIn(1700, 630, 5)}${eyesIn(220, 625, 5)}`);

/** Not one leg is as long as the others. */
export const TABLE = svg('0 0 920 470', `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M190 300l-30 160h40l40-150zM700 300l46 142h40l-40-160zM430 340l-8 128h44l8-128z" fill="#6b4426"/>
  <path d="M30 226c0 110 190 176 430 176s430-66 430-176l-4 34c-10 104-200 168-428 168S36 364 32 260z" fill="#7a4d2b"/><path d="M460 22C700 14 892 96 890 210S716 392 462 396 26 330 30 216 220 30 460 22z" fill="#c08a52"/></g>
  <path d="M460 48c216-6 398 62 398 160S690 366 462 370 60 312 62 214 244 54 460 48z" fill="none" stroke="#a06f3c" stroke-width="5"/><path d="M130 160q60-30 120-22M640 330q90-10 140-60M700 90l40 22" stroke="#a06f3c" stroke-width="6" stroke-linecap="round" fill="none"/>`);

/** Over an avatar, in its 200x210 box. */
export const HOOD = svg('0 0 200 210', `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M100-14C44 0 22 60 26 104L4 214h192l-22-110C178 60 156 0 100-14z" fill="#4b2a78"/><path d="M100 22c-34 6-48 44-46 78 0 30 20 44 46 44s46-14 46-44c2-34-12-72-46-78z" fill="#120f20"/><path d="M78 150l-20 62M122 150l20 62" fill="none" opacity=".5"/></g>
  <g class="village-peep"><circle cx="82" cy="88" r="10" fill="#fff"/><circle cx="118" cy="88" r="10" fill="#fff"/><circle cx="84" cy="90" r="4" fill="${INK}"/><circle cx="116" cy="90" r="4" fill="${INK}"/></g>`);
export const MASK: Record<Role, string> = {
  villager: svg('0 0 200 210', `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M10 34q90-26 180 0-6 18-90 18T10 34z" fill="#e5b95a"/><path d="M58 30q4-46 42-46t42 46q-42 12-84 0z" fill="#e5b95a"/><path d="M58 22q42 12 84 0" fill="none" stroke="#e0563f" stroke-width="10"/></g>`),
  friend: svg('0 0 200 210', `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M22 128q78-10 156 0" fill="none" stroke-width="6"/><path d="M62 126q38-26 76 0l-12 34q-26 16-52 0z" fill="${BEAK}"/><path d="M66 142q34 14 68 0" fill="none"/><circle cx="90" cy="130" r="3" fill="${INK}"/><circle cx="110" cy="130" r="3" fill="${INK}"/></g>`),
  gander: svg('0 0 200 210', `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M48 28L40-34l34 24 26-38 26 38 34-24-8 62q-52-18-104 0z" fill="#ffc63a"/><circle cx="100" cy="0" r="9" fill="#e0563f"/><path d="M22 128q78-10 156 0" fill="none" stroke-width="6"/><path d="M56 124q44-30 88 0l-14 44q-30 20-60 0z" fill="${BEAK}"/><path d="M60 144q40 16 80 0" fill="none"/><circle cx="88" cy="130" r="4" fill="${INK}"/><circle cx="112" cy="130" r="4" fill="${INK}"/></g>`),
};

/** The gate to the swamp, for The Long Walk, in a 900x340 box. */
export const SWAMP = svg('0 0 900 340', `<path d="M0 0h900v340H0z" fill="#243a52"/><circle cx="720" cy="74" r="42" fill="#ffe9a8"/><circle cx="702" cy="64" r="8" fill="#f0d27c"/><path d="M0 220q120-60 260-20t300-24 340 24v140H0z" fill="#1f4a3c"/><path d="M0 258q240 34 460 4t440 10v68H0z" fill="#6f5a3a"/>
  <g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M22 60h26v240H22zM232 60h26v240h-26z" fill="#7a4d2b"/><path d="M10 40h262v28H10z" fill="#8f6342"/><path d="M48 90L14 120v170l34-16z" fill="#a67a4c"/></g>
  <path d="M610 240c0-60 24-90 20-130M630 160l34-30M626 180l-30-24M800 246c4-50-16-80-8-120M794 170l-28-20M796 190l30-26" stroke="#0f1c26" stroke-width="11" stroke-linecap="round" fill="none"/><ellipse cx="560" cy="300" rx="90" ry="14" fill="#2f6b6a"/><ellipse cx="770" cy="312" rx="80" ry="12" fill="#2f6b6a"/>
  <path d="M510 296q-2-28 4-44M524 298q2-30-4-50M840 306q0-26 6-42" stroke="#6f8f3a" stroke-width="6" stroke-linecap="round"/>`);
/** Behind it, the mayor learns secrets. */
export const CURTAIN = svg('0 0 900 340', `<path d="M0 0h900v340H0z" fill="#3a2458"/><path d="M0 290h900v50H0z" fill="#8b6238"/>${Array.from({ length: 5 }, (_, i) => `<path d="M${i * 62 - 20} 0q44 150-6 306h66q14-150 4-306zM${900 - i * 62 - 44} 0q-44 150 6 306h66q-14-150-4-306z" fill="${i % 2 ? '#a83246' : '#c23b52'}"/>`).join('')}<path d="M0 0h900v34q-50 30-100 0t-100 0-100 0-100 0-100 0-100 0-100 0-100 0-100 0z" fill="#8c2338"/>
  <path d="M450 20l-150 280h300z" fill="#ffe9a8" opacity=".16"/>`);
export const FIREPLACE = svg('0 0 900 340', `<path d="M0 0h900v340H0z" fill="#5a3b33"/>${Array.from({ length: 24 }, (_, i) => `<rect x="${(i % 8) * 120 - (Math.floor(i / 8) % 2) * 60 + 6}" y="${Math.floor(i / 8) * 112 + 6}" width="108" height="100" rx="6" fill="#6e4a40"/>`).join('')}
  <path d="M230 340V150q0-90 220-90t220 90v190z" fill="#1c1118" stroke="${INK}" stroke-width="8"/><path d="M190 40h520v36H190z" fill="#8f6342" stroke="${INK}" stroke-width="6"/><path d="M330 330l240-26M330 304l240 26" stroke="#7a4d2b" stroke-width="24" stroke-linecap="round"/>
  <g class="village-fire">${shift(300, 90, 2.2, flame)}${shift(390, 40, 2.8, flame)}</g>`);
