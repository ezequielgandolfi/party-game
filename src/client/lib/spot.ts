import { FLOOR, HEIGHT, KINDS, VISITORS, WIDTH, type Kind, type Room, type Thing, type Visitor } from '../../games/spot/rooms.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const WOOD = '#8a5a34';
const PALE = '#c9d6e2';
const GOLD = '#ffc63a';

const r = (x: number, y: number, w: number, h: number, fill: string, rx = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const o = (cx: number, cy: number, rx: number, fill: string, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const p = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
/** Without an outline. */
const flat = (...parts: string[]) => `<g stroke="none">${parts.join('')}</g>`;
const legs = (w: number, from: number, to: number, inset = 14) => r(inset, from, 16, to - from, WOOD, 3) + r(w - inset - 16, from, 16, to - from, WOOD, 3);

/** Each fills the box of its kind, with `c` as the colour that can change. */
export const ART: Record<Kind, (c: string) => string> = {
  rug: (c) => o(280, 55, 276, c, 52) + `<g opacity=".5">${o(280, 55, 220, 'none', 36)}</g>` + o(280, 55, 120, PAPER, 18),
  painting: (c) => r(4, 4, 182, 142, GOLD) + r(20, 20, 150, 110, c, 2) + p('M20 130l46-60 34 36 22-22 48 46z', '#33506b') + o(140, 46, 14, PAPER),
  clock: (c) => o(60, 60, 56, c) + o(60, 60, 42, PAPER) + p('M60 60V30M60 60l20 12'),
  window: (c) => r(4, 4, 222, 222, PAPER, 4) + r(20, 20, 190, 190, '#1b2350', 2) + flat(o(160, 62, 20, '#ffe9a8')) + p('M115 20v190M20 115h190') + p('M4 4h52q8 120-34 222H4zM226 4h-52q-8 120 34 222h18z', c),
  mirror: (c) => o(75, 110, 70, c, 105) + o(75, 110, 54, '#bfe3ef', 88) + `<path d="M50 90l40-40M56 128l54-54" stroke="#fff"/>`,
  shelf: (c) => r(4, 2, 292, 20, c, 4) + p('M50 22v16M250 22v16'),
  sconce: (c) => p('M45 106V70') + p('M14 66L26 10h38l12 56z', c) + r(30, 92, 30, 14, WOOD, 4),
  moose: (c) => p('M105 184q-60-40-60-90h120q0 50-60 90z', c) + p('M80 80Q20 90 8 14q18 30 34 30-6-18 0-34 14 40 44 46zM130 80q60 10 72-66-18 30-34 30 6-18 0-34-14 40-44 46z', '#e2c48a') + p('M78 58h54l-8 74q-19 24-38 0z', '#7a4a2a') + flat(o(92, 84, 5, '#fff'), o(118, 84, 5, '#fff'), o(98, 128, 4, INK), o(112, 128, 4, INK)),
  calendar: (c) => r(4, 10, 112, 136, PAPER, 4) + r(4, 10, 112, 40, c, 4) + p('M20 72h80M20 96h80M20 120h50'),
  keys: (c) => r(4, 4, 192, 34, c, 6) + [30, 76, 122, 168].map((x) => p(`M${x} 24v14`) + o(x, 48, 10, GOLD) + p(`M${x} 58v24h8`)).join(''),
  sign: (c) => r(4, 4, 212, 72, c) + `<text x="110" y="55" text-anchor="middle" font-family="Chango" font-size="40" fill="#fff" stroke-width="0">EXIT</text>`,
  towel: (c) => p('M6 14h138') + r(22, 12, 54, 146, c, 4) + r(86, 12, 46, 104, PAPER, 4) + p('M22 134h54'),
  coat: (c) => p('M70 4v22') + p('M42 30h56l36 60-22 20-14-16v130H42V94l-14 16L6 90z', c) + p('M70 34v188') + flat(o(82, 90, 5, INK), o(82, 130, 5, INK), o(82, 170, 5, INK)),
  pipes: () => `<path d="M4 34h160v60h92" fill="none" stroke="${INK}" stroke-width="34"/><path d="M4 34h160v60h92" fill="none" stroke="#9aa9b5" stroke-width="22"/>`,
  sofa: (c) => r(30, 6, 360, 130, c, 30) + r(50, 90, 320, 76, c, 14) + p('M210 90v76') + r(6, 64, 60, 112, c, 24) + r(354, 64, 60, 112, c, 24) + r(40, 176, 20, 20, WOOD, 3) + r(360, 176, 20, 20, WOOD, 3),
  armchair: (c) => r(34, 6, 162, 160, c, 34) + r(44, 110, 142, 72, c, 14) + r(6, 84, 52, 108, c, 22) + r(172, 84, 52, 108, c, 22) + r(34, 192, 18, 22, WOOD, 3) + r(178, 192, 18, 22, WOOD, 3),
  plant: (c) => p('M70 170Q10 150 6 60q50 10 60 70Q50 60 74 6q30 50 8 124 14-60 54-66 0 80-60 106z', '#3f9a55') + p('M24 164h92l-14 90H38z', c),
  lamp: (c) => p('M60 120v230') + o(60, 360, 46, WOOD, 14) + p('M24 6h72l20 116H4z', c),
  table: (c) => legs(360, 26, 166, 24) + r(4, 4, 352, 30, c, 6),
  bed: (c) => r(6, 6, 26, 218, WOOD) + r(448, 70, 26, 154, WOOD) + r(30, 120, 420, 60, PAPER) + r(44, 82, 110, 50, '#fff', 20) + p('M170 112h280v80H170q-16-40 0-80z', c),
  wardrobe: (c) => r(4, 4, 242, 376, c) + p('M125 20v344M4 20h242') + flat(o(110, 200, 8, INK), o(140, 200, 8, INK)) + r(16, 380, 26, 16, WOOD, 3) + r(208, 380, 26, 16, WOOD, 3),
  fridge: (c) => r(4, 4, 192, 366, c, 18) + p('M4 130h192M30 60v44M30 156v80') + r(110, 160, 50, 40, PAPER, 3),
  stove: (c) => r(4, 4, 212, 220, c) + p('M4 54h212') + flat(o(40, 32, 9, INK), o(80, 32, 9, INK), o(140, 32, 9, INK), o(180, 32, 9, INK)) + r(30, 90, 160, 100, '#33324a') + r(44, 110, 132, 60, '#f08a24', 4),
  washer: (c) => r(4, 4, 182, 210, c) + p('M4 46h182') + o(95, 130, 60, PAPER) + o(95, 130, 42, '#4a7fa5') + flat(o(150, 26, 8, INK)) + p('M66 140q14-14 28 0t28 0'),
  basket: (c) => p('M14 40q20-40 60-20 40-30 72 20z', PAPER) + p('M6 40h148l-18 86H24z', c) + p('M14 68h132M20 96h120'),
  piano: (c) => r(4, 4, 352, 230, c) + r(4, 120, 352, 40, PAPER, 3) + p(Array.from({ length: 13 }, (_, i) => `M${30 + i * 25} 120v40`).join('')) + p('M120 40h120v54H120z', PAPER) + r(20, 234, 26, 32, WOOD, 3) + r(314, 234, 26, 32, WOOD, 3),
  bath: (c) => p('M46 56V20q0-14 16-14h20') + p('M6 56h408q0 104-80 112H86Q6 160 6 56z', c) + r(4, 44, 412, 22, PAPER, 10) + r(86, 166, 24, 20, INK, 3) + r(310, 166, 24, 20, INK, 3),
  toilet: (c) => r(14, 4, 112, 96, c) + r(6, 92, 128, 30, PAPER, 14) + p('M16 122h108q0 40-30 50l6 34H40l6-34q-30-10-30-50z', c) + flat(o(100, 28, 7, INK)),
  basin: (c) => p('M85 46V16q0-10 14-10h14') + r(62, 100, 46, 126, PAPER, 6) + p('M6 46h158q-4 66-60 66H66Q10 112 6 46z', c),
  stool: (c) => p('M26 34L14 126M84 34l12 92M22 80h66') + r(6, 6, 98, 30, c, 14),
  bookcase: (c) => r(4, 4, 252, 392, c) + [24, 116, 208, 300].map((y, row) => r(20, y, 220, 76, '#2b2036', 2) + Array.from({ length: 7 }, (_, i) => r(26 + i * 29, y + 10 + ((i * 7 + row * 5) % 4) * 6, 24, 66 - ((i * 7 + row * 5) % 4) * 6, ['#e2452f', PAPER, '#2fae86', GOLD, '#3f8fe0'][(i * 2 + row) % 5], 1)).join('')).join(''),
  chest: (c) => p('M6 60Q6 6 60 6h120q54 0 54 54z', c) + r(6, 60, 228, 84, c, 4) + p('M50 6v138M190 6v138') + r(104, 48, 32, 36, GOLD, 5),
  suitcase: (c) => p('M58 36V8h54v28') + r(4, 34, 162, 110, c, 14) + p('M38 34v110M132 34v110'),
  bin: (c) => p('M12 34h86l-10 100H22z', c) + r(4, 16, 102, 20, c, 6) + p('M44 16V6h22v10M42 54l4 62M68 54l-4 62'),
  chair: (c) => r(18, 6, 104, 130, c, 14) + p('M20 150v94M120 150v94') + r(8, 128, 124, 30, c, 8) + p('M52 24v94M88 24v94'),
  barrel: (c) => p('M20 6h110q30 90 0 178H20Q-10 96 20 6z', c) + p('M10 50h130M10 142h130'),
  dummy: (c) => p('M65 190v96M20 314l45-34 45 34') + o(65, 28, 22, '#e8c9a4') + p('M50 52h30l38 14q-6 60-20 76l12 56H20l12-56Q18 126 12 66z', c),
  longclock: (c) => p('M8 90L65 6l57 84z', c) + r(16, 84, 98, 300, c, 4) + o(65, 130, 36, PAPER) + p('M65 130v-22M65 130l14 8') + r(38, 190, 54, 150, '#2b2036', 4) + p('M65 192v94') + o(65, 296, 16, GOLD) + r(6, 380, 118, 16, c, 3),
  desk: (c) => r(14, 26, 110, 160, c, 4) + r(216, 26, 110, 160, c, 4) + r(4, 4, 332, 26, c, 5) + p('M14 78h110M14 132h110M216 78h110M216 132h110'),
  vending: (c) => r(4, 4, 222, 392, c, 14) + r(22, 26, 134, 250, '#cfe9f2', 4) + [50, 110, 170, 230].map((y) => [40, 80, 120].map((x, i) => r(x - 8, y - 14, 24, 40, ['#e2452f', GOLD, '#2fae86'][(i + y / 10) % 3 | 0], 5)).join('')).join('') + r(172, 60, 38, 70, PAPER, 4) + r(22, 306, 134, 56, '#2b2036', 4),
  statue: () => o(70, 34, 28, '#d9dcd6') + p('M50 62h40l26 20 6 70-24 6v80H42v-80l-24-6 6-70z', '#d9dcd6') + r(14, 236, 112, 88, '#a9aea6', 4) + flat(o(60, 32, 4, INK), o(80, 32, 4, INK)),
  dresser: (c) => r(4, 4, 292, 196, c) + p('M4 70h292M4 136h292') + flat(...[36, 104, 168].flatMap((y) => [o(90, y, 8, INK), o(210, y, 8, INK)])) + r(20, 200, 22, 16, WOOD, 3) + r(258, 200, 22, 16, WOOD, 3),
  ladder: (c) => `<path d="M34 6L8 354M116 6l26 348M32 60h86M28 120h94M24 180h102M18 240h114M14 300h122" stroke="${INK}" stroke-width="18"/><path d="M34 6L8 354M116 6l26 348M32 60h86M28 120h94M24 180h102M18 240h114M14 300h122" stroke="${c}" stroke-width="9"/>`,
  boiler: (c) => p('M60 30V4M130 30V4') + r(6, 26, 178, 290, c, 40) + o(95, 110, 34, PAPER) + p('M95 110l18-16') + r(40, 190, 110, 70, '#33324a') + flat(p('M95 200q30 30 0 54-30-24 0-54z', '#f08a24')) + r(30, 314, 20, 22, INK, 3) + r(140, 314, 20, 22, INK, 3),
  armour: () => p('M75 24V4') + p('M44 80q-6-60 31-60t31 60z', PALE) + p('M48 54h54') + p('M34 84h82l22 60-24 12-10 60H46l-10-60-24-12z', PALE) + r(46, 214, 26, 146, PALE, 6) + r(78, 214, 26, 146, PALE, 6) + p('M138 60v300M128 66q10-60 20 0z', PALE),
  deckchair: (c) => `<path d="M30 174L190 60M60 60l150 114M12 120h200" stroke="${INK}" stroke-width="14" fill="none"/>` + p('M4 6h26q24 90 92 94l130-6v32l-136 8Q20 126 4 6z', c),
  ring: (c) => o(75, 75, 70, c) + p('M75 5v40M75 105v40M5 75h40M105 75h40') + o(75, 75, 30, '#00000055'),
  vase: (c) => p('M30 40V8M30 40L10 14M30 40l20-28') + flat(o(30, 10, 9, '#ff8fb8'), o(10, 16, 8, GOLD), o(50, 14, 8, '#e2452f')) + p('M20 38h20q-4 14 12 28-2 26-14 30H22Q10 92 8 66q16-14 12-28z', c),
  teapot: (c) => p('M88 30q22 0 18 22-4 14-20 12') + p('M24 50L4 24h14l20 20z', c) + p('M20 50q4-34 36-34t36 34q0 26-20 26H40q-20 0-20-26z', c) + o(56, 10, 7, GOLD),
  cake: (c) => r(8, 74, 104, 12, PAPER, 6) + r(16, 38, 88, 38, '#fff6e0', 4) + p('M16 52V34q44-20 88 0v18q-10 12-20 0-12 12-24 0-12 12-24 0-10 12-20 0z', c) + o(60, 16, 9, '#e2452f'),
  tablelamp: (c) => r(38, 66, 14, 50, WOOD, 3) + r(20, 112, 50, 14, WOOD, 6) + p('M26 6h38l20 62H6z', c),
  radio: (c) => p('M104 22L118 2') + r(4, 20, 122, 56, c) + o(40, 48, 18, PAPER) + r(72, 34, 40, 12, PAPER, 3) + flat(o(80, 60, 5, INK), o(104, 60, 5, INK)),
  books: (c) => r(8, 46, 96, 20, c, 3) + r(16, 26, 84, 20, PAPER, 3) + r(6, 6, 90, 20, '#3f8fe0', 3),
  candle: (c) => flat(p('M25 4q12 16 0 26-12-10 0-26z', '#f08a24')) + r(14, 32, 22, 54, c, 4) + r(4, 82, 42, 14, GOLD, 6),
  phone: (c) => p('M20 34h70l14 42H6z', c) + r(4, 6, 102, 24, c, 12) + o(55, 54, 14, PAPER),
  bell: (c) => p('M8 40q0-28 27-28t27 28z', c) + r(4, 38, 62, 10, WOOD, 4) + o(35, 9, 5, GOLD),
  duck: (c) => p('M10 40q0 36 34 36 38 0 42-40-16 10-30 2 6-34-18-34-20 0-20 22 0 8 6 14-8 4-14 0z', c) + p('M20 24L4 28l16 8z', '#f08a24') + flat(o(34, 20, 4, INK)),
  bowl: (c) => flat(o(40, 16, 14, '#e2452f'), o(66, 14, 14, '#2fae86'), o(88, 18, 12, GOLD)) + p('M6 20h108q-6 36-36 36H42Q12 56 6 20z', c),
  globe: (c) => o(45, 46, 38, c) + flat(p('M24 26q20-12 28 4t-14 20-14-24zM54 50q20-6 20 8T56 72z', '#5aa04a')) + p('M45 86v18') + r(20, 102, 50, 14, WOOD, 6),
  jar: (c) => r(14, 4, 32, 14, WOOD, 4) + r(6, 18, 48, 68, c, 10) + r(14, 40, 32, 24, PAPER, 2),
  skull: () => p('M14 48Q-2 6 40 5t26 43l-8 8v18H22V56z', PAPER) + flat(o(28, 38, 8, INK), o(52, 38, 8, INK)) + p('M34 62v12M46 62v12'),
  trophy: () => p('M18 16H4q0 30 20 32M62 16h14q0 30-20 32') + p('M16 6h48q0 54-24 58-24-4-24-58z', GOLD) + p('M40 64v22') + r(18, 86, 44, 18, WOOD, 3),
  gramophone: (c) => p('M66 104V80L6 40Q40-14 124 8q-4 60-50 70') + p('M66 86Q10 60 6 14q60-20 118 10-12 50-58 62z', GOLD) + r(14, 104, 102, 40, c, 5),
  bottle: (c) => p('M16 6h13v32q12 8 12 24v52H4V62q0-16 12-24z', c) + r(4, 70, 37, 24, PAPER, 1),
  box: (c) => r(6, 24, 108, 52, c, 3) + r(2, 8, 116, 20, c, 4) + p('M60 8v68'),
  iron: (c) => p('M36 26q0-20 24-20h30v14') + p('M4 58q10-34 50-34h46l6 34z', c) + r(2, 54, 106, 12, PALE, 3),
  hat: (c) => p('M26 48Q22 6 55 6t29 42z', c) + o(55, 52, 51, c, 13) + p('M26 42q29 10 58 0'),
};

export const VISITOR_ART: Record<Visitor, string> = {
  ghost: p('M12 290Q0 4 90 6t78 284l-26-22-26 24-26-24-26 24-26-24z', '#f4f7ff') + flat(o(66, 96, 12, INK, 18), o(114, 96, 12, INK, 18), o(90, 146, 14, INK, 20)),
  shadow: `<g stroke="none">${p('M46 60Q44 6 75 6t29 54l30 40-8 130-18-4-6 190H82l-7-140-7 140H48l-6-190-18 4-8-130z', '#0c0a16')}${o(64, 44, 5, '#fff')}${o(88, 44, 5, '#fff')}</g>`,
  goose: p('M70 196v28H50M110 196v28H90') + p('M54 44Q54 8 84 8t30 36v60q40 0 58-20 6 116-76 116-60 0-60-56 0-30 18-44z', '#fff') + p('M56 42L10 54l46 18z', '#f08a24') + flat(o(78, 42, 6, INK)) + p('M66 24l22 10'),
  bones: p('M44 60Q30 6 75 6t31 54l-10 6v16H54V66z', PAPER) + flat(o(62, 44, 9, INK), o(88, 44, 9, INK)) + `<path d="M75 84v130M40 104h70M44 130h62M48 156h54M40 104L16 190M110 104l24 86M50 216h50M58 218l-8 146M92 218l8 146" stroke="${INK}" stroke-width="20" fill="none"/><path d="M75 84v130M40 104h70M44 130h62M48 156h54M40 104L16 190M110 104l24 86M50 216h50M58 218l-8 146M92 218l8 146" stroke="${PAPER}" stroke-width="10" fill="none"/>`,
  twin: p('M100 34V8') + o(100, 10, 9, '#f2553d') + r(56, 146, 88, 110, '#6c8097', 12) + r(66, 256, 22, 58, '#4d6075', 5) + r(112, 256, 22, 58, '#4d6075', 5) + r(12, 32, 176, 116, '#a3b6c9', 24) + o(66, 82, 26, '#fff') + o(134, 82, 26, '#fff') + flat(o(66, 82, 10, '#e2452f'), o(134, 82, 10, '#e2452f')) + r(56, 118, 88, 18, INK, 6),
  alien: p('M80 130v50') + p('M50 170h60l14 110H36z', '#6b8f3a') + p('M54 278v16M106 278v16') + o(80, 74, 72, '#9fd45a', 68) + flat(`<ellipse cx="50" cy="76" rx="16" ry="26" transform="rotate(-24 50 76)" fill="${INK}"/><ellipse cx="110" cy="76" rx="16" ry="26" transform="rotate(24 110 76)" fill="${INK}"/>`) + p('M70 122h20'),
};

const PATTERNS: Record<Room['pattern'], string> = {
  plain: '<path d="M0 0"/>',
  stripes: `<path d="${Array.from({ length: 13 }, (_, i) => `M${i * 120 + 30} 0h60v${FLOOR}h-60z`).join('')}" fill="#fff" opacity=".07"/>`,
  tiles: `<path d="${Array.from({ length: 15 }, (_, i) => `M${i * 100} 0v${FLOOR}`).join('')}${Array.from({ length: 5 }, (_, i) => `M0 ${i * 100}h${WIDTH}`).join('')}" stroke="#fff" stroke-width="4" opacity=".18"/>`,
  boards: `<path d="${Array.from({ length: 19 }, (_, i) => `M${i * 80} 0v${FLOOR}`).join('')}" stroke="#000" stroke-width="5" opacity=".16"/>`,
};

const LAYERS = { rug: 0, wall: 1, floor: 2, small: 2 };

function thingArt({ kind, x, y, color, size, turned }: Thing) {
  const known = kind in KINDS;
  const { w, h } = known ? KINDS[kind as Kind] : VISITORS[kind as Visitor];
  const art = known ? ART[kind as Kind](color) : VISITOR_ART[kind as Visitor];
  return `<g transform="translate(${x - (w * size) / 2} ${y - h * size}) scale(${size})">${turned ? `<g transform="rotate(180 ${w / 2} ${h / 2})">${art}</g>` : art}</g>`;
}

/** A room as its camera sees it. */
export function roomArt({ wall, floor, pattern }: Pick<Room, 'wall' | 'floor' | 'pattern'>, things: Thing[]) {
  const depth = (t: Thing): number => {
    const info = KINDS[t.kind as Kind];
    if (info?.layer !== 'small') return LAYERS[info?.layer ?? 'floor'] * 10_000 + t.y;
    // Right after what it stands on.
    const under = things.find((o) => o !== t && KINDS[o.kind as Kind] && Math.abs(o.x - t.x) < KINDS[o.kind as Kind].w / 2 && Math.abs(o.y - KINDS[o.kind as Kind].h * o.size - t.y) < 1);
    return under ? depth(under) + 0.5 : 20_000 + t.y;
  };
  const sorted = things.map((t) => ({ t, d: depth(t) })).sort((a, b) => a.d - b.d);
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true"><path d="M0 0h${WIDTH}v${FLOOR}H0z" fill="${wall}"/>${PATTERNS[pattern]}<path d="M0 ${FLOOR}h${WIDTH}v${HEIGHT - FLOOR}H0z" fill="${floor}"/><path d="M0 ${FLOOR}h${WIDTH}" stroke="${PAPER}" stroke-width="22"/><path d="M0 ${FLOOR + 12}h${WIDTH}" stroke="${INK}" stroke-width="5"/>
    <g fill="#000" opacity=".2">${things.filter((t) => t.y > FLOOR && KINDS[t.kind as Kind]?.layer !== 'rug').map((t) => {
      const { w } = KINDS[t.kind as Kind] ?? VISITORS[t.kind as Visitor];
      return `<ellipse cx="${t.x}" cy="${t.y}" rx="${w * t.size * 0.54}" ry="13"/>`;
    }).join('')}</g>
    <g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${sorted.map(({ t }) => thingArt(t)).join('')}</g></svg>`;
}
