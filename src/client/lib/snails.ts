import { SNAILS, type PieceKind } from '../../games/snails/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';

export const COLORS = ['#f2553d', '#ff8fb8', '#5cb8ff', '#9b6bf2', '#ffc63a'];
const DARK = ['#a92c1c', '#b8447a', '#1f6fb0', '#5a30ad', '#b97e08'];
const SKIN = ['#ffd9a8', '#eec9a2', '#cfe6b8', '#f6dcef', '#dcec9a'];
const SKIN_DARK = ['#d99a55', '#b98a5e', '#8fb374', '#c79abb', '#a3b858'];

/** What is drawn on each shell, around 60,54. */
const PATTERNS = [
  '<path d="M20 60q12-12 22-2 10-16 22-4 12-16 22-2 10-8 16 2v10H20z" fill="#ffc63a"/><circle cx="60" cy="42" r="13" fill="#fff6e0"/><path d="M57 37l5-3v17" fill="none" stroke="#1d1a2f" stroke-width="4"/>',
  [[34, 50], [60, 38], [86, 50], [47, 68], [74, 68]].map(([x, y]) => `<g fill="#fff6e0"><circle cx="${x - 5}" cy="${y}" r="5"/><circle cx="${x + 5}" cy="${y}" r="5"/><circle cx="${x}" cy="${y - 5}" r="5"/><circle cx="${x}" cy="${y + 5}" r="5"/></g><circle cx="${x}" cy="${y}" r="3.5" fill="#f2553d"/>`).join(''),
  '<path d="M66 32a17 17 0 1 0 12 27 15 15 0 0 1-12-27z" fill="#fff6e0"/><path d="M32 48l3 6 6 1-5 4 1 6-5-3-6 3 1-6-4-4 6-1zM88 40l2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 6-1z" fill="#ffc63a"/>',
  '<path d="M60 30l10 13-10 13-10-13zM35 44l8 11-8 11-8-11zM85 44l8 11-8 11-8-11z" fill="#ffc63a" stroke="#5a30ad" stroke-width="2.5"/><path d="M26 74h68" stroke="#ffc63a" stroke-width="5" stroke-dasharray="3 7" stroke-linecap="round"/>',
  '<g fill="#f2553d"><circle cx="36" cy="52" r="7"/><circle cx="58" cy="38" r="8"/><circle cx="82" cy="50" r="7"/><circle cx="56" cy="64" r="7"/><circle cx="78" cy="70" r="5"/><circle cx="33" cy="70" r="4"/></g>',
];

/** What each head wears. The middle of the face is at 0,0. */
const HATS = [
  '<path d="M-20-6c0-22 40-22 40 0z" fill="#f2553d" stroke="#a92c1c" stroke-width="2"/><path d="M-5-22h10v16H-5z" fill="#fff6e0"/>',
  '<g fill="#ff8fb8" stroke="#b8447a" stroke-width="2"><circle cx="-12" cy="-13" r="6"/><circle cx="0" cy="-17" r="6"/><circle cx="12" cy="-13" r="6"/></g>',
  '<path d="M-18-8Q-14-34-42-30q14 4 12 18z" fill="#1f6fb0"/><path d="M-19-7q19-14 38 0" fill="none" stroke="#fff6e0" stroke-width="8" stroke-linecap="round"/><circle cx="-43" cy="-29" r="6" fill="#fff6e0"/>',
  '<path d="M-15-10l-4-17 10 8 9-13 9 13 10-8-4 17z" fill="#ffc63a" stroke="#b97e08" stroke-width="2"/><circle cx="0" cy="-15" r="3" fill="#f2553d"/>',
  '<path d="M-17-8c0-18 34-18 34 0z" fill="#5cb8ff"/><path d="M-6-20q6-4 12 0l-2 13h-8z" fill="#f2553d"/><path d="M0-20v-10" stroke="#1d1a2f" stroke-width="3"/><g class="snail-propeller"><ellipse cx="-9" cy="-31" rx="9" ry="3.5" fill="#fff6e0"/><ellipse cx="9" cy="-31" rx="9" ry="3.5" fill="#ffc63a"/></g>',
];

const MOUTHS = [
  '<path d="M-9 5q10 9 17-2" fill="none" stroke="#1d1a2f" stroke-width="3.5" stroke-linecap="round"/>',
  '<path d="M-7 9q7-8 14 0" fill="none" stroke="#c2303f" stroke-width="4.5" stroke-linecap="round"/>',
  '<ellipse cx="1" cy="7" rx="4.5" ry="5" fill="#1d1a2f"/>',
  '<path d="M-6 6q8 5 12-3" fill="none" stroke="#c2303f" stroke-width="4" stroke-linecap="round"/><circle cx="-13" cy="4" r="4" fill="#ff8fb8"/>',
  '<path d="M-10 8l4-4 4 4 4-4 4 4 4-4" fill="none" stroke="#1d1a2f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
];

const EYES = [[-15, -35], [15, -38]];

/** What makes the eyes of each one different: lids, glasses, lashes or eyebrows. */
const LOOKS = [
  ([x, y]: number[], i: number) => `<path d="M${x - 11} ${y - (i ? 5 : 12)}L${x + 11} ${y - (i ? 12 : 5)}" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
  ([x, y]: number[], i: number) => `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#7a4b22" stroke-width="3.5"/>${i ? '' : `<path d="M${x + 13} ${y - 1}h5" stroke="#7a4b22" stroke-width="3.5"/>`}`,
  ([x, y]: number[]) => `<path d="M${x - 11} ${y + 1}a11 11 0 0 1 22 0z" fill="#8fb374"/>`,
  ([x, y]: number[]) => `<path d="M${x - 11} ${y - 3}a11 11 0 0 1 22 0z" fill="#9b6bf2"/><path d="M${x - 10} ${y - 6}l-5-4M${x + 10} ${y - 6}l5-4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  ([x, y]: number[], i: number) => `<path d="M${x - 9} ${y - (i ? 18 : 14)}L${x + 9} ${y - (i ? 14 : 18)}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
];

