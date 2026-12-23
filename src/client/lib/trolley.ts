import { h } from './dom.ts';
import './trolley.css';

const INK = '#1d1a2f';
const WHITE = '#fff6e0';
const RED = '#f2553d';
const SUN = '#ffc63a';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const PINK = '#ff8fb8';
const GREY = '#9aa7b5';
const WOOD = '#a0622d';
const NAVY = '#33467a';
const PURPLE = '#8f6bd8';
const SKINS = ['#ffd9b8', '#f1b98c', '#d99a66', '#a9683e', '#7c4a2b', '#ffe3c9'];
const HAIRS = ['#3a2a22', '#6e3f17', '#c8702c', '#f0c35a', '#1d1a2f', '#8a3b2e'];
const SHIRTS = [RED, MINT, SKY, PINK, SUN, PURPLE, '#ff9a3c', '#6fbf4b'];
const PANTS = ['#44507a', '#5b4a3f', '#3b3b52', '#2f6b6a', '#7a3b52'];

type Point = [x: number, y: number];
type Draw = (random: () => number) => Figure;

/** Everything is drawn in a box of 120x164, with the feet at 148 and room for a hat above. */
interface Figure {
  back?: string;
  body: string;
  eyes: [x: number, y: number, r: number][];
  mouth?: Point;
  /** The top of the head, for hats, and how much bigger they are than on a person. */
  top: Point;
  hat?: number;
  neck: Point;
  hands: Point[];
  arms?: { calm: string; panic: string; up: Point[] };
}

/** The same picture every time for the same words. */
function dice(seed: string) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n = Math.imul(n ^ (n >>> 15), 2246822507) + 0x6d2b79f5;
    return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
  };
}

