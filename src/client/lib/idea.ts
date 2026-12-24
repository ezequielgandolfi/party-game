import type { Act } from '../../games/idea/endings.ts';
import { ENDINGS } from '../../games/idea/endings.ts';
import type { MinigameId } from '../../games/idea/minigames.ts';
import type { Result } from '../../games/idea/view.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../tv/palette.ts';
import { avatarSvg, type Mood } from './avatar.ts';
import { h } from './dom.ts';

const eye = (x: number, y: number, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${INK}"/>`;
const line = (d: string, width = 4, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${INK}"/>`;

/** Drawings around the middle (0, 0), about 100 wide, to put inside a scene. */
export const IDEA = {
  bear: `<path d="M-34 52q-14-46 0-64h68q14 18 0 64z" fill="#7a4a24"/><ellipse cy="24" rx="20" ry="24" fill="#a9713e"/><circle cx="-26" cy="-46" r="12" fill="#5e3718"/><circle cx="26" cy="-46" r="12" fill="#5e3718"/>
    <circle cy="-24" r="33" fill="#7a4a24"/><ellipse cy="-12" rx="17" ry="13" fill="#d9ac74"/><ellipse cy="-19" rx="7" ry="5" fill="${INK}"/>${eye(-13, -32)}${eye(13, -32)}${line('M-8-7q8 7 16 0', 3.5)}
    <path class="idea-paw" d="M-34-4q-22 4-20 26 12 10 24-4zM34-4q22 4 20 26-12 10-24-4z" fill="#5e3718"/>`,
  goose: `<path d="M-44 20q4-24 34-22 22 0 26-14V-40q0-14 16-14t16 14v30Q48 40-4 42-44 42-44 20z" fill="${PAPER}"/><path d="M-30 18q22-12 40 2-16 18-40-2z" fill="#d9cdb4"/><path d="M46-46l22 8-22 6z" fill="#ff9a2e"/>
    ${dot(35, -42)}${line('M26-50l13 4', 4)}${line('M-10 42v14M8 42v14M-16 57h10M2 57h10', 4, '#ff9a2e')}`,
  shark: `<path d="M-60 6Q-20-30 46-8L64-30v60L46 14Q-10 40-60 6z" fill="#6d8296"/><path d="M-52 9Q-10 34 46 13-10 24-52 9z" fill="#dfe8ee"/><path d="M-10-14L6-46 20-12z" fill="#566a7d"/>${eye(-34, -4)}
    <path d="M-50 9l7 7 5-8 6 10 6-9 6 9 5-8" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  fin: `<path d="M-34 30Q-20-34 24-40 6-8 34 30z" fill="#566a7d"/><path d="M-34 30Q-24-6-6-20-14 6-14 30z" fill="#6d8296"/>`,
  wasp: `<ellipse cx="-10" cy="-26" rx="13" ry="24" transform="rotate(-18 -10 -26)" fill="#dff1ff" opacity=".9"/><ellipse cx="12" cy="-26" rx="13" ry="24" transform="rotate(18 12 -26)" fill="#dff1ff" opacity=".9"/><path d="M34 4l20 6-20 6z" fill="${INK}"/>
    <ellipse cx="4" cy="8" rx="36" ry="20" fill="${SUN}"/><path d="M-4-12h11v40H-4zM16-10h10v36H16z" fill="${INK}"/><circle cx="-24" cy="6" r="16" fill="${INK}"/>${eye(-30, 3, 6)}${eye(-18, 3, 6)}${line('M-36-8l9 5M-12-8l-8 5', 4, SUN)}`,
  toast: `<path d="M-30 32V-6q-14-4-10-18 5-14 40-14t40 14q4 14-10 18v38z" fill="#b8712c"/><path d="M-23 25v-34q-12-4-9-12 4-9 32-9t32 9q3 8-9 12v34z" fill="#f0c27a"/>${dot(-9, -2)}${dot(9, -2)}${line('M-6 10q6 6 12 0', 3.5)}`,
  toaster: `<rect x="-52" y="-28" width="104" height="66" rx="18" fill="#c9d3da"/><path d="M-34-34h68v10h-68z" fill="${INK}"/><rect x="-44" y="38" width="16" height="8" fill="${INK}"/><rect x="28" y="38" width="16" height="8" fill="${INK}"/><path d="M52-10h12v14H52z" fill="${TOMATO}"/>${line('M-20 6q20 12 40 0', 4)}${dot(-18, -8)}${dot(18, -8)}`,
  dynamite: `<g fill="${TOMATO}" stroke="#a92c1c" stroke-width="3"><rect x="-32" y="-26" width="20" height="66" rx="5"/><rect x="-10" y="-30" width="20" height="70" rx="5"/><rect x="12" y="-26" width="20" height="66" rx="5"/></g><path d="M-36-2h72v14h-72z" fill="${INK}"/>
    ${line('M0-30q0-14 12-14t12-10', 4, '#8a6a3a')}<g class="idea-spark"><path d="M24-68l4 9 9-3-4 9 8 5-10 2 1 10-8-6-7 7 0-10-10-1 8-6-5-8 9 2z" fill="${SUN}"/></g>`,
  balloon: `<path d="M0-52c26 0 38 18 38 38C38 10 14 26 0 32c-14-6-38-22-38-46 0-20 12-38 38-38z"/><path d="M-8 32H8L0 24z"/><path d="M-20-30q6-10 16-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
  piranha: `<path d="M34 0l24-22v44z" fill="#2f7d56"/><path d="M-6-28L8-46 22-26z" fill="#2f7d56"/><ellipse rx="40" ry="28" fill="#4bb37a"/><path d="M-38-2l16 2-14 14Q-40 6-38-2z" fill="${INK}"/><path d="M-37 0l5 6 4-6 5 6 2-6M-34 12l3-5 4 4 3-5" fill="#fff" stroke="#fff" stroke-width="2"/>${eye(-15, -10, 8)}${line('M-26-20l16 3', 4)}`,
  salmon: `<path d="M40 0l22-18v36z" fill="#d9694a"/><ellipse rx="46" ry="18" fill="#f08a68"/><path d="M-44 3Q0 22 44 3 0 12-44 3z" fill="#ffd0b8"/>${eye(-28, -4, 6)}${line('M-10-10q6 10 0 18M6-11q6 10 0 18M22-9q5 8 0 14', 3, '#d9694a')}`,
  tree: `<path d="M-7 30H7v24H-7z" fill="#6b4524"/><path d="M0-56L24-20H13L34 12H20L40 38H-40L-20 12H-34L-13-20H-24z" fill="#2c7a4b"/><path d="M0-56L12-38q-10 8-22 2zM-22-6q20 10 44 0l6 9q-26 10-56 0z" fill="#fff"/>`,
  dolphin: `<path d="M-64 8Q-40-30 10-24 44-20 62 12l20 4-14 8 2 18-16-16Q20 26-20 18-44 16-64 8z" fill="#5a9bd6"/><path d="M-56 8Q-30 20 20 18-20 26-56 8z" fill="#dff0ff"/><path d="M0-23L16-46 24-18z" fill="#3f7fb8"/>${eye(-34, -4, 5)}${line('M-58 6q10 6 18 2', 3)}`,
  marshmallow: `<path d="M-4 20H4v70h-8z" fill="#8a5a2c"/><rect x="-26" y="-26" width="52" height="48" rx="14" fill="#fffaf0"/><path d="M-26-8q26 10 52 0v-4q0-14-14-14h-24q-14 0-14 14z" fill="#fff"/>${dot(-9, -2)}${dot(9, -2)}${line('M-6 9q6 5 12 0', 3.5)}`,
  fire: `<g class="idea-flame"><path d="M0-52q30 34 34 62T0 44t-34-34q0-14 14-24-2 16 8 18Q-20-20 0-52z" fill="#ff7a2e"/><path d="M0-10q18 18 17 34T0 42t-17-18q0-12 17-34z" fill="${SUN}"/></g><path d="M-44 44l80-14 4 12-80 14zM44 44l-80-14-4 12 80 14z" fill="#6b4524"/>`,
  ball: `<circle r="28" fill="#4a5160"/><path d="M-18-10q8-12 20-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`,
  scissors: `<path d="M-6 0L34-46q10 6 6 16L6 8zM6 0l-40-46q-10 6-6 16L-6 8z" fill="#c9d3da" stroke="#8d9aa5" stroke-width="2"/><circle cy="0" r="4" fill="${INK}"/><g fill="none" stroke="${TOMATO}" stroke-width="10"><circle cx="-18" cy="30" r="14"/><circle cx="18" cy="30" r="14"/></g>`,
  button: `<rect x="-52" y="18" width="104" height="26" rx="8" fill="#4a5160"/><path d="M-52 22h104v8H-52z" fill="${SUN}"/><path d="M-36 18V0q0-22 36-22T36 0v18z" fill="#e23b26"/><path d="M-26-2q4-12 22-13" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`,
  pole: `<rect x="-11" y="-120" width="22" height="180" rx="6" fill="#9fc3dc"/><path d="M-11-60h22v14h-22zM-11-14h22V0h-22z" fill="#cfe6f5"/><path d="M-26 60h52v8h-52z" fill="#6f8ea6"/><g fill="#eafaff"><path d="M-11-30l-8 20h8zM11-80l8 22h-8zM11 20l7 18h-7z"/></g>`,
  house: `<path d="M-60-10L0-58 60-10z" fill="#a33b2a"/><rect x="-48" y="-12" width="96" height="66" fill="#e2b36a"/><rect x="-12" y="14" width="24" height="40" fill="#6b4524"/><rect x="-40" y="2" width="20" height="20" fill="${SKY}"/><rect x="20" y="2" width="20" height="20" fill="${SKY}"/><path d="M-64-8L0-60 64-8q-10 8-18-2-8 10-18 0-10 8-18-2-8 10-18 0-10 6-18-2-10 10-18 6-4 8-14 2z" fill="#fff"/>`,
  sick: `<path d="M-52 22q-4-16 18-18 4-20 28-14 22-14 36 6 24-2 24 18 4 22-26 22-14 10-34 4-44 4-46-18z" fill="#a8c93a"/><g fill="#ff9a2e"><circle cx="-18" cy="18" r="5"/><circle cx="14" cy="10" r="5"/><circle cx="28" cy="24" r="4"/></g><path d="M-6 24h12v6H-6z" fill="#d9603a"/>`,
  mustard: `<path d="M-22-14Q-20-30-8-32l4-22h8l4 22q12 2 14 18v58q0 8-22 8t-22-8z" fill="${SUN}"/><path d="M-22 0h44v28h-44z" fill="${PAPER}"/><path d="M-12 14q6-10 12 0t12 0" fill="none" stroke="#d99a00" stroke-width="5" stroke-linecap="round"/>`,
  sausage: `<path d="M-120 14Q-132-24-96-24H96q36 0 24 38-8 20-40 20H-80q-32 0-40-20z" fill="#f0c27a"/><path d="M-128-6q0-26 30-26H98q30 0 30 26T98 20H-98q-30 0-30-26z" fill="#c4532c"/><path d="M-104-22H96" fill="none" stroke="#e57a50" stroke-width="7" stroke-linecap="round"/>`,
  tap: `<path d="M-20-20h30q22 0 22 22v14H16V4q0-8-8-8h-28z" fill="#8d9aa5"/>`,
  piano: `<path d="M-52-30q0-14 14-14h42q14 0 16 14t16 14q16 0 16 14v18h-104z" fill="${INK}"/><path d="M-52 10h104v14h-104z" fill="#fff"/><path d="M-42 10h6v8h-6zM-28 10h6v8h-6zM-8 10h6v8h-6zM6 10h6v8H6zM20 10h6v8h-6zM36 10h6v8h-6z" fill="${INK}"/><path d="M-46 24h8v24h-8zM38 24h8v24h-8z" fill="#3a3550"/>`,
  hand: `<path d="M-16 46V14l-14-12q-6-8 2-12 6-2 14 6V-40q0-9 8-9t8 9v26q0-7 8-7t8 7v5q0-6 7-6t7 7v5q0-5 6-5t6 6v18q0 28-18 32v9z" fill="${PAPER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  basket: `<path d="M-48-14h96l-12 46q-36 10-72 0z" fill="#b8712c"/><path d="M-52-20h104v12h-104z" fill="#8a5a2c"/>${line('M-38 4h76M-34 18h68', 4, '#8a5a2c')}`,
  board: `<path d="M-40-6h16v44h-16zM-46-10H60q8 0 8 6t-8 6H-46z" fill="#e9eef2"/><path d="M-46 2H60v5H-46z" fill="${SKY}"/>`,
  cliff: `<path d="M-60 60V-10h84l14 12-6 14 14 12-8 16 8 16z" fill="#8a6a4a"/><path d="M-60-20h86l12 14H-60z" fill="#5aa04a"/>${line('M-6-6l8 16-8 12 6 14M18 2l-6 18', 3.5)}`,
  leak: `<path d="M-60-50H60v100H-60z" fill="#a0672f"/>${line('M-60-18H60M-60 16H60', 4, '#7a4a1c')}<circle r="13" fill="${INK}"/><path class="idea-jet" d="M-11 0Q-10-13 0-13T11 0L20 60H-20z" fill="${SKY}"/>`,
  bat: `<path d="M-6 40h12l9-78q0-14-15-14t-15 14z" fill="#d9a05a"/><path d="M-7 24H7v18H-7z" fill="${TOMATO}"/>`,
  star: `<path d="M0-22l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="${SUN}"/>`,
};
export type IdeaArt = keyof typeof IDEA;

export const heroArt = (look: number, size: number, mood: Mood = 'idle') =>
  avatarSvg(look).replace('<svg ', `<svg data-mood="${mood}" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size * 1.05}" `);

interface Place {
  sky: string;
  ground: string;
  /** In a box of 300x220, with the ground at 170. */
  back?: string;
  prop: IdeaArt;
  /** The colour of what covers people here. */
  goo?: string;
  eater?: 'bear' | 'shark' | 'piranha';
  /** People stand in it, so sinking makes sense. */
  water?: boolean;
}

const pines = (color: string) => `<path d="M20 172l22-70 22 70zM80 172l16-52 16 52zM228 172l20-64 20 64zM270 172l16-48 16 48z" fill="${color}"/>`;
const waves = '<path d="M0 172q18-14 37 0t38 0 37 0 38 0 37 0 38 0 37 0 38 0v50H0z" fill="#2f86c9"/>';
const SEA = { sky: '#9edcff', ground: '#2f86c9', back: waves, water: true };

export const PLACES: Record<MinigameId, Place> = {
  bear: { sky: '#bfe3c0', ground: '#4b8b3f', back: pines('#2f6b3c'), prop: 'bear', eater: 'bear' },
  scissors: { sky: '#ffd9a0', ground: '#c9603a', back: '<path d="M0 60h300v14H0z" fill="#f2553d"/><path d="M0 178h300M0 198h300" stroke="#fff6e0" stroke-width="4"/>', prop: 'scissors', goo: '#a92c1c' },
  button: { sky: '#46506a', ground: '#2f3648', back: '<path d="M0 40h300v8H0zM60 48v122M240 48v122" fill="#5b6786" stroke="#5b6786" stroke-width="6"/>', prop: 'button', goo: '#ffd873' },
  pole: { sky: '#cfe8f7', ground: '#fff', back: '<g fill="#fff"><circle cx="40" cy="40" r="5"/><circle cx="110" cy="70" r="4"/><circle cx="180" cy="30" r="5"/><circle cx="260" cy="60" r="4"/><circle cx="20" cy="110" r="4"/></g>', prop: 'pole' },
  duck: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M200 172V70h5v102z" fill="#fff"/><path d="M205 70l34 12-34 12z" fill="#f2553d"/>', prop: 'bear', eater: 'bear' },
  sharks: { ...SEA, prop: 'shark', eater: 'shark' },
  pool: { sky: '#cdeff5', ground: '#e9d9b8', back: '<path d="M150 178h150v50H130z" fill="#3fb4e0"/><path d="M0 60h300" stroke="#fff" stroke-width="10" stroke-dasharray="20 14"/>', prop: 'board', water: true },
  wasps: { sky: '#ffe9ad', ground: '#8fbf4d', back: '<circle cx="250" cy="46" r="26" fill="#fff6e0"/>', prop: 'wasp' },
  avalanche: { sky: '#a9cfe8', ground: '#fff', back: '<path d="M60 172L170 30l130 142z" fill="#7f9db3"/><path d="M170 30l38 42-24 10-14-8-20 14-18-10z" fill="#fff"/>', prop: 'house', goo: '#fff' },
  sick: { sky: '#f7d3dc', ground: '#b98a63', back: '<path d="M0 150h300v22H0z" fill="#fff6e0"/>', prop: 'sick', goo: '#a8c93a' },
  mustard: { sky: '#bfe8f5', ground: '#d94f3a', back: '<path d="M0 172h60v50H0zM120 172h60v50h-60zM240 172h60v50h-60z" fill="#fff6e0"/>', prop: 'mustard', goo: '#ffc63a' },
  toast: { sky: '#ffe3c2', ground: '#8a5a3a', back: '<path d="M0 0h300v90H0z" fill="#fff0d9"/><path d="M0 90h300M75 0v90M150 0v90M225 0v90" stroke="#e8cfae" stroke-width="4"/>', prop: 'toaster' },
  edge: { sky: '#9fd3f2', ground: '#7a5c3e', back: '<path d="M190 222V160l30-10h80v72z" fill="#9fd3f2"/><path d="M0 164h196v12H0z" fill="#5aa04a"/>', prop: 'cliff', water: true },
  dynamite: { sky: '#ffcf8f', ground: '#a4622f', back: '<path d="M210 172v-70q0-14 14-14t14 14v26h14v-16q0-8 8-8t8 8v30h-30v30z" fill="#4c8a4a"/>', prop: 'goose' },
  balloons: { sky: '#a7dcff', ground: '#6cb04a', back: '<g fill="#fff" opacity=".9"><ellipse cx="60" cy="40" rx="34" ry="12"/><ellipse cx="210" cy="30" rx="40" ry="14"/></g>', prop: 'balloon' },
  fish: { ...SEA, sky: '#c5efe6', prop: 'piranha', eater: 'piranha' },
  leaks: { ...SEA, sky: '#7a4a1c', back: `<path d="M0 50h300M0 100h300M0 150h300" stroke="#5b3512" stroke-width="5"/>${waves}`, prop: 'leak', eater: 'piranha' },
  dive: { sky: '#a7dcff', ground: '#b9b3a6', back: '<path d="M170 178h130v50H156z" fill="#3fb4e0"/>', prop: 'board' },
  marshmallow: { sky: '#26305a', ground: '#2f4a33', back: `${pines('#1d3327')}<g fill="#fff6e0"><circle cx="40" cy="30" r="3"/><circle cx="150" cy="22" r="3"/><circle cx="210" cy="54" r="3"/></g>`, prop: 'fire' },
  hammer: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 172h300" stroke="#fff" stroke-width="6"/><path d="M-20 210q160-50 340 0" fill="none" stroke="#fff" stroke-width="4"/>', prop: 'ball' },
  salmon: { ...SEA, sky: '#bfe3c0', back: `${pines('#2f6b3c')}${waves}`, prop: 'salmon', eater: 'bear' },
  downhill: { sky: '#bfe0f5', ground: '#fff', back: '<path d="M0 172L80 90l60 82zM170 172l70-96 60 96z" fill="#dbeaf3"/>', prop: 'tree', goo: '#fff' },
  piano: { sky: '#c9c3e6', ground: '#6b6780', back: '<path d="M16 172V60h60v112zM224 172V40h60v132z" fill="#a39ccb"/><path d="M30 76h12v14H30zM52 76h12v14H52zM30 106h12v14H30zM52 106h12v14H52zM240 58h12v14h-12zM260 58h12v14h-12zM240 90h12v14h-12zM260 90h12v14h-12z" fill="#ffc63a"/>', prop: 'piano' },
  dolphin: { ...SEA, prop: 'dolphin', eater: 'shark' },
};

const SMOKE = '<g fill="#8b8794"><circle cx="-20" cy="0" r="14"/><circle cx="4" cy="-12" r="18"/><circle cx="24" cy="2" r="13"/></g>';
const BLAST = `<path d="M0-90l18 44 42-28-12 48 50 0-40 28 34 36-50-6 2 50-34-36-28 42-10-50-46 20 22-44-50-12 46-22-32-40 50 12z" fill="${SUN}"/><path d="M0-50l10 26 24-14-8 26 28 2-24 14 18 20-28-4 0 28-20-20-16 24-6-28-26 10 14-24-28-8 26-12-18-22 28 8z" fill="${TOMATO}"/>`;
const ICE = '<path d="M-52-56l12-10h92v112l-12 12h-92z" fill="#bfe9ff" opacity=".72"/><path d="M-40-40l22-14M-40-20l44-28" stroke="#fff" stroke-width="7" stroke-linecap="round"/>';
const goo = (color: string) => `<path d="M-60 60q-10-40 10-54-4-34 24-38 10-26 34-14 30-10 34 20 26 10 16 40 14 20 4 46z" fill="${color}"/><g><circle cx="-14" cy="-4" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="16" cy="-4" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="-14" cy="-4" r="5" fill="${INK}"/><circle cx="16" cy="-4" r="5" fill="${INK}"/></g>`;
const DAZED = `${line('M-34 0q34-20 68 0', 3, SUN)}<g transform="translate(-34 0) scale(.7)">${IDEA.star}</g><g transform="translate(0 -12) scale(.8)">${IDEA.star}</g><g transform="translate(34 0) scale(.7)">${IDEA.star}</g>`;
const BOLTS = `<path d="M-54-50l22 26-12 4 24 30-34-24 12-6zM54-50L32-24l12 4-24 30 34-24-12-6z" fill="${SUN}"/>`;
const STINGS = `<g fill="${TOMATO}"><circle cx="-26" cy="-30" r="9"/><circle cx="28" cy="-14" r="10"/><circle cx="-14" cy="26" r="9"/><circle cx="20" cy="34" r="7"/></g>`;
const HEARTS = `<g fill="${PINK}"><path d="M-30-40c-8-10-22 0-12 12l12 12 12-12c10-12-4-22-12-12z"/><path d="M34-54c-7-9-19 0-10 10l10 10 10-10c9-10-3-19-10-10z"/></g>`;
const SPLASH = `<path d="M-46 30q-14-40-30-44 34 0 44 30 0-50 32-66-14 40 6 64 8-34 44-36-24 16-24 52z" fill="#8fd4ff"/>`;
const TONGUE = `<path d="M-58-7H46q10 0 10 7t-10 7H-58z" fill="${PINK}"/>`;

/** What appears on top of the hero in each accident. */
const OVER: Partial<Record<Act, string>> = {
  burnt: SMOKE, boom: BLAST, frozen: ICE, slip: DAZED, zapped: BOLTS, swollen: STINGS, hugged: HEARTS, sink: SPLASH, stuck: TONGUE,
  away: IDEA.star, eaten: `<path d="M-44-26h88v44H8L-8 36V18h-36z" fill="${PAPER}"/><text y="6" font-family="Chango" font-size="24" fill="${INK}" text-anchor="middle">BURP</text>`,
};

const art = (cls: string, content: string) => h(`div.${cls}`, { html: `<svg viewBox="-60 -60 120 120">${content}</svg>` });

/** One player in one danger. Everything is in `em`, so the font size decides how big it is. */
export function ideaPanel(kind: MinigameId, look: number) {
  const place = PLACES[kind];
  const hero = h('div.avatar.idea-hero', { html: avatarSvg(look) });
  const over = h('div.idea-over');
  const prop = art('idea-prop', kind === 'balloons' ? `<g fill="${TOMATO}">${IDEA.balloon}</g>` : IDEA[place.prop]);
  const el = h('div.idea-panel', { 'data-kind': kind },
    h('div.idea-back', { html: `<svg viewBox="0 0 300 220" preserveAspectRatio="none"><path d="M0 0h300v220H0z" fill="${place.sky}"/><path d="M0 170h300v50H0z" fill="${place.ground}"/>${place.back ?? ''}</svg>` }),
    prop, hero, over,
    place.water && h('div.idea-water', { html: '<svg viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 14Q18 0 37 14t38 0 37 0 38 0 37 0 38 0 37 0 38 0v50H0z" fill="#2f86c9"/></svg>' }));
  let shown = '';
  return {
    el,
    /** Without a result, the danger is still there. */
    show(result: Result | undefined, ending: number, danger: boolean) {
      const key = result ? `${result}${ending}` : danger ? 'danger' : 'calm';
      if (key === shown) return;
      shown = key;
      const act = result && result !== 'win' ? ENDINGS[kind].accidents[ending][0] : undefined;
      el.dataset.state = result === 'win' ? 'saved' : act ? 'accident' : danger ? 'danger' : 'calm';
      el.dataset.act = act ?? '';
      hero.dataset.mood = result === 'win' ? 'happy' : act ? 'sad' : danger ? 'panic' : 'idle';
      if (act === 'eaten') prop.innerHTML = `<svg viewBox="-60 -60 120 120">${IDEA[place.eater ?? 'bear']}</svg>`;
      else if (act === 'hugged') prop.innerHTML = `<svg viewBox="-60 -60 120 120">${IDEA.bear}</svg>`;
      const drawing = act === 'covered' ? goo(place.goo ?? PAPER) : act && OVER[act];
      over.innerHTML = drawing ? `<svg viewBox="-60 -60 120 120">${drawing}</svg>` : result === 'win' ? `<svg viewBox="-60 -60 120 120"><g transform="translate(40 -44) scale(.9)">${IDEA.star}</g><g fill="${MINT}"><circle cx="-46" cy="-40" r="6"/><circle cx="-54" cy="6" r="4"/></g></svg>` : '';
    },
  };
}

export const endingText = (kind: MinigameId, result: Result, ending: number) =>
  result === 'win' ? ENDINGS[kind].saved[ending] : ENDINGS[kind].accidents[ending][1];
