import type { Card, Dept } from '../../games/directors/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const GOLD = '#e0ae45';
const RED = '#d8432c';

export const DEPT_COLOR: Record<Dept, string> = {
  marketing: '#ff8fb8', accounts: '#5fd0a8', legal: '#b79bff', research: '#6fc3ff', catering: '#ffb44a', security: '#ff7a62',
};

const BADGES: Record<Dept, string> = {
  marketing: `<path d="M16 27h9l19-10v30L25 37h-9z" fill="${PAPER}"/><path d="M21 38l4 11h6l-4-11" fill="${PAPER}"/><path d="M49 25l5-3M50 32h6M49 39l5 3" fill="none"/>`,
  accounts: `<rect x="18" y="13" width="28" height="38" rx="4" fill="${PAPER}"/><path d="M23 18h18v8H23z" fill="${INK}"/><path d="M25 33h2M32 33h2M39 33h2M25 39h2M32 39h2M39 39h2M25 45h2M32 45h2" stroke-width="4" fill="none"/>`,
  legal: `<path d="M32 13v34M22 49h20M14 20h36" fill="none"/><path d="M7 36l8-16 8 16q-8 8-16 0zM41 36l8-16 8 16q-8 8-16 0z" fill="${PAPER}"/>`,
  research: `<path d="M26 13h12M28 13v13L16 45q-2 6 5 6h22q7 0 5-6L36 26V13" fill="${PAPER}"/><path d="M22 38h20l5 8q1 4-4 4H21q-5 0-4-4z" fill="#3fa36f"/><circle cx="29" cy="43" r="2" fill="${PAPER}"/><circle cx="37" cy="46" r="1.6" fill="${PAPER}"/>`,
  catering: `<path d="M12 42q0-22 20-22t20 22z" fill="${PAPER}"/><path d="M8 43h48v6H8z" fill="${GOLD}"/><circle cx="32" cy="16" r="4" fill="${GOLD}"/><path d="M20 36q2-8 8-10" fill="none"/>`,
  security: `<path d="M22 29v-7q0-10 10-10t10 10v7" fill="none" stroke-width="5"/><rect x="15" y="28" width="34" height="24" rx="4" fill="${PAPER}"/><circle cx="32" cy="38" r="4" fill="${INK}"/><path d="M32 40v6" stroke-width="4"/>`,
};

export const badge = (dept: Dept) => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${DEPT_COLOR[dept]}" stroke="${INK}" stroke-width="3"/>
  <g stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${BADGES[dept]}</g></svg>`;

const eyes = (x: number, y: number, r: number) => [x - r * 1.2, x + r * 1.2]
  .map((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff" stroke="none"/><circle cx="${cx}" cy="${y + r * 0.1}" r="${r * 0.45}" fill="${INK}" stroke="none"/>`).join('');
const cousin = (x: number, color: string, hat: string) => `<g transform="translate(${x} 0)"><path d="M-26 118q0-32 26-32t26 32z" fill="#3b4270"/><path d="M-7 87l7 12 7-12z" fill="${RED}"/>
  <circle cy="60" r="27" fill="${color}"/>${eyes(0, 55, 8)}<path d="M-18 72q9-9 18-1 9-8 18 1-9 7-18 1-9 6-18-1z" fill="${INK}"/>${hat}</g>`;

