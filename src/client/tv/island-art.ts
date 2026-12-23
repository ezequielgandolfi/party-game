import { INK } from './palette.ts';

const palm = (x: number, y: number, size: number, lean = 0) => `<g transform="translate(${x} ${y}) scale(${size})">
  <path d="M-12 0q${lean}-90 ${lean + 6}-190l20 2q-4 100 6 188z" fill="#a8683a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-8-40l22-4M${lean / 2 - 4}-90l22-4M${lean - 2}-140l22-4" stroke="#6b3f22" stroke-width="5"/>
  <g class="isl-leaves" style="transform-origin:${lean + 14}px -190px"><g transform="translate(${lean + 14} -190)" fill="#3f9b57" stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <path d="M0 0q-60-70-130-20 40-8 60 6-40 10-50 40 60-30 120-26z"/><path d="M0 0q60-70 130-20-40-8-60 6 40 10 50 40-60-30-120-26z" fill="#56b944"/>
    <path d="M0 0q-20-90-90-90 30 16 36 36 30 20 54 54z" fill="#56b944"/><path d="M0 0q20-90 90-90-30 16-36 36-30 20-54 54z"/><path d="M0 0q-40 20-44 84 24-30 40-34 10 14 14 40 14-50-10-90z" fill="#2f7a45"/>
  </g><circle cx="${lean + 2}" cy="-176" r="15" fill="#7a4a28" stroke="${INK}" stroke-width="5"/><circle cx="${lean + 28}" cy="-172" r="14" fill="#8f5a33" stroke="${INK}" stroke-width="5"/></g></g>`;

const wave = (y: number, color: string, opacity = 1) => `<path d="M-60 ${y}${' q30-16 60 0t60 0'.repeat(18)}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" opacity="${opacity}"/>`;

const MONKEY = `<g class="isl-monkey" transform="translate(1352 392)"><path d="M30 44q50 10 40-40" fill="none" stroke="#6b3f22" stroke-width="10" stroke-linecap="round"/>
  <ellipse cx="0" cy="44" rx="32" ry="36" fill="#7a4a28" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="50" rx="18" ry="22" fill="#e8c48e"/>
  <circle cx="-34" cy="-8" r="13" fill="#e8c48e" stroke="${INK}" stroke-width="5"/><circle cx="34" cy="-8" r="13" fill="#e8c48e" stroke="${INK}" stroke-width="5"/><circle cy="-10" r="32" fill="#7a4a28" stroke="${INK}" stroke-width="5"/>
  <path d="M-22-8q0-18 22-10 22-8 22 10 4 24-22 26-26-2-22-26z" fill="#e8c48e"/><g class="isl-monkey-eyes"><circle cx="-10" cy="-8" r="5" fill="${INK}"/><circle cx="10" cy="-8" r="5" fill="${INK}"/></g>
  <path d="M-13 5q13 12 26 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;

const WRECK = `<g transform="translate(790 340)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M-40-20l-26-150 16-4 34 150z" fill="#6b3f22"/><path d="M-64-160q80 0 110 40-50 0-94 34z" fill="#fff6e0"/><path d="M-22-126l20 8-14 14z" fill="#1c7d8f"/>
  <path d="M-190 6L150-66l44 40q-20 74-80 96h-230q-50-20-74-70z" fill="#8a5a33"/><path d="M-176 30L186-40M-150 54l320-62" fill="none" stroke="#5e3a1c" stroke-width="6"/><path d="M-10 62l-26-30 30-14-8-20 44 16-10 48z" fill="#2b2233"/>
  <circle cx="-110" cy="28" r="14" fill="#bfe3ff"/><circle cx="96" cy="-14" r="14" fill="#bfe3ff"/><circle cx="142" cy="-24" r="11" fill="#bfe3ff"/></g><path d="M600 416q90-30 190-10t180-8q40 26-20 36-180 22-340 0-40-8-10-18z" fill="#f2d79b"/>`;

/** The whole island. The people walk on top of it. */
/** A cracked coconut with a drinking straw and a paper umbrella, 200 wide, around 0 0. */
const COCONUT = `<g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><path d="M44-56l34-96 30-8" fill="none" stroke="${INK}" stroke-width="22"/><path d="M44-56l34-96 30-8" fill="none" stroke="#ff8fb8" stroke-width="9"/>
  <path d="M-40-56l-20-76" fill="none"/><path d="M-128-112q24-60 76-56 48 8 56 62-34-16-66-7t-66 1z" fill="#f2553d"/><path d="M-100-20q0 118 100 118t100-118l-22 16-26-18-26 18-26-18-26 18-26-18-26 18z" fill="#8a5a34"/>
  <path d="M-100-20q4-52 100-52t100 52l-22 16-26-18-26 18-26-18-26 18-26-18-26 18z" fill="#fffaf0"/><path d="M-62 44l-10 14M-24 74l-4 14M30 72l6 14M66 40l10 12" fill="none" stroke="#c08a58" stroke-width="7"/></g>
  <g class="isl-glow"><circle cx="-30" cy="26" r="19" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="30" cy="26" r="19" fill="#fff" stroke="${INK}" stroke-width="6"/></g><circle cx="-26" cy="28" r="8" fill="${INK}" stroke="none"/><circle cx="26" cy="28" r="8" fill="${INK}" stroke="none"/><path d="M-20 58q20 16 40 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

