import type { AuctionKind, Painting } from '../../games/fake/paintings.ts';
import { h } from './dom.ts';
import './fake.css';

const INK = '#1d1a2f';
const LINE = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

/** The same painting always gets the same accidents. */
function luck(text: string) {
  let seed = [...text].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const times = (n: number, one: (i: number) => string) => Array.from({ length: n }, (_, i) => one(i)).join('');
const round = (n: number) => Math.round(n * 10) / 10;
const g = (at: string, inner: string) => `<g transform="${at}">${inner}</g>`;
const signed = (name: string, color: string) =>
  `<text x="388" y="290" text-anchor="end" font-family="cursive" font-style="italic" font-size="17" fill="${color}">${name}</text>`;

/* ---------- Gloria Spud: vegetables with feelings ---------- */

const VEG: Record<string, string> = {
  potato: `<path d="M-58 6C-70-44-26-78 16-70S76-24 66 24 22 78-20 74-52 44-58 6z" fill="#cf9a55" ${LINE}/><path d="M-34-40l8 4M38-46l-6 6M46 40l-8-4M-40 34l9-2" ${LINE}/>`,
  carrot: `<path d="M-14-62Q-40-104-22-116 0-108-4-72 2-122 22-118 34-100 12-64z" fill="#5da83f" ${LINE}/><path d="M-50-50Q0-86 50-50 44 30 2 96-44 30-50-50z" fill="#f58a2c" ${LINE}/><path d="M-44-14h20M44 6H26M-28 40h16" ${LINE}/>`,
  tomato: `<path d="M0-52C60-80 88-30 78 14S36 78 0 76-68 60-78 14-60-80 0-52z" fill="#e5432f" ${LINE}/><path d="M0-52l-34-14 22-6-4-24 18 16 20-18-4 26 24 6z" fill="#5da83f" ${LINE}/>`,
  aubergine: `<path d="M-6-66Q-2-96 20-102" fill="none" ${LINE}/><path d="M-32-52Q0-86 34-52 74 10 58 54 40 88 0 88T-58 54Q-74 10-32-52z" fill="#6b3f94" ${LINE}/><path d="M-36-48Q0-84 38-48L18-52 4-34-12-54z" fill="#5da83f" ${LINE}/>`,
  onion: `<path d="M-8-56Q-14-92-26-104M4-58Q2-98 12-112" fill="none" ${LINE}/><path d="M0-66Q16-44 50-30 84 0 64 44 40 78 0 76T-64 44Q-84 0-50-30-16-44 0-66z" fill="#e8c9d8" ${LINE}/><path d="M-26-30Q-56 14-30 64M26-30Q56 14 30 64" fill="none" stroke="#b98aa6" stroke-width="5"/>`,
  peas: `<path d="M-128 6Q-100-52 0-52T128 6Q100 60 0 60T-128 6z" fill="#7cc04a" ${LINE}/><g fill="#a8d84a" ${LINE}><circle cx="-76" cy="4" r="27"/><circle cx="76" cy="4" r="27"/><circle cx="0" cy="4" r="50"/></g><g fill="${INK}"><circle cx="-84" cy="0" r="4"/><circle cx="-68" cy="0" r="4"/><circle cx="68" cy="0" r="4"/><circle cx="84" cy="0" r="4"/></g><path d="M-82 13h12M70 13h12" ${LINE}/>`,
  lemon: `<path d="M-92 8Q-78-2-70-16-46-62 0-62T70-16Q78-2 92 8 78 16 70 30 46 74 0 74T-70 30Q-78 16-92 8z" fill="#ffd93b" ${LINE}/><path d="M-6-62Q8-96 44-92 34-62-6-62z" fill="#5da83f" ${LINE}/>`,
  banana: `<path d="M-46-86l20-8 8 22Q40-34 40 24q0 40-32 64-28 4-32-14 14-30 2-62-14-36-28-60z" fill="#ffd93b" ${LINE}/><path d="M-46-86l20-8 5 14-19 7z" fill="#7a5530" ${LINE}/>`,
  broccoli: `<path d="M-26 20h54l-4 66q-22 12-46 0z" fill="#a8d06c" ${LINE}/><path d="M-60 26Q-96 6-72-24-74-58-40-58-24-92 6-76 42-90 50-56 84-48 74-18 94 12 58 28 0 44-60 26z" fill="#3f8f45" ${LINE}/>`,
  egg: `<path d="M0-78C40-78 62-20 62 18S34 78 0 78-62 56-62 18-40-78 0-78z" fill="#fff3dc" ${LINE}/>`,
  mushroom: `<path d="M-34 0h68l8 74q-42 20-84 0z" fill="#f5e6c8" ${LINE}/><path d="M-88-4Q-84-82 0-82T88-4Q0 18-88-4z" fill="#c4483d" ${LINE}/><g fill="#fff3dc"><circle cx="-42" cy="-36" r="12"/><circle cx="6" cy="-58" r="10"/><circle cx="48" cy="-30" r="13"/></g>`,
  pear: `<path d="M2-80q4-20 18-26" fill="none" ${LINE}/><path d="M0-82C32-82 30-46 40-22S70 14 66 40 36 80 0 80-62 66-66 40-50 2-40-22-32-82 0-82z" fill="#b5cf45" ${LINE}/>`,
};
/** Where the face goes, and how high the top of the head is. */
const FACE: Record<string, [y: number, top: number]> = {
  carrot: [-24, -64], tomato: [6, -62], aubergine: [18, -66], onion: [14, -60], peas: [0, -46], lemon: [4, -60], banana: [-4, -80],
  broccoli: [-12, -72], mushroom: [36, -80], pear: [22, -80], egg: [8, -76], potato: [-4, -70],
};
const eyesOf = (x: number, y: number, look = 3) =>
  [-x, x].map((at) => `<circle cx="${at}" cy="${y}" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${at + look}" cy="${y + 3}" r="6" fill="${INK}"/>`).join('');
const mouth = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const MOODS: Record<string, string> = {
  sad: `${eyesOf(18, -6, -2)}<path d="M-32-24l18-7M32-24l-18-7" ${LINE}/>${mouth('M-14 26q14-16 28 0')}<path d="M27 8q12 18 0 22-12-4 0-22z" fill="#5cb8ff" stroke="${INK}" stroke-width="3"/>`,
  happy: `${eyesOf(18, -6)}${mouth('M-20 14q20 28 40 0z', '#8f2436')}`,
  angry: `${eyesOf(18, -4)}<path d="M-34-28l24 11M34-28l-24 11" ${LINE}/>${mouth('M-18 26l9-9 9 9 9-9 9 9')}`,
  shocked: `<g fill="#fff" stroke="${INK}" stroke-width="4"><circle cx="-19" cy="-7" r="17"/><circle cx="19" cy="-7" r="17"/></g><circle cx="-19" cy="-7" r="4" fill="${INK}"/><circle cx="19" cy="-7" r="4" fill="${INK}"/><ellipse cy="27" rx="9" ry="13" fill="#8f2436" stroke="${INK}" stroke-width="4"/>`,
  bored: `${eyesOf(18, -6, 5)}<path d="M-33-20h28v12h-28zM5-20h28v12H5z" fill="${INK}" opacity=".85"/>${mouth('M-12 22h26')}`,
  asleep: `${mouth('M-30-6q12 10 24 0M6-6q12 10 24 0')}<ellipse cx="2" cy="20" rx="7" ry="8" fill="#8f2436"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"><path d="M58-54h20l-20 24h20"/><path d="M88-88h26l-26 30h26"/></g>`,
  love: `<g fill="#ff3d6e" stroke="${INK}" stroke-width="3.5"><path d="M-19 8q-24-18-12-27 9-4 12 5 4-9 13-5 11 9-13 27z"/><path d="M19 8q-24-18-12-27 9-4 12 5 4-9 13-5 11 9-13 27z"/></g>${mouth('M-16 18q16 16 32 0')}`,
};
const cloud = (x: number, y: number, c: string) => `<path d="M${x - 44} ${y}q-4-24 22-24 10-22 32-8 26-8 28 16 18 4 10 16z" fill="${c}" ${LINE}/>`;
const floor = (c: string) => `<path d="M0 222q100-14 200-4t200-6v88H0z" fill="${c}" ${LINE}/>`;
/** What is behind the vegetable, and what is in front of it. `top` is where its head ends. */
const SCENES: Record<string, (top: number, r: Rand) => [back: string, front: string, sky: string]> = {
  rain: (_t, r) => [`${floor('#5d7f8c')}${cloud(90, 58, '#7d93a3')}${cloud(300, 48, '#7d93a3')}`, times(22, () => { const x = 14 + r() * 372, y = 70 + r() * 190; return `<path d="M${round(x)} ${round(y)}l-6 20" stroke="#cfeaff" stroke-width="5" stroke-linecap="round"/>`; }), '#8fb0bd'],
  candle: () => [floor('#7a3f2c'), `<path d="M318 160h30v92h-30z" fill="#fff3dc" ${LINE}/><path d="M333 154q-22-22 0-52 22 30 0 52z" fill="#ffc63a" ${LINE}/><ellipse cx="333" cy="254" rx="40" ry="11" fill="#d9992a" ${LINE}/>`, '#b8653a'],
  stage: () => [`${floor('#a8683a')}<path d="M100 0h200l70 300H30z" fill="#fff3b0" opacity=".5"/>`, `<path d="M0 0h66q10 120-18 250L0 260zM400 0h-66q-10 120 18 250l48 10z" fill="#b3263c" ${LINE}/><path d="M20 0q8 120-4 250M44 0q8 110-10 250M380 0q-8 120 4 250M356 0q-8 110 10 250" fill="none" stroke="#7a1226" stroke-width="5"/>`, '#4b2f57'],
  night: () => [`${floor('#2f4a5e')}<circle cx="326" cy="62" r="34" fill="#fff3b0" ${LINE}/>${[[50, 50], [120, 30], [90, 110], [250, 30], [372, 140]].map(([x, y]) => `<path d="M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff3b0"/>`).join('')}`, '', '#34477d'],
  bed: () => [`<path d="M24 90h22v180H24zM354 130h22v140h-22z" fill="#8a4f2c" ${LINE}/><path d="M86 118q114-28 228 0v80H86z" fill="#fff" ${LINE}/>`, `<path d="M40 214q80-24 160 0t164 0v66H40z" fill="#5c8fd6" ${LINE}/><path d="M90 212v66M170 218v60M250 218v60M320 210v66" stroke="#cfe3ff" stroke-width="7"/>`, '#d9b0a0'],
  table: () => [`<path d="M40 40h110v100H40z" fill="#bfe3f2" ${LINE}/><path d="M95 40v100M40 90h110" ${LINE}/>`, `<path d="M0 238h400v62H0z" fill="#fff" ${LINE}/><path d="${times(10, (i) => `M${i * 42 + 6} 246h20v18h-20zM${i * 42 + 26} 266h20v18h-20z`)}" fill="#e5432f"/><path d="M340 120v112M322 120v28q18 18 36 0v-28" fill="none" stroke="#8d95a8" stroke-width="10" stroke-linecap="round"/>`, '#f0b95c'],
  beach: () => [`<path d="M0 150h400v90H0z" fill="#2fa6b8" ${LINE}/>${floor('#f3d48a')}<circle cx="66" cy="56" r="30" fill="#ffc63a" ${LINE}/>`, `<path d="M326 250V118" ${LINE}/><path d="M256 124q70-76 140 0z" fill="#e5432f" ${LINE}/><path d="M302 122q6-40 24-44 18 4 24 44z" fill="#fff" ${LINE}/>`, '#a5dcf0'],
  party: (t, r) => [floor('#b3486b'), `<path d="M172 ${156 + t}l28-60 28 60q-28 10-56 0z" fill="#3fc7a0" ${LINE}/>${times(26, (i) => `<rect x="${round(r() * 390)}" y="${round(r() * 220)}" width="11" height="7" transform="rotate(${round(r() * 90)} 200 150)" fill="${['#ffc63a', '#3fc7a0', '#fff', '#5cb8ff'][i % 4]}"/>`)}`, '#e88aa8'],
  crown: (t) => [`${floor('#8c2f4a')}<path d="M90 280V60q110-60 220 0v220z" fill="#c9414f" ${LINE}/>`, `<path d="M160 ${160 + t}l-10-46 26 20 24-34 24 34 26-20-10 46q-40 12-80 0z" fill="#ffc63a" ${LINE}/>`, '#5a2338'],
  hat: (t) => [floor('#4a7a52'), `<path d="M144 ${158 + t}q56 18 112 0l-4 14q-52 14-104 0z" fill="#2f3350" ${LINE}/><path d="M166 ${160 + t}l-4-58h76l-4 58q-34 10-68 0z" fill="#2f3350" ${LINE}/><path d="M165 ${144 + t}q35 10 70 0v12q-35 10-70 0z" fill="#e5432f"/>`, '#a9d39a'],
  bath: (_t, r) => [`<path d="M0 0h400v230H0z" fill="#a9dbd6"/><path d="${times(6, (i) => `M0 ${i * 46}h400`)}${times(8, (i) => `M${i * 54} 0v230`)}" stroke="#86c2bc" stroke-width="4"/>`, `<path d="M56 196h288q0 84-52 84H108q-52 0-52-84z" fill="#fff" ${LINE}/><g fill="#eaf6ff" stroke="${INK}" stroke-width="4">${times(9, (i) => `<circle cx="${70 + i * 33}" cy="${round(188 - r() * 12)}" r="${round(15 + r() * 9)}"/>`)}</g>`, '#a9dbd6'],
  umbrella: (t) => [`${floor('#6f7f4a')}${cloud(330, 60, '#93a3ad')}`, `<path d="M288 246V${120 + t}" fill="none" stroke="#7a4a28" stroke-width="9"/><path d="M130 ${126 + t}Q170 ${52 + t} 240 ${56 + t}T350 ${126 + t}q-22-14-37 0-18-14-37 0-18-14-36 0-18-14-37 0-18-14-36 0-18-14-37 0z" fill="#5cb8ff" ${LINE}/>${[40, 80, 366].map((x) => `<path d="M${x} 120l-6 24M${x + 10} 180l-6 24" stroke="#cfeaff" stroke-width="5" stroke-linecap="round"/>`).join('')}`, '#b7bfa5'],
  snow: (_t, r) => [`<path d="M-10 230L80 90l70 120 90-150 170 180z" fill="#c4d9ea" ${LINE}/>${floor('#fff')}`, times(28, () => `<circle cx="${round(r() * 400)}" cy="${round(r() * 230)}" r="${round(3 + r() * 5)}" fill="#fff"/>`), '#7fa8cc'],
};

function spud(art: string, r: Rand) {
  const [veg, mood, scene] = art.split(' ');
  const [face, top] = FACE[veg];
  const [back, front, sky] = SCENES[scene](top, r);
  const strokes = times(14, () => {
    const x = r() * 380, y = r() * 200;
    return `<path d="M${round(x)} ${round(y)}q24 ${round(r() * 20 - 10)} 50 0" stroke="${r() < 0.5 ? '#fff' : INK}" stroke-width="${round(8 + r() * 8)}" opacity=".09" fill="none" stroke-linecap="round"/>`;
  });
  const wide = veg === 'peas' ? 0.92 : 1.12;
  return `<path d="M0 0h400v300H0z" fill="${sky}"/>${strokes}${back}<ellipse cx="200" cy="246" rx="86" ry="12" opacity=".25"/>` +
    `${g(`translate(200 160) scale(${wide})`, VEG[veg] + g(`translate(0 ${face})`, MOODS[mood]))}${front}${signed('Gloria S.', '#fff')}`;
}

/* ---------- Otto Wonk: faces in the wrong order ---------- */

const WONK_COLORS: Record<string, string[]> = {
  a: ['#e8574a', '#f5c04a', '#3d7ea6', '#f2e3c6', '#2f4858', '#7fb7a3'],
  b: ['#7a5bb5', '#f2a65a', '#49b6a4', '#fbe8d3', '#b83b5e', '#2e3a59'],
  c: ['#3f8f6b', '#f4d35e', '#ee6f57', '#fff1d0', '#28536b', '#c2948a'],
  d: ['#d1495b', '#66a1d9', '#edae49', '#f0e6d6', '#4a3b5c', '#8fc0a9'],
};
const EDGE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const WONK_HATS: Record<string, (c: string[]) => string> = {
  none: (c) => `<path d="M118 92l12-46 26 30 14-48 24 44 28-46 14 48 32-30 8 50-20 10-120 4z" fill="${c[4]}" ${EDGE}/>`,
  bowler: (c) => `<path d="M88 84l226-14 4 18-228 16z" fill="${c[4]}" ${EDGE}/><path d="M130 82l8-48 50-20 66 10 20 50z" fill="${c[4]}" ${EDGE}/><path d="M132 72l142-10v12l-143 9z" fill="${c[1]}"/>`,
  bun: (c) => `<path d="M110 104l8-54 56-22 74 6 40 40-4 26-86-18z" fill="${c[4]}" ${EDGE}/><path d="M178 30l-10-24 34-12 34 14-8 26z" fill="${c[0]}" ${EDGE}/>`,
  top: (c) => `<path d="M100 88l200-20 4 16-202 22z" fill="${c[4]}" ${EDGE}/><path d="M128 84l-8-84 130-10 18 82z" fill="${c[4]}" ${EDGE}/><path d="M126 66l140-14 2 16-140 15z" fill="${c[0]}"/>`,
  chef: (c) => `<path d="M124 96l-2-34-30-20 22-34 44 6 26-24 44 18 50-6 14 34-28 22 2 26z" fill="#fff" ${EDGE}/><path d="M124 74l142-12 2 22-143 13z" fill="${c[5]}" ${EDGE}/>`,
  feather: (c) => `<path d="M106 96l30-46 100-12 52 36-10 18z" fill="${c[0]}" ${EDGE}/><path d="M236 60l24-66 40-10 8 34-44 46z" fill="${c[5]}" ${EDGE}/><path d="M244 56l48-60" ${EDGE}/>`,
  cap: (c) => `<path d="M112 90l14-44 92-20 62 38 2 20z" fill="${c[2]}" ${EDGE}/><path d="M112 92l-52 12 14-24 60-14z" fill="${c[4]}" ${EDGE}/><path d="M176 52l22-8 14 16-24 14z" fill="${c[1]}" ${EDGE}/>`,
  beret: (c) => `<path d="M94 82l28-46 92-20 86 26 14 32-60 10-120 12z" fill="${c[0]}" ${EDGE}/><path d="M206 18l-4-22 12-2 4 22z" fill="${c[4]}" ${EDGE}/>`,
  crown: (c) => `<path d="M112 98l-16-78 46 32 22-54 34 44 46-46 8 56 48-20-22 62z" fill="${c[1]}" ${EDGE}/><path d="M136 78l12-12 12 12-12 12zM196 70l12-12 12 12-12 12zM246 66l10-10 10 10-10 10z" fill="${c[0]}" ${EDGE}/>`,
  party: (c) => `<path d="M138 92l70-104 66 92z" fill="${c[2]}" ${EDGE}/><path d="M164 54l72-24 14 20-100 26z" fill="${c[1]}"/><path d="M196-4l12-14 14 12-12 14z" fill="${c[0]}" ${EDGE}/>`,
};
const wonkEye = (x: number, y: number, size: number, turn: number, c: string) =>
  g(`translate(${round(x)} ${round(y)}) rotate(${round(turn)}) scale(${round(size)})`, `<path d="M-30 2L-8-15 18-13 31 3 8 14-14 13z" fill="#fff" ${EDGE}/><path d="M-9-9l13-3 8 12-11 9-12-6z" fill="${c}" ${EDGE}/>`);
const WONK_EXTRAS: Record<string, (c: string[]) => string> = {
  glasses: () => `<path d="M112 122l64-10 4 48-60 8zM216 130l66 8-8 44-62-8z" fill="#fff" fill-opacity=".35" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M178 134l36 12" stroke="${INK}" stroke-width="8"/>`,
  earrings: (c) => `<path d="M94 190l14 26-14 26-14-26zM310 196l14 26-14 26-14-26z" fill="${c[1]}" ${EDGE}/>`,
  moustache: (c) => `<path d="M204 212l-30-14-42 8-22-16 6 34 40 10 48-10 44 16 44-6 14-32-28 12-38-14z" fill="${c[4]}" ${EDGE}/>`,
  wide: (c) => `<path d="M138 218l122-10-12 48-92 6z" fill="${c[4]}" ${EDGE}/><path d="M144 220l110-9-4 14-104 9zM156 250l88-6" fill="#fff" ${EDGE}/>`,
  nose: (c) => `<path d="M106 196l30-52 12 56zM262 212l34-48 4 56z" fill="${c[1]}" ${EDGE}/>`,
  beard: (c) => `<path d="M116 206l26 16 50-10 40 12 48-20-12 66-34-14-20 40-28-28-34 20-8-34-22 6z" fill="${c[4]}" ${EDGE}/><path d="M170 232l52-4-16 14z" fill="#fff" ${EDGE}/>`,
  monocle: (c) => `<path d="M224 118l40 4 14 34-20 32-40-6-10-36z" fill="#fff" fill-opacity=".4" stroke="${c[1]}" stroke-width="9" stroke-linejoin="round"/><path d="M262 188l20 60" stroke="${c[1]}" stroke-width="5"/>`,
};

function wonk(art: string, r: Rand) {
  const [hat, extra, palette] = art.split(' ');
  const c = WONK_COLORS[palette];
  const j = (n: number) => round((r() - 0.5) * n);
  const shift = r() < 0.5 ? 0 : 3;
  const at = (i: number) => c[(i + shift) % 6];
  const back = `<path d="M0 0h400v300H0z" fill="${at(2)}"/><path d="M0 0h${round(150 + j(60))}L${round(60 + j(60))} 300H0z" fill="${at(5)}"/><path d="M400 0H${round(270 + j(60))}l${round(60 + j(40))} 190L400 240z" fill="${at(1)}"/><path d="M${round(230 + j(40))} 300l80-110 90 40v70z" fill="${at(0)}" opacity=".75"/>`;
  const chin = 262 + j(16);
  const nose = 200 + j(26);
  const face = `<path d="M150 236l100-4 60 74H90z" fill="${c[4]}" ${EDGE}/><path d="M108 88l${88 + j(20)} -14 -${10 + j(8)} 110 -30 ${chin - 184} -50-48-18-70z" fill="${c[3]}" ${EDGE}/>` +
    `<path d="M196 74l84 6 24 72-16 66-58 ${chin - 220}-64 0 20-86z" fill="${c[0]}" ${EDGE}/><path d="M${nose - 4} 100l${26 + j(10)} 76-44 18-10-14z" fill="${c[1]}" ${EDGE}/><path d="M250 200l38-20-6 36-26 14z" fill="${c[5]}" ${EDGE}/>`;
  const lips = `<path d="M${168 + j(20)} 226l26-12 16 8 22-6 20 14-40 16z" fill="${c[4]}" ${EDGE}/><path d="M172 228l78 2" ${EDGE}/>`;
  const eyes = wonkEye(146 + j(12), 142 + j(22), 1 + r() * 0.35, j(50), c[2]) + wonkEye(246 + j(18), 152 + j(40), 0.8 + r() * 0.6, j(90), c[4]);
  return back + g(`translate(0 26) rotate(${j(9)} 200 160)`, face + (extra === 'wide' || extra === 'beard' ? '' : lips) + eyes + WONK_EXTRAS[extra](c) + WONK_HATS[hat](c)) +
    `<path d="M336 268h48M336 278h30" stroke="${INK}" stroke-width="4"/>` + signed('WONK', INK);
}

/* ---------- Ludo Beige: almost nothing ---------- */

const BEIGE_COLORS: Record<string, [string, string]> = { a: ['#f3ead7', INK], b: ['#e9dcc3', '#c4452f'], c: ['#ebe6dd', '#2f6fa8'], d: ['#ddd0b6', '#7a5a2c'] };
const BEIGE_PLACES: Record<string, string> = {
  middle: 'translate(200 148)', corner: 'translate(330 66) scale(.7)', low: 'translate(130 232) scale(.85)', short: 'translate(96 148) scale(.5)', wide: 'translate(200 130) scale(1.7 1)',
  tilt: 'translate(220 160) rotate(34) scale(1.1)', side: 'translate(384 150)',
};
const BEIGE_SHAPES: Record<string, (c: string) => string> = {
  dot: (c) => `<circle r="17" fill="${c}"/>`,
  line: (c) => `<path d="M-120 0q120-6 240 0" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  square: (c) => `<path d="M-52-52h104v104H-52z" fill="${c}"/>`,
  empty: () => '',
  brush: (c) => `<path d="M-110-14q60-26 210-10l-26 10 34 6-44 6 20 8q-120 10-194 4z" fill="${c}"/>`,
  fly: () => `<g fill="${INK}"><ellipse rx="10" ry="15"/><circle cy="-18" r="8"/><path d="M-10-4l-18-10M-10 3h-20M-9 9l-16 12M10-4l18-10M10 3h20M9 9l16 12" stroke="${INK}" stroke-width="3.5"/></g><g fill="#9db4c9" opacity=".85" stroke="${INK}" stroke-width="2"><ellipse cx="-11" cy="10" rx="8" ry="18" transform="rotate(28 -11 10)"/><ellipse cx="11" cy="10" rx="8" ry="18" transform="rotate(-28 11 10)"/></g>`,
  hole: () => `<path d="M-40-20l22-26 34 6 30 24-8 36-36 20-34-14z" fill="${INK}"/><path d="M-40-20l-24-14M16-40l16-28M46-16l30-6M2 40l-8 32M-32 26l-24 20" stroke="${INK}" stroke-width="4"/><path d="M-24-14l14-16 24 6" stroke="#fff" stroke-width="3" opacity=".3" fill="none"/>`,
  nail: () => `<path d="M-90-60h180v140H-90z" fill="#fff" opacity=".45"/><path d="M4 2l18 26" stroke="${INK}" stroke-width="5" opacity=".3"/><circle r="10" fill="#8d95a8" stroke="${INK}" stroke-width="4"/>`,
  triangle: (c) => `<path d="M0-62l66 114H-66z" fill="${c}"/>`,
  ring: () => '<circle r="48" fill="none" stroke="#9a6a3a" stroke-width="11" opacity=".75"/><path d="M38 40q10 20 4 34" stroke="#9a6a3a" stroke-width="8" opacity=".7" fill="none" stroke-linecap="round"/>',
  rings: () => '<g fill="none" stroke="#9a6a3a" stroke-width="11" opacity=".7"><circle cx="-40" r="48"/><circle cx="34" cy="22" r="48"/></g><circle cx="96" cy="-40" r="6" fill="#9a6a3a" opacity=".7"/>',
  crack: () => `<path d="M-90-120l40 60-24 34 60 40-20 36 56 40-6 44M-14 14l54-24 20 12M-74-26l-46 10" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="bevel"/>`,
  thumb: (c) => `<ellipse rx="34" ry="46" fill="${c}" opacity=".25"/><g fill="none" stroke="${c}" stroke-width="5"><path d="M-22 30Q-34-34 0-36T24 28M-12 36Q-20-20 0-22T14 34M-2 40Q-8-6 2-8T6 38"/></g>`,
  tape: () => '<path d="M-96 34Q-30 62 66-34l22-10-6 24Q0 88-92 54z" fill="#ffd93b" stroke="#7a5a2c" stroke-width="4"/><path d="M-26-26l42 92 28-14L2-40z" fill="#aeb6c4" opacity=".92"/>',
  tag: (c) => `<path d="M-70-34H34l36 34-36 34H-70z" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="42" r="7" fill="${INK}"/><path d="M42 0Q80-60 60-110" fill="none" stroke="${INK}" stroke-width="3"/><text x="-14" y="13" text-anchor="middle" font-size="36" font-weight="800" fill="${c}">9999</text>`,
  dots: (c) => `<circle cx="-40" r="17" fill="${c}"/><circle cx="40" r="17" fill="${c}"/>`,
  stripe: (c) => `<path d="M-18-160h36v330h-36z" fill="${c}"/>`,
  corner: (c) => `<path d="M-60 80V-30L50 80z" fill="${c}"/><path d="M-60 40l30 40M-60 0l70 80" stroke="#ffc63a" stroke-width="7"/><path d="M-60-30L50 80l-70-24z" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  guard: (c) => `<circle cx="-30" cy="10" r="15" fill="${c}"/><path d="M14-54h52v104H14z" fill="${INK}"/><path d="M22-34h36" stroke="#fff" stroke-width="7"/>`,
  half: (c) => `<path d="M-62 20a62 62 0 0 1 124 0z" fill="${c}"/>`,
  arrow: (c) => `<path d="M-90 0H70M34-34L72 0 34 34" fill="none" stroke="${c}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>`,
};

function beige(art: string, r: Rand) {
  const [shape, place, palette] = art.split(' ');
  const [back, color] = BEIGE_COLORS[palette];
  return `<path d="M0 0h400v300H0z" fill="${back}"/>${times(7, () => `<path d="M0 ${round(r() * 300)}h400" stroke="#8a744c" stroke-width="${round(2 + r() * 5)}" opacity=".07"/>`)}` +
    `${g(BEIGE_PLACES[place], BEIGE_SHAPES[shape](color))}${signed('l. beige', '#8a744c')}`;
}

/* ---------- Fifi Splatt: things that fell on a canvas ---------- */

const SPLATT_COLORS: Record<string, string[]> = {
  a: ['#f2553d', '#ffc63a', '#2f6fd0', '#3fc7a0'], b: ['#d91f3c', '#ff8fb8', '#7a1226', '#ffc63a'],
  c: ['#1f8fe0', '#28c3d6', '#1a2f7a', '#a8d84a'], d: ['#8a3fd0', '#ff9a3c', '#1f9e6f', '#ff5fa0'],
};
const splatts: Record<string, string> = {
  tissue: `<path d="M-60-40l50 14 44-30 26 50 22 40-48-4-22 34-34-32-46 10 20-40z" fill="#fff" ${LINE}/><path d="M-10-26l8 40M34-24l-20 44M-40 20l40-6" fill="none" stroke="#b8c4d6" stroke-width="5"/>`,
  jar: `<path d="M-40-30h80v84q0 14-14 14h-52q-14 0-14-14z" fill="#e8f4fa" ${LINE}/><path d="M-36 8q34-18 72 0v44q0 12-10 12h-52q-10 0-10-12z" fill="#d91f3c"/><path d="M-46-54h92v24h-92z" fill="#ffc63a" ${LINE}/>`,
  sock: `<path d="M-30-76h52v84l44 26q14 30-16 38-30 4-62-22-18-12-18-34z" fill="#fff6e0" ${LINE}/><path d="M-30-52h52M-30-32h52" stroke="#f2553d" stroke-width="10"/><path d="M58 34q-24 6-16 38" fill="none" stroke="#f2553d" stroke-width="8"/>`,
  cup: `<path d="M44-20q40-6 34 24-8 26-44 18" fill="none" stroke="#fff" stroke-width="13"/><path d="M-54-38h100q2 90-34 100h-34Q-56 50-54-38z" fill="#fff" ${LINE}/><ellipse cx="-4" cy="-38" rx="50" ry="13" fill="#9a5a2a" ${LINE}/>`,
  spaghetti: `<ellipse cy="26" rx="88" ry="40" fill="#fff" ${LINE}/><g fill="none" stroke="#f0cf6a" stroke-width="9" stroke-linecap="round"><path d="M-56 24Q-40-30 0-10T56 20M-50 6Q0 50 50 0M-64 30Q-20-40 30-14T40 40M-20 44Q40 40 26-30T-50-10M60 30q30 30 20 60M-60 30q-34 30-26 70"/></g><circle cx="-8" cy="-12" r="17" fill="#a34a2c" ${LINE}/><circle cx="26" cy="2" r="14" fill="#a34a2c" ${LINE}/>`,
  fish: `<path d="M48 0l48-38v78z" fill="#ff9a3c" ${LINE}/><path d="M-84 4Q-40-56 20-36 56-20 60 4 40 48-14 48-60 42-84 4z" fill="#ff9a3c" ${LINE}/><circle cx="-44" cy="-6" r="14" fill="#fff" ${LINE}/><circle cx="-46" cy="-4" r="5" fill="${INK}"/><path d="M-80 12q14 4 20-2M-12-20q18 22 0 48M14-18q18 20 0 42" fill="none" ${LINE}/>`,
  egg: `<path d="M-70 10q-24-50 24-56 30-34 62-4 50-6 54 38 18 50-40 48-34 36-66 10-34 6-34-36z" fill="#fff" ${LINE}/><circle cx="-4" cy="0" r="30" fill="#ffb92e" ${LINE}/><path d="M-20-8q6-12 18-12" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  paws: times(5, (i) => g(`translate(${-130 + i * 64} ${i % 2 ? 34 : -28}) rotate(${70 + i * 8})`, `<ellipse cy="8" rx="19" ry="16" fill="${INK}"/><g fill="${INK}"><circle cx="-22" cy="-10" r="8"/><circle cx="-8" cy="-20" r="8"/><circle cx="8" cy="-20" r="8"/><circle cx="22" cy="-10" r="8"/></g>`)),
  boot: `<path d="M-46-80h62v78q50 8 62 34v28H-46z" fill="#8a4f2c" ${LINE}/><path d="M-50 58H82v16H-50z" fill="${INK}"/><path d="M-6-40h22M-6-18h22M6 4l18-12" stroke="#ffc63a" stroke-width="7" stroke-linecap="round"/>`,
  duck: `<path d="M-80 0q20 14 44 4-28-60 14-72 48-8 50 32 0 16-8 26 34 2 60-22 14 80-60 88Q-70 60-80 0z" fill="#ffd93b" ${LINE}/><circle cx="-12" cy="-36" r="6" fill="${INK}"/><path d="M-40-30l-34 8 30 14z" fill="#ff7a2c" ${LINE}/><path d="M0 20q22 24 48 0" fill="none" ${LINE}/>`,
  ladder: `<path d="M-40-110l-24 220M34-104L10 116" stroke="#b57a42" stroke-width="15" stroke-linecap="round"/><path d="M-44-70l74 8M-49-30l74 8M-53 10l74 8M-58 50l74 8" stroke="#8a5a2f" stroke-width="12"/>`,
  glove: `<path d="M-36 70v-54l-34-34q-4-20 18-16l20 16-6-60q10-18 24 0l6 40 4-52q12-16 24 0l0 54 12-44q14-12 22 4l-8 52 16-26q16-6 18 10L46 40v30z" fill="#fff" ${LINE}/><path d="M-38 58h86v20h-86z" fill="#3fc7a0" ${LINE}/>`,
  umbrella: `<path d="M0 10l24 90q8 18 24 6" fill="none" stroke="#7a4a28" stroke-width="10" stroke-linecap="round"/><path d="M-96-70Q-60 34 0 14T92-74L58-46 40-84 6-44-28-84l-18 40z" fill="${INK}" ${LINE}/><path d="M0 14L6-44M0 14l-46-58M0 14l58-60" stroke="#8d95a8" stroke-width="4"/>`,
  bottle: `<path d="M-14-96h28v34q22 14 22 40v78q0 14-14 14h-44q-14 0-14-14v-78q0-26 22-40z" fill="#d91f3c" ${LINE}/><path d="M-18-108h36v20h-36z" fill="#fff" ${LINE}/><path d="M-36-10h72v44h-72z" fill="#fff6e0" ${LINE}/><path d="M-20 12h40" stroke="#d91f3c" stroke-width="9"/>`,
  phone: `<path d="M-64 60q0-56 44-64h40q44 8 44 64z" fill="${INK}"/><circle cy="30" r="25" fill="#fff"/><circle cy="30" r="10" fill="${INK}"/><path d="M-96-26q0-44 96-44t96 44l-10 18H54l-8-26h-92l-8 26h-32z" fill="${INK}"/><path d="M64 60q40 0 30 24t30 20" fill="none" ${LINE}/>`,
  banana: `<path d="M-10-50l18-10 8 24q50 6 76 60-46-10-72-26 16 38-2 72-30-24-34-66-26 34-70 32 14-54 70-68z" fill="#ffd93b" ${LINE}/><path d="M6-30q30 14 50 34M-4-26q-30 14-44 38M2-20q8 40 4 70" stroke="#b98a12" stroke-width="5" fill="none"/>`,
  hat: `<path d="M-96 24q96 40 192 0-8 34-96 34T-96 24z" fill="#4b3a7a" ${LINE}/><path d="M-54 30l-8-90q60-24 124 0l-8 90q-54 18-108 0z" fill="#4b3a7a" ${LINE}/><path d="M-57 2q56 18 114 0l-2 22q-54 18-110 0z" fill="#ffc63a"/>`,
  goose: `<path d="M-20 50l-8 40M12 52l10 38" stroke="#ff7a2c" stroke-width="9" stroke-linecap="round"/><path d="M-50-20Q-58-88-30-96q26-4 24 26 0 30 4 46 50-14 98 14-26 66-80 66T-50-20z" fill="#fff" ${LINE}/><path d="M-52-82l-40 10 38 10z" fill="#ff7a2c" ${LINE}/><circle cx="-34" cy="-78" r="5" fill="${INK}"/><path d="M10 0q36 26 66 0" fill="none" ${LINE}/>`,
  pancake: `<path d="M-84 6q-6-52 50-54 44-20 84 4 46 14 34 56-20 46-74 40-80 16-94-46z" fill="#e0a24a" ${LINE}/><path d="M-60 2q0-34 44-34 40-14 66 6 26 16 14 38-24 26-58 22-56 6-66-32z" fill="#f3c97a"/><path d="M-16-14h34v26h-34z" fill="#fff3b0" ${LINE}/>`,
  fork: `<g fill="#c3cad6" ${LINE}><path d="M-60-90v44q0 16 14 18l-4 118h18l-4-118q14-2 14-18v-44l-8 40-8-40-8 40z"/><path d="M44-90q28 6 26 40-4 26-18 28l4 112H36l4-112q-16-6-18-30 0-32 22-38z"/></g>`,
  balloon: `<path d="M0 60q-20 26 4 40t-6 34" fill="none" ${LINE}/><path d="M0-90q58 4 54 66-8 50-54 78-46-28-54-78-4-62 54-66z" fill="#ff5f8f" ${LINE}/><path d="M-10 54h20l6 14h-32z" fill="#ff5f8f" ${LINE}/><path d="M-28-40q4-22 22-28" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  bucket: `<path d="M-66-40Q-60-110 0-110T66-40" fill="none" stroke="#5b6277" stroke-width="7"/><path d="M-70-44H70L50 70h-100z" fill="#aeb6c4" ${LINE}/><ellipse cy="-44" rx="70" ry="18" fill="#28c3d6" ${LINE}/><path d="M-40-36v50q8 14 16 0v-46M20-30v80q8 14 16 0v-84" fill="#28c3d6"/>`,
  trousers: `<path d="M-52-84H52l16 164H20L0-20l-20 100h-48z" fill="#3f6fb0" ${LINE}/><path d="M-54-62H54M0-62v36M-44-50q4 24-14 26M44-50q-4 24 14 26" fill="none" ${LINE}/><path d="M-10-84h20v22h-20z" fill="#ffc63a" ${LINE}/>`,
  ball: `<circle r="62" fill="#fff" ${LINE}/><path d="M0-24l24 17-9 28h-30l-9-28z" fill="${INK}"/><path d="M0-24v-36M24-7l34-12M15 21l22 30M-15 21l-22 30M-24-7l-34-12" ${LINE}/><path d="M-20-58h40L0-46zM56-26l6 34-14-16zM-56-26l-6 34 14-16z" fill="${INK}"/>`,
  cake: `<path d="M-84 0q84-34 168 0v46q-84 34-168 0z" fill="#ffd9a8" ${LINE}/><path d="M-84 0q84-34 168 0-4 22-20 20-10-10-20 6-14 10-24-4-12 16-24 4-14 14-26 0-14 12-24-4-22 4-30-22z" fill="#ff8fb8" ${LINE}/><path d="M-36-10v-44M0-16v-44M36-10v-44" stroke="#3fc7a0" stroke-width="10"/><g fill="#ffc63a" ${LINE}><path d="M-36-56q-12-12 0-26 12 14 0 26zM0-62q-12-12 0-26 12 14 0 26zM36-56q-12-12 0-26 12 14 0 26z"/></g>`,
};

function blob(x: number, y: number, size: number, r: Rand) {
  const n = 11;
  const points = Array.from({ length: n * 2 }, (_, i) => {
    const far = i % 2 ? size * (0.5 + r() * 0.2) : size * (0.85 + r() * 0.8);
    const a = (Math.PI * i) / n;
    return [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.85];
  });
  const mid = (i: number) => points[i % points.length].map((v, k) => round((v + points[(i + 1) % points.length][k]) / 2)).join(' ');
  return `M${mid(0)}${times(points.length, (i) => `Q${points[(i + 1) % points.length].map(round).join(' ')} ${mid(i + 1)}`)}z`;
}

function splatt(art: string, r: Rand) {
  const [thing, palette] = art.split(' ');
  const colors = SPLATT_COLORS[palette];
  const start = Math.floor(r() * 4);
  const at = (i: number) => colors[(start + i) % 4];
  const drips = times(9, (i) => {
    const x = round(20 + r() * 360), y = round(20 + r() * 120), long = round(40 + r() * 130);
    return `<path d="M${x} ${y}v${long}" stroke="${at(i)}" stroke-width="${round(5 + r() * 8)}" stroke-linecap="round"/><circle cx="${x}" cy="${round(y + long)}" r="${round(6 + r() * 5)}" fill="${at(i)}"/>`;
  });
  const swings = times(3, (i) => `<path d="M${round(r() * 100)} ${round(r() * 300)}Q${round(r() * 400)} ${round(r() * 300)} ${round(300 + r() * 100)} ${round(r() * 300)}" fill="none" stroke="${at(i + 1)}" stroke-width="${round(4 + r() * 9)}" stroke-linecap="round"/>`);
  const drops = times(34, (i) => `<circle cx="${round(r() * 400)}" cy="${round(r() * 300)}" r="${round(2 + r() * r() * 13)}" fill="${at(i)}"/>`);
  const blobs = [[200, 150, 118], [70 + r() * 40, 70 + r() * 150, 56], [310 + r() * 40, 60 + r() * 160, 62]]
    .map(([x, y, s], i) => `<path d="${blob(x, y, s, r)}" fill="${at(i)}"/>`).join('');
  return `<path d="M0 0h400v300H0z" fill="#fbf7ee"/>${swings}${drips}${blobs}${drops}${g(`translate(200 150) rotate(${round((r() - 0.5) * 50)}) scale(1.05)`, splatts[thing])}${signed('Fifi!', INK)}`;
}

/* ---------- Hector Hoof: horses, by somebody who has never seen one ---------- */

const CRAYON = 'stroke="#3a2418" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const HILL = (sky: string, ground: string) => `<path d="M0 0h400v300H0z" fill="${sky}"/><path d="M0 214q90-26 200-8t200-10v104H0z" fill="${ground}"/>`;
const scribble = (color: string, y: number, r: Rand) => times(10, (i) => `<path d="M${i * 42 - 6} ${round(y + r() * 30)}l12-14 8 16 12-14 8 14" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`);
const PLACES: Record<string, (r: Rand) => string> = {
  meadow: (r) => `${HILL('#a5dcf0', '#8fce5a')}<circle cx="352" cy="42" r="30" fill="#ffd93b"/><path d="M352 84v16M310 42h-16M322 72l-12 12M322 14l-8-8" stroke="#ffd93b" stroke-width="7" stroke-linecap="round"/>${scribble('#5da83f', 246, r)}${[40, 330, 376].map((x) => `<g fill="#fff"><circle cx="${x}" cy="262" r="6"/><circle cx="${x + 10}" cy="262" r="6"/><circle cx="${x + 5}" cy="254" r="6"/></g><circle cx="${x + 5}" cy="261" r="4" fill="#ffc63a"/>`).join('')}`,
  beach: (r) => `${HILL('#bdeaf5', '#f7dc92')}<path d="M0 160h400v58q-100-20-200 0T0 214z" fill="#3fb6cc"/><path d="M20 180q14-12 28 0t28 0M250 178q14-12 28 0t28 0" fill="none" stroke="#fff" stroke-width="5"/><circle cx="54" cy="46" r="28" fill="#ffd93b"/>${scribble('#e0bb62', 262, r)}`,
  night: (r) => `${HILL('#2b3160', '#3d5a4a')}${times(16, () => `<circle cx="${round(r() * 400)}" cy="${round(r() * 150)}" r="${round(2 + r() * 3)}" fill="#fff3b0"/>`)}<path d="M340 24a34 34 0 1 0 32 46 28 28 0 0 1-32-46z" fill="#fff3b0"/>${scribble('#2a4034', 252, r)}`,
  road: () => `${HILL('#f6c9a0', '#8b8f9c')}<path d="M10 262h60M110 258h60M210 262h60M310 258h60" stroke="#fff" stroke-width="9"/><path d="M20 208V120h52v88zM90 208V84h46v124zM330 206V110h56v96z" fill="#c9785a"/><path d="M32 136h12v14H32zM52 136h12v14H52zM102 102h12v14h-12zM102 132h12v14h-12zM344 128h12v14h-12zM364 128h12v14h-12z" fill="#ffe9a8"/>`,
  room: () => `<path d="M0 0h400v220H0z" fill="#f0a9a0"/><path d="${times(10, (i) => `M${i * 44 + 10} 0h14v220h-14z`)}" fill="#e8958b"/><path d="M0 220h400v80H0z" fill="#b57a42"/><path d="M0 246h400M0 274h400" stroke="#94602f" stroke-width="4"/><path d="M318 20h54v60h-54z" fill="#bfe3f2" ${CRAYON}/><path d="M345 20v60M318 50h54" ${CRAYON}/><path d="M200 0v26M172 48q28-44 56 0z" fill="#ffd93b" ${CRAYON}/>`,
  moon: () => `<path d="M0 0h400v300H0z" fill="#1c1b3a"/>${[[40, 40], [110, 90], [180, 30], [270, 60], [330, 150], [30, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('')}<circle cx="346" cy="52" r="30" fill="#4aa3d9"/><path d="M328 40q18-14 26 4t14 14M330 66q12-6 18 8" stroke="#6fc46a" stroke-width="9" fill="none"/><path d="M0 220q90-24 200-8t200-8v96H0z" fill="#c9c7bd"/><g fill="#a5a296"><ellipse cx="60" cy="256" rx="34" ry="10"/><ellipse cx="340" cy="250" rx="28" ry="8"/><ellipse cx="210" cy="284" rx="40" ry="9"/></g>`,
  snow: (r) => `${HILL('#9fc0dc', '#fff')}<path d="M40 214l34-90 34 90zM310 210l36-104 36 104z" fill="#3f7d5a"/>${times(30, () => `<circle cx="${round(r() * 400)}" cy="${round(r() * 210)}" r="${round(3 + r() * 4)}" fill="#fff"/>`)}`,
  sea: (r) => `<path d="M0 0h400v300H0z" fill="#2f8fb8"/><path d="M0 256q80-20 200-6t200-6v56H0z" fill="#e0c27a"/>${times(12, () => `<circle cx="${round(r() * 400)}" cy="${round(r() * 230)}" r="${round(4 + r() * 8)}" fill="none" stroke="#d6f2ff" stroke-width="4"/>`)}<path d="M36 262q-16-40 0-70t0-60M366 262q16-40 0-60t4-50" fill="none" stroke="#3fae6a" stroke-width="12" stroke-linecap="round"/>`,
  sky: (r) => `<path d="M0 0h400v300H0z" fill="#7cc4ee"/>${[[70, 60], [330, 90], [60, 230], [300, 262], [190, 290]].map(([x, y]) => `<path d="M${x - 50} ${y}q0-26 26-24 12-26 38-10 30-6 32 18 14 4 4 16z" fill="#fff"/>`).join('')}${times(3, () => `<path d="M${round(120 + r() * 200)} ${round(20 + r() * 40)}q8-10 14 0 8-10 14 0" fill="none" ${CRAYON}/>`)}`,
};
interface Body { path: string; x0: number; x1: number; leg: number; head: [x: number, y: number]; neck: string }
const BODIES: Record<string, Body> = {
  sausage: { path: 'M112 128q96-22 176 2 30 26 0 56-90 18-172 0-34-28-4-58z', x0: 122, x1: 276, leg: 182, head: [312, 92], neck: 'M262 150L292 92l34 22-30 58z' },
  round: { path: 'M200 92q76 0 78 58t-78 58-82-58 82-58z', x0: 152, x1: 246, leg: 194, head: [302, 82], neck: 'M244 132l38-54 34 26-40 58z' },
  tall: { path: 'M156 110q50-14 92 0 24 34 0 68-50 12-94 0-22-34 2-68z', x0: 162, x1: 240, leg: 172, head: [270, 52], neck: 'M216 128l28-80 36 8-22 92z' },
  giraffe: { path: 'M130 146q60-18 112 0 24 24 0 50-56 14-112 0-24-26 0-50z', x0: 140, x1: 232, leg: 190, head: [278, 36], neck: 'M206 160l40-128 32 8-30 134z' },
  box: { path: 'M118 112h156v84H118z', x0: 130, x1: 262, leg: 192, head: [308, 88], neck: 'M250 130l36-46 34 26-36 50z' },
  dog: { path: 'M136 140q60-20 122 0 20 24 0 46-60 14-122 0-20-22 0-46z', x0: 146, x1: 246, leg: 180, head: [284, 104], neck: 'M232 152l30-44 34 24-32 42z' },
  long: { path: 'M66 136q140-26 246 0 24 24 0 48-130 18-246 0-22-24 0-48z', x0: 80, x1: 298, leg: 180, head: [336, 96], neck: 'M288 154l26-54 32 18-24 58z' },
};
const COATS = [['#b5713a', '#6b3a18'], ['#d9a066', '#fff'], ['#8d95a8', '#3d4456'], ['#f5e6c8', '#c4452f'], ['#e88aa8', '#7a2f5a'], ['#7a5bb5', '#ffc63a'], ['#6fb3c9', '#1f4f6f']];
const horseHead = (coat: string, mane: string, eye: string) =>
  `<path d="M-22-26l6-26 16 22M4-30l16-22 6 28" fill="${coat}" ${CRAYON}/><path d="M-30-24Q0-42 30-22q42 14 48 34 0 22-28 20-26 8-52-4-30-8-28-52z" fill="${coat}" ${CRAYON}/>` +
  `<path d="M-30-30q-18 20-14 52M-16-34q-22 8-30 30" fill="none" stroke="${mane}" stroke-width="13" stroke-linecap="round"/>${eye}<circle cx="66" cy="10" r="4" fill="#3a2418"/><path d="M36 24q14 6 28-2" fill="none" ${CRAYON}/><path d="M42 22v8M52 22v7" stroke="#fff" stroke-width="7"/>`;
const HEAD_EXTRAS: Record<string, string> = {
  hat: `<path d="M-26-34q28-14 54 2" fill="none" stroke="#c4302f" stroke-width="13" stroke-linecap="round"/><path d="M-14-42l4-34 28 2 2 36z" fill="#c4302f" ${CRAYON}/>`,
  shades: `<path d="M-14-14h26v16h-26zM18-12h24v16H18zM12-8h6" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
  crown: `<path d="M-26-30l-6-34 18 12 10-22 14 20 16-16 0 38z" fill="#ffc63a" ${CRAYON}/>`,
  horns: `<path d="M-12-34q-22-14-14-40M14-36q24-10 18-38" fill="none" stroke="#f0e2c0" stroke-width="13" stroke-linecap="round"/><path d="M-28-58h12M20-60h16" stroke="#f0e2c0" stroke-width="8" stroke-linecap="round"/>`,
  tongue: `<path d="M46 26q0 40 16 42 16-6 4-44z" fill="#ff6f91" ${CRAYON}/>`,
  beard: '<path d="M10 24q0 42 24 62 24-22 22-60z" fill="#fff" stroke="#8d95a8" stroke-width="5" stroke-linejoin="round"/>',
  helmet: '<circle cx="18" cy="-4" r="66" fill="#cfeaff" fill-opacity=".35" stroke="#fff" stroke-width="7"/><path d="M-22-38q10-14 26-18" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>',
};

function hoof(art: string, r: Rand) {
  const [legCount, bodyName, place, extra] = art.split(' ');
  const n = Number(legCount);
  const b = BODIES[bodyName];
  const [coat, mane] = COATS[Math.floor(r() * COATS.length)];
  const legs = times(n, (i) => {
    const x = n === 1 ? (b.x0 + b.x1) / 2 : b.x0 + ((b.x1 - b.x0) * i) / (n - 1);
    const foot = round(x + (r() - 0.5) * 26);
    const end = 262 + round(r() * 10);
    return `<path d="M${round(x)} ${b.leg}L${foot} ${end}" stroke="#3a2418" stroke-width="22" stroke-linecap="round"/><path d="M${round(x)} ${b.leg - 6}L${foot} ${end}" stroke="${coat}" stroke-width="12" stroke-linecap="round"/><path d="M${foot - 8} ${end + 4}h20" stroke="#3a2418" stroke-width="12" stroke-linecap="round"/>`;
  });
  const wheels = extra === 'wheels' ? [b.x0 + 12, b.x1 - 12].map((x) => `<g transform="translate(${x} 232)"><circle r="34" fill="#c4302f" ${CRAYON}/><circle r="9" fill="#ffc63a"/><path d="M0-30v60M-30 0h60M-21-21l42 42M21-21l-42 42" stroke="#3a2418" stroke-width="4"/></g>`).join('') : '';
  const tail = `<path d="M${b.x0 - 8} ${b.leg - 40}q-46 ${round(r() * 40 - 20)}-40 44M${b.x0 - 8} ${b.leg - 34}q-36 14-22 50" fill="none" stroke="${mane}" stroke-width="12" stroke-linecap="round"/>`;
  const eye = extra === 'glow' ? '<circle cx="-2" cy="-8" r="16" fill="#eaff5c"/><circle cx="26" cy="-6" r="13" fill="#eaff5c"/><circle cx="-2" cy="-8" r="4"/><circle cx="26" cy="-6" r="4"/>'
    : `<circle cx="-2" cy="-8" r="13" fill="#fff" stroke="#3a2418" stroke-width="4"/><circle cx="${round(r() * 8 - 4)}" cy="-5" r="5" fill="#3a2418"/><circle cx="24" cy="-8" r="9" fill="#fff" stroke="#3a2418" stroke-width="4"/><circle cx="26" cy="-10" r="4" fill="#3a2418"/>`;
  const spots = r() < 0.5 ? times(4, (i) => `<circle cx="${round(b.x0 + ((b.x1 - b.x0) * (i + 0.5)) / 4)}" cy="${round(b.leg - 26 + (r() - 0.5) * 24)}" r="${round(6 + r() * 7)}" fill="${mane}" opacity=".7"/>`) : '';
  const wings = extra === 'wings' ? '<path d="M210 140q-30-90-96-96 4 26 22 30-14 6-10 22 12 6 24 0-6 18 8 24 26 2 52 20z" fill="#fff" ' + CRAYON + '/>' : '';
  const scarf = extra === 'scarf' ? g(`translate(${b.head[0] - 26} ${b.head[1] + 40})`, `<path d="M-22-6q26 22 54 8l-4 18q-30 12-56-8z" fill="#c4302f" ${CRAYON}/><path d="M-10 12l-10 52 20 2 6-48z" fill="#ffc63a" ${CRAYON}/>`) : '';
  const heads = extra === 'heads' ? g(`translate(${b.x0 - 4} ${b.head[1] + 20}) scale(-.8 .8)`, horseHead(coat, mane, eye)) : tail;
  const size = b.head[1] < 60 ? 0.87 : 1;
  const horse = `${heads}${legs}${wheels}<path d="${b.neck}" fill="${coat}" ${CRAYON}/><path d="${b.path}" fill="${coat}" ${CRAYON}/>${spots}<path d="${b.neck}" fill="${coat}"/>${wings}${scarf}` +
    `${g(`translate(${b.head.join(' ')}) scale(${bodyName === 'round' ? 1 : 0.92})`, horseHead(coat, mane, eye) + (HEAD_EXTRAS[extra] ?? ''))}`;
  return `${PLACES[place](r)}${g(`translate(${round(200 - 200 * size)} ${round(262 - 262 * size)}) scale(${size})`, horse)}${signed('HECTOR', '#3a2418')}`;
}

const STYLES = [spud, wonk, beige, splatt, hoof];
const drawn = new Map<string, string>();
const canvas = (p: Painting) => {
  if (!drawn.has(p.id)) drawn.set(p.id, STYLES[p.artist](p.art, luck(p.id + p.title)));
  return drawn.get(p.id)!;
};

const FRAME = '<path d="M0 0h460v360H0z" fill="#7a4b05"/><path d="M4 4h452v352H4z" fill="#d9992a"/><path d="M4 4h452l-12 12H16v328L4 356z" fill="#ffe08a"/><path d="M16 16h428v328H16z" fill="#c4841c"/><path d="M22 22h416v316H22z" fill="#f0bb4a"/><path d="M28 28h404v304H28z" fill="#7a4b05"/>' +
  [[16, 16, 0], [444, 16, 90], [444, 344, 180], [16, 344, 270]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-16-16h58q-4 22-24 22T8 18Q8 40-16 44z" fill="#ffd566" stroke="#7a4b05" stroke-width="4"/><circle cx="2" cy="2" r="9" fill="#fff0b8" stroke="#7a4b05" stroke-width="3"/></g>`).join('') +
  '<g fill="#ffe08a" stroke="#7a4b05" stroke-width="3"><path d="M200 12q30-26 60 0-30 16-60 0zM200 348q30 26 60 0-30-16-60 0z"/></g>';

/** A painting in its golden frame. Its width decides the size of everything. */
export const framed = (p: Painting, cls = '') => h('div', {
  class: `fake-framed ${cls}`,
  html: `<svg viewBox="0 0 460 360">${FRAME}<svg x="30" y="30" width="400" height="300" viewBox="0 0 400 300">${canvas(p)}</svg></svg>`,
});

export const bare = (p: Painting, cls = '') => h('div', { class: `fake-bare ${cls}`, html: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${canvas(p)}</svg>` });

/** What the symbol of each artist shows, around 0,0. */
const MARKS = [
  `<path d="M-20 2C-24-16-8-27 6-24S26-8 23 9 8 27-7 26-18 16-20 2z" fill="#cf9a55" stroke="${INK}" stroke-width="3.5"/><path d="M-10-3v5M8-3v5M-8 14q8-8 15 0" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  `<path d="M-20-22L0-26-4 26l-18-16z" fill="#f2e3c6" stroke="${INK}" stroke-width="3.5"/><path d="M0-26l22 6 2 28L-4 26z" fill="#e8574a" stroke="${INK}" stroke-width="3.5"/><path d="M-17-6l9-4 6 6-8 4zM6-2l10-7 5 9-9 4z" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  `<path d="M-24-20h48v40h-48z" fill="#f3ead7" stroke="${INK}" stroke-width="3.5"/><circle cx="8" cy="-4" r="5" fill="${INK}"/>`,
  `<path d="${blob(0, 0, 21, luck('mark'))}" fill="#1a2f7a"/><circle cx="-17" cy="-19" r="5" fill="#ffc63a"/><circle cx="20" cy="17" r="6" fill="#ff5f8f"/><circle cx="19" cy="-20" r="3.5" fill="#fff"/>`,
  g('translate(-6 4) scale(.5)', horseHead('#d9a066', '#6b3a18', '<circle cx="-2" cy="-8" r="13" fill="#fff" stroke="#3a2418" stroke-width="4"/><circle cx="0" cy="-5" r="5" fill="#3a2418"/>')),
];
export const mark = (artist: number, color: string, cls = '') =>
  h('i', { class: `fake-mark ${cls}`, html: `<svg viewBox="-32 -32 64 64"><circle r="31" fill="${color}"/>${MARKS[artist]}</svg>` });

const KIND_ART: Record<AuctionKind, string> = {
  open: `<path d="M14 34l-10-8V12q0-8 8-8h20q8 0 8 8v14q0 8-8 8H22L12 42z" fill="#ffc63a" stroke="${INK}" stroke-width="3"/><path d="M22 10v11M22 26v2" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  sealed: `<path d="M3 10h38v26H3z" fill="#fff6e0" stroke="${INK}" stroke-width="3"/><path d="M3 10l19 15 19-15" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="22" cy="25" r="6" fill="#f2553d" stroke="${INK}" stroke-width="2.5"/>`,
  clock: `<circle cx="22" cy="22" r="18" fill="#fff6e0" stroke="${INK}" stroke-width="3"/><path d="M22 10v22M13 24l9 9 9-9" fill="none" stroke="#f2553d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  fixed: `<path d="M4 6h18l19 18-17 17L4 23z" fill="#3fc7a0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="13" cy="15" r="4" fill="#fff6e0" stroke="${INK}" stroke-width="2.5"/>`,
};
export const kindIcon = (kind: AuctionKind) => h('i.fake-kind', { html: `<svg viewBox="0 0 44 44">${KIND_ART[kind]}</svg>` });

export const KIND_TEXT: Record<AuctionKind, { name: string; how: string }> = {
  open: { name: 'Open auction', how: 'Everybody bids. Each bid restarts the clock.' },
  sealed: { name: 'Secret bids', how: 'One secret bid each. The highest one buys it.' },
  clock: { name: 'Falling price', how: 'The price falls. The first to tap buys it.' },
  fixed: { name: 'Fixed price', how: 'The seller names a price. The first in line who says yes buys it.' },
};
