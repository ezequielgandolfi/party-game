import { CARDS } from '../../games/cellar/deck.ts';
import type { Item, SettingId } from '../../games/adventure/scenes.ts';
import { KINDS, VISITORS, type Kind, type Visitor } from '../../games/spot/rooms.ts';
import { cellarArt } from './cellar.ts';
import { ART, VISITOR_ART } from './spot.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const GOLD = '#ffc63a';
const WOOD = '#8a5a34';
const p = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const o = (cx: number, cy: number, rx: number, fill: string, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const eye = (x: number, y: number, size = 9) => o(x, y, size, '#fff') + `<circle cx="${x + 1}" cy="${y + 1}" r="${size * 0.45}" fill="${INK}" stroke="none"/>`;
const thick = (d: string, color: string, w = 14) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 9}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;

/** Each for a 200x200 box, standing on its lower edge. */
const OWN: Record<string, string> = {
  dragon: p('M96 92Q60 20 8 40q20 8 14 26 18-2 16 18 18-4 18 16z', '#e2553d') + p('M150 180q50 0 42-46-8 20-30 14z', '#4f9a4a') + p('M70 196q-10-60 30-86l-8-52q0-30 34-30 40 0 58 34-10 12-44 10 40 50 14 124z', '#5fb053') + p('M98 194q-4-50 22-74 26 30 18 74z', '#ffe9a8') + p('M100 32L92 6l22 18M126 28L128 2l14 24', PAPER) + eye(126, 48) + p('M184 62q8 6 12 20-12-2-18-12z', '#f08a24'),
  door: p('M30 196V60q0-54 70-54t70 54v136z', '#6c7480') + p('M48 196V66q0-42 52-42t52 42v130z', WOOD) + p('M82 28v168M118 28v168M48 80h104M48 150h104') + o(136, 118, 8, GOLD),
  parrot: p('M84 150L60 198h20l30-40z', '#3f8fe0') + p('M70 90Q60 20 108 20t46 60q0 80-46 84T70 90z', '#e2452f') + p('M76 84q-20 50 24 70 20-40-4-74z', '#2fae86') + p('M146 56q34 0 26 34-14-12-28-8z', GOLD) + eye(128, 54, 11) + p('M104 164v22M122 162v24') + thick('M40 190h130', WOOD, 8),
  palm: thick('M104 192Q84 120 104 66', WOOD, 16) + p('M104 66Q60 20 10 60q50-10 94 6zM104 66Q150 20 194 62q-50-12-90 4zM104 66Q50 60 30 116q30-40 74-50zM104 66q60-4 74 52-30-42-74-52zM104 66Q90 10 120 4q10 30-16 62z', '#3f9a55') + o(94, 74, 9, '#7a4a2a') + o(114, 76, 9, '#7a4a2a'),
  pirate: p('M44 198v-50q0-34 56-34t56 34v50z', '#3f5fa8') + p('M100 116v82', PAPER) + o(100, 76, 40, '#f0b98d') + p('M64 84q-4 60 36 62 40-2 36-62-16 16-36 14-20 2-36-14z', '#f4f7ff') + p('M40 52q10-46 60-46t60 46q-60-22-120 0z', INK) + o(100, 28, 8, PAPER) + p('M72 60l30 6v18q-18 6-24-4z', INK) + eye(118, 74) + thick('M170 150v-20q0-14-14-14', '#b9c3cd', 6),
  boat: p('M98 132V10') + p('M104 16q70 40 66 100h-66z', PAPER) + p('M92 30q-50 40-60 86h60z', '#e2553d') + p('M8 134h184q-14 50-46 54H54Q22 184 8 134z', WOOD) + p('M18 156h164') + `<path d="M0 194q16-14 33 0t33 0 33 0 33 0 34 0 34 0" fill="none" stroke="#5cb8ff" stroke-width="9"/>`,
  spade: thick('M130 30L78 120', WOOD, 12) + thick('M108 18l44 26', WOOD, 10) + p('M92 104l-32 12q-40 40-34 76 40 0 66-40l8-36z', '#9aa9b5') + p('M20 196q60-30 160 0z', '#e2c48a'),
  crab: thick('M50 150l-32 34M66 162l-18 32M150 150l32 34M134 162l18 32', '#e2553d', 8) + thick('M48 116L22 76M152 116l26-40', '#e2553d', 10) + p('M26 78Q-8 52 16 18q2 24 16 26 4-14 16-20 12 40-22 54zM174 78q34-26 10-60-2 24-16 26-4-14-16-20-12 40 22 54z', '#f2553d') + o(100, 134, 62, '#f2553d', 42) + p('M84 96V74M116 96V74') + eye(84, 68, 11) + eye(116, 68, 11) + p('M80 144q20 16 40 0'),
  cave: p('M4 196Q0 40 100 14q100 26 96 182z', '#7c8794') + p('M46 196q-6-100 54-116 60 16 54 116z', '#15131f') + `<g stroke="none">${o(84, 130, 6, GOLD) + o(112, 130, 6, GOLD)}</g>` + p('M30 80l22-14M150 50l18 20M160 120l18 6'),
  mermaid: p('M104 120q70 0 62 46-4 14-22 12 26 0 40 18-34 6-50-10-60 14-72-24z', '#2fae86') + p('M70 124q0-40 30-40t30 40q-30 22-60 0z', '#9b6bf2') + p('M60 100Q50 14 100 14t44 84q-10-4-14-24H72q-2 20-12 26z', '#e2553d') + o(100, 58, 28, '#f0b98d') + eye(90, 56, 7) + eye(112, 56, 7) + p('M92 72q10 8 18 0') + p('M10 196q10-34 60-34 40 0 60 34z', '#7c8794'),
  cannon: p('M26 96L150 44q24-4 32 18t-8 36L56 156z', '#444e5e') + o(166, 74, 16, INK, 26) + o(76, 150, 42, WOOD) + p('M76 108v84M34 150h84M46 120l60 60M106 120l-60 60') + o(76, 150, 9, GOLD) + p('M26 96Q4 90 12 66', 'none'),
  goat: p('M60 194v-60M84 194v-50M130 194v-50M152 194v-60') + p('M46 90q60 16 96-2 24 10 20 60-60 24-112 0z', '#f4f7ff') + p('M36 42q-4 60 30 74 26-10 26-66z', '#f4f7ff') + p('M52 110q2 24 10 32 8-10 8-28z', '#d9dcd6') + p('M40 46Q30 20 8 26M88 46q8-26 32-20', 'none') + p('M28 40q34-40 72 0-34-12-72 0z', INK) + o(64, 24, 6, GOLD) + eye(54, 66, 8) + eye(76, 66, 8) + p('M58 94h14'),
  volcano: p('M4 196L72 60h56l68 136z', '#7a4a3a') + p('M72 60h56l12 26q-12 20-20 4-8 40-20 6-10 24-18-4-10 8-20-10z', '#f2553d') + p('M82 58q-20-40 10-30-4-30 16-22 26-6 14 24 24 0 2 28z', '#f08a24') + eye(80, 130, 12) + eye(118, 130, 12) + p('M84 158q16-12 32 0'),
  console: r(16, 20, 168, 96, '#3a4a66', 12) + r(30, 34, 140, 68, '#0f2a2a', 6) + `<path d="M36 74l24-8 14 20 18-40 16 34 20-14h34" fill="none" stroke="#7ddc6f" stroke-width="5"/>` + p('M20 116h160l16 56H4z', '#9aa9b5') + r(24, 172, 152, 24, '#6c7480') + o(100, 144, 26, '#e2452f', 17) + o(44, 144, 8, GOLD) + o(156, 144, 8, '#2fae86'),
  planet: o(100, 110, 68, '#e29a4a') + p('M40 84q60 20 120 0M34 120q66 24 132 0') + `<path d="M36 84Q-10 60 6 46q30-14 160 44 40 26 26 40-10 8-34 2" fill="none" stroke="${INK}" stroke-width="17"/><path d="M36 84Q-10 60 6 46q30-14 160 44 40 26 26 40-10 8-34 2" fill="none" stroke="${PAPER}" stroke-width="8"/>`,
  rocket: p('M64 130l-40 44 6-60 30-24zM136 130l40 44-6-60-30-24z', '#3f8fe0') + p('M60 160q-14-110 40-156 54 46 40 156z', PAPER) + p('M100 4q24 20 34 52H66q10-32 34-52z', '#e2452f') + o(100, 88, 20, '#5cb8ff') + p('M74 162h52q0 26-26 36-26-10-26-36z', '#f08a24'),
  bridge: p('M0 60h36v138H0zM164 60h36v138h-36z', '#7a5a3a') + p('M30 62q70 60 140 0M30 100q70 66 140 0') + [46, 68, 90, 132, 154].map((x) => r(x - 10, 128 - Math.abs(100 - x) * 0.42, 20, 13, '#c98a4b', 2)).join('') + p('M52 84v24M94 96v30M148 82v24'),
  monkey: thick('M146 150q44 0 36-50', '#8a5a34', 10) + p('M54 196q-10-80 46-80t46 80z', '#8a5a34') + o(48, 66, 20, '#e8b98a') + o(152, 66, 20, '#e8b98a') + o(100, 66, 52, '#8a5a34') + p('M62 70q0-34 38-20 38-14 38 20 0 40-38 40T62 70z', '#e8b98a') + eye(84, 62, 9) + eye(116, 62, 9) + p('M80 88q20 18 40 0') + p('M36 130l50 10v34l-50-8z', PAPER),
  snake: thick('M40 184h110q34 0 34-26t-34-26H70q-32 0-32-26t32-26h40', '#5fb053', 22) + p('M96 60Q100 26 140 30t40 34-38 30-46-34z', '#5fb053') + eye(136, 48, 9) + eye(160, 52, 8) + p('M176 74l20 6M176 74l16 16', 'none'),
  idol: r(40, 168, 120, 28, '#8d97a6', 4) + p('M62 168v-52q-26-20-10-44h96q16 24-10 44v52z', GOLD) + p('M46 74Q50 14 100 14t54 60z', '#ffdf7a') + p('M60 30L44 6M140 30l16-24M100 14V2') + r(68, 50, 24, 14, '#2fae86', 4) + r(108, 50, 24, 14, '#2fae86', 4) + p('M74 88h52v18H74zM87 88v18M100 88v18M113 88v18', PAPER),
  frog: p('M40 196q-34-10-20-50l40-20M160 196q34-10 20-50l-40-20', '#3f8fe0') + o(100, 140, 62, '#5cb8ff', 54) + o(66, 82, 24, '#5cb8ff') + o(134, 82, 24, '#5cb8ff') + eye(66, 80, 14) + eye(134, 80, 14) + p('M56 126q44 40 88 0') + p('M78 46l-6-34 16 14 12-20 12 20 16-14-6 34z', GOLD),
  waterfall: p('M4 196V20h192v176z', '#5f7a4a') + p('M50 20h100v150H50z', '#5cb8ff') + `<path d="M66 28v130M88 28v140M112 28v132M134 28v140" stroke="#dff2ff" stroke-width="6"/>` + o(100, 176, 90, '#dff2ff', 20) + p('M4 20q24-20 46 0 24 20 50 0 26-20 50 0 24 20 46 0', '#3f9a55'),
  dino: thick('M104 124l-14 34 8 30H76M124 124l6 34-4 30h-20M94 100l-18 14 6 12', PAPER, 9) + thick('M168 180Q176 110 110 112 96 60 60 44', PAPER, 12) + thick('M100 106v24M116 108v24M132 110v20', PAPER, 5) + p('M4 62q-2-46 46-46 40 4 40 36l-34 8 26 10-10 14q-60 4-68-22z', PAPER) + o(52, 36, 9, INK) + p('M14 62l6 10 6-10 6 10 6-10 6 10 6-10'),
  mummy: p('M54 198l6-90h80l6 90h-34l-12-44-12 44z', '#e9dfc4') + p('M56 116l-46-6 2-20 56 4zM144 116l46-6-2-20-56 4z', '#e9dfc4') + p('M62 84Q50 8 100 8t38 76q-38 24-76 0z', '#e9dfc4') + p('M62 30l72 8M58 66l80-10M62 86l74-4M58 130l84-8M56 156l40-6M108 154l36 6M20 92l4 20M176 94l-4 18') + r(68, 42, 64, 16, INK, 4) + `<g stroke="none">${o(84, 50, 5, GOLD) + o(114, 50, 5, GOLD)}</g>`,
  egg: o(100, 184, 76, '#c9a35c', 14) + p('M36 130Q40 20 100 12q60 8 64 118-4 56-64 56t-64-56z', '#f4ecd4') + p('M60 80l18 14 14-18 18 20 16-18 18 12') + `<g stroke="none" opacity=".5">${o(72, 130, 9, '#7fae3f') + o(124, 124, 12, '#7fae3f') + o(98, 156, 8, '#7fae3f') + o(96, 40, 8, '#7fae3f')}</g>`,
};

