import { kindOf } from '../../games/stairs/cards.ts';
import type { Body } from '../../games/stairs/climb.ts';
import type { Move } from '../../games/stairs/foes.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const RED = '#e2492f';
const SUN = '#ffc63a';
const SKY = '#7cc4ee';
const LEAF = '#4c9a52';
const WOOD = '#a86a3a';
const GREY = '#9aa3b5';
const PINK = '#f29bb2';
const PAPER = '#fff6e0';
const VIOLET = '#8a5fb8';

const svg = (inner: string) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${inner}</g></svg>`;
const p = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const o = (x: number, y: number, r: number, fill = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const box = (x: number, y: number, w: number, height: number, fill: string, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="${r}" fill="${fill}"/>`;
const eyes = (x: number, y: number, r = 7, gap = r * 2.5) => [-gap / 2, gap / 2]
  .map((d) => `${o(x + d, y, r, '#fff')}<circle cx="${x + d}" cy="${y + r * 0.2}" r="${r * 0.42}" fill="${INK}" stroke="none"/>`).join('');
const frown = (x: number, y: number, w: number) => p(`M${x - w} ${y - w * 0.8}l${w * 0.8} ${w * 0.5}M${x + w} ${y - w * 0.8}l${-w * 0.8} ${w * 0.5}`);
const teeth = (x: number, y: number, n: number, w = 7) => p(`M${x} ${y}${` l${w / 2} 8 l${w / 2} -8`.repeat(n)}z`, '#fff');

