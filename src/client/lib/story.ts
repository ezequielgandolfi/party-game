import type { GapKind, SettingId } from '../../games/story/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';

/** Shapes cut out of paper: a shadow, a colour and a pale edge. */
const cut = (fill: string, shapes: string, edge = 5) =>
  `<g transform="translate(7 9)" fill="${INK}" stroke="${INK}" stroke-width="${edge}" opacity=".22">${shapes}</g>` +
  `<g fill="${fill}" stroke="${PAPER}" stroke-width="${edge}" stroke-linejoin="round">${shapes}</g>`;
const p = (d: string) => `<path d="${d}"/>`;
const rect = (x: number, y: number, w: number, h: number, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const dot = (x: number, y: number, r: number, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}"/>`;
const flat = (fill: string, shapes: string) => `<g fill="${fill}">${shapes}</g>`;
const line = (d: string, stroke: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const text = (x: number, y: number, size: number, words: string, fill = INK, more = '') =>
  `<text x="${x}" y="${y}" font-family="Chango" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${words}</text>`;
const many = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const at = (x: number, y: number, art: string, scale = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${art}</g>`;
/** Looks random, but is always the same. */
const noise = (i: number) => (Math.sin(i * 127.1) * 43758.5) % 1 * 0.5 + 0.5;

const stars = (count: number, height: number) => flat('#ffeeb0', many(count, (i) => dot(noise(i + 1) * 860, noise(i + 77) * height, 2 + noise(i + 9) * 4)));
const cloud = (x: number, y: number, scale = 1) => at(x, y, cut('#ffffff', p('M-80 24c-26 0-30-36-4-42 0-34 48-40 60-14 18-24 58-10 54 16 34-2 40 40 8 40z')), scale);
const moon = (x: number, y: number) => cut('#ffe9a3', dot(x, y, 58)) + flat('#f0d27a', dot(x - 18, y - 14, 11) + dot(x + 20, y + 14, 15) + dot(x + 14, y - 26, 6));
const sun = (x: number, y: number) => `<g class="st-turn" style="transform-origin:${x}px ${y}px">${cut('#ffc63a', many(10, (i) => at(x, y, p('M-14-66h28L0-104z'), 1, i * 36)))}</g>${cut('#ffd766', dot(x, y, 58))}`;
const pine = (x: number, y: number, scale: number, fill: string) => at(x, y, cut('#6b4326', rect(-13, -40, 26, 50)) + cut(fill, p('M0-300 56-200H30l52 86H46l54 90h-200l54-90h-36l52-86h-26z')), scale);
const windows = (xs: number[], ys: number[], fill: string, w = 34, h = 46) => cut(fill, xs.map((x) => ys.map((y) => rect(x, y, w, h)).join('')).join(''), 4);

interface Setting {
  sky: string;
  /** Three rows of cardboard, from the back to the front. */
  rows: [string, string, string];
  hats: [HatId, HatId];
}

type HatId = 'cap' | 'bow' | 'helmet' | 'veil' | 'top' | 'sleuth' | 'fedora' | 'band' | 'fez' | 'horns' | 'chef' | 'tricorn' | 'bandana' | 'crown' | 'knight' | 'scout' | 'ears' | 'straw' | 'shades' | 'sunhat';

/** Around the middle of the top of a head. */
const HATS: Record<HatId, string> = {
  cap: cut('#f2553d', p('M-52 6c0-60 104-60 104 0zM30-4h62q4 16-14 16H34z')),
  bow: cut('#ff8fb8', p('M0-14-46-44v58zM0-14 46-44v58z') + dot(0, -14, 13)),
  helmet: `<circle cx="0" cy="54" r="96" fill="#bfe6ff" opacity=".35"/><circle cx="0" cy="54" r="96" fill="none" stroke="${PAPER}" stroke-width="8"/>${line('M-66 20q16-42 54-50', '#fff', 9)}`,
  veil: `<path d="M-56 0C-120 70-110 180-124 230h248C110 180 120 70 56 0z" fill="#fff" opacity=".45"/>${cut('#ff8fb8', dot(-34, -6, 16) + dot(0, -16, 18) + dot(34, -6, 16))}`,
  top: cut('#1d1a2f', rect(-42, -84, 84, 84) + rect(-72, -10, 144, 18, 9)) + flat('#f2553d', rect(-40, -30, 80, 16, 0)),
  sleuth: cut('#a9793f', p('M-60 6c0-74 120-74 120 0l40 12H-100z') + p('M-14-58q14-20 28 0z')) + line('M-36-40v44M0-52v56M36-40v44M-54-14H54', '#7d552a', 5),
  fedora: cut('#4a4f63', p('M-50 0c-4-66 24-66 50-52 26-14 54-14 50 52z') + dot(0, 4, 88, 14)) + flat('#1d1a2f', rect(-49, -20, 98, 16, 0)),
  band: cut('#fff', rect(-62, 2, 124, 22, 8)) + flat('#f2553d', rect(-60, 10, 120, 6, 0)),
  fez: cut('#c0322b', p('M-36 0l10-62h52L36 0z')) + line('M0-62q40-6 44 34', '#ffc63a', 6),
  horns: cut('#c0322b', p('M-54 12c-30-20-34-54-20-72 4 28 20 38 42 48zM54 12c30-20 34-54 20-72-4 28-20 38-42 48z')),
  chef: cut('#ffffff', p('M-46 4v-40c-50-14-32-76 6-64 18-34 66-30 78 0 42-10 56 50 8 64V4z')) + line('M-22-12v-22M4-12v-26M28-12v-22', '#d8cfc0', 5),
  tricorn: cut('#2b2740', p('M-96 0c30-14 40-70 96-70s66 56 96 70c-50 16-142 16-192 0z')) + flat(PAPER, dot(0, -28, 15) + rect(-9, -20, 18, 16, 3)) + flat(INK, dot(-6, -29, 4) + dot(6, -29, 4)),
  bandana: cut('#f2553d', p('M-60 14c0-72 120-72 120 0zM56 6l44-16-8 26 18 18-50-10z')) + flat(PAPER, dot(-26, -10, 6) + dot(4, -28, 6) + dot(30, -8, 6)),
  crown: cut('#ffc63a', p('M-54 6-64-58l36 26L0-74l28 42 36-26L54 6z')) + flat('#f2553d', dot(0, -12, 9)) + flat('#3f8fd9', dot(-32, -10, 6) + dot(32, -10, 6)),
  knight: cut('#a9b4c4', p('M-66 40v-36c0-84 132-84 132 0v36l-20-4v-20h-92v20z')) + cut('#f2553d', p('M-4-60c-10-50 40-60 74-30-30-4-50 8-60 34z')),
  scout: cut('#8a6b3a', p('M-38-2c-6-60 20-62 38-46 18-16 44-14 38 46z') + dot(0, 2, 90, 14)) + flat('#3d7a3a', rect(-40, -16, 80, 12, 0)),
  ears: cut('#7a4c2a', dot(-46, 0, 26) + dot(46, 0, 26)) + flat('#d9a06a', dot(-46, 2, 12) + dot(46, 2, 12)),
  straw: cut('#e8bf5a', p('M-46 0c-2-60 94-60 92 0z') + dot(0, 4, 98, 17)) + flat('#f2553d', rect(-46, -14, 92, 13, 0)),
  shades: cut('#2b2740', p('M-56 40h50v14c0 26-50 26-50 0zM6 40h50v14c0 26-50 26-50 0z') + rect(-20, 40, 40, 8), 4) + cut('#ffc63a', p('M-20-2-34-40l26 14L0-52l10 26 26-14L22-2z')),
  sunhat: cut('#ff8fb8', p('M-50 0c0-66 100-66 100 0z') + dot(0, 4, 112, 20)) + flat(PAPER, dot(-20, -26, 8) + dot(14, -34, 8) + dot(30, -12, 8)),
};

const SETTINGS: Record<SettingId, Setting> = {
  bus: {
    sky: '#9fdcf5', hats: ['cap', 'bow'],
    rows: [
      sun(740, 120) + cloud(170, 110) + cloud(470, 70, 0.7) + cut('#7cc36a', p('M-10 380q180-130 380-40t500-60v380H-10z')) + pine(70, 380, 0.5, '#3d8a4a') + pine(800, 340, 0.6, '#3d8a4a'),
      cut('#ffc021', p('M120 170h560q44 0 54 50l14 90q34 6 34 44v66H96V206q0-36 24-36z')) + flat('#e09a00', rect(98, 330, 680, 16, 0)) +
      cut('#d8f3ff', [140, 262, 384, 506].map((x) => rect(x, 206, 100, 92, 10)).join('') + p('M632 206h50q16 0 20 20l14 72h-84z')) +
      flat('#f7b58c', dot(190, 268, 26) + dot(436, 272, 24)) + flat('#6b3f2a', dot(312, 270, 26)) + flat('#7bbf6a', dot(556, 262, 28)) + flat(INK, [182, 200, 304, 322, 428, 446, 546, 568].map((x) => dot(x, 264, 4)).join('')) +
      flat('#fff', dot(762, 372, 15)) + cut('#33304a', dot(220, 424, 56) + dot(640, 424, 56)) + flat('#c9ced8', dot(220, 424, 22) + dot(640, 424, 22)) + text(400, 388, 34, 'SCHOOL', INK),
      cut('#5b6272', p('M-10 480h880v170H-10z')) + flat('#fff0b8', many(6, (i) => rect(20 + i * 150, 556, 86, 14, 7))),
    ],
  },
  space: {
    sky: '#1c1b4b', hats: ['helmet', 'helmet'],
    rows: [
      stars(60, 480) + cut('#e8785a', dot(690, 150, 92)) + flat('#c9563c', p('M604 126q90 34 170-14l6 26q-92 44-180 12zM616 194q80 22 142-10l-16 24q-56 26-106 6z')) + at(690, 150, `<path d="M-90-24c-70 30-80 60-40 66 60 8 270-60 264-100-2-20-40-22-72-12" fill="none" stroke="#ffd98a" stroke-width="14" stroke-linecap="round"/>`) + cut('#8fd0ff', dot(150, 110, 40)),
      at(420, 250, cut('#f2553d', p('M-66 60-128 150l66-20zM66 60l62 90-66-20z')) + `<g class="st-flame">${cut('#ffc63a', p('M-36 134q36 130 72 0z'))}</g>` + cut('#eef0f7', p('M0-190c70 60 84 200 58 326H-58C-84 10-70-130 0-190z')) + cut('#f2553d', p('M0-190c34 30 54 76 62 126H-62C-54-114-34-160 0-190z')) + cut('#5cb8ff', dot(0, 8, 36)) + flat('#3a3f8f', dot(0, 8, 22)) + text(0, 100, 30, 'NO 2', '#8a90a8'), 1, 12),
      cut('#b9b3d6', p('M-10 480q200-70 440-30t440-14v220H-10z')) + flat('#968fb8', dot(120, 540, 52, 18) + dot(430, 500, 34, 11) + dot(700, 530, 66, 20) + dot(440, 600, 60, 18)),
    ],
  },
  wedding: {
    sky: '#ffd3df', hats: ['veil', 'top'],
    rows: [
      cloud(130, 130) + cloud(740, 90, 0.9) + cut('#a6d99a', p('M-10 400q220-90 440-30t440-20v300H-10z')),
      cut('#fffaf0', p('M250 460V250l180-120 180 120v210z') + p('M380 190V80l50-70 50 70v110z')) + cut('#c98ab0', p('M226 262 430 122l204 140-20 26-184-126-184 126z') + p('M368 86 430-4l62 90z')) + cut('#8a5a3a', p('M370 460V340q60-76 120 0v120z')) + cut('#ffc63a', dot(430, 236, 30) + dot(430, 116, 17)) +
      cut('#ff8fb8', p('M292 356q0-34 24-34t24 34v44h-48zM520 356q0-34 24-34t24 34v44h-48z')) + line('M430-4v-34M414-24h32', '#ffc63a', 8) + many(9, (i) => at(90 + i * 85, 60 + Math.abs(i - 4) * -9 + 40, flat(['#f2553d', '#ffc63a', '#5cb8ff'][i % 3], p('M-20 0h40L0 34z')))) + line('M20 48q410 130 820 0', '#fff', 5),
      cut('#8fca7c', p('M-10 480h880v170H-10z')) + cut('#f2dcc0', p('M370 480h120l90 170H280z')) + many(12, (i) => at(i < 6 ? 20 + i * 50 : 540 + (i - 6) * 62, 500 + (i % 2) * 44, flat('#3d8a4a', rect(-3, 0, 6, 40)) + cut(['#ff8fb8', '#fff', '#f2553d'][i % 3], dot(-9, 0, 11) + dot(9, 0, 11) + dot(0, -10, 11) + dot(0, 9, 11), 2) + flat('#ffc63a', dot(0, 0, 7)))),
    ],
  },
  detective: {
    sky: '#2b3357', hats: ['sleuth', 'fedora'],
    rows: [
      stars(26, 200) + moon(130, 110) + cut('#1f2644', p('M-10 470V250h70v-60h80v90h60V160h50l20-50 20 50h50v110h60v-70h90v100h60V140h110v90h60v-50h90v70h70v220z')) + flat('#ffd766', many(22, (i) => rect(20 + Math.floor(noise(i + 3) * 40) * 21, 300 + Math.floor(noise(i + 31) * 6) * 24, 10, 13, 1))),
      cut('#5c4668', p('M250 470V240h360v230z') + rect(300, 170, 50, 80)) + cut('#3b2c4a', p('M222 248 300 160h260l78 88z') + p('M360 164l70-90 70 90z')) + windows([284, 352, 474, 542], [274, 366], '#ffd766') + cut('#8a4b32', p('M402 470V360q28-34 56 0v110z')) + cut('#ffd766', dot(430, 134, 17)) + flat(INK, p('M560 320q0-34-12-34t-10 20l-4 14z')),
      line('M720 540V190', '#171b30', 15) + cut('#ffe9a3', p('M690 190l10-54h40l10 54z')) + `<path class="st-glow" d="M690 190 590 560h260L750 190z" fill="#ffe9a3" opacity=".22"/>` + cut('#454c70', p('M-10 490h880v160H-10z')) + line('M10 540h100M160 580h120M340 530h80M480 590h130M660 550h150', '#343a5a', 7) + `<g class="st-drift" fill="#c9d2ee" opacity=".32">${dot(180, 480, 230, 24) + dot(620, 500, 260, 22)}</g>`,
    ],
  },
  football: {
    sky: '#8fd3f0', hats: ['band', 'cap'],
    rows: [
      cut('#5a6484', p('M-10 340V150L200 90h460l210 60v190z')) + many(96, (i) => flat(['#f2553d', '#ffc63a', '#fff6e0', '#5cb8ff', '#ff8fb8', '#3fc7a0'][i % 6], dot(14 + (i % 24) * 36 + (Math.floor(i / 24) % 2) * 16, 184 + Math.floor(i / 24) * 42, 14))) + line('M60 100V10M800 100V10', '#3b4260', 10) + cut('#fff6c9', rect(16, -8, 90, 40) + rect(754, -8, 90, 40)),
      cut('#5fb24f', p('M-10 330h880v320H-10z')) + flat('#6fc45d', many(4, (i) => p(`M${i * 230 - 40} 334h110l-30 316h-150z`))) + line('M250 430V190h360v240', '#fff', 15) + line(`${many(11, (i) => `M${268 + i * 33} 198v226`)}${many(7, (i) => `M256 ${226 + i * 32}h348`)}`, '#fff', 3, 'opacity=".75"') + line('M170 432h520', '#fff', 8),
      cut('#4d9e41', p('M-10 500h880v150H-10z')) + line('M-10 526h880M430 526v130', '#fff', 7) + at(150, 566, cut('#fff', dot(0, 0, 40)) + flat(INK, p('M0-15 15-4 9 13H-9L-15-4z') + p('M-8-38h18l-8 10zM36-10l2 16-12-6zM-36-10l-2 16 12-6zM-22 30l12-8 2 14zM22 30l-12-8-2 14z')), 1, 14),
    ],
  },
  hotel: {
    sky: '#4a2f6b', hats: ['fez', 'horns'],
    rows: [
      stars(18, 180) + moon(700, 120) + cut('#38234f', p('M-10 440q150-110 300-60t280-30 300 40v260H-10z')) + `<g class="st-fly">${cut('#1d1a2f', p('M150 120q-20-30-60-20 16 8 12 26 20-10 34 6 6-14 14-14t14 14q14-16 34-6-4-18 12-26-40-10-60 20z'), 3)}</g>` + at(320, 70, cut('#1d1a2f', p('M0 0q-20-30-60-20 16 8 12 26 20-10 34 6 6-14 14-14t14 14q14-16 34-6-4-18 12-26-40-10-60 20z'), 3), 0.6),
      `<g transform="rotate(-3 430 460)">${cut('#7a5a94', p('M280 470 268 170h180l4-90h130l20 390z'))}${cut('#2b1b3d', p('M244 180 360 80l104 92zM430 88 520-20l84 104z'))}${windows([302, 372], [210, 300], '#d8f58a')}${windows([486, 540], [120, 210, 300], '#d8f58a', 30, 50)}${cut('#2b1b3d', p('M396 470V390q40-50 80 0v80z'))}${flat(INK, dot(503, 146, 6) + dot(518, 146, 6))}</g>${at(250, 356, line('M0-60V130', '#2b1b3d', 12) + cut('#f2553d', rect(-88, -64, 176, 66, 8)) + text(0, -16, 42, 'HOTEL', '#fff'), 1, -4)}`,
      cut('#241735', p('M-10 500q220-40 440-14t440-10v174H-10z')) + many(5, (i) => at([50, 190, 660, 740, 820][i], 560, cut('#8d86a3', p('M-32 40V-24q32-44 64 0v64z')) + text(0, 12, 21, ['RIP', 'OOPS', 'BOB', 'ZZZ', 'OW'][i], '#5a5470'), i % 2 ? 0.8 : 1, i % 2 ? 5 : -6)),
    ],
  },
  kitchen: {
    sky: '#ffdca8', hats: ['chef', 'chef'],
    rows: [
      line(`${many(9, (i) => `M${i * 108} 0v480`)}${many(6, (i) => `M0 ${i * 86}h860`)}`, '#f2c27e', 5) + line('M60 96h740', '#8a5a3a', 14) + many(5, (i) => at([120, 250, 560, 660, 760][i], 104, line('M0 0v24', '#6b4326', 6) + cut(['#c9ced8', '#e8785a', '#c9ced8', '#5cb8ff', '#e8bf5a'][i], i % 2 ? rect(-15, 22, 30, 80, 14) : p('M-40 26h80q0 72-40 72t-40-72z')))) + cut('#fff', dot(410, 84, 58)) + line('M410 84V50M410 84l24 14', INK, 7),
      cut('#d8dde6', rect(90, 220, 240, 270, 12)) + flat(INK, rect(118, 306, 184, 128, 10)) + `<g class="st-flame">${flat('#ff9a3d', p('M140 430q10-60 36-20 14-70 40-6 22-44 36-4 20-26 24 30z'))}</g>` + flat('#f2553d', [126, 176, 226, 276].map((x) => dot(x + 6, 262, 14)).join('')) + cut('#f7f1e6', rect(560, 160, 210, 330, 14)) + line('M560 290h210M590 200v52M590 326v70', '#c9bfae', 9) + at(690, 226, cut('#ffc63a', rect(-26, -26, 52, 44), 3), 1, 8) +
      `<g class="st-steam">${line('M400 190q-20-30 0-56t0-54M450 200q-20-30 0-56t0-54', '#fff', 11, 'opacity=".8"')}</g>` + cut('#c0322b', p('M348 230h156v90q0 34-34 34h-88q-34 0-34-34z') + rect(332, 214, 188, 24, 10)) + cut('#7bbf6a', rect(346, 354, 160, 130)),
      cut('#a8643a', p('M-10 470h880v180H-10z')) + flat('#8a4d2a', rect(0, 502, 860, 10, 0)) + at(110, 440, cut('#f2553d', dot(0, 0, 30, 27)) + line('M0-26v-16', '#3d8a4a', 9)) + at(180, 450, cut('#f58a2a', p('M-14-14h28L0 44z'), 4), 1, -80) + at(770, 440, cut('#fff', p('M-54 0H54q-6 42-54 42T-54 0z')) + flat('#ffc63a', dot(0, 0, 46, 8))),
    ],
  },
  pirates: {
    sky: '#8fd9ec', hats: ['tricorn', 'bandana'],
    rows: [
      sun(120, 120) + cloud(690, 90) + cloud(330, 60, 0.6) + `<g class="st-wave">${cut('#5fb9d8', p(`M-40 400${many(8, () => 'q60-44 120 0')}v260H-40z`))}</g>`,
      `<g class="st-rock">${line('M420 380V20M580 380V120', '#7a4c2a', 15)}${cut('#fff6e0', p('M300 80q120 26 236 0 24 90 0 180-116-26-236 0 26-90 0-180z') + p('M516 150q60 14 124 0 16 60 0 120-64-14-124 0 12-60 0-120z'))}${cut('#1d1a2f', p('M424 4h100l-20 28 20 28H424z'))}${flat('#fff', dot(458, 28, 12) + rect(451, 34, 14, 13, 3))}${flat(INK, dot(418, 160, 44) + rect(394, 186, 48, 34, 8))}${flat('#fff6e0', dot(402, 160, 11) + dot(434, 160, 11) + p('M418 172l7 14h-14z'))}${cut('#a8643a', p('M210 350h500q30 0 60-34-6 150-110 160H310q-80-10-100-126z'))}${flat('#7d4524', rect(236, 388, 480, 11, 0))}${cut('#ffc63a', dot(330, 430, 17) + dot(430, 430, 17) + dot(530, 430, 17) + dot(630, 430, 17), 4)}</g>`,
      `<g class="st-wave back">${cut('#2f93bb', p(`M-100 490${many(9, () => 'q60-50 120 0')}v170H-100z`))}</g><g class="st-wave">${cut('#1f6f9a', p(`M-40 560${many(8, () => 'q60-44 120 0')}v100H-40z`))}</g>`,
    ],
  },
  castle: {
    sky: '#a8d8f5', hats: ['crown', 'knight'],
    rows: [
      cloud(150, 90) + cloud(640, 60, 0.8) + cut('#8f9fc4', p('M-10 460 130 190l90 130 110-200 150 240 120-170 270 270z')) + cut('#fff', p('M330 120l48 77-30-12-20 24-26-22-20 14z'), 3),
      cut('#c9c3d6', p('M250 480V270h360v210z') + rect(200, 170, 100, 310) + rect(560, 170, 100, 310) + rect(370, 110, 120, 190)) + cut('#c9c3d6', [196, 236, 276, 556, 596, 636, 366, 416, 466].map((x, i) => rect(x, i > 5 ? 92 : 152, 28, 30, 2)).join(''), 4) + cut('#c0322b', p('M186 156 250 40l64 116zM546 156l64-116 64 116z')) + windows([234, 594], [220, 310], '#3b3350', 32, 54) + windows([392, 440], [150], '#3b3350', 28, 48) + cut('#6b4326', p('M370 480V370q60-74 120 0v110z')) + line('M370 420h120M400 344v136M430 336v144M460 344v136', '#3f2715', 6) +
      line('M430 92V24', '#6b4326', 8) + `<g class="st-flag">${cut('#ffc63a', p('M432 24h70l-18 20 18 20h-70z'), 4)}</g>` + at(-62, 0, cut('#4fae5a', p('M690 480q-20-130 60-150 6-60 64-54 40 4 36 40l-50 6q-6 20 14 60 30 50 6 98z')) + flat(INK, dot(806, 300, 6)) + cut('#ffc63a', p('M742 336l-26-20 6 38zM716 380l-28-12 14 36z'), 3) + `<g class="st-flame">${flat('#ff9a3d', p('M852 306q30-14 24 10 20 8-24 14z'))}</g>`),
      cut('#6cb85a', p('M-10 480q220-30 440 0t440-6v176H-10z')) + cut('#e0c896', p('M372 484h116l60 166H310z')) + cut('#3d8a4a', dot(40, 510, 66, 42) + dot(120, 540, 58, 34) + dot(790, 540, 72, 42)),
    ],
  },
  camp: {
    sky: '#27416b', hats: ['scout', 'ears'],
    rows: [
      stars(44, 300) + moon(710, 100) + cut('#1c3556', p('M-10 420q200-130 400-50t480-70v360H-10z')) + many(8, (i) => pine(i * 122 + 10, 400, 0.5 + noise(i + 4) * 0.2, '#25566a')),
      pine(80, 480, 1, '#2f7a55') + pine(790, 490, 1.1, '#2f7a55') + pine(650, 460, 0.8, '#3a8d63') + cut('#f58a2a', p('M210 480 400 190l190 290z')) + cut('#c9621a', p('M400 190l190 290h-90z')) + cut('#ffe9a3', p('M340 480 400 300l50 180z')) + line('M400 190V166', '#6b4326', 9) + flat('#1d1a2f', p('M66 300h34v18H66zM770 250h34v18h-34z') + '') + flat('#ffe9a3', dot(75, 309, 5) + dot(91, 309, 5) + dot(779, 259, 5) + dot(795, 259, 5)),
      cut('#2c5a45', p('M-10 480q220-30 440 4t440-10v176H-10z')) + at(430, 580, `<g class="st-flame">${cut('#f2553d', p('M-48 10q-10-60 20-80 0 24 14 26 0-50 30-74 0 40 24 56 22 30 8 72z'), 4)}${flat('#ffc63a', p('M-22 10q-4-36 14-46 10-20 18-22 0 24 14 36 8 20-2 32z'))}</g>${cut('#7a4c2a', rect(-70, 8, 140, 22, 11))}${at(0, 20, cut('#8f5b34', rect(-66, -10, 132, 20, 10)), 1, 14)}`),
    ],
  },
  farm: {
    sky: '#b5e3f7', hats: ['straw', 'horns'],
    rows: [
      sun(130, 120) + cloud(420, 80) + cloud(760, 130, 0.7) + cut('#a8cf62', p('M-10 390q220-110 440-40t440-60v360H-10z')) + line('M520 330q100-30 340-60M560 370q120-30 300-50M20 380q60-30 160-50', '#8ab548', 8),
      cut('#c0322b', p('M240 480V260l60-90 120-60 120 60 60 90v220z')) + cut('#fff', p('M218 266l66-106 136-70 136 70 66 106-24 14-60-98-118-60-118 60-60 98z')) + cut('#8f2018', rect(330, 320, 180, 160, 4)) + line('M330 320l180 160M510 320 330 480M330 320h180v160H330z', '#fff', 9) + cut('#3b2c2a', rect(384, 190, 72, 70, 6)) + flat('#ffd766', p('M388 256q34-46 64 0z')) +
      cut('#d8dde6', p('M640 480V210q50-60 100 0v270z')) + line('M640 270h100M640 340h100M640 410h100', '#aab2c0', 6) + at(130, 400, line('M-50 30v50M-30 34v46M36 34v46M54 30v50', '#fff', 13) + cut('#fff', p('M-70-30h130q16 0 16 20v50H-70z') + p('M56-54h58q10 40-10 56H70z')) + flat(INK, p('M-50-30h40q6 30-20 34T-50-30zM14-4q34-4 34 20T20 38 14-4z') + dot(82, -30, 5) + dot(102, -30, 5)) + flat('#ff8fb8', dot(92, -8, 18, 9))),
      cut('#6cae48', p('M-10 480h880v170H-10z')) + cut('#fff6e0', many(10, (i) => p(`M${i * 92 - 10} 600V516l14-18 14 18v84z`)) + rect(-10, 530, 880, 14, 0) + rect(-10, 566, 880, 14, 0), 3),
    ],
  },
  beach: {
    sky: '#8fe0f2', hats: ['shades', 'sunhat'],
    rows: [
      sun(660, 120) + cloud(180, 100, 0.9) + `<g class="st-wave">${cut('#2fa6cc', p(`M-40 330${many(8, () => 'q60-30 120 0')}v330H-40z`))}</g>` + `<g class="st-fin">${cut('#5a6484', p('M560 372q6-70 60-84-18 50 10 84z'))}</g>` + at(330, 290, cut('#fff', p('M4-90v76h60z') + p('M-4-70v56h-44z')) + cut('#f2553d', p('M-64-6H74q-14 34-40 34h-64q-26 0-34-34z')), 0.8),
      cut('#f5dca0', p('M-10 450q200-60 440-20t440-20v240H-10z')) + at(150, 470, line('M0 0q-34-150 30-300', '#a8743a', 26) + line('M-12-60l22 4M-14-120l24 2M-6-180l24 6M8-240l20 8', '#7d552a', 5) + cut('#3d9e4f', p('M30-300q-90-70-150 20 80-30 150-20zM30-300q-40-90-130-70 70 20 130 70zM30-300q60-90 140-40-80-4-140 40zM30-300q100-40 140 50-60-50-140-50zM30-300q-10 60-60 90 0-60 60-90z')) + cut('#7a4c2a', dot(24, -282, 15) + dot(48, -276, 14), 3)) +
      at(700, 470, line('M0 0-34-210', '#fff', 11) + cut('#f2553d', p('M-160-160q106-110 234-34z')) + cut('#fff', p('M-118-172q50-54 86-54-20 24-30 46zM-6-186q10-24-26-40 50-2 74 30z'), 2), 1, 4) +
      at(430, 440, cut('#e8bf6a', p('M-110 30v-80h36v-50h44v36h60v-36h44v50h36v80z') + many(4, (i) => rect(-108 + i * 62, -66, 24, 20, 2))) + flat('#a87a34', p('M-18 30v-34q18-24 36 0v34z')) + line('M-52-100v-40', '#7a4c2a', 5) + flat('#f2553d', p('M-50-140h36l-10 11 10 11h-36z'))),
      cut('#fbe9bd', p('M-10 500q220-34 440-6t440-14v170H-10z')) + at(90, 580, cut('#ff8f5a', p('M0-34 10-10l26 0-20 16 8 26L0 16l-24 16 8-26-20-16 26 0z'), 4)) + at(770, 586, cut('#f2553d', dot(0, 0, 36, 24)) + line('M-32-6-54-26M32-6l22-20M-28 16l-20 14M28 16l20 14', '#f2553d', 8) + flat('#fff', dot(-11, -18, 8) + dot(11, -18, 8)) + flat(INK, dot(-11, -18, 4) + dot(11, -18, 4))),
    ],
  },
};

/** A paper doll on a stick. */
const puppet = (fill: string, dark: string, tall: boolean, hat: HatId) => {
  const top = tall ? -250 : -196;
  const body = tall ? 'M-62 20V-180q0-70 62-70t62 70V20z' : 'M-84 20v-120q0-96 84-96t84 96V20z';
  return `<g>${line('M0 0v190', '#c99a5a', 14)}${cut(fill, p(body))}${flat(dark, p(tall ? 'M-60-60h120v24H-60z' : 'M-82-46H82v24H-82z'))}
    <g class="st-eyes">${flat('#fff', dot(-24, top + 66, 20) + dot(24, top + 66, 20))}${flat(INK, dot(-20, top + 68, 9) + dot(20, top + 68, 9))}</g>
    <g class="st-mouth">${flat(INK, `<path d="M-24 ${top + 102}h48q-4 28-24 28t-24-28z"/>`)}</g>${at(0, top + 8, HATS[hat], tall ? 0.85 : 1)}</g>`;
};
const bubble = (x: number, y: number) => at(x, y, cut('#fff', p('M-96 0q0-54 96-54T96 0q0 50-80 54L-6 88-10 54Q-96 50-96 0z')) + line('M-52-14h104M-60 8H60M-40 30h64', '#8f9ab8', 8));

/** What rises out of the page for each part. The drawing of a later part joins the earlier ones. */
export const PROPS: Record<GapKind, (hats: [HatId, HatId]) => string> = {
  who: ([hat]) => at(300, 560, puppet('#f58a4b', '#d9632a', false, hat)),
  with: ([, hat]) => at(560, 560, puppet('#5fb3a3', '#38897b', true, hat)),
  where: () => at(96, 470, line('M0-20v190', '#8a5a34', 18) + cut('#ffc63a', p('M-80-70H64l36 34-36 34H-80z')) + text(-4, -20, 46, '?')),
  thing: () => at(764, 530, cut('#a855b5', rect(-66, -52, 132, 110, 6) + rect(-78, -74, 156, 34, 6)) + flat('#ffc63a', rect(-13, -72, 26, 128, 0)) + cut('#ffc63a', p('M0-76q-60-60-62-10 10 24 62 10zM0-76q60-60 62-10-10 24-62 10z'), 3)),
  do: () => at(430, 210, cut('#8f6bd9', p('M0-66 17-22l47-3-37 30 13 45L0 24l-40 26 13-45-37-30 47 3z')) + line('M-104-40q-34 40 0 80M104-40q34 40 0 80M-132-64q-54 64 0 128M132-64q54 64 0 128', '#fff', 9)),
  say: () => bubble(212, 226),
  reply: () => bubble(660, 170),
  wrong: () => at(430, 160, cut('#f2553d', p('M0-130 30-66l62-40-14 72 82-4-58 46 60 46-80 2 18 70-66-36-28 66-32-64-62 38 14-70-82-2 60-48-60-42 80-2-18-70 66 38z')) + cut('#ffc63a', p('M0-72 18-34l40-22-10 42 46 2-34 24 34 26-44 2 10 40-38-20-18 36-18-36-38 20 10-40-46-2 34-26-32-24 44-2-10-42 40 22z'), 3) + text(4, 26, 66, '!')),
  news: () => at(690, 190, cut('#fff', rect(-104, -80, 208, 164, 4)) + text(0, -40, 32, 'NEWS') + flat('#8f9ab8', rect(-88, -24, 80, 92, 2)) + line('M8-14h80M8 8h80M8 30h80M8 52h56', '#8f9ab8', 8), 1, 9),
  end: () => at(430, 60, cut('#c0322b', p('M-330-34H330l-40 34 40 34H-330l40-34z')) + text(0, 17, 48, 'The End', '#fff6e0')),
};

const row = (art: string, i: number) => `<g class="st-pop" style="--i:${i}">${art}</g>`;

/** A setting, with room for its props. The first part is its background. */
export const settingArt = (id: SettingId, label = '') => {
  const { sky, rows } = SETTINGS[id];
  return `<svg viewBox="0 0 860 640" preserveAspectRatio="xMidYMid slice" aria-label="${label}"><rect width="860" height="640" fill="${sky}"/>${rows.map(row).join('')}<g class="st-props"></g></svg>`;
};
export const propArt = (kind: GapKind, setting: SettingId) => PROPS[kind](SETTINGS[setting].hats);
export const skyOf = (id: SettingId) => SETTINGS[id].sky;
