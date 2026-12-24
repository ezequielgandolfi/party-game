import { COLORS, type Kind, type Look } from '../../games/desk/guests.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const p = (d: string, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const o = (cx: number, cy: number, rx: number, fill: string, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const line = (d: string, color = INK, width = 5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const BODY = 'M22 262q-4-86 78-86t78 86z';
const HEAD = (c: string) => o(100, 104, 58, c, 62);

/** What stands behind the head, the body, the head, and what is on the face. For a 200x260 box, with the eyes at y 92. */
const FIGURES: Record<Kind, (c: string) => string> = {
  vampire: (c) => p('M14 262L30 150l70 44 70-44 16 112z', '#7a1f2b') + p(BODY, INK) + p('M100 262l-24-76h48z', PAPER) + p('M100 200l-16-10v20zM100 200l16-10v20z', '#e2553d') + HEAD(c)
    + p('M42 92Q38 40 100 40t58 52q-20-30-58-20-38-10-58 20z', INK) + p('M82 138l6 14 6-14zM106 138l6 14 6-14z', '#fff'),
  ghost: (c) => p('M28 262V104q0-68 72-68t72 68v158l-24-18-24 18-24-18-24 18-24-18z', c),
  werewolf: (c) => p('M46 74L38 20l40 28zM154 74l8-54-40 28z', c) + p(BODY, '#7a5a3a') + HEAD(c) + p('M42 116l-14 8 16 6-12 12 20 2M158 116l14 8-16 6 12 12-20 2', c) + o(100, 134, 28, PAPER, 22) + o(100, 118, 9, INK, 7),
  mummy: (c) => p(BODY, '#e9dfc4') + line('M30 226l140-16M28 248l146-14M50 200l100-8') + HEAD('#e9dfc4') + line('M46 78l108-14M46 126l108 14M54 144l84 12M62 56l74 4') + p('M44 78h112v32H44z', c),
  witch: (c) => p('M44 90Q30 190 54 208h92q24-18 10-118z', '#e08a16') + p(BODY, '#4a2f7a') + HEAD(c) + p('M42 96Q42 40 100 40t58 56q-16-34-58-34T42 96z', '#e08a16') + p('M100 104q14 14 2 22l-10-2', c),
  skeleton: (c) => p('M58 262V190h84v72', INK) + line('M100 180v82M66 204h68M64 222h72M66 240h68', PAPER, 9) + p('M42 100q0-60 58-60t58 60q0 28-16 36v26H58v-26q-16-8-16-36z', c) + line('M74 146v14M90 146v14M108 146v14M124 146v14') + o(78, 92, 21, INK) + o(122, 92, 21, INK),
  zombie: (c) => p(BODY, '#6b7288') + p('M60 262l-8-30 16 8 6-22 14 26', '#54596b') + p('M46 60q54-34 108 0l4 60q-10 46-58 46t-58-46z', c) + line('M50 66l20 10M56 60l-2 20M66 62l-6 20') + line('M122 150l22-6M128 140l4 16M138 138l4 16'),
  robot: (c) => line('M100 48V22') + o(100, 18, 9, '#e2553d') + p('M40 184h120v78H40z', '#8297ab') + o(76, 216, 9, '#ffc63a') + o(104, 216, 9, '#7ddc6f') + p('M42 46h116v116H42z', c) + p('M28 84h14v36H28zM158 84h14v36h-14z', '#8297ab') + p('M70 136h60v16H70zM85 136v16M100 136v16M115 136v16', PAPER),
  alien: (c) => line('M72 54L56 18M128 54l16-36') + o(55, 16, 9, c) + o(145, 16, 9, c) + p('M56 262q0-70 44-70t44 70z', '#c9d6e2') + p('M100 170q-70-40-66-88 6-44 66-44t66 44q4 48-66 88z', c),
  troll: (c) => o(34, 100, 18, c, 24) + o(166, 100, 18, c, 24) + p('M12 262q0-94 88-94t88 94z', '#8a5a34') + HEAD(c) + o(100, 116, 17, c, 13) + p('M70 146l6-18 8 16zM130 146l-6-18-8 16z', PAPER) + line('M62 50q8-20 14-22M96 42V18M132 48q-4-18-14-24'),
};
const LINES: Partial<Record<Kind, string>> = { vampire: 'M78 138h44', ghost: 'M88 136q12 16 24 0', werewolf: 'M84 138q16 14 32 0', mummy: 'M84 140h32', witch: 'M80 140q20 14 40-2', zombie: 'M78 140q22-14 36 2', alien: 'M88 138q12 8 24 0', troll: 'M72 146q28 14 56 0' };

const eye = (x: number, y: number, r: number) => o(x, y, r, '#fff') + `<circle cx="${x + 1}" cy="${y + 2}" r="${r * 0.45}" fill="${INK}" stroke="none"/>`;
const EYES = { 1: eye(100, 92, 19), 2: eye(78, 92, 14) + eye(122, 92, 14), 3: eye(70, 96, 12) + eye(100, 80, 12) + eye(130, 96, 12) };

/** A guest, or only the head for the passport. */
export function guestArt({ kind, color, eyes, horns, hat, moustache }: Look, photo = false) {
  const inside = (kind === 'ghost' ? '' : p('M82 150h36v50H82z', kind === 'robot' ? '#8297ab' : COLORS[color])) + FIGURES[kind](COLORS[color]) + (LINES[kind] ? line(LINES[kind]!) : '')
    + (horns ? p('M52 62Q24 52 24 14q12 26 44 30zM148 62q28-10 28-48-12 26-44 30z', '#ffe9a8') : '')
    + EYES[eyes]
    + (moustache ? p('M100 118q-10-10-24-4-12 8-28-4 4 26 32 24 14-2 20-10 6 8 20 10 28 2 32-24-16 12-28 4-14-6-24 4z', '#5b3a26') : '')
    + (hat ? p('M62 48V-6h76v54z', '#2a2540') + p('M62 28h76v14H62z', '#e2553d') + p('M36 46h128v12H36z', '#2a2540') : '');
  return `<svg viewBox="${photo ? '14 -12 172 184' : '-4 -14 208 278'}" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
}

const STAMP_ART: Record<string, string> = {
  moon: 'M62 12a40 40 0 1 0 26 58 34 34 0 0 1-26-58z',
  star: 'M50 8l12 28 30 3-23 20 7 31-26-17-26 17 7-31L8 39l30-3z',
  skull: 'M50 8C16 8 6 36 14 58l14 8v22h44V66l14-8C94 36 84 8 50 8zM34 38a9 10 0 1 0 .1 0M66 38a9 10 0 1 0 .1 0M44 74v14M56 74v14',
  crown: 'M10 82V26l22 24 18-36 18 36 22-24v56z',
};
/** The stamp on a booking, in ink. */
export const stampArt = (stamp: string) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${STAMP_ART[stamp]}" fill="#b0304a" fill-rule="evenodd" stroke="#7d1c31" stroke-width="5" stroke-linejoin="round"/></svg>`;