const CARD_ART: Record<string, string> = {
  poke: p('M78 12L30 66M30 66l-8 14 14-8') + p('M78 12q10-6 12 4M60 18q26-2 24 24l-34 20-10-10z', RED),
  coat: p('M36 14h28l22 16-8 22-10-4v40H32V48l-10 4-8-22z', '#5b7fa6') + p('M50 16v72M58 40v1M58 56v1M36 14l14 14 14-14'),
  remark: p('M12 18h76v46H48L28 84V64H12z', PAPER) + p('M28 34l8 8M36 34l-8 8M48 34l8 8M56 34l-8 8M66 32v12M66 52v1'),
  slipper: p('M8 62q4-22 28-20 24-22 48-6 14 22-6 28H18q-10 0-10-2z', PINK) + p('M36 42q10 12 28 22') + p('M10 28h18M4 16h16'),
  pan: o(38, 42, 28, '#4a4f63') + o(38, 42, 18, '#6b7189') + p('M60 60l26 26'),
  pigeons: [[26, 34], [70, 30], [48, 72]].map(([x, y]) => p(`M${x - 16} ${y + 8}q4-18 18-16 4-10 12-4l6 4-6 4q0 18-18 16z`, GREY)).join(''),
  doormat: p('M14 60l14-26h58L74 60z', WOOD) + p('M26 70q30 14 58-14M80 48l6 8-10 2M36 47h28'),
  cushions: box(16, 56, 32, 26, PINK, 10) + box(52, 56, 32, 26, SKY, 10) + box(34, 28, 34, 26, SUN, 10),
  photos: box(16, 18, 60, 66, PAPER) + box(24, 26, 44, 40, SKY, 2) + o(46, 46, 13, '#f6cfa9') + p('M40 52q6 6 12 0M41 43v1M51 43v1M46 33q4-6 0-8'),
  gossip: o(28, 50, 18, '#f6cfa9') + o(74, 50, 18, '#d9a679') + p('M36 58q6-2 8-6M66 46v1M22 46v1M46 30l6-8 6 8') + p('M50 40v14'),
  trombone: p('M8 64h54V44H26M62 54h8') + p('M70 54l20-22v44z', SUN) + p('M14 26l4 8M30 20v8'),
  mop: p('M74 10L46 58') + p('M34 54l24 14-8 22q-24 0-32-18z', '#c9d6df') + p('M34 64l-6 14M44 70l-4 18'),
  coffee: p('M20 38h48v32q0 14-24 14T20 70z', PAPER) + p('M68 46q18 0 16 12t-18 12M34 26q-6-8 0-14M50 26q-6-8 0-14'),
  list: p('M26 10h50v76l-8-6-9 6-8-6-9 6-8-6-8 6z', PAPER) + p('M36 28h30M36 42h22M36 56h28'),
  gum: p('M16 62q-4-22 18-24 6-20 28-12 26 4 22 28 0 22-26 20-34 8-42-12z', PINK) + p('M36 74l-6 16M62 74l4 14'),
  cactus: p('M38 82V30q0-14 12-14t12 14v52z', LEAF) + p('M38 56H22V40M62 48h16V32') + p('M30 82h40l-6 12H36z', WOOD) + p('M46 32l4 4M52 50l-4 4'),
  ladder: p('M34 10L18 90M50 10l16 80M31 28h22M28 46h30M24 64h38M22 80h42M50 10l32 78'),
  poem: p('M22 14h50q10 0 10 12v50q0 12-12 12H30q-12 0-12-12h40v12', PAPER) + p('M32 30h32M32 42h26M32 54h32'),
  piano: p('M12 30h76v44H12z', INK) + box(16, 50, 68, 18, PAPER, 1) + p('M28 50v18M40 50v18M52 50v18M64 50v18M76 50v18M20 74v16M80 74v16'),
  yodel: p('M8 88l28-54 16 26 12-16 28 44z', '#6f94b8') + p('M36 34l-8 16 8-4 8 6z', PAPER) + p('M62 14q10 4 8 16M74 8q14 8 10 26'),
  alarm: o(50, 56, 28, PAPER) + p('M50 38v18l12 8M30 82l-6 8M70 82l6 8') + p('M22 34q-8-14 8-18 8 0 10 8zM78 34q8-14-8-18-8 0-10 8z', RED),
  sandwich: p('M10 66L50 22l40 44z', '#f0cf94') + p('M8 66h84v8H8z', LEAF) + box(10, 74, 80, 12, '#f0cf94') + o(50, 54, 9, SUN),
  mirror: `<ellipse cx="50" cy="44" rx="28" ry="34" fill="${SKY}"/>` + p('M38 34l16-14M40 50l24-22M50 78v10M34 90h32'),
  speech: p('M38 30h24l-6 34H44zM44 64h12v24H44zM32 90h36', GREY) + p('M12 20q8 12 0 28M88 20q-8 12 0 28') + o(50, 22, 12, INK),
  bees: box(24, 34, 52, 52, '#ffe9a8', 10) + box(28, 22, 44, 12, WOOD) + [[40, 54], [58, 66], [82, 16]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="${SUN}"/>${p(`M${x} ${y - 6}v12M${x - 4} ${y - 8}l4-6`)}`).join(''),
  trolley: p('M8 20h14l12 42h46l10-32H26') + p('M34 62l-6 12h54') + o(36, 84, 7, GREY) + o(72, 84, 7, GREY) + p('M44 32v28M58 32v28M72 32v28'),
  nap: box(8, 56, 84, 22, WOOD) + p('M30 56q0-18 24-18t38 18z', SKY) + o(22, 46, 12, '#f6cfa9') + p('M58 26h12L58 14h12M78 16h8l-8-8h8'),
  keys: o(34, 30, 18, SUN) + o(34, 30, 7, PAPER) + p('M44 44l34 38M66 68l10-8M74 78l10-8M30 48v34M30 72h-10'),
  lamp: p('M30 40L40 12h22l10 28z', SUN) + p('M51 40v46M34 88h34'),
  letter: box(10, 26, 80, 52, PAPER) + p('M10 28l40 30 40-30M36 14l4 6M52 8v8M68 14l-4 6') + o(74, 68, 8, RED),
  blanket: p('M16 22h68v44q-10 8-20 0-7 10-17 0-8 10-16 0-8 6-15 0z', VIOLET) + p('M16 38h68M16 52h68M38 22v44M62 22v44'),
  boots: p('M28 12h26v44l24 12q10 6 8 16H28z', '#7a4a2a') + p('M28 74h58M54 40H42M54 28H42'),
  karaoke: o(36, 32, 18, GREY) + p('M46 46l34 34 6-8-30-36z', INK) + p('M22 26h28M22 38h28M72 34V14l16-4v18') + o(67, 35, 5, INK) + o(83, 29, 5, INK),
  diet: `<ellipse cx="50" cy="66" rx="40" ry="16" fill="${PAPER}"/><ellipse cx="50" cy="64" rx="24" ry="8"/>` + o(50, 62, 5, LEAF) + p('M30 26l12 6M70 26l-12 6M38 44q12-10 24 0'),
  vacuum: box(34, 46, 46, 32, RED, 12) + p('M36 58Q10 56 16 26L28 12M12 28l12 2') + o(44, 82, 8, INK) + o(72, 82, 8, INK) + p('M56 56h14'),
  balloon: p('M50 10q28 0 28 32T50 82Q22 74 22 42t28-32z', SKY) + p('M44 90l6-8 6 8zM34 38q0-14 10-16'),
  board: p('M8 36q0-10 14-10h70v14H22Q8 40 8 36z', SKY) + p('M34 40l34 48M66 40L32 88'),
  pillow: p('M14 26q36 10 72 0-8 24 0 50-36-10-72 0 8-26 0-50z', PAPER) + o(50, 54, 10, INK) + p('M34 40l8 4M66 40l-8 4'),
  grandma: o(50, 52, 26, '#f6cfa9') + p('M24 50q-4-30 26-30t26 30q-8-14-26-14T24 50z', '#d9dbe6') + o(50, 16, 10, '#d9dbe6') + eyes(50, 52, 8, 20) + p('M42 68q8 6 16 0'),
  diary: box(24, 14, 54, 72, VIOLET, 6) + p('M34 14v72') + p('M56 44q-12-12-12-2 0 8 12 16 12-8 12-16 0-10-12 2z', PINK),
  leaflet: p('M20 12h60v76H20z', PAPER) + p('M50 30l22 38H28z', SUN) + o(46, 56, 4, RED) + o(56, 60, 4, RED) + p('M30 20h40M30 78h40'),
};
export const cardArt = (id: string) => svg(CARD_ART[kindOf(id)] ?? CARD_ART.leaflet);

const ITEM_ART: Record<string, string> = {
  thermos: box(36, 26, 28, 60, LEAF, 6) + box(38, 12, 24, 14, GREY) + p('M36 44h28'),
  socks: p('M34 10h26v42l20 14q8 12-6 18-24 0-40-24z', RED) + p('M34 24h26M34 34h26'),
  whistle: o(38, 58, 24, SUN) + p('M38 34h50v18H60', SUN) + o(38, 58, 8, INK) + p('M20 20l6 8M38 12v10'),
  badge: p('M50 8l12 14 18-4-2 20 14 12-14 12 2 20-18-4-12 14-12-14-18 4 2-20L8 50l14-12-2-20 18 4z', SUN) + p('M40 46v1M60 46v1M40 60q10 8 20 0'),
  snack: p('M26 20h48l6 66H20z', '#d98a3a') + p('M26 20l6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8') + o(42, 56, 8, WOOD) + o(60, 62, 8, WOOD),
  album: box(18, 16, 64, 70, VIOLET, 5) + box(32, 30, 36, 28, PAPER, 2) + p('M36 70h28M26 16v70'),
  bag: p('M20 34h60l6 54H14z', SUN) + p('M36 34q0-22 14-22t14 22') + o(50, 60, 9, RED),
  doorstop: p('M10 72q0-40 40-42 34 2 40 34l-10 8z', WOOD) + p('M24 44l-6-12M38 36l-4-14M54 32v-14M68 38l6-12') + p('M76 60v1M90 64v1M28 72v10M62 72v10'),
  helmet: p('M12 62q0-42 38-42t38 42z', SKY) + p('M36 24v38M62 24v38M12 62h84M30 62q4 24 22 22'),
  vitamins: box(28, 30, 44, 56, '#e98a3a', 6) + box(32, 14, 36, 16, PAPER) + p('M50 46v24M38 58h24'),
  scarf: p('M18 24q32 24 64 0l4 16q-20 14-30 14l6 34H42l2-34Q26 52 14 40z', RED) + p('M44 64h14M44 76h16'),
  duck: p('M16 60q0 26 34 26 32 0 34-28-14 6-26-6 8-6 6-18-4-18-22-16-16 2-16 18 0 12 6 16-10 8-16 8z', SUN) + p('M26 34l-14 6 14 6z', RED) + p('M40 32v1'),
};
export const itemArt = (id: string) => svg(ITEM_ART[id]);

const FOE_ART: Record<string, string> = {
  mat: p('M8 76L22 28h56l14 48z', WOOD) + p('M16 82v8M30 82v8M44 82v8M58 82v8M72 82v8M86 82v8') + eyes(50, 46, 9) + frown(50, 38, 20) + teeth(34, 62, 4, 8),
  bulb: p('M50 8q30 0 30 30 0 16-14 26v10H34V64Q20 54 20 38 20 8 50 8z', SUN) + box(36, 74, 28, 16, GREY) + eyes(50, 38, 9) + p('M38 58q6-6 12 0t12 0M8 20l8 6M92 20l-8 6M4 46h8M96 46h-8'),
  bunny: p('M34 40Q18 6 30 6t14 28M58 36Q64 4 74 8T66 42', GREY) + p('M50 32l12 6 14 0 4 12 10 8-6 12 0 14-14 2-10 8-12-6-14 4-6-12-12-6 4-14-4-12 12-6 6-10z', '#b9bfcc') + eyes(50, 56, 9) + teeth(44, 72, 2, 6),
  sign: p('M34 10h32l16 78H18z', SUN) + eyes(50, 34, 8) + p('M40 78l6-18 10 6 8 12M56 66l12-6') + o(50, 54, 5, INK) + frown(50, 28, 16),
  pigeons: [[24, 62, 0.9], [74, 60, 0.9], [50, 42, 1.2]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-18 26Q-22-4-8-12q-2-14 10-14T12-12Q24 0 18 26z', GREY)}${p('M-6 2q8 6 14 0', '#7b9')}${eyes(2, -14, 5)}${p('M0-8l5 6 4-6z', SUN)}</g>`).join(''),
  umbrella: p('M8 48Q12 8 50 8t42 40q-7-8-14 0-7-8-14 0-7-8-14 0-7-8-14 0-7-8-14 0-7-8-14 0z', '#3f6fa0') + p('M50 48v32q0 12-10 12t-8-12') + eyes(50, 30, 8) + p('M42 42q8-6 16 0'),
  snake: box(8, 60, 84, 12, WOOD) + box(20, 72, 8, 24, WOOD) + box(46, 72, 8, 24, WOOD) + box(72, 72, 8, 24, WOOD) +
    `<path d="M88 88Q96 50 74 52T56 74 38 54 44 22" stroke-width="20"/><path d="M88 88Q96 50 74 52T56 74 38 54 44 22" stroke="${LEAF}" stroke-width="13"/>` +
    p('M58 14q12 14-8 20-22 6-34-8 0-16 20-18 16-2 22 6z', LEAF) + eyes(40, 14, 6) + p('M16 26L4 30M4 30l-3-5M4 30l-1 6M22 28q10 4 18 1', 'none'),
  dog: p('M16 50q-8-24 8-28 16-6 20 12h40q10 0 10 14v30h-8V60H30v22h-8V62z', '#c98a4a') + p('M24 24l-10 12M44 34v26M56 34v26M68 34v26') + eyes(24, 36, 5) + p('M12 48q6 6 14 2M94 48q6-10 2-18') + o(10, 44, 3, INK),
  plant: p('M50 64Q44 30 20 26q0 24 30 38zM50 64q6-40 32-40 0 26-32 40zM50 64Q40 24 52 6q14 24-2 58z', '#7a8f3a') + p('M28 64h44l-6 28H34z', RED) + eyes(50, 74, 6) + teeth(42, 84, 2, 8),
  hoover: box(26, 40, 60, 38, RED, 16) + p('M30 56Q4 52 12 24L6 12h20l-4 12') + teeth(8, 12, 2, 8) + o(38, 84, 9, INK) + o(74, 84, 9, INK) + eyes(58, 54, 8) + frown(58, 48, 16) + p('M50 70h18'),
  alarms: [[26, 30], [74, 30], [50, 66]].map(([x, y]) => o(x, y, 21, PAPER) + eyes(x, y - 4, 5) + `<ellipse cx="${x}" cy="${y + 9}" rx="5" ry="6" fill="${INK}"/>` + `<circle cx="${x + 12}" cy="${y - 13}" r="3" fill="${RED}" stroke="none"/>`).join(''),
  sofa: `<g transform="rotate(-14 50 50)">${p('M14 28h72v30H14z', VIOLET)}${p('M6 42q10-6 14 4v16h60V46q4-10 14-4v38H6z', '#a77fd0')}${eyes(50, 42, 8)}${teeth(28, 62, 6, 7)}</g>${p('M4 96L96 72')}`,
  laundry: p('M20 34q4-26 30-26t30 26l6 50-14-8-10 12-12-10-12 10-10-12-14 8z', '#e6ecf5') + eyes(50, 36, 9) + `<ellipse cx="50" cy="56" rx="7" ry="9" fill="${INK}"/>` + p('M8 18l8 4v14l-12 4M92 18l-8 4v14l12 4', RED),
  boiler: box(22, 14, 56, 72, '#c96a3a', 18) + p('M22 34H8v20M78 60h14V36M30 86v8M70 86v8') + eyes(50, 34, 8) + frown(50, 28, 17) + o(50, 62, 14, INK) + p('M42 68q0-14 8-16 8 2 8 16z', SUN),
  neighbour: p('M18 94q0-32 32-32t32 32z', '#5b7fa6') + p('M28 44q0-28 22-28t22 28-22 28-22-28z', '#f0bd90') + p('M26 38q2-26 24-26t24 26q-24-10-48 0z', '#d9dbe6') + eyes(50, 42, 6, 18) + frown(50, 38, 16) + p('M42 60q8-6 16 0M88 94V30M80 16h16l2 16H78z', SUN),
  prams: [[28, RED], [74, '#3f6fa0']].map(([x, c]) => `<g transform="translate(${x} 50)">${p('M-22 6q0-28 24-28v28z', c as string)}${p('M-22 6h42q-2 20-20 20T-22 6z', c as string)}${o(-10, 34, 7, GREY)}${o(10, 34, 7, GREY)}${o(10, -4, 9, '#f6cfa9')}${p('M7-6v1M13-6v1')}${p('M7 1q3-4 6 0')}</g>`).join('') + p('M16 12l4 8M34 6v10M62 12l4 8M82 6v10'),
  statue: box(22, 80, 56, 14, GREY, 2) + p('M34 80V52q-14-2-12-16l10 2q4-4 10-4h16q14 0 14 14v32z', '#c4cad6') + o(50, 22, 14, '#c4cad6') + `<g fill="#fff">${o(45, 20, 4, '#fff')}${o(56, 20, 4, '#fff')}</g>` + p('M44 30h12M22 34L14 18l10-4M42 52l8 14 8-14M60 80l-6-10'),
  moth: p('M46 40Q10 6 6 30t20 28Q10 74 24 84t24-22M54 40Q90 6 94 30T74 58q16 16 2 26T52 62', '#b79a6a') + o(24, 34, 7, PAPER) + o(76, 34, 7, PAPER) + p('M42 38q0-10 8-10t8 10v34q-8 14-16 0z', '#8a6d44') + eyes(50, 40, 6) + p('M46 28L38 12M54 28l8-16'),
  caretaker: p('M14 96q0-36 34-36t34 36z', '#4a6a4a') + p('M28 42q0-26 20-26t20 26-20 28-20-28z', '#e8b48a') + p('M24 30q6-20 24-20t24 20l8 4H24z', '#38503a') + eyes(48, 40, 6, 17) + frown(48, 37, 15) + p('M34 54q14-10 28 0-14 8-28 0z', '#6b6f7a') + p('M88 96V14') + p('M78 6h20l2 18-8-4-4 6-5-5-7 3z', '#c9d6df') + o(28, 82, 6, SUN),
  landlord: p('M10 96q0-38 40-38t40 38z', '#3a3550') + p('M36 60l14 16 14-16z', PAPER) + p('M50 70l-5 20h10z', RED) + p('M28 42q0-26 22-26t22 26-22 26-22-26z', '#f0a98a') + p('M30 18h40V2H30zM20 18h60', INK) + eyes(50, 38, 6, 18) + frown(50, 34, 15) + teeth(38, 52, 4, 6) + o(64, 38, 9, 'none') + p('M80 74h16v12H80z', LEAF),
  lift: box(12, 4, 76, 92, GREY, 4) + box(20, 22, 60, 74, '#c4cad6', 2) + p('M50 22v74') + box(36, 8, 28, 10, INK, 2) + `<circle cx="44" cy="13" r="2.5" fill="${RED}" stroke="none"/><circle cx="56" cy="13" r="2.5" fill="${RED}" stroke="none"/>` + eyes(50, 44, 9, 28) + frown(50, 38, 24) + teeth(24, 62, 7, 7.4) + p('M24 86l3.7-8 3.7 8 3.7-8 3.7 8 3.7-8 3.7 8 3.7-8 3.7 8 3.7-8 3.7 8 3.7-8 3.7 8 3.7-8 3.7 8', '#fff'),
};
export const foeArt = (id: string) => svg(FOE_ART[id]);
export const HEART = `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 33L5 19Q-1 8 9 4t11 7Q21 0 31 4t4 15z" fill="#ff4d6d"/></svg>`;
export const SHIELD = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l15 5v12q0 11-15 17Q5 31 5 20V8z" fill="#7cc4ee" stroke="${INK}" stroke-width="3"/></svg>`;

const STATUSES = ['shame', 'wobbly', 'tired', 'grumpy', 'prickly'] as const;
/** What each word means, for the phone. */
export const MEANING: Record<string, string> = {
  cover: 'stops damage until your next turn', shame: 'costs an enemy that much health before each move, and goes down by 1', wobbly: 'takes 50% more damage',
  tired: 'does 25% less damage', grumpy: 'adds to every hit', prickly: 'hurts whoever hits you',
};
export const statusChips = (body: Body) => STATUSES.filter((s) => body[s] > 0).map((s) => h('span.stairs-chip', { 'data-status': s }, `${s} ${body[s]}`));

/** What an enemy will do, with the real number of its hits. */
export function intentOf(move: Move, damage: (hit: number) => number) {
  const parts = [
    move.hit && `${damage(move.hit)}${move.times ? ` × ${move.times}` : ''} damage`, move.cover && `${move.cover} cover`, move.heal && `heals ${move.heal}`,
    move.grumpy && `${move.grumpy} grumpy`, move.wobbly && `makes you wobbly`, move.tired && `makes you tired`,
    move.leaflets && (move.leaflets > 1 ? `${move.leaflets} leaflets` : 'a leaflet'),
  ];
  return parts.filter(Boolean).join(', ');
}
