import { CARDS } from '../../games/cellar/deck.ts';

const INK = '#1d1a2f';
const eyes = (x: number, y: number, r: number, apart = r * 2.4) => [x - apart / 2, x + apart / 2]
  .map((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${y + r * 0.2}" r="${r * 0.45}" fill="${INK}"/>`).join('');
const teeth = (x: number, y: number, n: number, w = 7) => `<path d="M${x} ${y}${` l${w / 2} 8 l${w / 2} -8`.repeat(n)}z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
const mouth = (x: number, y: number, w: number) => `<path d="M${x - w} ${y}q${w} ${w} ${w * 2} 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;

/** From the weakest to the strongest. `c` and `d` are a colour and its shade. */
const MONSTERS: ((c: string, d: string) => string)[] = [
  (c, d) => `<path d="M50 22l9 10 13-4 0 14 14 5-9 11 8 12-14 4-3 13-13-5-9 9-9-9-13 4-2-13-13-5 8-11-8-12 13-5 1-13 13 4z" fill="${c}" stroke="${d}"/>${eyes(48, 52, 8)}${mouth(48, 68, 6)}`,
  (c, d) => `<path d="M50 50Q8 8 10 44t40 26M50 50Q92 8 90 44T50 70" fill="${c}" stroke="${d}"/><path d="M42 36h16v42q-8 14-16 0z" fill="${d}"/><path d="M46 34L38 18M54 34l8-16" stroke="${d}" fill="none"/>${eyes(50, 42, 6)}`,
  (c, d) => `<path d="M50 0v30M26 50L8 34M24 62H4M28 72L12 88M74 50l18-16M76 62h20M72 72l16 16" stroke="${d}" fill="none"/><circle cx="50" cy="58" r="28" fill="${c}" stroke="${d}"/>${eyes(50, 52, 9)}<circle cx="34" cy="38" r="4" fill="${INK}"/><circle cx="66" cy="38" r="4" fill="${INK}"/>${teeth(43, 70, 2)}`,
  (c, d) => `<path d="M34 8h30v44q0 10 14 16 14 8 4 20-8 8-26 6-24-4-24-30z" fill="${c}" stroke="${d}"/><path d="M34 18h30M34 28h30" stroke="${d}" fill="none"/>${eyes(48, 46, 8)}<path d="M34 34l12 6M64 34l-12 6" stroke="${INK}" stroke-width="4"/>${teeth(38, 62, 3)}`,
  (c, d) => `<path d="M78 74q22 4 18-22" fill="none" stroke="${d}" stroke-width="5"/><path d="M12 66q14-34 46-32 26 4 26 30 0 18-22 20H34q-14 0-22-18z" fill="${c}" stroke="${d}"/><circle cx="52" cy="30" r="12" fill="${c}" stroke="${d}"/><circle cx="12" cy="66" r="6" fill="${INK}"/>${eyes(36, 54, 7)}<path d="M30 72l-24 6M32 76l-20 12" stroke="${INK}" stroke-width="2"/>`,
  (c, d) => `<path d="M62 2l-8 44" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/><path d="M28 44h50l10 46-12-6-8 10-10-8-10 8-10-8-12 6-14-4z" fill="${c}" stroke="${d}"/>${eyes(52, 60, 9)}${mouth(52, 76, 7)}`,
  (c, d) => `<path d="M26 26h48v8q12 8 10 24v26q0 8-10 8H26q-10 0-10-8V58q-2-16 10-24z" fill="#cfe7f2" stroke="${INK}"/><path d="M18 54q32-10 64 0v28q0 8-10 8H28q-10 0-10-8z" fill="${c}" stroke="${d}"/><path d="M22 14h56v14H22z" fill="${d}" stroke="${INK}"/>${eyes(50, 58, 8)}${teeth(36, 72, 4)}`,
  (c, d) => `<path d="M20 40L2 26l10 28M80 40l18-14-10 28" fill="${c}" stroke="${d}"/><path d="M50 18c26 0 34 20 32 42S70 92 50 92 20 82 18 60s6-42 32-42z" fill="${c}" stroke="${d}"/><path d="M26 22h48l-6-14H32z" fill="#6c8097" stroke="${INK}"/>${eyes(50, 46, 10)}<path d="M32 66q18 18 36 0z" fill="${INK}"/>${teeth(38, 67, 3, 8)}`,
  (c, d) => `<path d="M18 92V46q0-34 32-34t32 34v46l-11-10-10 10-11-10-11 10-10-10z" fill="${c}" stroke="${d}"/>${eyes(50, 42, 10)}<ellipse cx="50" cy="64" rx="8" ry="11" fill="${INK}"/><path d="M70 74l18-14M84 52l10 10" stroke="#6c8097" stroke-width="7" stroke-linecap="round"/>`,
  (c, d) => `<path d="M24 92V44q0-32 26-32t26 32v48z" fill="${c}" stroke="${d}"/><path d="M28 40h44v14H28z" fill="${INK}"/><circle cx="42" cy="47" r="4" fill="#ffc63a"/><circle cx="60" cy="47" r="4" fill="#ffc63a"/><path d="M50 12Q56-4 74 6 62 8 56 14z" fill="#f2553d" stroke="${INK}"/><path d="M38 64v14M50 64v14M62 64v14" stroke="${d}"/><path d="M88 88V34M80 72h16" stroke="#8a4a2a" stroke-width="6"/>`,
  (c, d) => `<path d="M6 66L78 18l16 20v46H6z" fill="${c}" stroke="${d}"/><path d="M6 66h88" stroke="${d}"/><circle cx="72" cy="38" r="6" fill="${d}"/><circle cx="82" cy="76" r="7" fill="${d}"/><circle cx="20" cy="76" r="5" fill="${d}"/>${eyes(48, 58, 10)}<path d="M34 74h30v10H34z" fill="${INK}"/>${teeth(35, 74, 4)}<path d="M26 84v12M70 84v12" stroke="${INK}" stroke-width="5"/>`,
  (c, d) => `<path d="M4 56q4-12 40-10l14-18q22-8 32 14v42q-10 10-34 8L8 82q10-6 26-8L6 68z" fill="${c}" stroke="${d}"/>${eyes(66, 34, 10)}<path d="M12 57l5 8 5-8 5 8 5-8 5 8 5-8 5 8" fill="none" stroke="#fff" stroke-width="4"/><path d="M80 50l8 4M80 62l10 2" stroke="${d}"/>`,
  (c, d) => `<path d="M10 94C2 40 20 8 50 8s48 32 40 86z" fill="${c}" stroke="${d}"/><path d="M18 60Q2 70 8 88M82 60q16 10 10 28" stroke="${d}" stroke-width="8" fill="none"/>${eyes(50, 34, 12)}<circle cx="24" cy="46" r="6" fill="#ffc63a"/><circle cx="76" cy="46" r="6" fill="#ffc63a"/><circle cx="50" cy="16" r="5" fill="#ffc63a"/><path d="M22 60q28 34 56 0-28 10-56 0z" fill="#f2553d" stroke="${INK}"/>${teeth(30, 63, 5, 8)}`,
];
const COLORS = [['#b9b4c9', '#6d6786'], ['#c9a35c', '#75561b'], ['#6b5a8e', '#35294f'], ['#f2553d', '#8f2417'], ['#8d97a6', '#444e5e'], ['#e6dfcf', '#8c8068'], ['#c43a64', '#6d1230'],
  ['#7fae3f', '#3f5f14'], ['#dff0f5', '#7c9aa8'], ['#a3b6c9', '#4d6075'], ['#ffd257', '#a87510'], ['#4fa36b', '#1d5a35'], ['#5b3f8c', '#261545']];
const OTHER = [['#e0b9c4', '#8a5868'], ['#8fb6a0', '#3f6a53'], ['#c4553d', '#6b2013'], ['#5cb8ff', '#1f6fb0'], ['#b08a63', '#5e4123'], ['#9edcc8', '#3f7f6b'], ['#8a9a3a', '#454f12'],
  ['#4f9a94', '#1d504c'], ['#d9cdf2', '#7a68a8'], ['#c2804a', '#6b3a14'], ['#ffe9a8', '#a08a3c'], ['#6f8f3a', '#34490f'], ['#8c2f4a', '#3f0d1e']];

const handle = (d: string, w = 9) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 5}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#b9814a" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const WEAPONS = [
  `${handle('M22 84L58 44')}<ellipse cx="68" cy="30" rx="16" ry="21" transform="rotate(40 68 30)" fill="#b9814a" stroke="${INK}"/><path d="M80 56q8 12 0 18-8-6 0-18z" fill="#5cb8ff"/>`,
  `<path d="M20 70L72 14l14 14-52 56z" fill="#fff6e0" stroke="${INK}"/><path d="M34 66l42-44M30 58l30-32" stroke="#8d97a6" fill="none"/><circle cx="27" cy="77" r="10" fill="#e8dcc0" stroke="${INK}"/>`,
  `<path d="M8 66q2-14 22-12 18-26 44-30 20 0 20 16t-24 26Q34 88 14 82q-8-6-6-16z" fill="#c9527c" stroke="${INK}"/><path d="M34 56q14 0 26 14 26-6 28-22" fill="none" stroke="#fff6e0" stroke-width="6"/>`,
  `<path d="M50 14v62q0 14 14 12 8-2 6-12" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M8 52q6-40 42-42 36 2 42 42-10-10-21 0-10-10-21 0-10-10-21 0-11-10-21 0z" fill="#3fc7a0" stroke="${INK}"/><path d="M29 52q4-28 21-42 17 14 21 42" fill="none" stroke="${INK}"/>`,
  `${handle('M58 58L88 90', 8)}<circle cx="40" cy="38" r="31" fill="#444e5e" stroke="${INK}"/><circle cx="40" cy="38" r="22" fill="#2c3340"/><path d="M26 30q6-10 16-10" stroke="#8d97a6" fill="none" stroke-width="4"/>`,
  `${handle('M50 92V34', 7)}<path d="M18 34h64M20 34v-18M35 34v-20M50 34v-20M65 34v-20M80 34v-18" stroke="#f2553d" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  `${handle('M20 88l14-16', 9)}<path d="M30 66L70 12l18 16-46 50z" fill="#e2c48a" stroke="${INK}"/><path d="M40 68l40-46" stroke="#b9814a" fill="none"/>`,
  `<g stroke="#ffc63a" stroke-width="4"><path d="M12 20l8 8M88 20l-8 8M6 46h10M94 46H84"/></g>${handle('M50 8v48', 8)}<path d="M24 86q0-34 26-34t26 34z" fill="#c2412d" stroke="${INK}"/><path d="M18 84h64v8H18z" fill="#8f2417" stroke="${INK}"/>`,
  `<path d="M60 60Q20 60 26 20h16" fill="none" stroke="${INK}" stroke-width="11"/><path d="M60 60Q20 60 26 20h16" fill="none" stroke="#6c8097" stroke-width="6"/><path d="M36 10h22v20H36z" fill="#444e5e" stroke="${INK}"/><rect x="38" y="50" width="54" height="34" rx="16" fill="#9b6bf2" stroke="${INK}"/><circle cx="52" cy="86" r="9" fill="${INK}"/><circle cx="82" cy="86" r="9" fill="${INK}"/><circle cx="76" cy="64" r="6" fill="#ffc63a"/>`,
];
const mug = (drink: string) => `<path d="M72 44q20-2 18 14t-22 14" fill="none" stroke="${INK}" stroke-width="7"/><path d="M18 36h56v40q0 12-14 12H32q-14 0-14-12z" fill="#fff6e0" stroke="${INK}"/><ellipse cx="46" cy="38" rx="28" ry="8" fill="${drink}" stroke="${INK}"/>`;
const steam = `<path d="M34 24q-6-8 0-14M48 24q-6-8 0-14M62 24q-6-8 0-14" stroke="#fff6e0" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const POTIONS = [
  `<path d="M50 14q36 0 36 36T50 86 14 50q0-18 10-26 4 8 12 2 2-12 14-12z" fill="#c98a4b" stroke="${INK}"/><g fill="#5e3a18"><circle cx="40" cy="44" r="5"/><circle cx="62" cy="38" r="5"/><circle cx="58" cy="62" r="5"/><circle cx="34" cy="64" r="5"/></g>`,
  `<path d="M30 12h40l-4 16 10 14v44q0 6-6 6H30q-6 0-6-6V42l10-14z" fill="#fff" stroke="${INK}"/><path d="M26 58h48v26H26z" fill="#5cb8ff"/>`,
  mug('#9b6a34'),
  `<g transform="rotate(-35 50 50)"><rect x="6" y="34" width="88" height="32" rx="16" fill="#f0b98d" stroke="${INK}"/><path d="M34 34h32v32H34z" fill="#ffe0c2" stroke="${INK}"/><circle cx="20" cy="50" r="3" fill="${INK}"/><circle cx="80" cy="50" r="3" fill="${INK}"/></g>`,
  `<path d="M8 72L50 18l42 54z" fill="#f3dba6" stroke="${INK}"/><path d="M8 72h84v8H8z" fill="#7fae3f"/><path d="M8 78h84v7H8z" fill="#f2553d"/><path d="M8 84h84v9H8z" fill="#f3dba6" stroke="${INK}"/>`,
  mug('#7a4a1e') + steam,
  `<path d="M22 12h56v76H22z" fill="#6b3f1f" stroke="${INK}"/><path d="M50 12v40M22 32h56M22 52h56" stroke="#3f220c" fill="none"/><path d="M16 54h68v38H16z" fill="#9b6bf2" stroke="${INK}"/><path d="M24 72h52" stroke="#ffc63a" stroke-width="7"/>`,
  `<path d="M14 50h72v36H14z" fill="#f7b3c8" stroke="${INK}"/><path d="M14 50q9 16 18 2 9 16 18 0 9 16 18 0 9 14 18-2v-8H14z" fill="#fff6e0" stroke="${INK}"/><path d="M50 42V24" stroke="#5cb8ff" stroke-width="6"/><path d="M50 8q8 10 0 16-8-6 0-16z" fill="#ffc63a" stroke="#f2553d"/>`,
  `<path d="M8 48h84q-4 40-42 40T8 48z" fill="#c9527c" stroke="${INK}"/><ellipse cx="50" cy="48" rx="42" ry="10" fill="#ffc63a" stroke="${INK}"/><circle cx="38" cy="47" r="4" fill="#f2553d"/><circle cx="60" cy="50" r="4" fill="#7fae3f"/>${steam.replace(/fff6e0/, 'fff6e0')}`,
];

/** The drawing of a card, by its id in `CARDS`. */
export function cellarArt(id: number) {
  const { kind, value } = CARDS[id];
  const i = value - 2;
  const [c, d] = (id < 13 ? COLORS : OTHER)[i] ?? [];
  const inside = kind === 'monster' ? MONSTERS[i](c, d) : kind === 'weapon' ? WEAPONS[i] : POTIONS[i];
  return `<svg viewBox="-2 -2 104 104" aria-hidden="true"><g stroke-width="4" stroke-linejoin="round">${inside}</g></svg>`;
}

export const weaponArt = (name: string) => cellarArt(CARDS.find((c) => c.name === name)!.id);
export const HEART = `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M50 88L12 48C-6 26 14-2 36 6q10 4 14 14 4-10 14-14c22-8 42 20 24 42z" fill="#ff4d6d" stroke="${INK}" stroke-width="5"/></svg>`;
export const CARD_COLORS = { monster: '#e8b9a4', weapon: '#b9cbe0', potion: '#f4b9cf' };
