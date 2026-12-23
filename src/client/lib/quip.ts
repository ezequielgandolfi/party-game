import type { Panel } from '../../games/quip/view.ts';

const INK = '#1d1a2f';
const box = (inner: string, view = '0 0 200 200') => `<svg viewBox="${view}" aria-hidden="true">${inner}</svg>`;
const eyes = (y: number, gap = 26, r = 11, x = 100) => [x - gap, x + gap]
  .map((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${cx + 2}" cy="${y + 1}" r="${r * 0.5}" fill="${INK}"/>`).join('');
const smile = (y: number, w = 16) => `<path d="M${100 - w} ${y}q${w} ${w * 0.9} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;

/** The actors of the comic strips, from the chest up. */
export const ACTORS: Record<Panel['who'], string> = {
  cat: box(`<path d="M44 200q-4-58 56-62 60 4 56 62z" fill="#e08a2e"/><path d="M46 40l34 22h40l34-22 6 66q-6 48-60 48t-60-48z" fill="#f2a244"/><path d="M54 54l20 14-18 10zM146 54l-20 14 18 10z" fill="#ff8fb8"/>
    <path d="M92 64l8 20 8-20zM60 68l14 10M140 68l-14 10" fill="#b8641a"/>${eyes(98)}<path d="M92 118h16l-8 9z" fill="#d1486b"/><path d="M100 127q-8 14-20 6M100 127q8 14 20 6" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M58 118l-36-6M58 128l-34 8M142 118l36-6M142 128l34 8" stroke="#fff6e0" stroke-width="4" stroke-linecap="round"/>`),
  dog: box(`<path d="M42 200q0-60 58-62 58 2 58 62z" fill="#8a5a34"/><path d="M52 90q0-56 48-56t48 56v30q-6 40-48 40t-48-40z" fill="#a9713f"/><path d="M58 46q-44-4-40 52 4 30 26 22 12-34 14-74zM142 46q44-4 40 52-4 30-26 22-12-34-14-74z" fill="#6b4022"/>
    <ellipse cx="100" cy="128" rx="34" ry="26" fill="#f0d9b5"/>${eyes(84, 23)}<ellipse cx="100" cy="112" rx="14" ry="10" fill="${INK}"/><path d="M100 122v10M84 134q16 12 32 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M104 140h16v12q-8 10-16 0z" fill="#f2553d"/><path d="M58 164q42 20 84 0v12q-42 20-84 0z" fill="#5cb8ff"/><circle cx="100" cy="184" r="9" fill="#ffc63a"/>`),
  granny: box(`<path d="M34 200q4-56 66-58 62 2 66 58z" fill="#8f5fb8"/><path d="M76 146q24 18 48 0l6 14q-30 22-60 0z" fill="#fff6e0"/><circle cx="100" cy="30" r="24" fill="#d9dde6"/><path d="M46 92q-4-56 54-56t54 56q-10-22-54-24-44 2-54 24z" fill="#d9dde6"/><path d="M52 90q6-30 48-28 42-2 48 28v18q-4 42-48 42t-48-42z" fill="#f4c49c"/>
    ${eyes(98, 23, 10)}<circle cx="77" cy="98" r="19" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="123" cy="98" r="19" fill="none" stroke="${INK}" stroke-width="5"/><path d="M96 98h8" stroke="${INK}" stroke-width="5"/>${smile(128)}<circle cx="64" cy="122" r="8" fill="#f29a8a"/><circle cx="136" cy="122" r="8" fill="#f29a8a"/>`),
  robot: box(`<path d="M44 200v-38h112v38z" fill="#7d8aa0"/><path d="M84 144h32v20H84z" fill="#596478"/><rect x="42" y="50" width="116" height="98" rx="18" fill="#a9b7cc"/><rect x="56" y="66" width="88" height="42" rx="12" fill="${INK}"/><circle cx="80" cy="87" r="11" fill="#5ff0c0"/><circle cx="120" cy="87" r="11" fill="#5ff0c0"/>
    <path d="M70 124h60M80 118v12M94 118v12M106 118v12M120 118v12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M100 50V26" stroke="#596478" stroke-width="7"/><circle cx="100" cy="20" r="11" fill="#f2553d"/><path d="M42 84H28v28h14zM158 84h14v28h-14z" fill="#596478"/><circle cx="78" cy="182" r="7" fill="#ffc63a"/><circle cx="100" cy="182" r="7" fill="#f2553d"/>`),
  dragon: box(`<path d="M10 200q6-70 40-60 10-24 50-24t50 24q34-10 40 60z" fill="#2f8f5f"/><path d="M70 200q0-50 30-50t30 50z" fill="#bfe58a"/><path d="M62 44L46 8l36 24zM138 44l16-36-36 24z" fill="#fff6e0"/><path d="M52 78q0-50 48-50t48 50q18 20 10 44-16 30-58 30t-58-30q-8-24 10-44z" fill="#3fae74"/>
    ${eyes(72, 24, 13)}<circle cx="82" cy="110" r="6" fill="${INK}"/><circle cx="118" cy="110" r="6" fill="${INK}"/><path d="M62 128q38 18 76 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M74 132l6 12 7-9zM126 132l-6 12-7-9z" fill="#fff"/>`),
  knight: box(`<path d="M34 200q2-54 66-56 64 2 66 56z" fill="#8d97a8"/><path d="M100 30q-6-26-40-24 10 10 4 24z" fill="#f2553d"/><path d="M48 92q0-64 52-64t52 64v36q-10 32-52 32t-52-32z" fill="#c4cbd8"/><path d="M60 74h80v34H60z" fill="${INK}"/>${eyes(91, 18, 10)}
    <path d="M100 108v46M76 124v14M86 126v16M114 126v16M124 124v14" stroke="#6b7486" stroke-width="6" stroke-linecap="round"/><path d="M80 172h40v28H80z" fill="#4f63c4"/><path d="M100 174v26M86 186h28" stroke="#ffc63a" stroke-width="6"/>`),
  alien: box(`<path d="M52 200q4-44 48-46 44 2 48 46z" fill="#6a4fc4"/><path d="M74 46L58 14M126 46l16-32" stroke="#7bc74d" stroke-width="7" stroke-linecap="round"/><circle cx="56" cy="12" r="10" fill="#ffc63a"/><circle cx="144" cy="12" r="10" fill="#ffc63a"/><path d="M36 86q4-52 64-52t64 52q-4 40-40 66-24 14-48 0-36-26-40-66z" fill="#8fdc5c"/>
    <ellipse cx="72" cy="92" rx="21" ry="27" fill="${INK}" transform="rotate(-18 72 92)"/><ellipse cx="128" cy="92" rx="21" ry="27" fill="${INK}" transform="rotate(18 128 92)"/><circle cx="78" cy="82" r="7" fill="#fff"/><circle cx="134" cy="82" r="7" fill="#fff"/><path d="M88 134q12 8 24 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`),
  ghost: box(`<path d="M40 200V96q0-66 60-66t60 66v104l-20-14-20 14-20-14-20 14-20-14z" fill="#eef1ff"/><path d="M40 130v70l20-14V96z" fill="#cfd6f5"/><ellipse cx="80" cy="92" rx="11" ry="16" fill="${INK}"/><ellipse cx="124" cy="92" rx="11" ry="16" fill="${INK}"/><ellipse cx="102" cy="128" rx="11" ry="14" fill="${INK}"/><circle cx="64" cy="118" r="8" fill="#ffb3cc"/><circle cx="142" cy="118" r="8" fill="#ffb3cc"/>`),
};

export const microphone = (color: string) => `<path d="M-9 34h18l-5 150h-8z" fill="#2a2440"/><path d="M-26 20h52l-10 22h-32z" fill="#8d97a8"/><circle cy="-10" r="38" fill="${color}"/><path d="M-37-6h74M-32-28h64M-30 14h60M0-48v76M-20-42q-12 34 0 66M20-42q12 34 0 66" stroke="#1d1a2f" stroke-width="4" fill="none" opacity=".45"/><path d="M-26-22q8-16 22-18" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>`;

/** Two microphones that cross like swords. */
export const DUELLISTS = box(`<g transform="translate(300 290) rotate(40) translate(0 -190) scale(1.4)">${microphone('#ffc63a')}</g><g transform="translate(300 290) rotate(-40) translate(0 -190) scale(1.4)">${microphone('#5cb8ff')}</g>
  <path d="M300 226l14 34 34-14-14 34 34 14-34 14 14 34-34-14-14 34-14-34-34 14 14-34-34-14 34-14-14-34 34 14z" fill="#fff6e0"/>`, '60 0 480 390');

export const SOLO = box(`<path d="M60 380L150 0h100l90 380z" fill="#fff6e0" opacity=".16"/><ellipse cx="200" cy="352" rx="120" ry="20" fill="#1d1a2f" opacity=".5"/><g transform="translate(200 110) scale(1.35)">${microphone('#ffc63a')}</g><path d="M150 356q0-18 50-18t50 18z" fill="#2a2440"/>`, '0 0 400 380');

/** Whoever wrote it, still in the shadows behind a microphone. */
export const STRANGER = box(`<path d="M28 200q0-52 44-60-22-16-22-52 0-52 50-52t50 52q0 36-22 52 44 8 44 60z" fill="#120a1c"/><path d="M52 60q-20-2-24 6 30 14 72 14t72-14q-4-8-24-6-4-46-48-46T52 60z" fill="#120a1c"/><text x="100" y="128" font-family="Chango" font-size="58" fill="#ffc63a" text-anchor="middle">?</text>`);

export const BURST = box(`<path d="M600 20l64 118 116-84 6 142 170-54-62 128 190 14-150 86 150 92-196 6 62 128-168-54-10 140-112-86-60 118-64-118-116 84-6-140-170 54 62-126-190-16 150-86-150-90 196-8-62-128 168 54 10-140 112 86z" fill="#ffc63a"/>
  <path d="M600 90l50 92 96-66 6 108 134-40-50 98 152 12-122 70 122 72-156 6 50 98-134-42-8 108-90-68-50 94-50-94-94 66-6-108-134 42 50-98-152-12 122-72-122-70 156-6-50-98 134 42 8-108 90 68z" fill="#f2553d"/>`, '0 0 1200 740');

const boards = Array.from({ length: 13 }, (_, i) => `<path d="M${960 + (i - 6) * 130} 770L${960 + (i - 6) * 190} 892" stroke="#5a3218" stroke-width="5"/>`).join('');
const lamps = Array.from({ length: 12 }, (_, i) => `<g transform="translate(${90 + i * 158} 892)"><path d="M-44 0q0-40 44-40t44 40z" fill="#3b2a18"/><ellipse cy="-4" rx="34" ry="11" fill="#ffe9a8"/></g>`).join('');
export const THEATRE = box(`<rect width="1920" height="1080" fill="#241030"/><path d="M0 0h1920v770H0z" fill="#35163f"/>
  <path d="M200 770V300q0-150 150-150h1220q150 0 150 150v470z" fill="#472052"/><path d="M330 770V360q0-110 110-110h1040q110 0 110 110v410z" fill="#542a60"/>
  <path d="M0 770h1920v122H0z" fill="#a9682f"/><path d="M0 810h1920M0 850h1920" stroke="#93571f" stroke-width="4"/>${boards}<path d="M0 892h1920v188H0z" fill="#3a1420"/><path d="M0 892h1920v14H0z" fill="#d9a441"/>
  ${Array.from({ length: 8 }, (_, i) => `<path d="M${20 + i * 240} 940h200v110H${20 + i * 240}z" fill="none" stroke="#5c2632" stroke-width="7"/>`).join('')}${lamps}`, '0 0 1920 1080');

const swags = Array.from({ length: 6 }, (_, i) => `<g transform="translate(${i * 320} 0)"><path d="M0 0h320v40q-20 74-160 76T0 40z" fill="#b3202f"/><path d="M40 0q10 74 120 90M280 0q-10 74-120 90M100 0q6 60 60 80M220 0q-6 60-60 80" stroke="#7d1420" stroke-width="7" fill="none"/><path d="M0 40q20 74 160 76T320 40" fill="none" stroke="#ffc63a" stroke-width="12" stroke-dasharray="7 5"/></g>`).join('');
export const VALANCE = box(swags, '0 0 1920 126');
