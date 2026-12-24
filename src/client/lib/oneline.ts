import { INKS } from '../../shared/drawing.ts';

const INK = '#1d1a2f';
const GOLD = '#e2a93b';
const DARK_GOLD = '#8a5a14';
const LIGHT_GOLD = '#ffd97a';

/** Everybody keeps their ink for the whole game. */
export const inkOf = (players: { id: string }[], id: string) => INKS[players.findIndex((p) => p.id === id) % INKS.length];

const curl = `<path d="M8 84C2 40 14 12 46 6c26-4 44 14 38 34-5 16-28 18-32 4-3-10 8-16 14-9M8 84C10 60 22 44 40 40" fill="none" stroke="${DARK_GOLD}" stroke-width="13" stroke-linecap="round"/>
  <path d="M8 84C2 40 14 12 46 6c26-4 44 14 38 34-5 16-28 18-32 4-3-10 8-16 14-9M8 84C10 60 22 44 40 40" fill="none" stroke="${LIGHT_GOLD}" stroke-width="6" stroke-linecap="round"/>`;

/** An empty golden frame. The hole starts 40 units from each side of the 820x820 box. */
export const GOLDEN_FRAME = `<svg viewBox="0 0 820 820" aria-hidden="true"><path fill-rule="evenodd" d="M0 0h820v820H0zM40 40v740h740V40z" fill="${GOLD}"/>
  <path d="M0 0h820l-40 40H40z" fill="${LIGHT_GOLD}"/><path d="M820 0v820l-40-40V40z" fill="#b97f22"/><path d="M0 820h820l-40-40H40z" fill="${DARK_GOLD}"/>
  <rect x="17" y="17" width="786" height="786" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="7" stroke-dasharray="1 17" stroke-linecap="round"/>
  <rect x="38" y="38" width="744" height="744" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="5"/>
  ${[0, 90, 180, 270].map((turn) => `<g transform="rotate(${turn} 410 410) translate(-10 -10)">${curl}</g>`).join('')}
  ${[0, 90, 180, 270].map((turn) => `<g transform="rotate(${turn} 410 410)"><ellipse cx="410" cy="19" rx="46" ry="21" fill="${LIGHT_GOLD}" stroke="${DARK_GOLD}" stroke-width="5"/><circle cx="410" cy="19" r="9" fill="#c0392b" stroke="${DARK_GOLD}" stroke-width="4"/></g>`).join('')}</svg>`;

