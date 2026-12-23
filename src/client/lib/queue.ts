import type { CardArt } from '../../games/queue/cards.ts';
import { GROUPS, NOBLES, type Group } from '../../games/queue/nobles.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const GOLD = '#ffc63a';
const RED = '#d8402c';
const PAPER = '#fff6e0';

const SKINS: Record<string, string> = { a: '#f8d0ac', b: '#eab58a', c: '#c78a5b', d: '#8f5c3d', e: '#fde4d2' };
const HAIR: Record<string, string> = { w: '#f1ecdf', y: '#f2c14e', r: '#c4512d', k: '#2e2438', b: '#7a4a2a', g: '#b3afc2', p: '#f5a3c0' };

const dots = (points: [number, number, number][], fill: string, more = '') =>
  `<g fill="${fill}" ${more}>${points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const line = (d: string, width = 3, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shade = 'stroke="#1d1a2f" stroke-opacity=".18" stroke-width="2"';

const FRINGE = (c: string) => `<path d="M34 54q-2-28 26-28t26 28q-6-14-26-14t-26 14z" fill="${c}"/>`;
const HAIR_BACK: Record<string, (c: string) => string> = {
  curls: (c) => dots([[36, 40, 10], [84, 40, 10], [32, 54, 9], [88, 54, 9], [33, 68, 9], [87, 68, 9], [36, 81, 8], [84, 81, 8]], c, shade),
  tower: (c) => `<path d="M34 60C24 14 40 3 60 3s36 11 26 57z" fill="${c}" ${shade}/>`,
  bob: (c) => `<path d="M30 76c-10-60 70-60 60 0q-30 8-60 0z" fill="${c}"/>`,
  long: (c) => `<path d="M28 98c-4-94 68-94 64 0q-12-8-20 0H48q-8-8-20 0z" fill="${c}"/>`,
  bun: (c) => `<circle cx="60" cy="20" r="14" fill="${c}" ${shade}/><path d="M33 62c-6-46 60-46 54 0z" fill="${c}"/>`,
  side: (c) => dots([[35, 50, 8], [33, 60, 8], [85, 50, 8], [87, 60, 8]], c),
  mop: (c) => dots([[38, 42, 10], [44, 31, 11], [58, 26, 12], [73, 30, 11], [82, 42, 10]], c),
};
const HAIR_FRONT: Record<string, (c: string) => string> = {
  curls: FRINGE,
  bob: FRINGE,
  long: FRINGE,
  bun: FRINGE,
  tower: (c) => FRINGE(c) + line('M44 30q16 8 32 0M42 18q18 9 36 0M36 44q-4 10 0 18M84 44q4 10 0 18', 3, '#1d1a2f33'),
  mop: (c) => dots([[46, 37, 7], [58, 34, 8], [71, 36, 7]], c),
};

const HATS: Record<string, string> = {
  crown: `<path d="M36 37V12l12 11L60 6l12 17 12-11v25q-24-7-48 0z" fill="${GOLD}" stroke="#c98a12" stroke-width="2"/>${dots([[36, 11, 3.5], [60, 6, 4], [84, 11, 3.5]], RED)}<circle cx="60" cy="28" r="4" fill="#3fc7a0"/>`,
  tiara: `<path d="M38 34l7-14 7 8 8-15 8 15 7-8 7 14q-22-9-44 0z" fill="#d6eaff" stroke="#7aa7d6" stroke-width="2"/><circle cx="60" cy="24" r="4" fill="#e0589a"/>`,
  top: `<path d="M43 34l-3-29q20-6 40 0l-3 29z" fill="${INK}"/><path d="M42 24q18 5 36 0l-1 8q-17 5-34 0z" fill="${RED}"/><ellipse cx="60" cy="35" rx="32" ry="6" fill="${INK}"/>`,
  feather: `<path d="M40 32q0-22 20-22t20 22z" fill="#3a4d8f"/><ellipse cx="60" cy="34" rx="37" ry="8" fill="#2e3d73"/><path d="M74 28q6-28 32-20-2 18-32 20z" fill="${PAPER}" stroke="#c9bfa5" stroke-width="2"/><circle cx="74" cy="28" r="4" fill="${GOLD}"/>`,
  bear: `<path d="M34 46V22Q34 2 60 2t26 20v24q-26-14-52 0z" fill="#2b2333"/><path d="M50 20l10-6 10 6-3 12H53z" fill="${GOLD}"/>`,
  helmet: `<path d="M34 42q-2-30 26-30t26 30q-26-10-52 0z" fill="#a9b7c6" stroke="#6c7c8f" stroke-width="2"/><path d="M57 14q-8-14 10-12 14 4 20 20-12-10-26-6z" fill="${RED}"/><path d="M36 38q24-8 48 0" fill="none" stroke="${GOLD}" stroke-width="4"/>`,
  chef: `${dots([[43, 18, 13], [60, 12, 14], [77, 18, 13]], '#fff', shade)}<path d="M40 20h40v17q-20-5-40 0z" fill="#fff"/>${line('M50 24v8M60 23v8M70 24v8', 2, '#d5cfe0')}`,
  jester: `<path d="M60 8q-10 12-10 26l-15 6Q36 22 14 22 24 4 46 14q8-8 14-6z" fill="#3fa87f"/><path d="M60 8q10 12 10 26l15 6q-1-18 21-18Q96 4 74 14q-8-8-14-6z" fill="#e0589a"/><path d="M35 42q25-16 50 0l-3-10q-22-12-44 0z" fill="${GOLD}"/>${dots([[14, 24, 5], [106, 24, 5], [60, 8, 5]], GOLD)}`,
  bonnet: `<path d="M30 64C20 8 100 8 90 64q-6-28-30-28T30 64z" fill="#fff" ${shade}/><path d="M32 54q6-26 28-26t28 26" fill="none" stroke="#8fc6d8" stroke-width="4"/><path d="M60 22l-11-7v14zM60 22l11-7v14z" fill="#8fc6d8"/>`,
  bicorne: `<path d="M20 38Q32 4 60 4t40 34q-40-16-80 0z" fill="#2c3350"/><path d="M20 38Q32 4 60 4t40 34" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="60" cy="20" r="6" fill="${RED}"/><circle cx="60" cy="20" r="3" fill="${PAPER}"/>`,
  nightcap: `<path d="M35 40Q38 8 68 10q32 4 32 44-10-20-18-14-24-10-47 0z" fill="#8fb8e8"/><path d="M34 42q26-14 52 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="56" r="7" fill="#fff"/>`,
  beret: `<ellipse cx="56" cy="27" rx="33" ry="13" transform="rotate(-8 56 27)" fill="${RED}"/><path d="M56 15l3-9" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>`,
  ship: `<path d="M36 24h48l-9 12H45z" fill="#8a4a1f"/><path d="M59 1v24" stroke="#5a2f12" stroke-width="3"/><path d="M62 3q18 8 16 18H62zM56 5q-14 7-14 16h14z" fill="${PAPER}" stroke="#c9bfa5" stroke-width="1.5"/>`,
  party: `<path d="M42 36L62 2l16 34q-18-6-36 0z" fill="#5cb8ff"/>${dots([[56, 26, 3], [66, 30, 3], [62, 16, 3]], GOLD)}<circle cx="62" cy="4" r="5" fill="${RED}"/>`,
  cap: `<path d="M35 38q0-24 25-24t25 24q-25-8-50 0z" fill="#2f5f9f"/><path d="M34 38q26-12 52 0 4 5 0 6-26-10-52 0-4-1 0-6z" fill="${INK}"/><circle cx="60" cy="25" r="5" fill="${GOLD}"/>`,
  nurse: `<path d="M38 34l4-20q18-7 36 0l4 20q-22-8-44 0z" fill="#fff" ${shade}/><path d="M60 29c-10-7-8-13-4-13 2 0 4 2 4 4 0-2 2-4 4-4 4 0 6 6-4 13z" fill="${RED}"/>`,
  flower: ([[42, 34, '#ff8fb8'], [57, 27, GOLD], [73, 32, '#ff8fb8']] as [number, number, string][]).map(([x, y, c]) =>
    dots([0, 72, 144, 216, 288].map((a) => [x + 5 * Math.cos((a * Math.PI) / 180), y + 5 * Math.sin((a * Math.PI) / 180), 4.5]), c) + dots([[x, y, 3.5]], PAPER)).join(''),
};