export const ISLAND = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 262h1920v818H0z" fill="#2a9db3"/><path d="M0 262h1920v70H0z" fill="#5fc4d1"/>
  <g class="isl-waves">${wave(350, '#fff', 0.35)}${wave(520, '#fff', 0.25)}${wave(700, '#fff', 0.3)}${wave(900, '#fff', 0.25)}${wave(1020, '#fff', 0.3)}</g>
  <path d="M120 470Q150 380 420 376q240-40 480-20 330-20 440 90 120 130 60 330-40 190-320 260-420 90-800 0Q30 960 60 700q4-140 60-230z" fill="#bfeee6" opacity=".7"/>
  <path d="M150 490Q190 402 430 398q230-34 470-16 310-20 410 82 104 124 52 304-40 170-300 236-400 84-760 0Q66 930 92 704q6-126 58-214z" fill="#f7e2ab"/>
  <path d="M150 700q-20 170 140 260 380 100 770 24 240-60 290-210-120 150-420 176-520 40-780-250z" fill="#e8c988"/>
  <path d="M930 436q60-70 200-66 150 10 200 90 30 60-40 74-170 30-310-10-70-30-50-88z" fill="#8cc76a"/>
  <g fill="#d8b775"><circle cx="420" cy="520" r="6"/><circle cx="520" cy="660" r="7"/><circle cx="820" cy="540" r="6"/><circle cx="940" cy="860" r="8"/><circle cx="360" cy="880" r="7"/></g>
  ${WRECK}
  ${palm(1010, 480, 1, -30)}${palm(1110, 440, 0.95, 10)}${palm(1250, 460, 1.12, 34)}
  <g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M1040 505q26-16 54 0v18h-54z" fill="#a8683a"/><ellipse cx="1067" cy="504" rx="27" ry="10" fill="#e8c48e"/></g>
  <ellipse cx="1150" cy="742" rx="196" ry="66" fill="#d8b775"/><ellipse cx="1150" cy="736" rx="180" ry="56" fill="#3fa3dd" stroke="#2b7fb3" stroke-width="6"/><path d="M1040 726q40-16 84 0M1170 756q44-14 80 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>
  <path d="M980 700q-12-54-30-70M994 704q0-60 10-84M1322 712q14-54 30-66" stroke="#2f7a45" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M1300 690q-24-24 0-30 6-14 18-2 18-8 20 10 6 20-14 24z" fill="#56b944" stroke="${INK}" stroke-width="4"/><circle cx="1312" cy="668" r="4" fill="${INK}"/><circle cx="1328" cy="668" r="4" fill="${INK}"/>
  <g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M50 640v70M130 640v70M330 640v50" stroke-width="16"/><path d="M20 596h360l20 46H20z" fill="#b57a45"/><path d="M80 596v46M150 596v46M220 596v46M290 596v46" stroke="#7a4a28"/></g>
  ${MONKEY}
  <g class="isl-islet"><ellipse cx="330" cy="330" rx="300" ry="36" fill="#e8c988"/><ellipse cx="330" cy="322" rx="280" ry="30" fill="#f7e2ab"/>
    <g transform="translate(88 316)" stroke="${INK}" stroke-width="4"><path d="M-30 0l8-18h44l8 18z" fill="#8d95a8"/><g transform="translate(0 -48) scale(.36)">${COCONUT}</g></g></g>