/** Monsters, weapons and food from The Cellar, by kind and value. */
const CELLAR: Record<string, [kind: 'monster' | 'weapon' | 'potion', value: number]> = {
  blob: ['monster', 2], bat: ['monster', 3], spider: ['monster', 4], rat: ['monster', 6], ogre: ['monster', 9], knight: ['monster', 11], crocodile: ['monster', 13], kraken: ['monster', 14],
  sausage: ['weapon', 4], milk: ['potion', 3], coffee: ['potion', 7], cauldron: ['potion', 10],
};
const TINTS = ['#c4553d', '#3f8f9a', '#8a5fb0', '#4f8a4a', '#c98a3a'];

/** A figure of a scene, in a box of its own size. */
export function figureArt(name: string): string {
  if (CELLAR[name]) {
    const [kind, value] = CELLAR[name];
    return cellarArt(CARDS.findIndex((c) => c.kind === kind && c.value === value));
  }
  const known = name in KINDS ? { ...KINDS[name as Kind], art: ART[name as Kind](TINTS[name.length % TINTS.length]) }
    : name in VISITORS ? { ...VISITORS[name as Visitor], art: VISITOR_ART[name as Visitor] } : { w: 200, h: 200, art: OWN[name] };
  return `<svg viewBox="-4 -4 ${known.w + 8} ${known.h + 8}" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">${known.art}</g></svg>`;
}
export const isFigure = (name: string) => !!(CELLAR[name] || name in KINDS || name in VISITORS || OWN[name]);