const TASH: Record<string, (c: string) => string> = {
  curl: (c) => line('M60 70q-8-5-14 1-6 4-9-3M60 70q8-5 14 1 6 4 9-3', 5, c),
  walrus: (c) => `<path d="M60 65q-20-2-23 16 8-4 12-2 6 3 11-4 5 7 11 4 4-2 12 2-3-18-23-16z" fill="${c}"/>`,
  thin: (c) => line('M50 70q6-4 10 0 4-4 10 0', 3, c),
  goatee: (c) => `<path d="M53 81q7-4 14 0l-7 16z" fill="${c}"/>${line('M51 70q5-4 9 0 4-4 9 0', 3.5, c)}`,
  beard: (c) => `<path d="M36 62q2 40 24 40t24-40q-6 10-14 6-10-4-20 0-8 4-14-6z" fill="${c}"/>`,
  spot: () => `<circle cx="73" cy="68" r="2.2" fill="${INK}"/>${dots([[44, 66, 5], [76, 64, 5]], '#e8506b', 'opacity=".35"')}`,
  clown: () => `<circle cx="60" cy="62" r="7" fill="${RED}"/>${dots([[43, 68, 6], [77, 68, 6]], '#ff8fb8', 'opacity=".7"')}`,
};

const white = (dx = 0, dy = 0, r = 7) => [49, 71].map((x) => `<circle cx="${x}" cy="54" r="${r}" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x + dx}" cy="${54 + dy}" r="3" fill="${INK}"/>`).join('');
const lids = (skin: string, y: number) => [49, 71].map((x) => `<path d="M${x - 8.5} ${y}v-9h17v9z" fill="${skin}"/><path d="M${x - 8} ${y}h16" stroke="${INK}" stroke-width="2.5"/>`).join('');
const EYES: Record<string, (skin: string) => string> = {
  snob: (s) => white(0, 2) + lids(s, 53),
  sleepy: (s) => white(0, 3) + lids(s, 55),
  wide: () => white(0, 0, 8.5),
  angry: () => white(0, 1) + line('M40 42l14 5M80 42l-14 5', 3.5),
  side: () => white(3, 0) + line('M43 42q6-4 12-1M65 41q6-3 12 1', 2.5),
  closed: () => line('M42 54q7 6 14 0M64 54q7 6 14 0'),
  cross: () => line('M45 50l8 8M53 50l-8 8M67 50l8 8M75 50l-8 8'),
  glasses: () => `${white()}<g fill="#cfe6ff" fill-opacity=".35" stroke="${INK}" stroke-width="2.5"><circle cx="49" cy="54" r="10"/><circle cx="71" cy="54" r="10"/></g>${line('M59 54h2', 2.5)}`,
  monocle: (s) => `${white(0, 1)}<path d="M40.5 50v-6h17v6z" fill="${s}"/>${line('M41 50h16', 2.5)}<circle cx="71" cy="54" r="10.5" fill="#cfe6ff" fill-opacity=".35" stroke="${GOLD}" stroke-width="3"/>${line('M79 61q6 10 2 22', 1.5, '#c98a12')}`,
};