/** Drawings for a 160x120 box. */
const PICTURES: Record<Card, string> = {
  takeover: `<path d="M44 14h50q8 0 8 8v46H36V22q0-8 8-8z" fill="#7b3f3a"/><path d="M48 24h42v32H48z" fill="#98534a"/><path d="M30 66h78v14H30z" fill="#7b3f3a"/><path d="M68 80v18M46 106l22-10 22 10" fill="none" stroke-width="6"/>
    <g class="drc-grab"><path d="M160 34h-30v36h30z" fill="#3b4270"/><path d="M132 38h-9v28h9z" fill="${PAPER}"/><path d="M124 40h-24q-10 0-10 8 0 5 6 5-8 4-3 10 4 5 10 4 6 4 20 1z" fill="#ffc98f"/></g>`,
  cousin: `${cousin(48, '#ffc98f', '<path d="M-27 46q4-22 27-22t27 22z" fill="#5a3d25"/>')}${cousin(112, '#ffc98f', '<path d="M-31 42h62M-20 41V16h40v25z" fill="#5a3d25"/>')}<path d="M70 20h20M84 13l8 7-8 7M76 13l-8 7 8 7" fill="none" stroke-width="4"/>`,
  veto: `<path d="M38 12h64l20 20v78H38z" fill="${PAPER}"/><path d="M50 34h46M50 48h58M50 62h58M50 76h34" stroke-width="4" opacity=".3"/><g transform="rotate(-12 80 66)"><rect x="18" y="44" width="124" height="44" rx="6" fill="${PAPER}" stroke="${RED}" stroke-width="7"/>
    <text x="80" y="79" font-family="Chango" font-size="35" text-anchor="middle" fill="${RED}" stroke="none">VETO</text></g>`,
  scandal: `<path d="M22 14h104v92H34q-12 0-12-12z" fill="${PAPER}"/><path d="M126 34h14v60q0 12-12 12h-94" fill="#d9ccae"/><text x="74" y="40" font-family="Chango" font-size="18" text-anchor="middle" fill="${RED}" stroke="none">SHOCK!</text>
    <path d="M32 48h40v36H32z" fill="#b9c4cf"/><circle cx="52" cy="65" r="11" fill="#ffc98f"/><path d="M39 84q2-10 13-10t13 10z" fill="${INK}"/><path d="M42 61h20v6H42z" fill="${INK}"/><path d="M80 52h36M80 62h36M80 72h30M80 82h36M32 94h84" stroke-width="4" opacity=".35"/>`,
  press: `<path d="M20 100h120" stroke-width="5"/><path d="M28 98V78h18v20zM58 98V62h18v36zM88 98V44h18v54z" fill="#5fd0a8"/><path d="M24 62Q66 54 118 20" fill="none" stroke="${RED}" stroke-width="8"/><path d="M98 14l30-2-8 28z" fill="${RED}"/>
    <path d="M132 58l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="${GOLD}"/>`,
  leak: `<path d="M24 26h112v66H24z" fill="${PAPER}"/><path d="M24 26l56 40 56-40" fill="#f0e2c0"/><circle cx="80" cy="64" r="12" fill="${RED}"/><g fill="#6fc3ff"><path d="M44 92v10q0 6 5 6t5-6V92zM70 92v18q0 6 6 6t6-6V92zM104 92v8q0 6 5 6t5-6v-8z"/></g>`,
};
export const picture = (card: Card) => `<svg viewBox="0 0 160 120" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${PICTURES[card]}</g></svg>`;

export const ENVELOPE = `<svg viewBox="0 0 120 80" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M20 6h80v40H20z" fill="#7fd6a6"/><circle cx="60" cy="22" r="9" fill="#e9fbe9"/>
  <path d="M6 24l54 32 54-32v50H6z" fill="#d9b27c"/><path d="M6 74l40-28M114 74L74 46" fill="none"/><path d="M6 24l14-10M114 24l-14-10" fill="none"/></g></svg>`;

/** A different scribble for each seat. */
export const SCRIBBLES = [
  'M6 30q12-28 18-6t14-8 12 16 16-22 10 20 18-10 20 4', 'M8 24h20l-14 14 30-24-8 24 26-20-4 20 18-14q10 14 32-4', 'M6 34q30-50 26-10t20-10 14 6q14-24 22-4t26-6',
  'M8 16q4 30 16 8t14 10 16-22 12 24 16-18 34 8', 'M6 28c20-30 34 20 14 10s30-32 30-6 24-20 28-4 18-10 34-4', 'M8 36L22 8l10 26 12-22 6 22q14-26 24-6t14-6l28 6',
];
export const scribble = (i: number) => `<svg viewBox="0 0 126 44" aria-hidden="true"><path d="${SCRIBBLES[i % SCRIBBLES.length]}" fill="none" stroke="#2c3f8f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>`;