const SMALL: Record<Item, string> = {
  rope: `<path d="M50 12a34 30 0 1 0 1 0M50 30a18 14 0 1 0 1 0M72 66l18 24" stroke="${INK}" stroke-width="17"/><path d="M50 12a34 30 0 1 0 1 0M50 30a18 14 0 1 0 1 0M72 66l18 24" stroke="#d9a441" stroke-width="9"/>`,
  torch: `<g stroke="${INK}" stroke-width="5"><path d="M42 50h18l-4 44h-10z" fill="${WOOD}"/><path d="M50 4q30 24 14 44H36Q22 28 50 4z" fill="#f08a24"/><path d="M50 24q14 14 6 24H44q-8-10 6-24z" fill="${GOLD}"/></g>`,
  key: `<path d="M44 50h46v18M74 50v14" stroke="${INK}" stroke-width="18"/><circle cx="28" cy="50" r="18" stroke="${INK}" stroke-width="18"/><path d="M44 50h46v18M74 50v14" stroke="${GOLD}" stroke-width="9"/><circle cx="28" cy="50" r="18" stroke="${GOLD}" stroke-width="9"/>`,
  whistle: `<g stroke="${INK}" stroke-width="5"><path d="M44 30h50v20H68q0 38-30 38T8 60q0-30 36-30z" fill="#e2452f"/><circle cx="38" cy="60" r="10" fill="${INK}"/><path d="M54 22V8M70 22l8-12"/></g>`,
  spoon: `<g stroke="${INK}" stroke-width="5"><path d="M44 46h12l4 48H40z" fill="#c9d6e2"/><ellipse cx="50" cy="28" rx="19" ry="25" fill="#c9d6e2"/></g>`,
  cheese: '', umbrella: '', duck: '',
};
export function itemArt(item: Item) {
  if (item === 'duck') return figureArt('duck');
  if (item === 'cheese') return cellarArt(CARDS.findIndex((c) => c.kind === 'monster' && c.value === 12));
  if (item === 'umbrella') return cellarArt(CARDS.findIndex((c) => c.kind === 'weapon' && c.value === 5));
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${SMALL[item]}</g></svg>`;
}
export const COIN = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="${GOLD}" stroke="${INK}" stroke-width="6"/><path d="M50 26v48M38 38q12-10 24 0M38 64q12 10 24 0" fill="none" stroke="#a87510" stroke-width="7" stroke-linecap="round"/></svg>`;

const BACKS: Record<SettingId, string> = {
  castle: `<path d="M0 0h1920v1080H0z" fill="#33305a"/><circle cx="1500" cy="190" r="110" fill="#f4ecd4"/><path d="M1080 800V420h60v-50h50v50h50v-50h50v50h60v-170l90-110 90 110v170h60v-50h50v50h50v-50h50v50h180v380z" fill="#1f1c3d"/><path d="M1420 330h40v70h-40zM1560 560h50v90h-50zM1250 540h50v90h-50z" fill="#ffc63a" opacity=".7"/><path d="M0 830q500-90 1000-20t920-20v290H0z" fill="#26233f"/>`,
  pirates: '<path d="M0 0h1920v1080H0z" fill="#4aa3c9"/><circle cx="1640" cy="150" r="90" fill="#ffe28a"/><path d="M0 560h1920v300H0z" fill="#2b7fa8"/><path d="M100 620h160M480 680h200M900 610h140M1260 660h180M1640 600h160" stroke="#8fd0e8" stroke-width="10" stroke-linecap="round"/><path d="M0 860q400-60 900-60 500-60 1020 0v280H0z" fill="#d9b56e"/>',
  space: `<path d="M0 0h1920v1080H0z" fill="#232c4a"/><path d="M1130 60h700v560h-700z" fill="#0b0d1c" stroke="#5a6a8c" stroke-width="26"/><g fill="#fff">${[[1200, 130], [1310, 240], [1420, 110], [1530, 300], [1650, 160], [1740, 400], [1240, 420], [1380, 520], [1600, 540], [1770, 120], [1480, 440]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g><path d="M0 800h1920v280H0z" fill="#1a2138"/><path d="M0 800h1920M300 800L120 1080M800 800l-80 280M1300 800l80 280M1720 800l180 280" stroke="#3c4a70" stroke-width="8"/>`,
  jungle: '<path d="M0 0h1920v1080H0z" fill="#2f6b4f"/><path d="M0 0h1920v150q-120 90-240 0-140 110-280 0-120 80-240 0-140 100-300 0-130 90-260 0-150 110-300 0-140 80-300 0z" fill="#1d4a35"/><path d="M1130 120q30 300-30 700h90q-40-400-10-690zM1800 120q-30 340 40 700h-100q50-360 10-700z" fill="#4a3626"/><path d="M0 830q460-70 980-20t940-20v290H0z" fill="#21513a"/>',
  museum: '<path d="M0 0h1920v1080H0z" fill="#4a3d5c"/><path d="M1120 90h60v730h-60zM1790 90h60v730h-60z" fill="#6d5c84"/><path d="M1096 60h108v40h-108zM1766 60h108v40h-108z" fill="#8a78a3"/><path d="M1330 60h320l60 760h-440z" fill="#fff" opacity=".08"/><path d="M0 810h1920v270H0z" fill="#33293f"/><path d="M0 810h1920" stroke="#8a78a3" stroke-width="12"/>',
};
export const backArt = (setting: SettingId) => `<svg viewBox="0 0 1920 1080" aria-hidden="true">${BACKS[setting]}</svg>`;