const MOUTHS: Record<string, string> = {
  flat: line('M53 77h14'),
  frown: line('M52 79q8-7 16 0'),
  smile: line('M51 75q9 8 18 0'),
  smirk: line('M53 77q8 3 15-4'),
  pout: `<ellipse cx="60" cy="77" rx="5" ry="3.5" fill="#c43f55"/>`,
  open: `<ellipse cx="60" cy="78" rx="6" ry="6" fill="${INK}"/><path d="M56 81q4-3 8 0-4 4-8 0z" fill="#e8506b"/>`,
  teeth: `<rect x="50" y="73" width="20" height="8" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${line('M57 74v6M63 74v6', 1.5)}`,
};

function lookOf(id: string) {
  const [hat, hair, color, tash, eyes, mouth, skin, coat] = NOBLES[id].look.split(' ');
  return { hat, hair, color: HAIR[color], tash, eyes, mouth, skin: SKINS[skin], coat };
}

/** `cross`: without a body, nobody is in a good mood. */
function headArt(id: string, cross = false) {
  const { hat, hair, color, tash, eyes, mouth, skin } = lookOf(id);
  const pale = tash === 'clown' ? '#fffdf8' : skin;
  const beard = tash === 'beard';
  const lips = tash === 'walrus' ? '' : MOUTHS[cross ? 'frown' : beard ? 'flat' : mouth];
  return `${HAIR_BACK[hair]?.(color) ?? ''}<circle cx="36" cy="58" r="5.5" fill="${skin}"/><circle cx="84" cy="58" r="5.5" fill="${skin}"/>
    <path d="M36 50q0-20 24-20t24 20q2 38-24 38T36 50z" fill="${pale}"/>${HAIR_FRONT[hair]?.(color) ?? ''}${beard ? TASH.beard(color) : ''}
    ${EYES[eyes](pale)}${line('M60 57q-5 8 1 8', 2.5, '#1d1a2f66')}${lips}${beard ? '' : TASH[tash]?.(color === HAIR.w ? '#d9d2c0' : color) ?? ''}
    ${cross ? line('M41 40l13 5M79 40l-13 5', 4) : ''}${HATS[hat] ?? ''}`;
}