const eye = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6e0" stroke="${INK}" stroke-width="4"/>`;
const pupils = (xs: number[], y: number, r: number) => `<g class="oneline-pupils">${xs.map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`).join('')}</g>`;
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

const DUKE = `<path d="M22 262c4-52 34-70 78-70s74 18 78 70z" fill="#6d2f4f" ${S}/>
  <g fill="#fff6e0" ${S}>${[36, 62, 88, 114, 140, 164].map((x, i) => `<ellipse cx="${x}" cy="${i % 5 ? 190 : 184}" rx="17" ry="13"/>`).join('')}</g>
  <path d="M52 82q0-22 22-22h52q22 0 22 22v70q0 24-24 24H76q-24 0-24-24z" fill="#9fb4c4" ${S}/><path d="M60 60q40-34 80 0" fill="#5b7288" ${S}/><path d="M100 42V24" ${S}/><circle cx="100" cy="20" r="8" fill="#f2553d" ${S}/>
  ${eye(79, 104, 16)}${eye(121, 104, 16)}${pupils([79, 121], 104, 7)}<circle cx="121" cy="104" r="22" fill="none" stroke="${LIGHT_GOLD}" stroke-width="5"/><path d="M142 112q14 30 4 58" fill="none" stroke="${LIGHT_GOLD}" stroke-width="3"/>
  <path d="M100 136c-12-10-30-4-40 8 14 4 30 6 40-2 10 8 26 6 40 2-10-12-28-18-40-8z" fill="${INK}"/><path d="M88 160h24" ${S}/><path d="M60 82l26 6M140 78l-30 8" ${S}/>`;
const DUCHESS = `<path d="M20 262c6-48 38-64 80-64s74 16 80 64z" fill="#1f7a8c" ${S}/>
  <g fill="#f1dcc0" ${S}><circle cx="100" cy="40" r="30"/><circle cx="58" cy="62" r="25"/><circle cx="142" cy="62" r="25"/><circle cx="40" cy="102" r="20"/><circle cx="160" cy="102" r="20"/><circle cx="42" cy="140" r="16"/><circle cx="158" cy="140" r="16"/></g>
  <ellipse cx="100" cy="122" rx="48" ry="56" fill="#d9a3b4" ${S}/><circle cx="72" cy="142" r="9" fill="#f2553d" opacity=".5"/><circle cx="128" cy="142" r="9" fill="#f2553d" opacity=".5"/>
  ${eye(80, 114, 15)}${eye(120, 114, 15)}${pupils([80, 120], 114, 7)}<path d="M64 100q16-13 32 0M104 100q16-13 32 0" fill="none" ${S}/><path d="M88 152q12 9 24 0q-12-9-24 0z" fill="#c0392b" ${S}/><circle cx="118" cy="162" r="3.5" fill="${INK}"/>
  <g fill="#fff6e0" stroke="${INK}" stroke-width="3">${[58, 72, 86, 100, 114, 128, 142].map((x, i) => `<circle cx="${x}" cy="${188 + 12 - Math.abs(i - 3) * 4}" r="8"/>`).join('')}</g>`;
const GENERAL = `<path d="M16 262c4-46 32-62 84-62s80 16 84 62z" fill="#a3382f" ${S}/><path d="M20 222q80-30 160 0" fill="none" stroke="${LIGHT_GOLD}" stroke-width="8"/>
  <circle cx="62" cy="240" r="10" fill="${LIGHT_GOLD}" ${S}/><circle cx="88" cy="238" r="10" fill="#5cb8ff" ${S}/>
  <path d="M56 92h88l-8 90q-36 22-72 0z" fill="#7f9a6b" ${S}/><path d="M20 92q18-70 80-66 62-4 80 66-80-26-160 0z" fill="#26306b" ${S}/><path d="M30 84q70-26 140 0" fill="none" stroke="${LIGHT_GOLD}" stroke-width="6"/><circle cx="100" cy="54" r="12" fill="#f2553d" ${S}/>
  ${eye(100, 118, 25)}${pupils([100], 118, 11)}<path d="M70 96l60 0" ${S}/><path d="M68 160q8-14 32-14t32 14" fill="none" stroke="#fff6e0" stroke-width="13" stroke-linecap="round"/><path d="M84 172h32" ${S}/>`;

/** Portraits of the jury. Their `.oneline-pupils` can look anywhere. */
export const JURY = [DUKE, DUCHESS, GENERAL].map((art, i) => `<svg viewBox="-20 -20 240 300" aria-hidden="true"><defs><clipPath id="oneline-oval-${i}"><ellipse cx="100" cy="130" rx="98" ry="128"/></clipPath></defs>
  <ellipse cx="100" cy="130" rx="116" ry="146" fill="${DARK_GOLD}"/><ellipse cx="100" cy="128" rx="112" ry="142" fill="${GOLD}"/><ellipse cx="100" cy="128" rx="105" ry="135" fill="none" stroke="${LIGHT_GOLD}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
  <ellipse cx="100" cy="130" rx="98" ry="128" fill="#2c2440"/><g clip-path="url(#oneline-oval-${i})">${art}</g><ellipse cx="100" cy="130" rx="98" ry="128" fill="none" stroke="${INK}" stroke-width="5"/></svg>`);

export const pencil = (color: string) => `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M2 88L8 62 40 6q12-6 18 6L26 72z" fill="${color}" stroke="#fff6e0" stroke-width="9" stroke-linejoin="round"/>
  <path d="M2 88L8 62 40 6q12-6 18 6L26 72z" fill="${color}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M2 88L8 62l18 10z" fill="#ffcfa3" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M34 17l19 10" stroke="${INK}" stroke-width="4"/></svg>`;

/** A line of ink, to show whose colour it is. */
export const squiggle = (color: string) =>
  `<svg viewBox="0 0 90 40" aria-hidden="true"><path d="M8 26C20 4 30 4 36 20s16 14 22 0 14-12 24-2" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/></svg>`;

export const LAMP = `<svg viewBox="0 0 240 90" aria-hidden="true"><path d="M120 0v26" stroke="${INK}" stroke-width="9"/><path d="M70 78q0-54 50-54t50 54z" fill="${GOLD}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="120" cy="78" rx="50" ry="9" fill="#fff3c4" stroke="${INK}" stroke-width="5"/></svg>`;

/** The disguise of the fraud. */
export const DISGUISE = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M30 62C20 20 70 2 118 10c52 8 72 36 60 54-30 14-110 16-148-2z" fill="#c0392b" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M112 10l6-10" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
  <path d="M100 150c-16-14-44-6-58 12 20 8 44 8 58-2 14 10 38 10 58 2-14-18-42-26-58-12z" fill="${INK}"/></svg>`;

export const SEAL = `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 4l9 8 12-3 4 12 12 4-3 12 8 9-8 9 3 12-12 4-4 12-12-3-9 8-9-8-12 3-4-12-12-4 3-12-8-9 8-9-3-12 12-4 4-12 12 3z" transform="translate(4 -3) scale(.9)" fill="#c0392b" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M26 44c6-14 12-14 15-4s8 8 14-6" fill="none" stroke="#fff6e0" stroke-width="6" stroke-linecap="round"/></svg>`;