/** "- -5" is "5", which lets the mirrored paths below stay short. */
const path = (d: string) => d.replace(/--/g, ' ');
const fill = (d: string, color: string, more = '') => `<path d="${path(d)}" fill="${color}" ${more}/>`;
const ball = (x: number, y: number, r: number, color: string, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${color}"/>`;
const line = (d: string, color = INK, width = 3) => `<path d="${path(d)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
/** A thick line with an outline. */
const limb = (d: string, color: string, width = 11) => line(d, INK, width + 4) + line(d, color, width);
const at = ([x, y]: Point, art: string, size = 1, turn = 0) => `<g transform="translate(${x} ${y}) scale(${size}) rotate(${turn})">${art}</g>`;
const mirrored = (draw: (side: number) => string) => draw(-1) + draw(1);

/** Things to hold, about 44 wide around 0,0. */
const THINGS: Record<string, string> = {
  heart: fill('M0 18C-30-2-18-24 0-8 18-24 30-2 0 18z', RED),
  biscuit: ball(0, 0, 17, '#d99a55') + [[-6, -5], [6, -3], [-2, 7], [8, 8]].map(([x, y]) => ball(x, y, 2.5, INK)).join(''),
  briefcase: fill('M-7-12v-7H7v7', 'none') + fill('M-20-12h40v28h-40z', WOOD) + fill('M-4-2h8v7h-8z', SUN),
  suitcase: fill('M-7-14v-8H7v8', 'none') + fill('M-18-14h36v32h-36z', MINT) + line('M-10-14v32M10-14v32'),
  pillow: fill('M-20-14q20 6 40 0-5 14 0 28-20-6-40 0 5-14 0-28z', '#dfeaff'),
  stop: limb('M0 0v30', GREY, 4) + ball(0, -10, 18, RED) + line('M-10-10h20', WHITE, 6),
  book: fill('M-19-14Q-8-18 0-12q8-6 19-2v26Q8 8 0 14q-8-6-19-2z', WHITE) + line('M0-12v26M-13-6q6-2 9 1M13-6q-6-2-9 1'),
  paper: fill('M-14-18h28v36h-28z', WHITE) + line('M-8-9H8M-8-1H8M-8 7h9', INK, 2.5),
  letter: fill('M-19-12h38v25h-38z', WHITE) + line('M-19-12L0 4l19-16') + ball(0, 6, 4, RED),
  bag: fill('M-14-16h28l4 34h-36z', SUN) + fill('M-14-16l5 6 5-6 5 6 5-6 5 6 3-6z', WHITE) + ball(0, 4, 7, RED),
  cake: fill('M-18 0h36v17h-36z', PINK) + fill('M-18 0q5 9 9 0 5 9 9 0 5 9 9 0 5 9 9 0v-5h-36z', WHITE) + limb('M0-6v-9', SKY, 3) + ball(0, -20, 3, SUN),
  kitten: ball(0, 4, 15, '#ff9a3c', 13) + fill('M-14-2l-1-15 11 6zM14-2l1-15-11 6z', '#ff9a3c') + ball(-5, 2, 3, INK) + ball(5, 2, 3, INK) + line('M-4 9q4 4 8 0', INK, 2),
  hammer: limb('M0-6v26', WOOD, 5) + fill('M-14-18h24l5 6-5 6h-24z', GREY),
  plaster: at([0, 0], fill('M-19-7h38q5 7 0 14h-38q-5-7 0-14z', '#f1b98c') + fill('M-7-7H7V7H-7z', WHITE), 1, -30),
  clock: fill('M-14-12l-7-6 8-6zM14-12l7-6-8-6z', SUN) + ball(0, 0, 18, RED) + ball(0, 0, 13, WHITE) + line('M0-8v8l6 4'),
  plunger: limb('M0-20v26', WOOD, 5) + fill('M-14 18q0-15 14-15t14 15z', RED),
  flower: limb('M0 0v22', '#3f9a4a', 3) + [0, 72, 144, 216, 288].map((a) => at([0, -8], ball(0, -8, 6, PINK), 1, a)).join('') + ball(0, -8, 5, SUN),
  balloon: line('M0 14Q-6 24 2 34', INK, 2) + ball(0, -6, 17, SKY, 20) + line('M7-16q4 4 3 9', WHITE, 3),
  ticket: at([0, 0], fill('M-19-11h38v7q-6 4 0 8v7h-38v-7q6-4 0-8z', SUN) + line('M7-7v14', INK, 2), 1, -12),
  cup: fill('M12-6h8q4 9-8 12', 'none') + fill('M-14-10h27l-3 26h-21z', WHITE) + line('M-6-16q-4-5 0-9M4-16q-4-5 0-9', GREY, 3),
  milk: fill('M-10-8l5-8H5l5 8v26h-20z', WHITE) + fill('M-10 0h20v10h-20z', SKY),
  skateboard: at([0, 0], fill('M-24-4q-3-6 4-4h40q7-2 4 4-3 5-8 5h-32q-5 0-8-5z', PINK) + ball(-12, 7, 5, INK) + ball(12, 7, 5, INK), 1, -18),
  lamp: ball(0, 0, 24, 'rgba(255, 214, 90, .45)') + fill('M-9-12H9l4 26h-26z', SUN) + fill('M-7-12q0-11 14 0z', GREY),
  yarn: ball(0, 0, 16, PURPLE) + line('M-13-6Q2-4 10 12M-15 2Q-2 4 2 15M-4-15Q12-8 15 4', WHITE, 2.5) + line('M-12-20L12 16', GREY, 3.5),
  trumpet: limb('M-20 2h24', SUN, 5) + fill('M4-3q10 0 16-10v30Q14 7 4 7z', SUN) + fill('M-12-6h12V8h-12z', 'none'),
  umbrella: limb('M0-6v24q0 6-6 5', WOOD, 3) + fill('M-24-4Q-20-26 0-26t24 22q-6-6-12 0-6-6-12 0-6-6-12 0-6-6-12 0z', RED),
  icecream: fill('M-10 0h20L0 26z', '#d99a55') + ball(0, -7, 12, PINK) + ball(3, -17, 4, RED),
  can: fill('M-14-8h22v24h-22z', MINT) + limb('M8 6l14-14', MINT, 4) + fill('M-14-6q-12 8 0 18', 'none'),
  box: fill('M-18-14h36v31h-36z', '#d9a566') + fill('M-4-14h8v31h-8z', RED) + fill('M-18-4h36v7h-36z', RED),
  guitar: at([0, 0], limb('M0-4v-28', WOOD, 5) + fill('M-10-4q10-8 20 0-3 7 4 14 2 14-14 14T-14 10q7-7 4-14z', '#ff9a3c') + ball(0, 8, 5, INK), 1, 32),
  scissors: line('M-8-18L6 8M8-18L-6 8', INK, 9) + line('M-8-18L6 8M8-18L-6 8', GREY, 5) + mirrored((s) => `<circle cx="${s * 9}" cy="13" r="6" fill="none" stroke="${RED}" stroke-width="5"/>`),
  medal: fill('M-9-22h18L4 0h-8z', SKY) + ball(0, 8, 12, SUN) + line('M0 2v12', INK, 3),
  broom: limb('M0-34v38', WOOD, 4) + fill('M-13 22L-7 2H7l6 20z', SUN) + line('M-4 10l-2 12M4 10l2 12', INK, 2),
  bread: at([0, 0], fill('M-24 0q0-10 12-10h24q12 0 12 10t-12 10h-24q-12 0-12-10z', '#d99a55') + line('M-10-7l5 9M0-7l5 9M10-7l5 9', WHITE, 3), 1, -35),
  money: ball(0, 5, 17, WOOD, 15) + fill('M-8-9l-5-9h26l-5 9z', WOOD) + ball(0, 5, 8, SUN),
  bell: fill('M-16 12q5-4 5-14 0-12 11-12t11 12q0 10 5 14z', SUN) + ball(0, 15, 4, INK),
  microphone: limb('M0 0v20', GREY, 6) + ball(0, -8, 10, '#5b5870') + line('M-8-8H8M0-17v17', GREY, 2),
  brush: limb('M0-2v24', WOOD, 5) + fill('M-6-2q-4-10 6-20 10 10 6 20z', PURPLE),
  ball: ball(0, 0, 16, RED) + fill('M-16 0q16-10 32 0 0 5-2 8-14-9-28 0-2-3-2-8z', WHITE),
  tie2: fill('M-5-20H5l3 8-8 32-8-32z', PINK),
  megaphone: at([0, 0], fill('M-16-6L14-18v36L-16 6z', RED) + fill('M14-18q7 18 0 36', WHITE) + limb('M-8 8l3 12', INK, 3), 1, -14),
  clipboard: fill('M-15-16h30v36h-30z', WOOD) + fill('M-11-11h22v27h-22z', WHITE) + fill('M-6-20H6v8H-6z', GREY) + line('M-6-4H6M-6 3H6M-6 10H2', INK, 2),
  drum: fill('M-19-6h38v20q-19 9-38 0z', RED) + ball(0, -6, 19, WHITE, 7) + line('M-6-10l-14-16M6-10l14-16', WOOD, 4),
  knife: at([0, 0], fill('M-4 4V-20q10 6 9 24z', GREY) + fill('M-5 4H6v16H-5z', INK), 1, 20),
  drill: fill('M-16-12H8v14h-24z', SUN) + fill('M8-8l16 3-16 3z', GREY) + fill('M-12 2h9v16h-9z', INK),
  fish: ball(-2, 0, 17, SKY, 10) + fill('M12 0l12-9v18z', SKY) + ball(-11, -2, 2.5, INK),
  phone: fill('M-11-20h22v40h-22z', INK, 'stroke="#fff6e0"') + fill('M-7-14H7V11H-7z', SKY) + ball(0, 15.5, 1.8, WHITE),
  key: `<circle cx="0" cy="-11" r="8" fill="none" stroke="${INK}" stroke-width="9"/><circle cx="0" cy="-11" r="8" fill="none" stroke="${SUN}" stroke-width="5"/>` + limb('M0-3v22M0 18h8M0 10h7', SUN, 4),
  doll: fill('M-12 20L-7 0H7l5 20z', NAVY) + ball(0, -9, 12, '#ffd9b8') + fill('M-12-12q12-16 24 0-12-5-24 0z', RED) + ball(-4, -9, 2.4, INK) + ball(5, -9, 2.4, INK) + line('M-5-3H6', INK, 3),
  sock: fill('M-8-20H6V2q0 4 10 7 6 9-4 11-22 2-20-14z', MINT) + line('M-7-13H5M-8-5H5', WHITE, 4),
  cheese: fill('M-20 14V0L16-14 20 0v14z', SUN) + ball(-6, 7, 3.5, '#d99a1c') + ball(9, 4, 4.5, '#d99a1c'),
  crown: '',
  axe: limb('M0-18v40', WOOD, 5) + fill('M-2-20q16-6 20 4 2 12-6 16-4-10-14-8z', GREY),
  wand: limb('M-8 18L6-10', INK, 5) + fill('M10-26l3 8 9 1-7 5 3 9-8-5-8 5 3-9-7-5 9-1z', SUN),
  camera: fill('M-20-9h10l4-7H6l4 7h10v24h-40z', '#5b5870') + ball(0, 3, 9, SKY) + ball(14, -4, 2.5, RED),
  pineapple: fill('M0-8l-12-12 8 1 4-9 4 9 8-1z', '#3f9a4a') + ball(0, 6, 12, SUN, 15) + line('M-9-1L7 17M9-1L-7 17M-11 8L1 20M11 8L-1 20', '#c98a10', 2),
  shoe: fill('M-18-10h12q6 10 20 10 8 3 6 12h-38z', RED) + line('M-18 12h38', WHITE, 4),
  bomb: ball(0, 5, 16, '#3b3850') + line('M8-9q4-12 14-8', WOOD, 4) + fill('M22-26l2 6 6 2-6 3-2 6-3-6-6-2 6-3z', SUN) + line('M-8-1q2-5 6-6', WHITE, 3),
  bagpipes: limb('M-6-6L-16-32M2-8v-28M8-6L18-30', WOOD, 5) + ball(0, 4, 20, '#a8323f', 14) + line('M-14-3L6 16M-4-9l18 18', SUN, 2.5),
  violin: at([0, 0], limb('M0-6v-22', WOOD, 4) + fill('M-8-6q8-6 16 0-3 6 2 11 0 12-10 12T-10 5q5-5 2-11z', '#b5652a') + line('M0-24V12', WHITE, 1.5), 1, 36) + line('M-20-14L22 6', WOOD, 3),
  sword: limb('M0 6v14', WOOD, 5) + limb('M-10 6h20', WOOD, 4) + fill('M-5 6v-32l5-7 5 7V6z', '#d9b27c'),
  printer: fill('M-10-22h20v14h-20z', WHITE) + fill('M-21-10h42V8h-42z', GREY) + fill('M-12 4h24v16h-24z', WHITE) + ball(14, -4, 2.5, RED),
  spider: line('M-6 0q-12-12-16 2M-6 2q-10-2-14 12M6 0q12-12 16 2M6 2q10-2 14 12') + ball(0, 0, 10, '#3b3850') + ball(-4, -2, 3, WHITE) + ball(4, -2, 3, WHITE),
  pan: limb('M10 0h20', INK, 5) + ball(-4, 0, 16, '#5b5870', 11) + ball(-4, -1, 9, WHITE, 6) + ball(-3, -1, 4, SUN),
  bee: ball(-3, -9, 7, '#dfeaff') + ball(5, -9, 7, '#dfeaff') + ball(0, 0, 13, SUN, 9) + line('M-3-8V8M4-8V8', INK, 4),
  blower: fill('M-20-10H2l22 8v8L2 4h-22z', '#ff9a3c') + fill('M-14-10q6-12 12 0', 'none') + line('M28-2h9M28 5h7', WHITE, 3),
  toaster: fill('M-12-22h9v16h-9zM3-22h9v16H3z', '#d99a55') + fill('M-20-10h40v26h-40z', GREY),
  piano: fill('M-22-20h44v34h-44z', '#4a3550') + fill('M-24 0h48v9h-48z', WHITE) + line('M-17 0v5M-9 0v5M-1 0v5M7 0v5M15 0v5', INK, 4),
  fridge: fill('M-15-26h30v44h-30z', '#bfe3f2') + line('M-15-10h30M-9-19v5M-9-4v9'),
  cactus: limb('M-9 2h-7v-10M9-4h7v-10', '#4a9a4a', 8) + fill('M-9 12V-14q9-12 18 0v26z', '#4a9a4a') + fill('M-12 10h24l-3 11h-18z', '#c8702c'),
  scale: fill('M-22 2h44l-3 12h-38z', GREY) + fill('M-16 2q0-20 16-20T16 2z', WHITE) + line('M0 0l6-11', RED, 3),
  scooter: limb('M14-26l-6 0 6 38h-30', MINT, 4) + ball(-18, 14, 6, INK) + ball(16, 14, 6, INK),
};

/** Around 0,0, the top of a head that is 54 wide. */
const HATS: Record<string, string | ((color: string) => string)> = {
  nightcap: (c) => fill('M-26 13C-26-18 18-24 34 16 22 6 10 14-26 13z', c) + ball(35, 20, 6, WHITE),
  cowboy: fill('M-20 8c-2-30 10-28 20-20 10-8 22-10 20 20z', WOOD) + fill('M-42 0q14 12 42 10T42 0q-4 19-42 19T-42 0z', WOOD),
  cap: (c) => fill('M-26 13c0-30 52-30 52 0z', c) + fill('M4 7h32q5 8-5 9H2z', c),
  helmet: fill('M-28 13c0-38 56-38 56 0z', RED) + fill('M-34 11h68v7h-68z', RED) + ball(0, -1, 8, SUN),
  nurse: fill('M-19 7l-4-18q23-8 46 0l-4 18q-19-6-38 0z', WHITE) + at([0, -4], THINGS.heart, 0.35),
  police: fill('M-30-2Q0-24 30-2l-7 11h-46z', NAVY) + fill('M-23 9q23-6 46 0-2 8-23 8t-23-8z', INK) + ball(0, 1, 5, SUN),
  sunhat: fill('M-20 9c0-28 40-28 40 0z', '#f3d27a') + ball(0, 10, 39, '#f3d27a', 8) + line('M-19 4q19 6 38 0', RED, 5),
  beret: (c) => line('M0-9v-7', INK, 5) + fill('M-28 10C-34-16 30-20 28 6q-28-8-56 4z', c),
  beanie: (c) => fill('M-26 13c0-34 52-34 52 0z', c) + fill('M-28 7h56v10h-56z', WHITE) + ball(0, -16, 7, WHITE),
  knight: fill('M0-12q18-24 30-8-14-2-26 14z', RED) + fill('M-29 27v-14c0-34 58-34 58 0v14l-8-10h-42z', GREY),
  chef: fill('M-19 5c-18-4-14-27 3-23 5-15 27-15 32 0 17-4 21 19 3 23v9h-38z', '#fff'),
  top: fill('M-18 7v-34h36V7z', INK, 'stroke="#5b5870"') + fill('M-18-1h36v8h-36z', RED) + fill('M-31 7h62v6h-62z', INK, 'stroke="#5b5870"'),
  party: (c) => fill('M-17 11L0-29l17 40Q0 5-17 11z', c) + line('M-10-4l16 8M-4-16l9 5', WHITE, 4) + ball(0, -29, 6, SUN),
  crown: fill('M-23 11l-5-29 15 13L0-23l13 18 15-13-5 29q-23-7-46 0z', SUN) + ball(0, 2, 4, RED),
  sailor: fill('M-26-1q26-20 52 0l-3 9h-46z', WHITE) + fill('M-24 6q24-6 48 0v7q-24-5-48 0z', NAVY),
  headset: `<path d="M-28 28c-4-40 60-40 56 0" fill="none" stroke="${INK}" stroke-width="7"/>` + mirrored((s) => ball(s * 28, 29, 8, RED, 11)),
  headband: fill('M-26 13q26-15 52 0l1 8q-27-13-54 0z', RED),
  wizard: fill('M-22 11Q-6-14 6-36q6 26 18 47-22-7-46 0z', PURPLE) + ball(0, 11, 36, PURPLE, 6) + at([2, -6], fill('M0-7l2 5 5 0-4 3 2 6-5-3-5 3 2-6-4-3 5 0z', SUN)),
  pirate: fill('M-38 10Q-20-30 0-19q20-11 38 29-38-12-76 0z', INK, 'stroke="#5b5870"') + ball(0, -4, 6, WHITE) + line('M-10 5l20-4M10 5l-20-4', WHITE, 3),
  pilot: fill('M-28 30v-17c0-32 56-32 56 0v17l-7-13h-42z', WOOD) + mirrored((s) => ball(s * 11, 4, 9, SKY, 7)),
  bow: (c) => at([14, 2], fill('M0 0l-17-11v22zM0 0l17-11v22z', c) + ball(0, 0, 5, c), 1, 14),
  bride: [-20, -10, 0, 10, 20].map((x) => ball(x, 6 + (x * x) / 60, 6, x % 20 ? PINK : WHITE)).join(''),
  gnome: fill('M-27 14Q-12-12 0-40q12 28 27 54-27-9-54 0z', RED),
  clown: mirrored((s) => ball(s * 28, 20, 12, '#ff9a3c') + ball(s * 24, 6, 10, '#ff9a3c')),
};

/** Under the head: around 0,0, the neck. */
const NECKS: Record<string, string> = {
  tie: fill('M-6-1H6L3 6l4 18-7 7-7-7L-3 6z', RED),
  medal: line('M-10-3L0 14 10-3', SKY, 4) + ball(0, 17, 8, SUN),
};

function eyesOf(eyes: Figure['eyes'], mean: boolean) {
  const balls = eyes.map(([x, y, r]) => `<g class="tf-eye" style="transform-origin:${x}px ${y}px">${ball(x, y, r, '#fff')}<circle cx="${x + r * 0.12}" cy="${y + r * 0.12}" r="${r * 0.44}" fill="${INK}" stroke="none"/></g>`).join('');
  if (!mean) return balls;
  const brows = eyes.map(([x, y, r], i) => {
    const s = eyes.length === 1 ? 0 : i % 2 ? 1 : -1;
    return `M${x - r} ${y - r + (s < 0 ? -3 : s ? 2 : -1)}L${x + r} ${y - r + (s < 0 ? 2 : s ? -3 : -1)}`;
  }).join('');
  return balls + line(brows, INK, 4);
}

const LIPS = {
  calm: ([x, y]: Point) => line(`M${x - 7} ${y - 1}q7 7 14 0`, INK, 3),
  smile: ([x, y]: Point) => fill(`M${x - 11} ${y - 3}h22q-2 12-11 12t-11-12z`, WHITE),
  mean: ([x, y]: Point) => line(`M${x - 8} ${y + 1}q9 3 16-5`, INK, 3),
};

const legs = (color: string, y = 118, apart = 10) =>
  limb(`M${60 - apart} ${y}V142M${60 + apart} ${y}V142`, color, 10) + mirrored((s) => ball(60 + s * (apart + 3), 145, 9, INK, 5));

interface Person {
  skin?: string;
  hair?: string;
  shirt?: string;
  style?: 'short' | 'long' | 'bun' | 'curly' | 'bald' | 'none';
  dress?: boolean;
  old?: boolean;
  /** Smaller than an adult, with a bigger head. */
  small?: boolean;
  over?: string;
}

const PEOPLE: Record<string, (roll: () => number) => Person> = {
  man: (r) => ({ style: r() < 0.25 ? 'bald' : 'short' }),
  woman: (r) => ({ style: r() < 0.6 ? 'long' : 'curly', dress: r() < 0.6 }),
  person: (r) => ({ style: r() < 0.5 ? 'short' : 'curly' }),
  granny: () => ({ style: 'bun', hair: '#d9dde6', dress: true, old: true }),
  grandpa: () => ({ style: 'bald', hair: '#d9dde6', old: true }),
  child: (r) => ({ style: r() < 0.5 ? 'short' : 'curly', small: true }),
};

function person(base: string, wear: Set<string>, roll: () => number): Figure {
  const any = <T>(list: T[]) => list[Math.floor(roll() * list.length)];
  const p = { skin: any(SKINS), hair: any(HAIRS), shirt: any(SHIRTS), ...PEOPLE[base](roll) };
  if (wear.has('bun') || wear.has('curly')) p.style = wear.has('bun') ? 'bun' : 'curly';
  if (wear.has('mime') || wear.has('clown')) p.skin = '#fff';
  if (wear.has('vampire')) Object.assign(p, { skin: '#dfe6ee', hair: INK, style: 'short', shirt: WHITE });
  if (wear.has('beard') && !p.old) p.hair = any(['#a0622d', '#d98a3d', '#7a4a2a']);
  if (wear.has('tie')) p.shirt = '#f0f3f8';
  if (wear.has('lab') || wear.has('chef') || wear.has('astro') || wear.has('bride') || wear.has('nurse')) p.shirt = '#fff';
  if (wear.has('bride') || wear.has('nurse')) p.dress = true;
  if (wear.has('police')) p.shirt = NAVY;
  if (wear.has('knight')) p.shirt = GREY;
  if (wear.has('astro')) p.style = 'none';
  if (wear.has('hood')) Object.assign(p, { shirt: '#4a4a66', style: 'none' });
  const pants = wear.has('astro') ? '#fff' : any(PANTS);
  const [hy, hr] = p.small ? [58, 28] : [44, 27];
  const top = hy - hr;
  const shoulder = p.small ? 88 : 76;
  const [x, w] = [60, p.dress ? 34 : 25];

  const locks = {
    short: fill(`M${x - 28} ${hy + 2}c-4-40 60-42 56 0-3-10-8-15-14-16-14 4-28 2-36-2-4 4-5 10-6 18z`, p.hair),
    long: fill(`M${x - 27} ${hy - 4}c0-34 54-34 54 0-6-6-12-10-16-14-10 8-26 8-38 14z`, p.hair),
    bun: ball(x, top - 5, 11, p.hair) + fill(`M${x - 27} ${hy - 4}c0-34 54-34 54 0-10-10-20-13-27-13s-17 3-27 13z`, p.hair),
    curly: [-25, -15, -2, 12, 24].map((dx, i) => ball(x + dx, top + [16, 5, 0, 4, 15][i], 11, p.hair)).join(''),
    bald: mirrored((s) => ball(x + s * 27, hy + 2, 6, p.hair, 10)),
    none: '',
  };
  const behind = {
    long: fill(`M${x - 29} ${hy - 6}c-2-32 60-32 58 0l5 46q-34 12-68 0z`, p.hair), curly: ball(x, hy - 2, 34, p.hair, 32),
  };
  const back = [
    wear.has('cape') || wear.has('vampire') ? fill(`M42 ${shoulder}L20 138q40 12 80 0L78 ${shoulder}z`, wear.has('vampire') ? '#7a1f35' : RED) : '',
    wear.has('bride') ? fill(`M${x - 26} ${top + 8}Q14 90 18 136q42 10 84 0 4-46-16-${100 - top}z`, 'rgba(255, 255, 255, .6)') : '',
    (behind as Record<string, string>)[p.style ?? ''] ?? '',
  ].join('');
  const torso = p.dress ? `M${x - 15} ${shoulder - 4}h30L${x + w} 130q-${w} 9-${w * 2} 0z` : `M${x - w} ${shoulder + 6}q2-12 14-12h22q12 0 14 12l2 38h-54z`;
  const clothes = [
    wear.has('mime') ? line(`M37 ${shoulder + 12}h46M36 ${shoulder + 24}h48M36 ${shoulder + 36}h48`, INK, 5) : '',
    wear.has('lab') ? line(`M60 ${shoulder + 8}v32M44 ${shoulder + 28}h9`, GREY, 3) : '',
    wear.has('police') || wear.has('chef') ? [10, 20, 30].map((y) => ball(60, shoulder + y, 2.5, SUN)).join('') : '',
    wear.has('clown') ? [[48, 14], [66, 22], [52, 32], [72, 36]].map(([a, b]) => ball(a, shoulder + b, 5, SKY)).join('') : '',
    wear.has('astro') ? fill(`M48 ${shoulder + 12}h24v14H48z`, GREY) + ball(55, shoulder + 19, 3, RED) + ball(64, shoulder + 19, 3, MINT) : '',
    p.old && p.dress ? line(`M60 ${shoulder + 6}v48`, WHITE, 3) : '',
  ].join('');
  const face = [
    wear.has('beard') ? fill(`M${x - 26} ${hy + 3}q4 6 10 5h32q6 1 10-5 2 38-26 38t-26-38z`, p.old ? '#d9dde6' : p.hair) : '',
    wear.has('mask') ? fill(`M${x - 28} ${hy - 11}q28 8 56 0v17q-14 8-28 0-14 8-28 0z`, INK) : '',
    p.old ? line(`M${x - 20} ${hy + 11}q-3 3-1 6M${x + 20} ${hy + 11}q3 3 1 6`, 'rgba(29, 26, 47, .45)', 2) : '',
    wear.has('mime') || wear.has('clown') ? mirrored((s) => ball(x + s * 17, hy + 12, 5, PINK, 4)) : '',
  ].join('');
  const sleeve = p.shirt;
  const hand = (hx: number, hyy: number) => ball(hx, hyy, 7, wear.has('mime') || wear.has('astro') ? '#fff' : p.skin);
  const [low, high] = [shoulder + 26, shoulder - 24];
  return {
    back,
    body: `${legs(p.dress ? p.skin : pants, p.dress ? 126 : 116)}${fill(torso, p.shirt)}${clothes}${ball(x, hy, hr, p.skin)}${face}${locks[p.style ?? 'short']}`,
    eyes: [[x - 10, hy - 1, 7.5], [x + 11, hy - 1, 6.5]],
    mouth: [x, hy + 14],
    top: [x, top],
    neck: [x, shoulder - 2],
    hands: [[101, low + 2], [18, low + 4]],
    arms: {
      calm: limb(`M81 ${shoulder + 6}L98 ${low}M39 ${shoulder + 6}L22 ${low}`, sleeve, 9) + hand(99, low + 2) + hand(21, low + 2),
      panic: limb(`M81 ${shoulder + 6}L104 ${high}M39 ${shoulder + 6}L16 ${high}`, sleeve, 9) + hand(105, high) + hand(15, high),
      up: [[107, high - 8], [13, high - 8]],
    },
  };
}

interface Beast {
  color: string;
  belly?: string;
  /** Behind the head. */
  ears?: string;
  /** In front of the body, under the eyes. */
  front?: string;
  tail?: string;
  eyes?: Figure['eyes'];
  mouth?: Point;
  top?: Point;
}

const round = (x: number, y: number, r: number, color: string, inner?: string) => mirrored((s) => ball(60 + s * x, y, r, color) + (inner ? ball(60 + s * x, y, r * 0.5, inner) : ''));
const pointed = (color: string, y = 42) => mirrored((s) => fill(`M${60 + s * 26} ${y + 14}L${60 + s * 28} ${y - 14}L${60 + s * 6} ${y - 4}z`, color));
const snout = (color: string, y = 74, rx = 13) => ball(60, y, rx, color, 9);
const nose = (y = 68, color = INK) => ball(60, y, 5, color, 4);

/** Small animals that stand on two legs, because it is funnier and they can hold things. */
const BEASTS: Record<string, Beast> = {
  dog: { color: '#d99a55', belly: WHITE, front: mirrored((s) => fill(`M${60 + s * 24} 42q${s * 20} 4 ${s * 12} 38-${s * 14} 2-${s * 12}-38z`, WOOD)) + snout(WHITE) + nose(), tail: limb('M88 118q20-4 16-22', '#d99a55', 7) },
  otter: { color: '#8a5a3a', belly: '#e8cfa8', ears: round(24, 38, 7, '#8a5a3a'), front: snout('#e8cfa8', 74, 17) + nose(), tail: limb('M86 132q24 4 26-14', '#8a5a3a', 11) },
  horse: { color: '#b5784a', ears: pointed('#b5784a', 36), front: fill('M56 32q10-12 14 8-4 8-10 6z', INK) + ball(60, 78, 17, '#e8cfa8', 12) + ball(54, 78, 2, INK) + ball(66, 78, 2, INK), tail: limb('M88 112q22 4 14 26', INK, 7), mouth: [60, 84] },
  sloth: { color: '#9a8468', belly: '#cbb795', front: ball(60, 64, 23, '#e8d9ba', 18) + mirrored((s) => ball(60 + s * 11, 62, 9, '#6b563f', 6)) + nose(70) },
  deer: { color: '#b5784a', belly: WHITE, ears: mirrored((s) => limb(`M${60 + s * 14} 36l${s * 10}-24M${60 + s * 20} 24l${s * 13}-4M${60 + s * 22} 18l-${s * 4}-12`, WOOD, 5)) + round(29, 48, 8, '#b5784a'), front: snout(WHITE) + nose(69, RED) },
  bear: { color: '#8a5a3a', belly: '#cf9f6e', ears: round(23, 37, 10, '#8a5a3a', '#cf9f6e'), front: snout('#cf9f6e') + nose() },
  mouse: { color: '#a8a4b8', belly: '#dcd8e6', ears: round(27, 36, 15, '#a8a4b8', PINK), front: nose(72, PINK) + line('M42 74H28M42 78l-12 4M78 74h14M78 78l12 4', INK, 1.8), tail: line('M86 134q26 4 24-24', PINK, 5) },
  cow: { color: WHITE, ears: mirrored((s) => fill(`M${60 + s * 16} 38q${s * 4}-16 ${s * 14}-18 0 14-${s * 6} 22z`, '#e8cfa8') + ball(60 + s * 33, 52, 10, WHITE, 6)), front: fill('M66 32q26 2 22 34-22 2-22-34z', INK) + ball(60, 78, 19, PINK, 11) + ball(53, 77, 2.5, INK) + ball(67, 77, 2.5, INK) + fill('M36 108q14-6 16 10-8 12-16 2z', INK), mouth: [60, 84] },
  frog: { color: '#6fbf4b', belly: '#d6eeb0', ears: round(17, 36, 13, '#6fbf4b'), eyes: [[43, 35, 9], [77, 35, 9]], mouth: [60, 70], top: [60, 20] },
  tortoise: { color: '#8fb35a', front: fill('M34 100q26-14 52 0 6 34-26 36t-26-36z', '#e8cfa8') + line('M34 112q26 6 52 0M36 124q24 6 48 0', INK, 2) },
  elephant: { color: '#9fb0c4', belly: '#c4d0de', ears: mirrored((s) => ball(60 + s * 36, 56, 18, '#9fb0c4', 22) + ball(60 + s * 37, 56, 11, PINK, 14)), front: limb('M60 70q2 26-12 30', '#9fb0c4', 11), mouth: [74, 80] },
  monkey: { color: '#8a5a3a', belly: '#e8cfa8', ears: round(31, 58, 10, '#8a5a3a', '#e8cfa8'), front: mirrored((s) => ball(60 + s * 10, 58, 12, '#e8cfa8')) + ball(60, 74, 17, '#e8cfa8', 11), tail: line('M86 130q28 2 22-26-4-10-12-2', INK, 9) + line('M86 130q28 2 22-26-4-10-12-2', '#8a5a3a', 5) },
  sheep: { color: '#5b5870', belly: WHITE, ears: mirrored((s) => ball(60 + s * 32, 58, 11, '#5b5870', 6)), front: [-20, -8, 5, 18].map((dx, i) => ball(60 + dx, 37 - (i % 3) * 2, 11, WHITE)).join('') },
  squirrel: { color: '#c8702c', belly: WHITE, ears: pointed('#c8702c', 36), front: nose(71) + fill('M56 80h8v7h-8z', '#fff'), tail: fill('M84 136q34 0 32-36-2-30-24-28-10 4-4 14 14 0 10 18-4 14-18 14z', '#c8702c') },
  pig: { color: PINK, ears: pointed(PINK, 40), front: ball(60, 72, 13, '#ffb8d2', 9) + ball(55, 72, 2.5, INK) + ball(65, 72, 2.5, INK), tail: line('M88 122q14-10 14 0t-8 4', INK, 6) + line('M88 122q14-10 14 0t-8 4', PINK, 3), mouth: [60, 85] },
  lion: { color: '#f0b64a', ears: ball(60, 60, 41, '#b5652a', 39), front: snout(WHITE) + nose(), tail: limb('M88 122q22 0 18-22', '#f0b64a', 5) + ball(106, 98, 7, '#b5652a') },
  rabbit: { color: '#e6e0ee', ears: mirrored((s) => at([60 + s * 13, 20], ball(0, 0, 8, '#e6e0ee', 24) + ball(0, 2, 4, PINK, 16), 1, s * 10)), front: nose(70, PINK) + fill('M55 78h10v8H55z', '#fff') },
  cat: { color: '#7d7a92', belly: WHITE, ears: pointed('#7d7a92'), front: nose(70, PINK) + line('M42 72H26M42 77l-14 4M78 72h16M78 77l14 4', INK, 1.8), tail: limb('M86 132q28 0 20-32', '#7d7a92', 7) },
  kangaroo: { color: '#c08a55', belly: '#e8cfa8', ears: mirrored((s) => at([60 + s * 17, 30], ball(0, 0, 8, '#c08a55', 18) + ball(0, 2, 4, PINK, 12), 1, s * 14)), front: snout('#e8cfa8') + nose() + fill('M42 118q18 10 36 0-2 20-18 20t-18-20z', '#a06f40'), tail: limb('M84 134q26 8 32-8', '#c08a55', 11) },
  dino: { color: '#5fae7a', belly: '#d6eeb0', ears: [[60, 26], [38, 34], [82, 34]].map(([a, b]) => fill(`M${a - 9} ${b + 10}L${a} ${b - 14}l9 24z`, '#ff9a3c')).join(''), front: ball(60, 76, 20, '#5fae7a', 12) + ball(53, 72, 2, INK) + ball(67, 72, 2, INK) + fill('M48 83l4 7 4-6 4 7 4-7 4 6 4-7z', '#fff'), tail: fill('M82 136q30 6 36-24-14 6-32 2z', '#5fae7a') },
  goat: { color: '#efe6d2', ears: mirrored((s) => limb(`M${60 + s * 12} 36q${s * 4}-20 ${s * 18}-22`, GREY, 6) + ball(60 + s * 32, 56, 11, '#efe6d2', 6)), front: ball(60, 76, 13, '#d9cdb0', 10) + nose(71) + fill('M53 86h14l-7 18z', '#d9cdb0'), mouth: [60, 79] },
  walrus: { color: '#a5745c', belly: '#c99a80', front: mirrored((s) => fill(`M${60 + s * 5} 80h${s * 9}l-${s * 3} 28z`, '#fff') + ball(60 + s * 10, 76, 12, '#c99a80', 9)) + nose(68), mouth: [60, 90] },
  croc: { color: '#5a9a4a', belly: '#d6eeb0', ears: round(15, 36, 11, '#5a9a4a'), front: ball(60, 77, 27, '#5a9a4a', 13) + fill('M38 80l5 8 5-8 5 8 5-8 5 8 5-8 5 8 5-8 5 8 4-8z', '#fff') + ball(51, 70, 2, INK) + ball(69, 70, 2, INK), eyes: [[45, 36, 8], [75, 36, 8]], tail: fill('M82 136q30 6 36-20-14 4-32 0z', '#5a9a4a') },
  shark: { color: '#7f95ad', belly: WHITE, ears: fill('M46 38Q56 4 78 8q-6 14 0 30z', '#7f95ad'), front: fill('M40 74h40q-4 18-20 18T40 74z', '#fff') + line('M40 74l5 7 5-7 5 7 5-7 5 7 5-7 5 7 5-7', INK, 2.5), tail: fill('M84 128l30-20-4 38z', '#7f95ad') },
  monster: { color: PURPLE, belly: '#bfa6f2', ears: mirrored((s) => fill(`M${60 + s * 10} 36L${60 + s * 30} 12L${60 + s * 28} 46z`, SUN)), front: fill('M44 76h32q-3 18-16 18T44 76z', INK) + fill('M48 76l4 8 4-8zM64 76l4 8 4-8z', '#fff'), eyes: [[60, 56, 14]] },
  hedgehog: { color: '#e8cfa8', ears: `<path d="${Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (0.88 + (i / 21) * 1.24); const r = i % 2 ? 40 : 52; return `${i ? 'L' : 'M'}${60 + r * Math.cos(a) * 0.95} ${76 + r * 1.2 * Math.sin(a)}`; }).join('')}L96 134H24z" fill="#7a5638"/>`, front: nose(72) },
};

const eggBird = (color: string, belly: string, beak: string, extra = '', wing = color): Figure => ({
  body: mirrored((s) => fill(`M${60 + s * 6} 140l${s * 16} 0-${s * 6} 7h-${s * 14}z`, '#ff9a3c')) + fill('M60 28c24 0 32 24 34 58 2 38-12 56-34 56s-36-18-34-56c2-34 10-58 34-58z', color) + ball(60, 100, 24, belly, 36) + extra + beak,
  arms: {
    calm: mirrored((s) => fill(`M${60 + s * 31} 78q${s * 20} 18 ${s * 10} 44-${s * 14}-8-${s * 10}-44z`, wing)),
    panic: mirrored((s) => fill(`M${60 + s * 31} 82q${s * 24}-14 ${s * 24}-40-${s * 24} 4-${s * 26} 26z`, wing)), up: [[112, 40], [8, 40]],
  },
  eyes: [[50, 52, 8], [71, 52, 7]], top: [60, 28], hat: 0.9, neck: [60, 84], hands: [[102, 116], [18, 116]],
});
const beak = (color: string, y = 62, w = 11) => fill(`M${60 - w} ${y}q${w}-9 ${w * 2} 0-${w - 4} 13-${w} 13t-${w}-13z`, color);

const longBird = (color: string, bill: string, mean = ''): Figure => ({
  body: limb('M52 128v16h10M72 128v16h10', '#ff9a3c', 4) + fill('M22 104q-14-8-14-20 18 2 26 8 8-10 36-8 32 4 30 28-4 22-40 22t-38-30z', color) + limb('M80 100Q98 78 78 50', color, 17) + ball(76, 42, 18, color, 17) + fill('M91 36q20 4 22 11-14 5-24 3z', bill) + mean,
  arms: { calm: fill('M34 100q24-12 40 4-12 20-40-4z', color), panic: fill('M36 104Q22 64 44 48q18 24 28 54z', color), up: [[108, 44]] },
  eyes: [[74, 38, 7]], top: [74, 26], hat: 0.65, neck: [84, 70], hands: [[112, 58]],
});

const bug = (body: string, eyes: Figure['eyes'], wings: string): Figure => ({
  back: wings, body, eyes, top: [60, 44], hat: 0.75, neck: [60, 92], hands: [[100, 104], [20, 104]], mouth: [60, 80],
});

/** Everybody who is not a person or an animal on two legs. */
const OTHERS: Record<string, Draw> = {
  penguin: () => eggBird('#2f3550', WHITE, beak('#ff9a3c')),
  owl: () => eggBird('#9a6b45', '#e8cfa8', beak(SUN, 64, 7), mirrored((s) => ball(60 + s * 13, 53, 15, '#e8cfa8') + fill(`M${60 + s * 12} 34L${60 + s * 30} 18L${60 + s * 28} 44z`, '#9a6b45'))),
  duck: () => eggBird(SUN, '#ffe08a', beak('#ff9a3c', 62, 15), fill('M58 30q-6-14 6-16-4 8 6 16z', SUN)),
  dodo: () => eggBird('#8fa0b8', '#c4d0de', fill('M46 60q14-10 28 0 4 22-12 24 2-8-4-10-10 0-12-14z', '#d9b27c'), fill('M52 30q4-18 12-4 10-8 8 8z', WHITE)),
  chicken: () => eggBird(WHITE, '#fff', beak(SUN) + fill('M55 74h10l-5 14z', RED), fill('M44 34q-2-18 9-10 4-14 12-2 12-6 10 12z', RED)),
  parrot: () => eggBird(RED, SUN, fill('M50 58q12-10 22 2 0 18-14 20 4-10-8-22z', INK), fill('M54 30q0-20 8-14 10-4 6 14z', SKY), MINT),
  pigeon: () => eggBird('#8a90a8', '#b8bdd0', beak(INK, 62, 7), line('M38 76q22 12 44 0', MINT, 7)),
  gull: () => eggBird(WHITE, '#fff', beak(SUN, 62, 13) + ball(62, 69, 2.5, RED), '', GREY),
  goose: () => longBird(WHITE, '#ff9a3c'),
  swan: () => longBird('#fff', RED, fill('M90 33q-5 8 1 14z', INK)),
  llama: () => ({
    body: limb('M40 120v24M54 122v22M74 122v22M86 120v24', '#e8d9ba', 8) + fill('M28 104q-4-22 18-22h36q18 2 16 24-2 20-34 20t-36-22z', '#efe3c8') + limb('M80 96V52', '#efe3c8', 19) + mirrored((s) => ball(82 + s * 11, 24, 5, '#efe3c8', 12)) + ball(82, 46, 20, '#efe3c8', 18) + ball(88, 55, 13, WHITE, 9) + ball(92, 51, 3, INK),
    eyes: [[76, 42, 6.5], [92, 41, 6]], mouth: [89, 59], top: [82, 28], hat: 0.7, neck: [80, 78], hands: [[108, 74]],
  }),
  baby: (r) => {
    const skin = SKINS[Math.floor(r() * SKINS.length)];
    return {
      body: mirrored((s) => ball(60 + s * 20, 138, 13, skin, 8)) + fill('M34 104q26-14 52 0l4 32q-30 12-60 0z', r() < 0.5 ? SKY : MINT) + ball(60, 68, 34, skin, 32) + line('M56 36q-2-12 8-10t0 8', INK, 4) + mirrored((s) => ball(60 + s * 22, 78, 6, PINK, 4)),
      arms: { calm: limb('M36 108L22 118M84 108l12-6', skin, 9), panic: limb('M36 108L16 88M84 108l20-20', skin, 9), up: [[110, 80]] },
      eyes: [[48, 66, 8], [73, 66, 7.5]], mouth: [60, 84], top: [60, 38], neck: [60, 102], hands: [[102, 96]],
    };
  },
  fish: () => ({
    body: fill('M14 60h92q10 70-46 76Q4 130 14 60z', 'rgba(140, 210, 255, .55)') + fill('M88 96l18-16v34z', '#ff9a3c') + ball(60, 98, 32, '#ff9a3c', 22) + fill('M48 78q12-14 26-2z', RED) + ball(60, 62, 46, 'rgba(255, 255, 255, .35)', 7) + ball(30, 74, 4, '#fff') + ball(22, 88, 3, '#fff'),
    eyes: [[44, 92, 8], [62, 91, 7]], mouth: [50, 106], top: [54, 78], hat: 0.6, neck: [54, 118], hands: [[98, 50]],
  }),
  bee: () => bug(fill('M60 40c26 0 38 20 38 46s-16 48-38 48-38-22-38-48 12-46 38-46z', SUN) + line('M27 100q33 12 66 0M34 118q26 10 52 0', INK, 10) + line('M50 42q-6-16-14-16M70 42q6-16 14-16', INK, 3), [[48, 66, 9], [73, 66, 8]], mirrored((s) => ball(60 + s * 36, 72, 22, '#dfeaff', 14))),
  mosquito: () => bug(line('M40 104l-14 34M52 114l-6 30M80 104l14 34M68 114l6 30', INK, 3.5) + ball(60, 104, 15, '#6b6880', 24) + line('M47 100h26M48 112h24', SUN, 5) + ball(60, 64, 23, '#6b6880', 21) + line('M60 80v26', INK, 4), [[50, 60, 9], [71, 60, 8.5]], mirrored((s) => ball(60 + s * 34, 84, 23, '#dfeaff', 11))),
  wasps: () => {
    const head = (y: number) => mirrored((s) => line(`M${60 + s * 7} ${y - 12}l${s * 8}-10`)) + ball(60, y, 18, SUN, 15) + line(`M44 ${y + 6}q16 6 32 0`, INK, 5);
    return {
      body: legs(INK, 128, 9) + fill('M60 60l-24 14-8 62q32 10 64 0l-8-62z', '#c9a26a') + line('M60 72v64M36 104h48', INK, 4) + fill('M56 98h11v11H56z', SUN) + head(66) + head(40) + head(14),
      arms: { calm: limb('M36 80L22 108M84 80l14 28', '#c9a26a', 9), panic: limb('M36 80L14 58M84 80l22-22', '#c9a26a', 9), up: [[106, 50]] },
      eyes: [[53, 62, 5], [68, 62, 5], [53, 36, 5], [68, 36, 5], [53, 10, 5], [68, 10, 5]], top: [60, 0], neck: [60, 84], hands: [[100, 112]],
    };
  },
  octopus: () => ({
    body: [[24, 138], [40, 144], [60, 146], [80, 144], [96, 138]].map(([a, b]) => limb(`M60 96Q${a} 108 ${a} ${b}`, '#e0679a', 11)).join('') + ball(60, 66, 38, '#e0679a', 40) + ball(38, 46, 4, '#f3a0c2') + ball(80, 42, 5, '#f3a0c2'),
    arms: { calm: limb('M92 90q18 4 14-16M28 90q-18 4-14-16', '#e0679a', 9), panic: limb('M92 90q20-14 14-44M28 90q-20-14-14-44', '#e0679a', 9), up: [[106, 40]] },
    eyes: [[46, 66, 10], [74, 66, 9]], mouth: [60, 84], top: [60, 27], hat: 1.1, neck: [60, 98], hands: [[106, 66]],
  }),
  snail: () => ({
    body: fill('M14 146q-6-12 12-12h52q8 0 8-14V94h20v32q0 20-18 20z', '#e8cfa8') + limb('M90 96l-6-22M100 96l8-22', '#e8cfa8', 4) + ball(50, 106, 36, '#c8702c', 34) + line('M50 106q10-6 10 6t-18 8-14-26 36-8 14 40', WHITE, 4),
    eyes: [[83, 72, 7], [109, 72, 7]], mouth: [97, 108], top: [96, 82], hat: 0.6, neck: [98, 118], hands: [[50, 62]],
  }),
  snake: () => ({
    body: limb('M24 138h70q18-4 12-18t-24-10H46q-20-2-16-18t26-14', '#5a9a4a', 17) + limb('M58 80V52', '#5a9a4a', 19) + ball(60, 46, 26, '#5a9a4a', 20) + line('M60 62v10l-4 6M60 72l4 6', RED, 3),
    eyes: [[50, 40, 7], [71, 40, 6.5]], top: [60, 26], hat: 0.9, neck: [60, 72], hands: [[98, 82]],
  }),
  lobster: () => ({
    body: line('M34 118l-14 10M36 128l-10 14M86 118l14 10M84 128l10 14', INK, 4) + ball(60, 112, 25, RED, 33) + line('M37 108q23 8 46 0M37 122q23 8 46 0', INK, 3) + ball(60, 66, 26, RED, 24) + line('M50 44Q44 18 30 14M70 44q6-26 20-30', INK, 3),
    arms: { calm: limb('M82 90l18-6M38 90l-18-6', RED, 7) + mirrored((s) => ball(60 + s * 46, 74, 13, RED, 15) + line(`M${60 + s * 46} 60v13`, INK, 4)), panic: limb('M82 86l20-26M38 86L18 60', RED, 7) + mirrored((s) => ball(60 + s * 46, 46, 13, RED, 15) + line(`M${60 + s * 46} 32v13`, INK, 4)), up: [[106, 26]] },
    eyes: [[50, 62, 8], [71, 62, 7.5]], mouth: [60, 77], top: [60, 42], hat: 0.8, neck: [60, 92], hands: [[106, 58]],
  }),
  spider: () => ({
    body: line('M34 90Q4 60 6 128M36 100q-20-4-18 42M86 90q30-30 28 38M84 100q20-4 18 42M40 80Q14 40 10 84M80 80q26-40 30 4', INK, 6) + ball(60, 88, 34, '#5b4a78', 32),
    eyes: [[48, 82, 10], [74, 82, 9], [40, 66, 4.5], [82, 66, 4.5]], mouth: [60, 102], top: [60, 56], neck: [60, 114], hands: [[106, 84]],
  }),
  snowman: () => ({
    body: ball(60, 118, 36, '#fff', 30) + ball(60, 66, 27, '#fff', 26) + fill('M60 66l22 6-22 5z', '#ff9a3c') + fill('M36 86q24 10 48 0v10q-24 10-48 0z', RED) + [108, 120, 132].map((y) => ball(60, y, 3, INK)).join(''),
    arms: { calm: line('M90 106l16-10M30 106l-18-6', WOOD, 5), panic: line('M88 102l20-34M32 102L12 68', WOOD, 5), up: [[110, 62]] },
    eyes: [[50, 58, 6.5], [70, 58, 6]], mouth: [58, 81], top: [60, 40], hat: 0.9, neck: [60, 98], hands: [[108, 94]],
  }),
  robot: () => ({
    body: limb('M48 126v16M72 126v16', GREY, 8) + mirrored((s) => ball(60 + s * 14, 145, 11, INK, 5)) + fill('M32 88h56v40H32z', SKY) + fill('M42 98h22v12H42z', INK) + ball(76, 104, 5, RED) + line('M60 32V16', INK, 4) + ball(60, 14, 6, RED) + fill('M30 32h60q4 0 4 4v42q0 4-4 4H30q-4 0-4-4V36q0-4 4-4z', '#c4d0de') + fill('M48 68h24v7H48z', INK),
    arms: { calm: limb('M90 96l10 14M30 96l-10 14', GREY, 7), panic: limb('M90 96l14-28M30 96L16 68', GREY, 7), up: [[106, 58]] },
    eyes: [[46, 52, 10], [74, 52, 10]], top: [60, 32], neck: [60, 86], hands: [[103, 114], [17, 114]],
  }),
  alien: () => ({
    body: legs('#7ed67a', 124, 8) + fill('M46 90h28l8 40H38z', PURPLE) + line('M48 24L40 6M72 24l8-18', INK, 4) + ball(40, 4, 5, SUN) + ball(80, 4, 5, SUN) + fill('M60 20c30 0 42 18 38 38-4 22-24 34-38 34S26 80 22 58c-4-20 8-38 38-38z', '#7ed67a'),
    arms: { calm: limb('M78 98l18 10M42 98l-18 10', '#7ed67a', 6), panic: limb('M78 98l26-26M42 98L16 72', '#7ed67a', 6), up: [[108, 62]] },
    eyes: [[38, 52, 10], [60, 44, 9], [82, 52, 10]], mouth: [60, 74], top: [60, 22], neck: [60, 94], hands: [[100, 110]],
  }),
  ghost: () => ({
    body: fill('M60 24c30 0 38 26 38 54v66l-13-12-12 13-13-13-13 13-12-13-13 12V78c0-28 8-54 38-54z', '#eef2ff'),
    arms: { calm: limb('M92 92q12 8 10-6M28 92q-12 8-10-6', '#eef2ff', 9), panic: limb('M94 84l12-26M26 84L14 58', '#eef2ff', 9), up: [[108, 48]] },
    eyes: [[48, 62, 9], [73, 62, 8]], mouth: [60, 82], top: [60, 26], neck: [60, 98], hands: [[104, 82]],
  }),
  plant: () => ({
    body: [[-60, 30], [-30, 34], [0, 38], [30, 34], [60, 30]].map(([a, l]) => at([60, 88], ball(0, -l, 12, '#4fae5a', l) + line(`M0-6V-${l * 1.6}`, '#2f7a3c', 2.5), 1, a)).join('') + fill('M30 92h60l-8 52H38z', '#c8702c') + fill('M26 86h68v13H26z', '#e08a45'),
    eyes: [[49, 114, 8], [71, 114, 7.5]], mouth: [60, 130], top: [60, 24], neck: [60, 100], hands: [[100, 104]],
  }),
  gnome: () => ({
    body: legs(NAVY, 128, 9) + fill('M36 98q24-12 48 0l6 34q-30 8-60 0z', SKY) + fill('M32 118h56v7H32z', INK) + ball(60, 72, 25, '#ffd9b8', 23) + fill('M34 76q26-6 52 0 0 44-26 46T34 76z', WHITE),
    arms: { calm: limb('M84 104l12 14M36 104l-12 14', SKY, 8), panic: limb('M84 104l20-24M36 104L16 80', SKY, 8), up: [[106, 72]] },
    eyes: [[50, 68, 7], [70, 68, 6.5]], mouth: [60, 87], top: [60, 50], neck: [60, 118], hands: [[100, 120]],
  }),
};

function beast(name: string): Figure {
  const { color, belly, ears = '', front = '', tail = '', eyes = [[48, 57, 8], [73, 57, 7.5]], mouth = [60, 80], top = [60, 33] } = BEASTS[name];
  const arm = (d: string) => limb(d, color, 9);
  return {
    back: tail + ears,
    body: mirrored((s) => ball(60 + s * 15, 143, 13, color, 6)) + ball(60, 114, 29, color, 29) + (belly ? ball(60, 118, 18, belly, 20) : '') + ball(60, 62, 32, color, 30) + front,
    arms: { calm: arm('M84 102l14 8M36 102l-14 8'), panic: arm('M84 100l20-24M36 100L16 76'), up: [[107, 68], [13, 68]] },
    eyes, mouth, top, neck: [60, 92], hands: [[101, 110], [19, 110]],
  };
}

const isBase = (word: string) => word in PEOPLE || word in BEASTS || word in OTHERS || word === 'thing';
const CROWDS: Record<string, Point[]> = { pair: [[-8, 48], [46, 48]], twins: [[-8, 48], [46, 48]], group: [[-10, 30], [52, 30], [21, 58]] };
const WORN = ['glasses', 'sunglasses', 'beard', 'moustache', 'bun', 'curly', 'smile', 'mean', 'lab', 'cape', 'mask', 'hood', 'mime', 'astro', 'vampire', 'bow'];

/** Whether every word of a look can be drawn. */
export const canDraw = (look: string) => {
  const [first, ...rest] = look.split(' ');
  const words = first in CROWDS ? rest : [first, ...rest];
  return isBase(words[0]) && words.slice(1).every((w) => isBase(w) || w in THINGS || w in HATS || w in NECKS || WORN.includes(w));
};

function drawOne(base: string, words: string[], seed: string, terrible: boolean) {
  const roll = dice(seed);
  const wear = new Set(words);
  const held = words.filter((w) => THINGS[w] && !(w in NECKS && base !== 'thing'));
  const mean = terrible || wear.has('mean');
  if (base === 'thing') {
    const art = THINGS[held[0]];
    return `${limb('M46 120v22M74 120v22', INK, 3) + mirrored((s) => ball(60 + s * 18, 145, 9, INK, 5))}${at([60, 74], art, 2.5)}
      ${eyesOf([[48, 74, 9], [73, 74, 8.5]], mean)}<g class="tf-calm">${LIPS[mean ? 'mean' : 'smile']([60, 93])}</g><g class="tf-panic">${ball(60, 96, 8, INK, 9)}</g>`;
  }
  const f = base in PEOPLE ? person(base, wear, roll) : base in BEASTS ? beast(base) : OTHERS[base](roll);
  const color = SHIRTS[Math.floor(roll() * SHIRTS.length)];
  const hats = [...words, ...(base === 'gnome' ? ['gnome'] : []), ...(wear.has('mime') ? ['beret'] : [])].filter((w) => w in HATS).map((w) => {
    const hat = HATS[w];
    return at(f.top, typeof hat === 'string' ? hat : hat(wear.has('mime') ? INK : color), f.hat ?? 1);
  }).join('');
  const [e1, e2 = e1] = f.eyes;
  const middle = (e1[0] + e2[0]) / 2;
  const frames = (tint: string) => [e1, e2].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${tint}" stroke="${INK}" stroke-width="2.6"/>`).join('') + line(`M${e1[0] + e1[2] + 3} ${e1[1]}H${e2[0] - e2[2] - 3}`, INK, 2.6);
  const face = [
    eyesOf(f.eyes, mean && !wear.has('sunglasses')),
    wear.has('sunglasses') ? frames(INK) : wear.has('glasses') ? frames('none') : '',
    wear.has('clown') ? ball(middle, e1[1] + 9, 6, RED) : '',
    wear.has('hood') ? `<circle cx="${f.top[0]}" cy="${f.top[1] + 27}" r="29" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="${f.top[0]}" cy="${f.top[1] + 27}" r="29" fill="none" stroke="#4a4a66" stroke-width="9"/>` + line(`M53 ${f.top[1] + 58}v14M67 ${f.top[1] + 58}v10`, WHITE, 2.5) : '',
    wear.has('astro') ? `<circle cx="${f.top[0]}" cy="${f.top[1] + 27}" r="35" fill="rgba(150, 215, 255, .3)" stroke="${INK}" stroke-width="10"/><circle cx="${f.top[0]}" cy="${f.top[1] + 27}" r="35" fill="none" stroke="#fff" stroke-width="6"/>` : '',
  ].join('');
  const m = f.mouth;
  const moustache = wear.has('moustache') && m ? fill(`M${m[0]} ${m[1] - 5}q-9-6-18 5 10 4 18-1 8 5 18 1-9-11-18-5z`, INK) : '';
  const fangs = wear.has('vampire') && m ? fill(`M${m[0] - 6} ${m[1]}h4l-2 7zM${m[0] + 3} ${m[1]}h4l-2 7z`, '#fff') : '';
  const lips = m ? `<g class="tf-calm">${LIPS[wear.has('smile') ? 'smile' : mean ? 'mean' : 'calm'](m)}${fangs}</g><g class="tf-panic">${ball(m[0], m[1] + 2, 7, INK, 8)}</g>` : '';
  const things = (spots: Point[]) => held.slice(0, spots.length).map((w, i) => at(spots[i], THINGS[w], i ? 0.8 : 0.95, i ? -10 : 8)).join('');
  const arms = f.arms ? `<g class="tf-calm">${f.arms.calm}${things(f.hands)}</g><g class="tf-panic">${f.arms.panic}${things(f.arms.up)}</g>` : things(f.hands);
  const worn = words.filter((w) => NECKS[w]).map((w) => at(f.neck, NECKS[w])).join('') +
    (base in PEOPLE ? '' : (wear.has('cape') ? at(f.neck, fill('M-22-8q22 14 44 0v9q-22 14-44 0z', RED)) : '') + (wear.has('lab') ? at(f.neck, fill('M-26 0q26 10 52 0l4 44q-30 9-60 0z', '#fff') + line('M0 6v40', GREY, 3)) : ''));
  const band = wear.has('mask') && !(base in PEOPLE) ? fill(`M${e1[0] - 15} ${e1[1] - 11}H${e2[0] + 15}v20H${e1[0] - 15}z`, INK) : '';
  return `${f.back ?? ''}${f.body}${worn}${band}${face}${lips}${moustache}${hats}${arms}`;
}

const drawn = new Map<string, string>();

/** A character for a card. The words of `look` are a body and what it wears or holds: "man chef pan". */
export function drawFigure(id: string, look: string, terrible: boolean) {
  const known = drawn.get(id);
  if (known) return known;
  const words = look.split(' ');
  const crowd = CROWDS[words[0]];
  const bases = words.filter((w, i) => isBase(w) && (i < 2 || !THINGS[w]));
  const rest = words.filter((w) => !bases.includes(w) && !(w in CROWDS));
  const inner = crowd
    ? crowd.map((spot, i) => at(spot, drawOne(bases[i % bases.length], rest, words[0] === 'twins' ? id : `${id}${i}`, terrible), words[0] === 'group' ? 0.62 : 0.68)).join('')
    : drawOne(words[0], words.slice(1), id, terrible);
  const svg = `<svg viewBox="0 -14 120 164" aria-hidden="true"><g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  drawn.set(id, svg);
  return svg;
}

export const figure = (card: { id: string; look: string }, terrible: boolean, cls = '') =>
  h('div', { class: `figure ${cls}`, style: `--delay:-${(card.id.length * 7 + Number(card.id.slice(1))) % 5}s`, html: drawFigure(card.id, card.look, terrible) });