const DRESS: Record<Group, string> = {
  royal: `<path d="M38 88q22 14 44 0l6 12q-28 16-56 0z" fill="#fff" ${shade}/>${dots([[44, 97, 2], [56, 101, 2], [68, 101, 2], [78, 96, 2]], INK)}<path d="M46 104l34 34" stroke="${GOLD}" stroke-width="7"/>`,
  office: `<path d="M50 86h20l-4 12 4 12-10 6-10-6 4-12z" fill="#fff" ${shade}/>${dots([[60, 122, 2.5], [60, 131, 2.5]], GOLD)}<circle cx="78" cy="112" r="5" fill="${GOLD}"/>`,
  guard: `<path d="M36 98l44 40M84 98l-44 40" stroke="#fff" stroke-width="6"/><circle cx="60" cy="119" r="6" fill="${GOLD}"/>${dots([[35, 97, 6], [85, 97, 6]], GOLD)}`,
  kitchen: `<path d="M46 92h28l8 46H38z" fill="#fff" ${shade}/><rect x="51" y="116" width="18" height="12" rx="3" fill="none" stroke="#c9c2d6" stroke-width="2.5"/>`,
  couple: `<path d="M44 88q16 10 32 0l4 8q-20 12-40 0z" fill="#fff" ${shade}/><path d="M60 130c-20-13-17-26-8-26 4 0 7 3 8 6 1-3 4-6 8-6 9 0 12 13-8 26z" fill="#ff4f7b" stroke="#fff" stroke-width="2.5"/>`,
  beloved: `<path d="M42 88q18 14 36 0l3 9q-21 14-42 0z" fill="${RED}"/><path d="M66 98l9 22-10-2-4-18z" fill="${RED}"/>`,
  fool: `<path d="M60 90l9 12-9 12-9-12zM60 114l9 12-9 12-9-12z" fill="${GOLD}"/><path d="M36 92q6-8 12 0 6-8 12 0 6-8 12 0 6-8 12 0l-4 10H40z" fill="#fff" ${shade}/>`,
};

const bodyArt = (id: string) => {
  const { coat, skin } = lookOf(id);
  return `<ellipse cx="60" cy="155" rx="34" ry="4" fill="#000" opacity=".25"/><path d="M50 134v18M70 134v18" stroke="#f4efe4" stroke-width="9"/>
    <path d="M55 154H40q0-8 10-8h5zM65 154h15q0-8-10-8h-5z" fill="${INK}"/><rect x="51" y="78" width="18" height="16" fill="${skin}"/>
    <path d="M38 98q-14 14-8 32M82 98q14 14 8 32" fill="none" stroke="${coat}" stroke-width="11" stroke-linecap="round"/>${dots([[30, 132, 6], [90, 132, 6]], skin)}
    <path d="M32 142q-4-46 16-54h24q20 8 16 54z" fill="${coat}"/>${DRESS[NOBLES[id].group]}`;
};

const svg = (box: string, art: string) => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;

