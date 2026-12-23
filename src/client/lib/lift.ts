import { complaintsOf } from '../../games/lift/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const CLOTHES = ['#f2553d', '#3fc7a0', '#5cb8ff', '#ff8fb8', '#ffc63a', '#8a6fe0', '#2f8f6b', '#e07b2f', '#4f63c4', '#fff6e0', '#a83e5c', '#6b7a8c'];
const SKINS = ['#f7cfa8', '#e8ad7c', '#c98452', '#8f5a38', '#5e3b28', '#fbdcc4'];
const HAIRS = ['#2a1c18', '#6b3f22', '#d9912f', '#b8452a', '#d8d4cc', '#7a4fb0', '#f2d06b'];

/** The same number always gives the same results. */
function dice(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return <T>(list: readonly T[]): T => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return list[((t ^ (t >>> 14)) >>> 0) % list.length];
  };
}

const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line = (d: string, width = 3, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const eye = (x: number, y: number, r = 6.5) => dot(x, y, r, '#fff') + dot(x + 0.8, y + 1, r * 0.48, INK);
const eyes = (y = 50, apart = 10, r = 6.5) => eye(50 - apart, y, r) + eye(50 + apart, y, r);
const body = (fill: string) => shape('M8 114c0-26 16-34 42-34s42 8 42 34z', fill);

const FACES: Record<string, (skin: string, hair: string) => string> = {
  person: (skin, hair) => shape('M24 56c-6-34 10-44 26-44s32 10 26 44z', hair) + dot(25, 54, 5, skin) + dot(75, 54, 5, skin) + shape('M26 46c0-18 48-18 48 0v14c0 32-48 32-48 0z', skin) + shape('M26 48c2-20 12-26 26-26 12 0 20 8 22 26-10-2-18-6-24-14-4 8-14 13-24 14z', hair),
  bald: (skin) => dot(23, 54, 6, skin) + dot(77, 54, 6, skin) + shape('M25 48c0-38 50-38 50 0v12c0 32-50 32-50 0z', skin) + shape('M36 26q8-6 16-5', 'none') + line('M38 26q6-5 13-5', 4, 'rgba(255,255,255,.5)'),
  bun: (skin, hair) => dot(50, 12, 12, hair) + shape('M20 78c-4-66 12-62 30-62s34-4 30 62z', hair) + shape('M27 46c0-16 46-16 46 0v16c0 30-46 30-46 0z', skin) + shape('M27 48c0-24 46-24 46 0-14-14-32-14-46 0z', hair),
  cat: (_, hair) => shape('M22 44V12l20 14zM78 44V12L58 26z', hair) + shape('M28 32V20l9 8zM72 32V20l-9 8z', '#ff8fb8') + shape('M20 52c0-38 60-38 60 0s-60 38-60 0z', hair) + shape('M46 60h8l-4 5z', '#ff8fb8') + line('M28 62l-14-3M28 67l-13 3M72 62l14-3M72 67l13 3', 2),
  bear: (_, hair) => dot(26, 26, 12, hair) + dot(74, 26, 12, hair) + dot(26, 26, 6, '#fff6e0') + dot(74, 26, 6, '#fff6e0') + dot(50, 50, 32, hair) + `<ellipse cx="50" cy="65" rx="15" ry="12" fill="#fff6e0"/><ellipse cx="50" cy="59" rx="6" ry="4" fill="${INK}"/>`,
  frog: () => dot(33, 30, 14, '#5fb04a') + dot(67, 30, 14, '#5fb04a') + shape('M16 58c0-32 68-32 68 0s-68 30-68 0z', '#5fb04a') + shape('M26 68q24 14 48 0-6 14-24 14t-24-14z', '#bfe08a'),
  pig: () => shape('M24 36l-6-20 22 8zM76 36l6-20-22 8z', '#e88a9c') + dot(50, 50, 31, '#ffb3bf') + `<ellipse cx="50" cy="61" rx="13" ry="9" fill="#e88a9c"/>` + dot(45, 61, 2.6, INK) + dot(55, 61, 2.6, INK),
  rabbit: () => shape('M34 34C18-6 34-8 42 28zM66 34C82-6 66-8 58 28z', '#efe6da') + shape('M35 26C27 6 33 4 38 26zM65 26C73 6 67 4 62 26z', '#ff8fb8') + dot(50, 52, 29, '#efe6da') + shape('M46 58h8l-4 5z', '#ff8fb8') + shape('M45 72h10v9H45z', '#fff'),
  robot: (_, hair) => line('M50 24V8', 4, '#6b7a8c') + dot(50, 8, 6, '#f2553d') + `<rect x="16" y="44" width="68" height="16" rx="5" fill="#6b7a8c"/><rect x="22" y="22" width="56" height="58" rx="10" fill="#b9c8d6"/><rect x="29" y="36" width="42" height="24" rx="8" fill="${hair}"/>`,
  alien: () => line('M38 26Q34 12 26 10M62 26q4-14 12-16', 4, '#8a6fe0') + dot(25, 10, 6, '#ffc63a') + dot(75, 10, 6, '#ffc63a') + shape('M18 44c0-32 64-32 64 0 0 20-20 40-32 40S18 64 18 44z', '#a98cf0'),
  bird: (_, hair) => shape('M50 20C40 2 34 8 44 22 36 8 60-4 56 20z', '#f2553d') + dot(50, 50, 30, hair) + shape('M36 58l14-7 14 7-14 13z', '#ff9a3d') + line('M37 58h26', 2),
  ghost: () => shape('M20 112V46c0-42 60-42 60 0v66z', '#f4f1ff'),
};
/** Faces that already have a beak or a snout where the mouth would be. */
const OWN_MOUTH = ['bird', 'frog', 'rabbit'];
const HAIRLESS = ['bald', 'pig', 'frog', 'ghost', 'person', 'bear'];

const MOUTHS = [line('M40 72h20'), line('M40 74q10-8 20 0'), line('M42 71q8 6 16 0'), line('M41 74q5-6 9-1t9-2'), `<ellipse cx="50" cy="73" rx="5" ry="5.5" fill="${INK}"/>`, line('M40 70q12 9 21-3')];
const BROWS = ['', '', line('M33 39l13 4M67 39l-13 4', 3.5), line('M33 41q6-6 13-3M67 41q-6-6-13-3', 3.5), line('M32 38h14M54 42l13-6', 3.5)];
const EYES = [eyes(), eyes(), eyes(50, 11, 8), eye(39, 50, 8) + eye(62, 50, 5),
  eyes() + shape('M33 43h14v6H33zM53 43h14v6H53z', 'rgba(29,26,47,.55)'),
  eyes(50, 11, 6) + `<g fill="none" stroke="${INK}" stroke-width="3"><circle cx="39" cy="50" r="10"/><circle cx="61" cy="50" r="10"/><path d="M49 50h2"/></g>`,
  `<rect x="28" y="43" width="20" height="13" rx="5" fill="${INK}"/><rect x="52" y="43" width="20" height="13" rx="5" fill="${INK}"/>` + line('M46 47h8M32 47h6M56 47h6', 3) + line('M33 47h5M57 47h5', 2.5, '#8fb0d0')];
const HATS: ((c: string) => string)[] = [
  (c) => shape('M28 26c0-28 44-28 44 0z', c) + line('M20 27h60', 6, c),
  (c) => `<rect x="33" y="-8" width="34" height="32" fill="${INK}"/><rect x="33" y="13" width="34" height="7" fill="${c}"/>` + line('M22 24h56', 6),
  (c) => shape('M26 30C26-2 74-2 74 30z', c) + dot(50, 2, 7, '#fff6e0') + `<rect x="23" y="22" width="54" height="10" rx="5" fill="#fff6e0"/>`,
  (c) => shape('M50-12L32 26h36z', c) + dot(50, -11, 5, '#fff6e0') + dot(46, 14, 3, '#fff6e0') + dot(55, 20, 3, '#fff6e0'),
  (c) => shape('M28 27c0-24 40-28 44-2l20 4c-20 6-40 0-64-2z', c),
  (c) => `<ellipse cx="50" cy="25" rx="40" ry="7" fill="${c}"/>` + shape('M32 24c0-24 36-24 36 0z', c) + dot(66, 20, 6, '#ff8fb8') + dot(66, 20, 2.5, '#ffc63a'),
];
const OUTFITS: ((c: string, d: string) => string)[] = [
  (c, d) => body(c) + shape('M38 80h24L50 100z', '#fff6e0') + shape('M47 84h6l4 30H43z', d),
  (c, d) => body(c) + line('M13 100h74M22 90h56', 5, d),
  (c, d) => body(c) + shape('M34 80q16 18 32 0l4 8q-20 18-40 0z', d),
  (c, d) => body(c) + [[24, 98], [40, 104], [60, 104], [76, 98], [50, 92]].map(([x, y]) => dot(x, y, 4, d)).join(''),
  (c, d) => body(c) + line('M50 82v32', 3) + dot(56, 92, 2.5, d) + dot(56, 104, 2.5, d) + shape('M36 80l14 12 14-12 8 4-16 18-6-10-6 10-16-18z', d),
  (c, d) => body(c) + shape('M40 76l-12-6v18l12-6h20l12 6V70l-12 6z', d),
];
const LUGGAGE = ['', '', '', '',
  line('M88 112V70', 4, '#6b3f22') + shape('M88 74c-12 6-10 24-6 34h12c4-10 6-28-6-34z', '#8a6fe0'),
  line('M90 112q-4-40 0-66', 2) + `<ellipse cx="90" cy="32" rx="12" ry="15" fill="#f2553d"/>` + line('M85 26q2-4 6-4', 2.5, '#ffb3a6'),
  `<rect x="66" y="92" width="32" height="24" rx="4" fill="#a8703d"/>` + line('M76 92v-6h12v6M66 102h32', 3, '#6b3f22'),
  line('M12 112V84', 5, '#3f7a3a') + dot(12, 80, 9, '#ff8fb8') + dot(12, 80, 4, '#ffc63a') + shape('M12 100q-14-2-10-12 10 2 10 12z', '#3f7a3a'),
  shape('M4 96c8-14 24-12 30 0-6 12-22 14-30 0zM34 96l10-8v16z', '#5cb8ff') + eye(13, 94, 3.5)];

function stranger(seed: number) {
  const roll = dice(seed);
  const kind = roll(['person', 'person', 'bald', 'bun', 'bun', 'cat', 'bear', 'frog', 'pig', 'rabbit', 'robot', 'alien', 'bird', 'ghost']);
  const [skin, hair, cloth] = [roll(SKINS), roll(HAIRS), roll(CLOTHES)];
  const detail = roll(CLOTHES.filter((c) => c !== cloth));
  const hat = HAIRLESS.includes(kind) && roll([true, true, false]) ? roll(HATS)(roll(CLOTHES)) : '';
  const look = kind === 'frog' ? eye(33, 29, 9) + eye(67, 29, 9) + line('M28 64q22 12 44 0') : kind === 'alien' ? eye(50, 46, 14) : roll(EYES);
  const moustache = (kind === 'person' || kind === 'bald') && roll([true, false, false]) ? shape('M50 64c-6-5-18-2-20 6 8 2 16 1 20-3 4 4 12 5 20 3-2-8-14-11-20-6z', hair) : '';
  const luggage = roll(LUGGAGE);
  return (kind === 'ghost' ? '' : roll(OUTFITS)(cloth, detail)) + FACES[kind](skin, hair) + (kind === 'frog' && hat ? '' : hat) + look +
    (kind === 'alien' || kind === 'frog' ? '' : roll(BROWS)) + (OWN_MOUTH.includes(kind) ? '' : kind === 'bear' || kind === 'cat' || kind === 'pig' ? line('M44 74q6 4 12 0') : roll(MOUTHS)) + moustache + luggage;
}

/** Everybody knows these. They cause the most complaints, and are the same in every game. */
const STARS: Record<number, { name: string; art: string }> = {
  11: { name: 'The opera singer', art: body('#a83e5c') + line('M22 96q28 18 56 0', 5, '#ffc63a') + shape('M14 60c-10-60 82-60 72 0-6 14-12 10-14 4H28c-2 6-8 10-14-4z', '#d9912f') + dot(50, 50, 25, '#f7cfa8') + line('M34 42q6-6 12 0M54 42q6-6 12 0', 3.5) + `<ellipse cx="50" cy="62" rx="11" ry="13" fill="${INK}"/><ellipse cx="50" cy="69" rx="7" ry="5" fill="#f2553d"/>` + shape('M18 26C4 20 6 4 2 0c14 0 24 10 26 20zM82 26C96 20 94 4 98 0 84 0 74 10 72 20z', '#fff6e0') },
  22: { name: 'The tuba player', art: body('#2f4fa8') + line('M50 84v30', 4, '#ffc63a') + dot(40, 50, 24, '#e8ad7c') + `<rect x="18" y="14" width="44" height="17" rx="4" fill="#2f4fa8"/>` + line('M14 32h50', 6, '#ffc63a') + eye(33, 46) + eye(49, 46) + dot(28, 62, 8, '#f2553d') + dot(52, 62, 8, '#f2553d') + line('M42 64h18q8 0 8 10v22q0 12 12 12t12-14V46', 8, '#d9912f') + shape('M64 30c10 8 14 12 18 26h16c0-14 2-30 2-40-14-4-30 2-36 14z', '#ffc63a') + `<ellipse cx="82" cy="22" rx="18" ry="9" fill="#b8701f" transform="rotate(-14 82 22)"/>` },
  33: { name: 'The elephant', art: body('#f2553d') + shape('M28 24C-8 8-6 74 26 70zM72 24c36-16 34 50 2 46z', '#8d9bb0') + shape('M24 32C10 26 8 62 24 60zM76 32c14-6 16 30 0 28z', '#ffb3bf') + dot(50, 42, 28, '#a9b6c9') + shape('M40 52h20c2 20 0 34 14 40-2 12-18 12-26 2-8-8-8-26-8-42z', '#a9b6c9') + line('M43 66h15M44 76h15M48 86h14', 2, '#8d9bb0') + eyes(42, 13, 6) + shape('M36 62l-6 14 10-6zM64 62l8 10-10-2z', '#fff6e0') + shape('M34 16l16-20 16 20z', '#3fc7a0') + dot(50, -4, 5, '#ffc63a') },
  44: { name: 'The skunk', art: shape('M62 112C112 100 104 10 78 6 62 4 60 24 74 30c10 10 0 46-20 60z', INK) + line('M80 14c16 16 14 62-8 84', 8, '#fff6e0') + body('#5fb04a') + shape('M22 36L18 14l18 10zM66 36l4-22-18 10z', INK) + dot(44, 48, 27, INK) + shape('M40 20h8l6 24-10 8-10-8z', '#fff6e0') + eye(34, 48) + eye(54, 48) + dot(44, 62, 5, '#ff8fb8') + line('M36 68q8 6 16 0', 3, '#fff6e0') + line('M4 30q6-6 0-12t2-12M14 22q5-5 0-10', 3.5, '#a6d94f') },
  55: { name: 'The king', art: shape('M4 114c0-32 18-38 46-38s46 6 46 38z', '#a8283c') + shape('M22 82q28 24 56 0l8 10q-36 26-72 0z', '#fff6e0') + [26, 40, 54, 68, 78].map((x, i) => dot(x, [92, 98, 99, 96, 91][i], 2.4, INK)).join('') + shape('M22 50c0-30 56-30 56 0 2 46-20 48-28 48s-30-2-28-48z', '#d8d4cc') + shape('M28 44c0-14 44-14 44 0v12c0 16-44 16-44 0z', '#f7cfa8') + eyes(46, 10, 6) + line('M32 36l14 5M68 36l-14 5', 4, '#8c867c') + shape('M50 58c-8-5-18-2-22 4 8 6 18 4 22 1 4 3 14 5 22-1-4-6-14-9-22-4z', '#fff6e0') + `<ellipse cx="50" cy="70" rx="7" ry="4" fill="${INK}"/>` + shape('M22 28L16-6l18 14L50-14 66 8 84-6l-6 34z', '#ffc63a') + dot(50, 14, 5, '#f2553d') + dot(33, 17, 4, '#5cb8ff') + dot(67, 17, 4, '#3fc7a0') },
  66: { name: 'The moose', art: body('#e07b2f') + line('M20 98h60M36 84v30M64 84v30', 4, '#a83e5c') + `<g fill="#d9b07c"><path d="M40 26C20 30 2 22 0-4l10 10 2-14 10 14 6-14 6 18 10 4zM60 26c20 4 38-4 40-30L90 6 88-8 78 6 72-8l-6 18-10 4z"/></g>` + shape('M32 34c0-20 36-20 36 0l4 34c2 26-46 26-44 0z', '#8a5632') + `<ellipse cx="50" cy="73" rx="22" ry="15" fill="#b07a4c"/>` + dot(42, 70, 3.4, INK) + dot(58, 70, 3.4, INK) + line('M40 80q10 5 20 0') + eyes(42, 9, 6) },
  77: { name: 'The knight', art: body('#8d9bb0') + dot(16, 94, 13, '#b9c8d6') + dot(84, 94, 13, '#b9c8d6') + shape('M50 22C30 14 22-10 46-12 74-14 88 0 84 18 74 4 58 6 50 22z', '#f2553d') + shape('M22 82V44c0-34 56-34 56 0v38L50 92z', '#b9c8d6') + shape('M26 42h48v14H26z', INK) + eye(40, 49, 5) + eye(60, 49, 5) + line('M50 20v20M50 58v30', 4, '#8d9bb0') + [[36, 68], [36, 76], [64, 68], [64, 76]].map(([x, y]) => dot(x, y, 2.6, INK)).join('') },
  88: { name: 'The octopus', art: line('M30 78Q4 74 8 100M38 84q-20 6-14 28M50 86v28M62 84q20 6 14 28M70 78q26-4 22 22', 12, '#d85a8a') + [[8, 98], [25, 108], [50, 108], [75, 108], [92, 98]].map(([x, y]) => dot(x, y, 3, '#ffc4d8')).join('') + shape('M16 48c0-54 68-54 68 0 0 26-8 42-34 42S16 74 16 48z', '#ff7faa') + eyes(50, 13, 10) + line('M42 71q8 7 16 0') + dot(30, 24, 5, '#ffc4d8') + dot(42, 15, 3.5, '#ffc4d8') + line('M84 70Q100 60 94 40', 9, '#d85a8a') + `<rect x="80" y="20" width="24" height="18" rx="3" fill="#fff6e0"/>` + line('M84 26h14M84 32h9', 2.5) },
  99: { name: 'The dragon', art: shape('M26 90C-8 80-4 44 2 32c8 12 14 8 18 4 0 12 8 14 16 12zM74 90c34-10 30-46 24-58-8 12-14 8-18 4 0 12-8 14-16 12z', '#2f8f6b') + body('#3fc7a0') + shape('M36 82h28l6 32H30z', '#ffe39a') + line('M34 94h32M32 104h36', 2.5, '#d9a93f') + shape('M30 26L22-4l20 18zM70 26l8-30-20 18z', '#ffc63a') + shape('M24 40c0-30 52-30 52 0l4 26c0 26-60 26-60 0z', '#3fc7a0') + eyes(40, 12, 8) + line('M30 29l14 6M70 29l-14 6', 4, '#1f6b4a') + dot(42, 60, 3.4, INK) + dot(58, 60, 3.4, INK) + line('M30 72q20 10 40 0') + shape('M36 73l4 8 4-6zM64 73l-4 8-4-6z', '#fff') + shape('M78 66c10-6 14 2 24-4-4 8 0 10-4 14s-16 2-20-10z', '#f2553d') },
};

export const starName = (n: number) => STARS[n]?.name;

const picture = (n: number, faces: number) => `<svg viewBox="-4 -16 108 130" aria-hidden="true">${STARS[n]?.art ?? stranger(n + faces * 131)}</svg>`;

/** Only the drawing. */
export const face = (n: number, faces: number, cls = '') => h('div', { class: `pax-face ${cls}`, html: picture(n, faces) });

/** The number and a mark for each complaint, on a colour for how bad it is. */
export const sign = (n: number) => h('div.pax-sign', { 'data-weight': complaintsOf(n) }, h('b.display', { class: `display ${n > 99 ? 'long' : ''}` }, String(n)), h('i', {}, ...Array.from({ length: complaintsOf(n) }, () => h('u'))));

/** A passenger with their number. It is 5em wide and 8em high. */
export const passenger = (n: number, faces: number, cls = '') => h('div', { class: `pax ${cls}`, 'data-n': n }, face(n, faces), sign(n));