</svg>`;

export const FIRE = `<svg viewBox="0 0 160 150" aria-hidden="true"><path d="M20 128l120-22M20 106l120 22" stroke="#7a4a28" stroke-width="18" stroke-linecap="round"/><g class="isl-flame"><path d="M80 10q46 44 40 76-6 34-40 34T40 86q0-24 20-40 2 14 10 16 8-20 10-52z" fill="#f2553d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M82 56q22 24 18 42-4 18-20 18t-20-18q2-16 12-22 2 8 6 8 4-12 4-28z" fill="#ffc63a"/></g></svg>`;

/** A raft with a cushion for each place, up to 12. */
export function raft(places: number) {
  const row = Math.min(6, Math.max(3, Math.ceil(places / 2)));
  const cushions = Array.from({ length: Math.min(12, places) }, (_, i) =>
    `<rect x="${200 + ((i % row) - (row - 1) / 2) * 52 - 21}" y="${places > row ? 66 + Math.floor(i / row) * 34 : 84}" width="42" height="26" rx="9" fill="${['#f2553d', '#ffc63a', '#3fc7a0', '#ff8fb8'][i % 4]}" stroke="${INK}" stroke-width="4"/>`).join('');
  const width = places ? 1 : 0.4;
  return `<svg viewBox="0 0 400 170" aria-hidden="true"><path d="M10 146q24-16 48 0t48 0 48 0 48 0 48 0 48 0 48 0 48 0" fill="none" stroke="#5fc4d1" stroke-width="9" stroke-linecap="round"/>
    <g transform="translate(200 0) scale(${width} 1) translate(-200 0)">${[0, 1, 2, 3].map((i) => `<rect x="${24 + (i % 2) * 8}" y="${58 + i * 20}" width="346" height="22" rx="11" fill="${i % 2 ? '#a8683a' : '#b57a45'}" stroke="${INK}" stroke-width="4.5"/>`).join('')}<path d="M64 54v90M336 54v90" stroke="#f3e2b3" stroke-width="9"/></g>
    ${places ? cushions : ''}</svg>`;
}

export const WHALE = `<svg viewBox="0 0 900 420" aria-hidden="true"><g class="isl-spout"><path d="M560 70q-10-50-60-46M568 70q0-60 10-66M576 70q14-52 62-42" fill="none" stroke="#9adcf0" stroke-width="16" stroke-linecap="round"/></g>
  <path d="M120 210Q40 200 10 120q60 0 84 30 6-44 60-70 20 70-12 110z" fill="#3d6fa8" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M96 190q90 60 190-30 120-90 300-80 240 20 270 180 10 130-160 140H330Q140 390 96 190z" fill="#4a82c0" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M340 396q120-90 300-80 120 6 210-30-4 104-160 112H370z" fill="#dceaf5"/><path d="M430 344l-20 50M500 330l-14 66M570 322l-6 76M640 320v78" stroke="#9bb6cf" stroke-width="7" stroke-linecap="round"/>
  <circle cx="720" cy="226" r="26" fill="#fff" stroke="${INK}" stroke-width="7"/><circle cx="728" cy="230" r="11" fill="${INK}"/><path d="M850 280q-70 40-140 14" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
  <path d="M470 330q-20 70 40 84 30-30 20-80z" fill="#3d6fa8" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></svg>`;

export const CULT = `<svg viewBox="0 0 520 460" aria-hidden="true"><path d="M20 440Q60 370 260 370t240 70z" fill="#f7e2ab"/>
  <g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M160 396l26-60h148l26 60z" fill="#8d95a8"/><g transform="translate(260 236) scale(1.2)">${COCONUT}</g>
  <g transform="translate(78 384) scale(.42)">${COCONUT}</g><g transform="translate(444 386) scale(.42)">${COCONUT}</g></g></svg>`;

export const SEA = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h1920v1080H0z" fill="#3b4468"/><path d="M0 0h1920v260q-90 60-220 20-130 70-260 10-150 60-280-10-160 70-300 0-140 60-290 0-160 60-290-10Q120 320 0 260z" fill="#2a3052"/>
  <g class="isl-bolt"><path d="M1540 270l-70 130h52l-44 120 130-168h-60l54-82z" fill="#ffc63a"/></g><path d="M0 640${' q60-46 120 0t120 0'.repeat(8)}V1080H0z" fill="#1f6f86"/><g class="isl-waves"><path d="M-60 760${' q60-46 120 0t120 0'.repeat(9)}V1080H-60z" fill="#1c7d8f"/></g><path d="M0 930${' q60-34 120 0t120 0'.repeat(8)}V1080H0z" fill="#14606f"/></svg>`;
export const FAR = `<svg viewBox="0 0 520 300" aria-hidden="true"><path d="M10 280Q60 200 260 196t250 84z" fill="#d9bf85"/>${palm(120, 236, 0.8, -20)}${palm(400, 236, 0.7, 24)}</svg>`;