export const nobleHead = (id: string, cross = false) => h('i.queue-head', { html: svg('8 -4 104 108', headArt(id, cross)) });
/** `part` draws only the head or only the body, in the same place. */
export const nobleFigure = (id: string, part?: 'head' | 'body') =>
  h('i.queue-figure', { html: svg('0 -4 120 164', `${part === 'head' ? '' : bodyArt(id)}${part === 'body' ? '' : `<g class="queue-nod">${headArt(id, part === 'head')}</g>`}`) });

/** What the corner of a noble says. A plus means more together with others. */
export const badge = (id: string) => `${NOBLES[id].points}${/guard|kitchen|couple/.test(NOBLES[id].group) ? '+' : ''}`;
export const toneOf = (id: string) => GROUPS[NOBLES[id].group].tone;

const peg = (x: number, fill: string, y = 52) => `<circle cx="${x}" cy="${y - 17}" r="8.5" fill="${SKINS.a}"/><path d="M${x - 9} ${y - 19}q9-14 18 0-9-5-18 0z" fill="#fff" stroke="${INK}" stroke-width="1.5"/><path d="M${x - 10} ${y + 10}q0-19 10-19t10 19z" fill="${fill}"/>`;
const arrow = (d: string, tip: string) => `${line(d, 5, RED)}<path d="${tip}" fill="${RED}"/>`;
const GREY = '#a59fb5';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const row = (colors: string[]) => colors.map((c, i) => peg(14 + i * 24, c)).join('');
const ART: Record<CardArt, string> = {
  forward: `${row([GREY, GREY, GREY, GOLD])}${arrow('M84 20Q54 0 24 14', 'M12 22l4-16 13 12z')}`,
  back: `${row([GOLD, GREY, GREY, GREY])}${arrow('M16 20Q46 0 76 14', 'M88 22l-4-16-13 12z')}`,
  swap: `${row([GREY, GOLD, SKY, GREY])}${arrow('M36 18q14-14 26-2', 'M68 24l-1-15-11 9z')}${arrow('M62 68q-13 10-24 2', 'M30 64l3 13 9-10z')}`,
  turn: `${row([RED, GOLD, MINT, SKY])}${arrow('M20 20Q50-6 80 14', 'M90 22l-4-16-12 11z')}${arrow('M80 68Q50 80 24 70', 'M12 66l14-4-1 14z')}`,
  mix: `${peg(18, RED, 58)}${peg(42, GOLD, 40)}${peg(66, MINT, 60)}${peg(86, SKY, 44)}${line('M8 18l8 8M50 8v8M90 14l-7 7', 5, GOLD)}`,
  sort: [[14, 22, GOLD], [38, 36, MINT], [62, 50, SKY], [86, 62, GREY]].map(([x, y, c]) => `<path d="M${Number(x) - 10} ${y}h20v${74 - Number(y)}h-20z" fill="${c}"/><circle cx="${x}" cy="${Number(y) - 8}" r="8" fill="${SKINS.a}"/>`).join(''),
  group: `${row([GOLD, GOLD, GREY, GREY])}<path d="M3 70h42" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>${line('M10 14l4 8M24 8v10M38 14l-4 8', 4, RED)}`,
  lock: `${peg(50, GOLD, 62)}<path d="M8 38Q12 6 50 6t42 32q-7-7-14 0-7-7-14 0-7-7-14 0-7-7-14 0-7-7-14 0-7-7-14 0z" fill="${SKY}"/><path d="M50 2v6" stroke="${INK}" stroke-width="4"/>`,
  guest: `<path d="M8 72V20Q8 6 28 6t20 14v52z" fill="#7a4a2a"/><path d="M14 72V22q0-10 14-10t14 10v50z" fill="${GOLD}"/>${peg(28, SKY, 62)}${arrow('M54 48h24', 'M94 48L76 38v20z')}`,
  blade: `<path d="M14 14h72v24L14 64z" fill="#cfd8e3" stroke="#7f8fa3" stroke-width="3"/><path d="M14 64l72-26" stroke="#fff" stroke-width="5"/>${line('M28 6v8M72 6v8', 6)}<path d="M78 46l4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z" fill="${GOLD}"/>`,
  lunch: `<path d="M10 40q0-28 40-28t40 28z" fill="#d9963f"/>${dots([[34, 26, 2.5], [50, 20, 2.5], [66, 27, 2.5]], PAPER)}<path d="M8 42q10-7 21 0t21 0 21 0 21 0v8H8z" fill="#5fae4a"/><path d="M10 49h80v8H10z" fill="${RED}"/><path d="M10 58h80q0 14-12 14H22q-12 0-12-14z" fill="#d9963f"/>`,
  hush: `<circle cx="50" cy="38" r="32" fill="${SKINS.a}"/>${dots([[38, 32, 4], [62, 32, 4]], INK)}<path d="M26 46h48v12H26z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>${line('M34 48l6 8M46 48l6 8M58 48l6 8', 2.5)}`,
  sleeve: `<path d="M22 10l25-7 10 38-25 7z" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"/><path d="M54 4l25 6-8 38-25-6z" fill="${GOLD}" stroke="${INK}" stroke-width="2.5"/><path d="M16 74V48q34-14 68 0v26z" fill="#7a3b8f"/><path d="M14 46q36-14 72 0v9q-36-13-72 0z" fill="#fff"/>`,
  hand: `<path d="M62 6l30 8-11 44-30-8z" fill="${GOLD}" stroke="${INK}" stroke-width="2.5"/><path d="M8 66V44l28-10 26-8q8 0 5 8l-16 8h20q8 1 7 7l-6 15q-3 6-12 6H28z" fill="${SKINS.b}" stroke="${INK}" stroke-width="2.5"/><path d="M2 40h14v32H2z" fill="${INK}"/>`,
  basket: `${dots([[36, 26, 16]], SKINS.a)}${dots([[66, 28, 15]], SKINS.c)}${dots([[31, 25, 2.5], [41, 25, 2.5], [61, 27, 2.5], [71, 27, 2.5]], INK)}<path d="M20 20q16-22 32 0-16-7-32 0z" fill="#fff"/><path d="M10 38h80l-9 36H19z" fill="#b9793a"/>${line('M12 50h76M15 62h70M34 40l4 32M66 40l-4 32M50 40v32', 3, '#7a4a1c')}`,
};
export const cardArt = (art: CardArt) => svg('0 0 100 78', ART[art]);

