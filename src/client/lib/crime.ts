import type { Icon } from '../../games/crime/cards.ts';
import type { Portrait, Role } from '../../games/crime/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const RED = '#c8402f';
const GOLD = '#e8b23a';
const WOOD = '#a86a3a';
const STEEL = '#b4c2cf';
const GREEN = '#5fa84f';
const BLUE = '#5b8fd0';
const PINK = '#f09ab4';
const GLASS = '#cfe9ef';
const DARK = '#453f58';

const svg = (w: number, h: number, art: string) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${art}</svg>`;
const shape = (d: string, fill: string, width = 4) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d: string, stroke = INK, width = 4) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flat = (d: string, fill: string, opacity = 1) => `<path d="${d}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const dot = (x: number, y: number, r: number, fill: string, width = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, width = 4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const box = (x: number, y: number, w: number, hh: number, fill: string, r = 3, width = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const turned = (deg: number, art: string) => `<g transform="rotate(${deg} 50 50)">${art}</g>`;
const thick = (d: string, fill: string, width: number) => line(d, INK, width + 8) + line(d, fill, width);

const ICONS: Record<Icon, string> = {
  fish: shape('M10 50Q36 18 68 44L90 24q-6 26 0 52L68 56Q36 84 10 50z', '#7fb3cf') + flat('M18 56q22 18 46 0-20 6-46 0z', '#fff', 0.5) + line('M42 34q12 16 0 34M54 40q6 10 0 22') + dot(26, 46, 5, '#fff', 3) + dot(26, 46, 1.6, INK, 0),
  meat: shape('M12 44q4-30 40-28 34 2 34 32 0 34-38 36-36 0-36-40z', RED) + shape('M24 46q4-18 26-17 22 1 22 20 0 20-24 21-24 0-24-24z', '#f0a08c') + dot(48, 48, 9, PAPER),
  bread: turned(-24, shape('M8 50q0-18 18-18h48q18 0 18 18t-18 18H26Q8 68 8 50z', '#dc9a4b') + line('M28 36l10 22M46 36l10 22M64 36l10 22', '#8a5424', 5)),
  cake: shape('M14 84V52q0-8 8-8h56q8 0 8 8v32z', PINK) + shape('M14 58q0-14 8-14h56q8 0 8 14-8 10-14 0-8 12-16 0-6 14-14 0-8 12-14 0-8 10-14 0z', PAPER) + line('M8 86h84') + box(46, 22, 8, 22, BLUE) + flat('M50 6q9 10 0 15-9-5 0-15z', '#ff9d2e'),
  cheese: shape('M8 62L70 24q20 6 22 38z', '#ffd45c') + shape('M8 62h84v20H8z', GOLD) + dot(40, 56, 5, '#d99a1f', 3) + dot(66, 48, 7, '#d99a1f', 3) + dot(30, 72, 4, '#c98a18', 3) + dot(70, 73, 5, '#c98a18', 3),
  fruit: shape('M50 34C34 22 12 32 14 58s22 36 36 28c14 8 34-2 36-28S66 22 50 34z', RED) + flat('M24 48q4-10 14-10-12 8-12 20-4-4-2-10z', '#fff', 0.55) + line('M50 34q0-14 8-22', '#5c3a24', 6) + shape('M56 22q14-14 28-6-10 14-28 6z', GREEN),
  bottle: shape('M40 8h20v22q14 8 14 24v32q0 6-6 6H32q-6 0-6-6V54q0-16 14-24z', '#4d8a62') + box(38, 6, 24, 10, WOOD) + box(28, 54, 44, 24, PAPER, 1, 3) + line('M36 62h28M36 70h18', RED, 3) + flat('M34 40q4-6 10-8v8l-8 8z', '#fff', 0.45),
  cup: shape('M16 36h54v26q0 24-27 24T16 62z', PAPER) + line('M70 44q18-2 18 12T68 70', INK, 11) + line('M70 44q18-2 18 12T68 70', PAPER, 4) + flat('M20 40h46v8H20z', '#8a5230') + line('M32 26q-6-8 0-16M48 26q-6-8 0-16', '#8b8798', 4) + line('M10 92h66'),
  jar: box(28, 12, 44, 14, STEEL) + shape('M26 26h48q8 6 8 16v40q0 8-8 8H26q-8 0-8-8V42q0-10 8-16z', GLASS) + shape('M18 60q16-8 32 0t32 0v22q0 8-8 8H26q-8 0-8-8z', '#a7c957', 3) + dot(50, 74, 9, PAPER, 3) + dot(47, 73, 1.8, INK, 0) + dot(53, 73, 1.8, INK, 0) + line('M47 79h6', INK, 2),
  knife: turned(45, shape('M44 4q16 14 16 54H44z', '#dfe8ee') + flat('M48 16q6 14 6 38h-6z', '#fff', 0.8) + box(40, 58, 22, 8, GOLD) + box(43, 66, 16, 30, '#7a3b2b', 6)),
  spoon: turned(45, box(45, 46, 11, 50, STEEL, 5) + oval(50, 28, 19, 25, '#dfe8ee') + flat('M40 16q-6 12 2 24-10-10-2-24z', '#fff', 0.9)),
  hammer: turned(35, box(44, 34, 13, 62, WOOD, 5) + shape('M18 12h50q14 0 18 16H70v8H18z', STEEL) + box(12, 8, 12, 32, '#8d9cab')),
  saw: turned(-20, shape('M34 34h62v12l-6 8-6-8-6 8-6-8-6 8-6-8-6 8-6-8-6 8-4-8z', STEEL) + shape('M6 30q0-8 8-8h22v38H14q-8 0-8-8z', RED) + box(14, 34, 12, 14, PAPER, 5, 3)),
  rope: thick('M50 22c30 0 36 18 20 26S28 50 28 62s26 14 44 8 16 22-10 22', '#d8aa68', 9) + thick('M50 22C24 22 14 36 24 46', '#d8aa68', 9) + line('M58 24l4 6M70 34l-5 5M40 53l4 6M56 72l3-6', '#8a5f2c', 3),
  pan: turned(-38, oval(38, 50, 32, 32, '#59606e') + oval(38, 50, 23, 23, '#383d49', 3) + box(68, 44, 32, 12, WOOD, 6) + flat('M24 40q6-10 16-10-10 6-12 14z', '#fff', 0.35)),
  needle: turned(45, shape('M47 4h6l3 70h-12z', '#dfe8ee', 3) + oval(50, 80, 9, 13, '#dfe8ee') + oval(50, 80, 3, 7, INK, 0)) + line('M28 72C6 64 10 40 30 44S52 24 72 20', RED, 4),
  bomb: dot(44, 60, 32, DARK) + flat('M24 50q4-14 18-16-10 8-10 20z', '#fff', 0.35) + box(54, 20, 20, 16, STEEL, 3) + line('M68 20q4-12 16-10', WOOD, 5) + flat('M86 0l3 8 8-2-5 7 6 6-8 0-3 8-4-7-8 1 5-6-4-7 7 1z', '#ff9d2e'),
  pillow: shape('M14 26q36 10 72 0 6 0 4 8-6 18 0 34 2 8-6 8-34-8-70 0-6 0-4-8 6-18 0-34-2-8 4-8z', '#f4f0ff') + line('M20 34q10 4 14 12M80 34q-10 4-14 12M22 68q8-2 12-8M78 68q-8-2-12-8', '#a79fc8', 4),
  sock: shape('M34 8h32v44q0 8 8 14l10 8q8 8 0 16-8 6-18 0L42 76q-8-6-8-16z', '#e9e2f2') + flat('M36 16h28v8H36zM36 30h28v8H36z', RED) + shape('M66 90q14 4 20-4 4-8-6-14-12 4-14 18z', BLUE),
  shirt: shape('M34 14L8 32l10 20 12-6v42h40V46l12 6 10-20-26-18q-16 14-32 0z', BLUE) + shape('M34 14q16 14 32 0l-6 14-10-6-10 6z', PAPER, 3) + dot(50, 44, 2.5, INK, 0) + dot(50, 58, 2.5, INK, 0) + dot(50, 72, 2.5, INK, 0),
  hat: shape('M24 60Q22 18 50 18t26 42z', '#5a4a6e') + shape('M4 62q46-14 92 0 0 14-46 14T4 62z', '#5a4a6e') + flat('M25 50q25-8 50 0l1 10q-26-8-52 0z', RED),
  shoe: shape('M12 28h28q4 18 26 24 24 4 24 22v8H12z', '#8a4f2c') + shape('M10 80h82v9H10z', INK) + line('M42 40l10-6M50 48l10-6', PAPER, 4) + flat('M18 34h16v6H18z', '#fff', 0.3),
  glove: shape('M30 92V60L16 44q-4-8 4-10l12 10V18q0-6 6-6t6 6v20-26q0-6 6-6t6 6v26-22q0-6 6-6t6 6v26-14q0-6 6-6t6 6v36q0 14-12 22v8z', '#3f8f86') + box(26, 82, 46, 12, PAPER, 3),
  ribbon: shape('M44 52L22 92l16-4 8 8 10-38zM56 52l22 40-16-4-8 8-6-38z', RED) + shape('M50 40Q22 10 12 30t38 18Q78 70 88 30T50 40z', '#e2574a') + dot(50, 43, 10, '#e2574a'),
  book: shape('M18 14h56q8 0 8 8v64H26q-8 0-8-8z', '#7a3b6e') + shape('M26 78h56v10H26q-6 0-6-5t6-5z', PAPER, 3) + box(34, 26, 34, 20, GOLD, 2, 3) + line('M40 33h22M40 40h14', INK, 3) + line('M26 14v64', INK, 3),
  letter: turned(-6, box(10, 22, 80, 58, PAPER) + line('M12 26l38 30 38-30') + line('M12 78l26-28M88 78L62 50', '#c9b98f', 3)) + dot(50, 56, 9, RED, 3),
  pen: turned(45, shape('M42 6h16v58l-8 22-8-22z', GOLD) + shape('M42 6h16v14H42z', PINK) + shape('M42 64h16l-8 22z', '#f4dcb4') + flat('M47 77h6l-3 9z', INK) + line('M50 22v40', '#b5801c', 3)),
  ticket: turned(-18, shape('M8 30h84v12q-8 0-8 8t8 8v12H8V58q8 0 8-8t-8-8z', '#f5cf73') + line('M66 34v32', INK, 3) + line('M24 44h32M24 56h22', RED, 5)),
  key: turned(-42, dot(26, 50, 19, GOLD) + dot(26, 50, 8, PAPER) + shape('M44 45h48v12h-6v10h-9V57h-7v8h-9v-8H44z', GOLD)),
  coin: oval(40, 70, 30, 14, '#c98a18') + oval(40, 62, 30, 14, GOLD) + dot(62, 38, 26, GOLD) + `<circle cx="62" cy="38" r="17" fill="none" stroke="#b5801c" stroke-width="4"/>` + line('M62 28v20M56 32h9M56 44h11', INK, 4),
  ring: `<circle cx="50" cy="64" r="25" fill="none" stroke="${INK}" stroke-width="15"/><circle cx="50" cy="64" r="25" fill="none" stroke="${GOLD}" stroke-width="7"/>` + shape('M32 18h36l10 12-28 24-28-24z', '#9fe3f0') + line('M22 30h56M40 30l10 22 10-22-6-12M40 30l6-12', INK, 3),
  plant: shape('M30 62h40l-6 30H36z', '#c9663a') + box(26, 56, 48, 11, '#d97a4c') + shape('M50 56Q20 50 16 18q28 2 34 38z', GREEN) + shape('M50 56q0-34 32-42 6 34-32 42z', '#7cc062') + line('M50 56Q44 34 28 28M50 56q8-20 22-30', '#3a6b30', 3),
  flower: line('M50 50q-4 22 2 44', '#3f7d3a', 7) + shape('M52 80q18-20 30-10-10 16-30 10z', GREEN) + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="18" rx="13" ry="16" fill="${PINK}" stroke="${INK}" stroke-width="4" transform="rotate(${a} 50 38)"/>`).join('') + dot(50, 38, 11, GOLD),
  paw: shape('M50 46q26 0 28 26 0 18-28 16-28 2-28-16 2-26 28-26z', '#8a5a3c') + oval(18, 46, 10, 13, '#8a5a3c') + oval(37, 25, 10, 14, '#8a5a3c') + oval(63, 25, 10, 14, '#8a5a3c') + oval(82, 46, 10, 13, '#8a5a3c'),
  bird: shape('M20 40Q22 16 44 18q18 2 20 22l28 6q-4 34-38 34-30 0-34-40z', '#4f7fc0') + shape('M22 32L4 38l18 8z', GOLD) + shape('M46 46q22-4 38 6-16 18-32 12-10-6-6-18z', '#33568c') + dot(36, 32, 5, '#fff', 3) + line('M44 80v12M58 80v12', GOLD, 5),
  bug: line('M30 40L10 28M28 54H6M30 68L12 84M70 40l20-12M72 54h22M70 68l18 16M42 24q-4-12-14-14M58 24q4-12 14-14', INK, 5) + oval(50, 58, 24, 30, RED) + shape('M32 38q4-18 18-18t18 18q-18-8-36 0z', INK) + line('M50 34v52') + dot(40, 52, 5, INK, 0) + dot(60, 52, 5, INK, 0) + dot(40, 70, 5, INK, 0) + dot(60, 70, 5, INK, 0),
  bone: turned(-38, shape('M24 42q-14-16-20-4-2 8 4 12-6 4-4 12 6 12 20-4h52q14 16 20 4 2-8-4-12 6-4 4-12-6-12-20 4z', '#f7edd6') + line('M34 50h26', '#cdbd97', 4)),
  hair: thick('M20 86q-6-40 12-68', '#8a4a22', 5) + thick('M36 90Q32 40 52 12', '#a85c2c', 5) + thick('M54 90q-4-40 18-70', '#8a4a22', 5) + thick('M70 88q0-34 18-54', '#a85c2c', 5),
  tooth: shape('M22 20q14-12 28-2 14-10 28 2 12 16 2 36-6 12-8 30-6 10-12-2-2-18-10-18t-10 18q-6 12-12 2-2-18-8-30-10-20 2-36z', '#fffdf4') + flat('M28 28q6-8 14-4-10 4-10 16-8-4-4-12z', '#cfe1ea'),
  duck: shape('M14 56q10 10 26 2-10-8-8-22 4-20 24-18 22 2 20 26 14 4 14 20 0 24-32 24-40 0-44-32z', '#ffd45c') + shape('M32 34q-18-4-22 6 10 10 24 4z', '#ff8c3a') + dot(48, 32, 4.5, INK, 0) + line('M52 62q14 8 26-2', '#c98a18', 5),
  ball: dot(50, 50, 38, '#fffdf4') + shape('M50 34l15 11-6 17H41l-6-17z', INK, 3) + line('M50 34V13M65 45l21-7M59 62l12 18M41 62L29 80M35 45l-21-7') + flat('M42 12h16l-8 8zM86 38l2 18-9-8zM70 80l-14 8 2-10zM30 80l14 8-2-10zM14 38l-2 18 9-8z', INK),
  trumpet: turned(-16, shape('M62 42L94 20v58L62 58z', GOLD) + shape('M10 44h54v12H10z', GOLD) + box(4, 42, 10, 16, STEEL) + `<path d="M26 56v12q0 8 8 8h22q8 0 8-8V56" fill="none" stroke="${INK}" stroke-width="13"/><path d="M26 54v14q0 8 8 8h22q8 0 8-8V54" fill="none" stroke="${GOLD}" stroke-width="6"/>` + line('M34 44V32M44 44V32M54 44V32', INK, 6)),
  mask: shape('M8 34q42-18 84 0 4 34-22 40-12 0-20-12-8 12-20 12Q4 68 8 34z', '#7b4fa3') + shape('M20 44q12-8 22 4-12 12-22-4zM80 44q-12-8-22 4 12 12 22-4z', PAPER, 3) + shape('M50 26Q44 8 58 2q10 10-8 24z', GOLD, 3) + line('M14 32q36-12 72 0', GOLD, 4),
  plug: line('M50 66q0 18-16 18T12 92', INK, 8) + box(36, 10, 8, 24, STEEL, 2) + box(56, 10, 8, 24, STEEL, 2) + shape('M24 32h52v12q0 24-26 24T24 44z', '#e8e2d0') + flat('M54 38l-14 14h9l-4 12 15-16h-9z', RED),
  phone: turned(8, box(26, 6, 48, 88, INK, 9) + box(32, 16, 36, 62, '#8fd0ee', 2, 0) + flat('M32 60l36-40v24L46 78H32z', '#fff', 0.4) + dot(50, 86, 3.5, PAPER, 0)),
  machine: box(14, 26, 62, 52, '#7f93a6', 6) + dot(36, 52, 16, GLASS) + dot(36, 52, 5, RED, 3) + box(60, 36, 9, 9, GOLD, 2, 3) + box(60, 52, 9, 16, INK, 2, 0) + line('M30 26v-8h30M76 60h12V36') + dot(88, 30, 7, RED) + line('M22 78v10M68 78v10', INK, 7) + `<g opacity=".7">${dot(64, 12, 6, '#fff', 3)}</g>`,
  candle: shape('M34 42h32v46H34z', PAPER) + shape('M34 42h32v10q-6 8-10 0-4 18-10 4-6 8-12-2z', '#fffdf4', 3) + line('M50 42v-8') + shape('M50 4q16 20 0 32-16-12 0-32z', '#ff9d2e', 3) + flat('M50 18q7 9 0 14-7-5 0-14z', '#ffe58a') + shape('M20 86h60q-4 10-30 10T20 86z', GOLD),
  ice: shape('M12 34l38-18 38 18v36L50 90 12 70z', '#bfe8f5') + line('M12 34l38 16 38-16M50 50v40') + flat('M20 44l22 9v10L20 54z', '#fff', 0.8) + line('M62 62l14-6', '#fff', 5),
  shard: shape('M8 52L36 10l12 34zM54 48L46 6l44 26zM52 56l40-14-14 46zM44 56l22 36-50-12z', GLASS) + line('M24 38l10-14M64 22l14 8M72 60l8-6M34 72l10 6', '#fff', 5),
  glasses: line('M42 50q8-8 16 0M10 46L4 34M90 46l6-12', INK, 6) + dot(26, 54, 18, GLASS, 6) + dot(74, 54, 18, GLASS, 6) + line('M18 56l12-12M66 56l12-12', '#fff', 5),
  statue: box(22, 78, 56, 14, '#8f8aa3') + shape('M26 78q0-20 16-22v-8q-8-6-8-20 2-18 18-18t16 18q0 14-8 20v8q16 2 16 22z', '#d9d5e6') + line('M44 28h2M58 28h2', INK, 5) + line('M52 28v10h-4M46 44h10', INK, 3) + shape('M34 22q4-14 18-14t16 14q-16-6-34 0z', '#b3adc8', 3),
  chair: box(26, 8, 10, 84, WOOD) + box(64, 52, 10, 40, WOOD) + shape('M26 12h34v34H26z', '#c98a4b') + shape('M22 48h54v12H22z', '#c98a4b') + line('M37 14v30M48 14v30', INK, 3),
  umbrella: turned(14, line('M50 40v40q0 10-9 10t-9-9', INK, 7) + shape('M8 50Q12 12 50 12t42 38q-8-8-14-8-8 0-14 8-6-8-14-8t-14 8q-6-8-14-8-6 0-14 8z', RED) + line('M50 12v-6M36 50q0-24 14-38M64 50q0-24-14-38', INK, 4)),
  wheel: dot(50, 50, 40, DARK) + dot(50, 50, 27, PAPER) + line('M50 23v54M23 50h54M31 31l38 38M69 31L31 69', STEEL, 5) + dot(50, 50, 8, RED),
  clock: line('M28 86l-8 8M72 86l8 8', INK, 7) + shape('M18 30q0-16 16-18zM82 30q0-16-16-18z', GOLD) + dot(50, 54, 35, GOLD) + dot(50, 54, 26, PAPER, 3) + line('M50 54V36M50 54l13 8', INK, 5) + dot(50, 54, 3, RED, 0),
  box: shape('M8 38l42-16 42 16v38L50 94 8 76z', '#d0a066') + shape('M8 38l42 16 42-16M50 54v40', 'none') + flat('M42 25l42 16-8 3-42-16z', '#a87842') + line('M18 66l14 6', '#7a5128', 4),
  brush: turned(40, box(43, 40, 14, 56, BLUE, 7) + box(34, 30, 32, 14, PAPER, 4) + shape('M34 30l-6-24h9l3 12 4-12h12l4 12 3-12h9l-6 24z', '#f5cf73', 3)),
  stain: shape('M50 14q10 20 22 20 18 0 16 16-2 10-10 14 10 18-8 20-10 0-16-8-10 14-22 6-8-6-2-16-20 4-22-10 0-14 18-14 18-4 24-28z', '#6fa53c') + dot(84, 22, 6, '#6fa53c') + dot(14, 24, 4.5, '#6fa53c') + flat('M44 44q4-8 10-6-6 4-6 12-8 0-4-6z', '#fff', 0.5),
};
export const icon = (name: Icon) => svg(100, 100, ICONS[name]);

/** The same numbers for the same seed, so that everybody sees the same face. */
function dice(seed: number) {
  let x = seed * 48271 + 11;
  return (sides: number) => {
    x = (x * 48271) % 2147483647;
    return x % sides;
  };
}

const SKINS = ['#f3cfa8', '#e8b48a', '#c98d5e', '#8f5b3a', '#f6dcc4', '#d9a878', '#f3cfa8', '#c98d5e', '#8f5b3a', '#f6dcc4', '#a9d3a0'];
const HAIRS = ['#2f2430', '#6b3b22', '#a85c2c', '#d9a53c', '#c94f2c', '#9a94a8', '#efe9e0', '#5b4a8a'];
const CLOTHES = ['#7a2e3a', '#2f4f6b', '#3f6b4a', '#6b4a7f', '#a86a2c', '#37334a', '#b0566e', '#4b7f86'];

/** Head and shoulders in a 200x220 box. */
export function portrait({ seed, female }: Portrait) {
  const roll = dice(seed);
  const from = (list: string[]) => list[roll(list.length)];
  const [skin, hair, cloth, second] = [from(SKINS), from(HAIRS), from(CLOTHES), from([PAPER, GOLD, RED, '#cfe9ef'])];
  const nose = [
    line('M100 96q14 18 0 22', INK, 4), oval(100, 112, 13, 10, skin), shape('M98 92l18 28H98', skin), oval(100, 112, 19, 13, '#e58f78'), shape('M94 90q22 6 18 32-12 6-20-4', skin),
  ][roll(5)];
  const eyes = [
    dot(78, 90, 5, INK, 0) + dot(122, 90, 5, INK, 0),
    dot(78, 90, 12, '#fff') + dot(122, 90, 12, '#fff') + dot(81, 91, 4, INK, 0) + dot(119, 91, 4, INK, 0),
    dot(78, 90, 12, '#fff') + dot(122, 90, 12, '#fff') + shape('M65 90q0-14 13-14t13 14zM109 90q0-14 13-14t13 14z', skin) + dot(79, 95, 4, INK, 0) + dot(121, 95, 4, INK, 0),
    dot(76, 90, 14, '#fff') + dot(124, 88, 9, '#fff') + dot(76, 92, 5, INK, 0) + dot(124, 88, 3.5, INK, 0),
    line('M68 91q10-10 20 0M112 91q10-10 20 0', INK, 5),
  ][roll(5)];
  const extra = [
    '', '', '', '', '', '',
    `<g fill="none" stroke="${INK}" stroke-width="5"><circle cx="77" cy="90" r="19"/><circle cx="123" cy="90" r="19"/><path d="M96 88q4-4 8 0M58 86l-14-4M142 86l14-4"/></g>`,
    `<circle cx="123" cy="90" r="18" fill="#fff" fill-opacity=".35" stroke="${GOLD}" stroke-width="6"/>${line('M138 102q8 30 0 60', GOLD, 3)}`,
    shape('M58 78h38l-4 24q-16 6-30 0z', INK) + line('M44 62l108 24', INK, 5),
  ][roll(9)];
  const brows = [line('M64 70q14-8 26 0M110 70q12-8 26 0', hair, 7), line('M64 64l26 10M136 64l-26 10', hair, 8), line('M64 74l26-10M136 74l-26-10', hair, 6), line('M64 66q12-12 26-2M110 74h26', hair, 7)][roll(4)];
  const mouth = [line('M84 138q16 10 32 0'), line('M84 142q16-10 32 0'), line('M86 140h28'), shape('M82 134q18 6 36 0-4 20-18 20t-18-20z', '#7a2430') + flat('M86 137q14 4 28 0l-2 6q-12 3-24 0z', '#fff'), line('M86 142q18 4 30-8')][roll(5)];
  const lips = shape('M84 138q8-8 16-3 8-5 16 3-6 12-16 12t-16-12z', '#c8324a') + line('M86 139q14 5 28 0', INK, 3);
  const beard = [
    '', '',
    shape('M100 124q-14-10-32 6-12 6-22-4 6 20 26 18 18-2 28-12 10 10 28 12 20 2 26-18-10 10-22 4-18-16-32-6z', hair),
    shape('M100 124q-22-4-28 10 28 4 28 0t28 0q-6-14-28-10z', hair),
    shape('M50 104q4 62 50 66 46-4 50-66-14 22-32 20-18-6-36 0-18 2-32-20z', hair) + line('M88 142q12 6 24 0', INK, 4),
    shape('M88 150q12-6 24 0l-6 26q-6 6-12 0z', hair),
  ][female ? 0 : roll(6)];
  const [behind, top] = (female ? [
    ['M40 90Q30 20 100 20t60 70v84q-20 8-30-4H70q-10 12-30 4z', 'M48 84Q46 34 100 32t52 52q-30-4-44-28-18 26-60 28z'],
    ['M44 96Q36 22 100 22t56 74v36H44z', 'M46 92Q44 36 100 34t54 58q-14-26-54-28-40 2-54 28z'],
    ['', 'M48 82Q44 36 100 34t52 48q-26-26-52-26T48 82zM76 36Q68 4 100 4t24 32q-24-8-48 0z'],
    ['M34 110Q6 60 44 36 60 2 100 10q42-8 58 26 34 24 8 74l-20 16H52z', 'M46 78Q48 34 76 40q24-20 44 0 32-6 34 38-14-18-30-14-22-14-42 0-22-4-36 14z'],
    ['', 'M46 84Q36 40 62 30 68 0 100 4t38 26q26 10 16 54-20-24-54-24T46 84z'],
  ] : [
    ['', ''],
    ['', 'M46 86Q40 32 100 30t54 56l-10-18q-44-14-88 0z'],
    ['', 'M46 80Q40 40 74 34q20-30 72-12-14 6-8 14 18 10 16 44-10-22-30-26-40 4-78 26z'],
    ['', 'M46 98q-10-6-6-20 6-10 12-4l4 20zM154 98q10-6 6-20-6-10-12-4l-4 20z'],
    ['', 'M44 92Q34 28 100 26t56 66q-10-18-14-22H58q-10 6-14 22z'],
  ])[roll(5)];
  const hat = [
    '', '', '', '', '',
    shape('M54 46Q52 3 100 3t46 43z', DARK) + shape('M30 48q70-22 140 0-6 14-70 14T30 48z', DARK) + flat('M55 36q45-10 90 0v9q-45-10-90 0z', RED),
    shape('M34 46Q40 6 104 4t58 34q-10 18-128 8z', '#a8323f') + dot(104, 4, 5, '#a8323f'),
    shape('M62 44V3h76v41z', INK) + shape('M36 46q64-14 128 0-4 12-64 12T36 46z', INK) + flat('M63 26h74v12H63z', '#8d2f43'),
    shape('M48 46q2-40 52-40t52 40z', '#c98a4b') + shape('M96 44q50-6 76 12-30 10-80 0z', '#a86a2c'),
    `<g transform="translate(136 46) scale(.42) rotate(14)">${ICONS.flower.replace(/^.*?<ellipse/, '<ellipse')}</g>`,
  ][roll(10)];
  const neck = [
    shape('M100 178l-22-12-4 26 26-10 26 10-4-26z', second),
    shape('M92 172h16l8 40-16 12-16-12z', second),
    `<g fill="${second}" stroke="${INK}" stroke-width="3">${[[70, 170], [80, 180], [93, 186], [107, 186], [120, 180], [130, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>`,
    shape('M66 158q34 14 68 0l4 18q-38 16-76 0z', second),
    shape('M70 166l30 34 30-34 12 8-42 46-42-46z', second),
  ][roll(5)];
  return svg(200, 220, `${behind && shape(behind, hair)}${shape('M12 222q0-48 50-54h76q50 6 50 54z', cloth)}${shape('M82 146h36v28q-18 12-36 0z', skin)}${neck}
    ${oval(46, 98, 10, 14, skin)}${oval(154, 98, 10, 14, skin)}${shape(['M48 84q0-52 52-52t52 52q0 76-52 76T48 84z', 'M50 70q2-38 50-38t50 38l4 48q-6 44-54 44t-54-44z', 'M56 76q0-46 44-46t44 46q2 88-44 92-46-4-44-92z'][roll(3)], skin)}
    ${female ? flat('M58 112a10 7 0 0 0 20 0 10 7 0 0 0-20 0zM122 112a10 7 0 0 0 20 0 10 7 0 0 0-20 0z', '#e58f78', 0.6) : ''}${eyes}${female ? line('M64 82l-8-6M136 82l8-6', INK, 4) : ''}${brows}${female && roll(2) ? lips : mouth}${beard}${nose}${extra}${top && shape(top, hair)}${hat}`);
}

const badgeShape = 'M50 6l12 12 17-2 3 17 15 9-8 15 8 15-15 9-3 17-17-2-12 10-12-10-17 2-3-17-15-9 8-15-8-15 15-9 3-17 17 2z';
export const BADGE = svg(100, 104, shape(badgeShape, GOLD) + dot(50, 54, 23, PAPER, 3) + shape('M50 38l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z', RED, 3));

/** On the closed secret card: a fingerprint under a magnifying glass. */
export const SEAL = svg(100, 100, `<g fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"><circle cx="42" cy="42" r="32"/><path d="M66 66l26 26" stroke-width="12"/><path d="M28 50q-2-24 14-24t14 24M36 58q0-22 6-22t6 24M24 38q6-14 18-14M42 48v14"/></g>`);

export const ROLE_ICON: Record<Role, string> = {
  expert: svg(100, 100, shape('M20 96q0-30 30-30t30 30z', '#f4f8fa') + line('M50 68v26') + dot(50, 38, 24, '#f3cfa8') + shape('M24 34q0-26 26-26t26 26q-26-10-52 0z', '#dfe8ee') + dot(40, 38, 8, GLASS, 3) + dot(60, 38, 8, GLASS, 3) + shape('M34 50h32v8q-16 12-32 0z', '#8fd0c4', 3)),
  murderer: svg(100, 100, shape('M14 96q0-34 36-34t36 34z', INK) + dot(50, 44, 24, '#e8dcc8') + shape('M8 32q42-14 84 0-10 8-42 8T8 32z', INK) + shape('M28 30q0-26 22-26t22 26z', INK) + flat('M29 24q21-6 42 0v6q-21-6-42 0z', RED) + line('M34 42l12 5M66 42l-12 5', INK, 5) + shape('M26 58q24-8 48 0l-2 14q-22 10-44 0z', '#7a2430')),
  accomplice: svg(100, 100, shape('M14 96q0-32 36-32t36 32z', '#4b5b7a') + dot(50, 42, 25, '#e8b48a') + shape('M26 34q24-10 48 0v14q-12 8-20-2h-8q-8 10-20 2z', INK) + dot(38, 41, 4, '#fff', 0) + dot(62, 41, 4, '#fff', 0) + shape('M25 32q0-22 25-22t25 22z', '#6b4a7f') + line('M44 58q8 5 14-1')),
  witness: svg(100, 100, shape('M4 50Q50 4 96 50 50 96 4 50z', '#fff') + dot(50, 50, 21, BLUE) + dot(50, 50, 10, INK, 0) + dot(57, 43, 4, '#fff', 0)),
  detective: svg(100, 100, shape('M12 96q0-32 38-32t38 32z', '#a8824e') + dot(50, 46, 23, '#f3cfa8') + shape('M20 40q-4-28 30-30 34 2 30 30-14-8-30-8t-30 8z', '#8a6a3c') + shape('M8 44q14-14 34-10-6 12-34 10zM92 44q-14-14-34-10 6 12 34 10z', '#a8824e') + line('M50 12v20', INK, 3) + dot(42, 48, 3, INK, 0) + dot(58, 48, 3, INK, 0) + line('M44 59h12')),
};

/** Somebody running away in a long coat. */
export const RUNNER = svg(100, 100, `<g fill="${INK}" stroke="${PAPER}" stroke-width="3" stroke-linejoin="round"><path d="M34 34q14-10 28 0l6 32-12 2 16 20-8 6-22-22-14 22-10-4 12-26-14 6z"/><circle cx="54" cy="22" r="12"/><path d="M32 16q22-10 44 2l-10 2q0-16-14-16T40 14z"/><path d="M62 38l20 12-4 7-20-8z"/></g>`);
export const STEPS_ART = [
  shape('M30 94V20h40v74z', '#8a4f2c') + dot(60, 58, 4, GOLD, 3) + box(37, 28, 26, 22, '#ffd97a', 2, 3),
  line('M50 94V30', INK, 9) + shape('M34 30h32l-6-22H40z', '#ffd97a') + line('M30 94h40', INK, 8),
  shape('M10 94V44l40-26 40 26v50z', '#a05a4a') + dot(50, 48, 14, PAPER) + line('M50 48v-8M50 48h6', INK, 4) + box(40, 70, 20, 24, INK, 2, 0),
  box(6, 60, 88, 14, STEEL) + line('M20 74v20M80 74v20', INK, 7) + box(34, 26, 32, 22, BLUE) + line('M50 48v12', INK, 5),
  shape('M8 78V44h26V22h34v24h18q8 6 8 32z', '#7a2e3a') + dot(26, 82, 11, STEEL) + dot(54, 82, 11, STEEL) + dot(80, 82, 11, STEEL) + box(40, 30, 20, 16, '#ffd97a', 2, 3) + `<g opacity=".8">${dot(80, 26, 8, '#fff', 3)}${dot(92, 12, 6, '#fff', 3)}</g>`,
].map((art) => svg(100, 100, art));

/** A person on the floor, drawn with chalk. */
export const CHALK = svg(620, 300, `<g fill="none" stroke="#f4f1e4" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="46 7"><path d="M120 108c-36-22-78 0-78 40s42 60 80 38c16 6 40 12 64 10l-22 62c-6 22 24 34 36 14l44-76c50 2 82 0 118-4l122 60c26 10 44-24 20-38l-92-52 108-34c26-10 14-48-14-42l-150 32c-48-8-88-8-126-4l-50-70c-14-20-46-2-34 20l32 56c-22-4-40-2-58-12z"/></g>`);

export const CONE = (n: number) => svg(70, 80, shape('M8 74L26 10q9-8 18 0l18 64z', GOLD) + `<text x="35" y="62" font-family="Chango" font-size="34" text-anchor="middle" fill="${INK}">${n}</text>`);

export const DESK_LAMP = svg(260, 240, `<path d="M70 96L0 240h230L150 96z" fill="#ffe9a8" opacity=".28"/>${line('M210 232l-52-78 34-70', INK, 16)}${line('M210 232l-52-78 34-70', '#3f8f6b', 8)}${shape('M170 228h80v10h-80z', '#2f6b50')}${shape('M54 100Q60 40 128 34l46-20 24 42-44 26q-8 26-20 32z', '#3f8f6b')}${oval(98, 104, 44, 11, '#fff3c2')}`);

/** A window at night, with rain that CSS moves. */
export const RAINY_WINDOW = svg(420, 520, `<path d="M0 0h420v520H0z" fill="#2a2338"/><path d="M20 20h380v480H20z" fill="#16203c"/><circle cx="310" cy="110" r="42" fill="#e8e4cf" opacity=".85"/><g fill="#0d1428"><path d="M20 500V330h60v-40h50v60h40V240h70v110h40v-70h60v80h60v140z"/></g><g fill="#ffd97a" opacity=".8"><path d="M94 306h10v12H94zM112 330h10v12h-10zM186 262h12v14h-12zM210 290h12v14h-12zM186 320h12v14h-12zM298 300h12v14h-12zM40 350h10v12H40zM360 384h10v12h-10z"/></g>
  <g class="crime-rain" stroke="#9fc3e8" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="${Array.from({ length: 54 }, (_, i) => `M${30 + ((i * 71) % 370)} ${-460 + ((i * 137) % 960)}l-8 30`).join('')}"/></g>
  <path d="M0 0h420v520H0zM20 20v480h380V20z" fill="#5b3a28" fill-rule="evenodd"/><path d="M203 20h14v480h-14zM20 246h380v14H20z" fill="#5b3a28"/><path d="M-10 500h440v24H-10z" fill="#7a5038"/>`);