const head = (i: number) => `
  <path d="M-10-8Q-15-20-15-32M10-8Q15-22 15-34" fill="none" stroke="${SKIN_DARK[i]}" stroke-width="9" stroke-linecap="round"/>
  <path d="M-10-8Q-15-20-15-32M10-8Q15-22 15-34" fill="none" stroke="${SKIN[i]}" stroke-width="6" stroke-linecap="round"/>
  <ellipse rx="21" ry="17" fill="${SKIN[i]}" stroke="${SKIN_DARK[i]}" stroke-width="2"/>${HATS[i]}${MOUTHS[i]}
  ${EYES.map((eye, n) => `<g class="snail-eye" style="transform-origin:${eye[0]}px ${eye[1]}px"><circle cx="${eye[0]}" cy="${eye[1]}" r="11" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle class="snail-pupil" cx="${eye[0] + 2}" cy="${eye[1]}" r="${i === 4 ? 3.5 : 5}" fill="${INK}"/>${LOOKS[i](eye, n)}</g>`).join('')}`;

/** Crawls to the right. Its foot is at the bottom, and whoever sits on its shell is about 50 units higher. */
export const snailSvg = (i: number) => `<svg viewBox="0 0 160 92" aria-hidden="true">
  <path class="snail-foot" d="M2 88q8-14 34-16l70-4q8-26 22-30l16 16q2 16-6 26-4 8-14 8z" fill="${SKIN[i]}" stroke="${SKIN_DARK[i]}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M18 82h104" stroke="${SKIN_DARK[i]}" stroke-width="3" stroke-dasharray="7 9" stroke-linecap="round" opacity=".6"/>
  <path d="M14 78c-4-34 16-56 46-56s50 22 46 56q-46 8-92 0z" fill="${COLORS[i]}" stroke="${DARK[i]}" stroke-width="3.5"/>
  ${PATTERNS[i]}<path d="M24 50c4-14 16-22 30-23" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>
  <g transform="translate(130 42) scale(.92)"><g class="snail-head">${head(i)}</g></g></svg>`;

/** Only the face, in front of its shell, for small places. */
export const faceSvg = (i: number) => `<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="47" fill="${COLORS[i]}" stroke="${DARK[i]}" stroke-width="5"/>
  <g transform="translate(50 70) scale(1.22)">${head(i)}</g></svg>`;

export const snail = (i: number, cls = '') => h('div', { class: `snail ${cls}`, html: snailSvg(i) });
export const face = (i: number, cls = '') => h('i', { class: `snail-face ${cls}`, title: SNAILS[i], html: faceSvg(i) });

const PIECES: Record<PieceKind, string> = {
  lettuce: `<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M50 76C20 78 2 62 8 46 0 32 16 18 28 24 34 6 62 4 68 20c16-6 30 8 24 24 8 18-10 32-42 32z" fill="#5fae2e" stroke="#2f6f1c" stroke-width="3"/><path d="M50 74C30 72 22 60 26 50c-4-12 8-20 16-14 6-12 24-8 24 4 12 0 16 12 8 20-2 10-12 14-24 14z" fill="#b5e36a"/><path d="M50 72V42M50 62l-14-10M50 60l13-9M50 52l-8-7" stroke="#e9ffc4" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`,
  salt: `<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M2 77q14-16 32-12 10-8 22 0 24-6 42 12z" fill="#fff" stroke="#b9c4d4" stroke-width="2"/><g transform="rotate(28 56 40)"><path d="M38 24h32l5 38q-21 8-42 0z" fill="#dff1ff" stroke="#5d7690" stroke-width="3"/><path d="M37 40h34l3 22q-20 7-40 0z" fill="#fff"/><path d="M37 25c0-22 34-22 34 0z" fill="#8d9bb0" stroke="#5d7690" stroke-width="3"/><circle cx="48" cy="15" r="2.5" fill="#1d1a2f"/><circle cx="56" cy="13" r="2.5" fill="#1d1a2f"/><circle cx="62" cy="17" r="2.5" fill="#1d1a2f"/></g><path d="M22 58h.1M14 66h.1M34 52h.1M80 68h.1" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`,
};
export const garden = (kind: PieceKind, cls = '') => h('i', { class: `snail-piece ${cls}`, html: PIECES[kind] });

export const COIN = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#ffc63a" stroke="#b97e08" stroke-width="3"/><circle cx="20" cy="20" r="12" fill="none" stroke="#b97e08" stroke-width="2"/><path d="M14 23c0-10 12-10 12-2 0 5-7 5-7 1M12 26h16" fill="none" stroke="#8c5d00" stroke-width="3" stroke-linecap="round"/></svg>';
export const coin = () => h('i', { class: 'snail-coin', html: COIN });

/** Sealed with wax in the shape of a small shell. */
export const ENVELOPE = '<svg viewBox="0 0 60 42" aria-hidden="true"><rect x="2" y="2" width="56" height="38" rx="4" fill="#fff6e0" stroke="#8c6a3a" stroke-width="3"/><path d="M3 4l27 20L57 4" fill="none" stroke="#8c6a3a" stroke-width="3"/><circle cx="30" cy="23" r="8" fill="#d9343f"/><path d="M26 25c0-7 8-7 8-1 0 3-4 3-4 0" fill="none" stroke="#fff6e0" stroke-width="2"/></svg>';