export const GUILLOTINE = `<svg viewBox="0 0 300 660" aria-hidden="true"><path d="M0 612h300v48H0z" fill="#6e3f17"/><path d="M0 612h300v10H0z" fill="#a0622d"/>${line('M60 624v36M130 624v36M200 624v36M262 624v36', 4, '#4a2810')}
  <path d="M26 612V40h26v572zM248 612V40h26v572z" fill="#8a4f20"/><path d="M44 612V40h8v572zM248 612V40h8v572z" fill="#5a3010"/><path d="M12 14h276v34H12z" fill="#a0622d"/><path d="M12 40h276v8H12z" fill="#5a3010"/>
  <circle cx="150" cy="18" r="16" fill="${GOLD}"/><circle cx="150" cy="18" r="8" fill="#c98a12"/>${dots([[26, 14, 11], [274, 14, 11]], GOLD)}<path d="M4 612l22-60v60zM296 612l-22-60v60z" fill="#8a4f20"/></svg>`;
export const BLADE = `<svg viewBox="0 0 196 130" aria-hidden="true"><path d="M0 0h196v34H0z" fill="#3a3550"/><path d="M0 0h196v8H0z" fill="#5a5478"/><path d="M2 34h192v46L2 126z" fill="#d5dee8"/><path d="M2 34h192v14L2 86z" fill="#fff" opacity=".55"/><path d="M2 126l192-46" stroke="#fff" stroke-width="5"/>${dots([[22, 19, 6], [174, 19, 6]], GREY)}</svg>`;
export const PADLOCK = `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M11 22v-8a9 9 0 0 1 18 0v8" fill="none" stroke="${PAPER}" stroke-width="6"/><rect x="4" y="19" width="32" height="24" rx="5" fill="${GOLD}" stroke="${INK}" stroke-width="3"/><circle cx="20" cy="30" r="4" fill="${INK}"/></svg>`;
