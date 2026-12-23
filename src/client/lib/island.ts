import type { Deed, ItemId, Job, Weather } from '../../games/island/view.ts';
import { h } from './dom.ts';
import './island.css';

const INK = '#1d1a2f';
const line = (d: string, color = INK, width = 5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
const ball = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="4.5"/>`;
const dot = (x: number, y: number, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;

const FISH = `${shape('M12 50Q34 20 66 44L90 26q-6 24 0 48L66 56Q34 80 12 50z', '#5cb8ff')}${line('M46 38q8 12 0 24')}<circle cx="29" cy="46" r="7" fill="#fff"/>${dot(29, 47, 3.5)}${line('M16 57q6 4 11 1', INK, 3.5)}`;
const DROP = `${shape('M50 8Q80 46 80 64a30 28 0 0 1-60 0Q20 46 50 8z', '#4aa8e8')}${line('M34 62q0 14 14 17', '#fff', 6)}`;
const LOG = `${shape('M20 34h58q14 0 14 17T78 68H20z', '#a8683a')}<ellipse cx="21" cy="51" rx="13" ry="17" fill="#e8c48e" stroke="${INK}" stroke-width="4.5"/><ellipse cx="21" cy="51" rx="5" ry="8" fill="none" stroke="#a8683a" stroke-width="3"/>${line('M46 45h24M54 58h22', '#6b3f22', 4)}`;
const WRECK = `${shape('M10 58l66-20 14 14q-8 28-22 34H28Q14 76 10 58z', '#8a5a33')}${line('M20 66l62-18')}${line('M44 48L34 10M36 18l26 6-22 14', INK, 5)}${shape('M36 14l26 10-20 14z', '#fff6e0')}${ball(40, 70, 5, '#bfe3ff')}${ball(58, 65, 5, '#bfe3ff')}`;
const NUT = `${ball(50, 52, 34, '#7a4a28')}${line('M28 34q10-12 24-10M24 60q4 14 16 18M66 78q10-6 12-16', '#a8683a', 4)}${dot(40, 46, 5)}${dot(60, 46, 5)}<ellipse cx="50" cy="62" rx="6" ry="7" fill="${INK}"/>`;

const ITEM_ART: Record<ItemId, string> = {
  bottle: `${shape('M40 10h20v16q14 8 14 24v38q0 6-6 6H32q-6 0-6-6V50q0-16 14-24z', '#bfe3ff')}<path d="M29 54h42v34q0 4-4 4H33q-4 0-4-4z" fill="#4aa8e8"/>${shape('M38 6h24v12H38z', '#f2553d')}${line('M36 62v18', '#fff')}`,
  sardines: `${shape('M8 40q0-14 14-14h56q14 0 14 14v24q0 14-14 14H22Q8 78 8 64z', '#c4ccd8')}${shape('M18 42q0-7 7-7h50q7 0 7 7v20q0 7-7 7H25q-7 0-7-7z', '#ffc63a')}${[32, 50, 68].map((x) => shape(`M${x - 6} 40q6-6 12 0v20l4 8h-20l4-8z`, '#5cb8ff') + dot(x, 45, 2.5)).join('')}${line('M78 26q12-14-2-16')}`,
  coconut: NUT,
  basket: `${line('M22 46Q24 10 50 10t28 36', '#8a5a33', 8)}${ball(34, 40, 13, '#f2553d')}${ball(58, 38, 14, '#ffc63a')}${shape('M54 40q14-26 28-24-2 18-18 28z', '#3fc7a0')}${shape('M10 46h80l-10 42H20z', '#c98a4b')}${line('M14 60h72M18 74h64M36 48l3 38M64 48l-3 38', '#7a4a28', 4)}`,
  barrel: `${shape('M24 14h52q12 36 0 74H24q-12-38 0-74z', '#a8683a')}<ellipse cx="50" cy="15" rx="26" ry="8" fill="#4aa8e8" stroke="${INK}" stroke-width="4.5"/>${line('M19 36h62M19 68h62', '#5b6277', 7)}${line('M40 40v26M60 40v26', '#6b3f22', 4)}`,
  door: `<g transform="rotate(-14 50 50)">${shape('M26 8h48v84H26z', '#a0522d')}${line('M34 18h14v26H34zM54 18h12v26H54zM34 54h14v28H34zM54 54h12v28H54z', '#5e2c12', 4)}${ball(68, 50, 4, '#ffc63a')}</g>${line('M4 84q12-10 24 0t24 0 24 0 20 0', '#4aa8e8', 7)}`,
  mattress: `${shape('M6 44q0-10 10-10h68q10 0 10 10v16q0 10-10 10H16Q6 70 6 60z', '#ff8fb8')}${line('M30 34v36M50 34v36M70 34v36', '#c44a78', 5)}${line('M4 82q12-8 24 0t24 0 24 0 20 0', '#4aa8e8', 6)}${ball(90, 34, 5, '#fff')}`,
  axe: `<g transform="rotate(28 50 50)">${shape('M45 14h10v80H45z', '#a8683a')}${shape('M42 16h18q8 12 28 14v18q-20 0-28 10H42z', '#c4ccd8')}</g>`,
  rod: `${line('M14 90L78 10', '#a8683a', 8)}${ball(28, 74, 9, '#f2553d')}${line('M78 10q14 20 6 48', INK, 3)}${line('M84 58q2 12-8 10', '#5b6277', 4)}<g transform="translate(58 58) scale(.36)">${FISH}</g>`,
  umbrella: `${line('M50 8v70q0 14 14 12t10-12', '#8a5a33', 6)}${shape('M8 30q8 34 42 34t42-34q-10 8-16 0-8 10-16 0-10 10-20 0-8 10-16 0-6 8-16 0z', '#9b6bf2')}${line('M24 14v8M76 12v8M36 6v6', '#4aa8e8', 5)}`,
  boots: `${shape('M18 12h24v44q14 4 14 22H18z', '#3fc7a0')}${shape('M52 18h24v42q16 4 16 24H52z', '#3fc7a0')}${line('M18 78h38M52 84h40', INK, 7)}${line('M18 24h24M52 30h24', '#fff', 5)}`,
  torch: `<path d="M56 40L98 14v62z" fill="#ffe28a"/>${shape('M8 40h34l14-10v34L42 54H8z', '#f2553d')}${line('M20 40v14', INK, 4)}${ball(31, 47, 4, '#fff')}`,
  map: `${shape('M8 22l28-10 28 10 28-10v66L64 88 36 78 8 88z', '#f3e2b3')}${line('M36 12v66M64 22v66', '#c9ae72', 4)}${line('M20 66q10-20 20-14t18-14', '#5b6277', 4)}${line('M66 34l14 14M80 34L66 48', '#f2553d', 7)}`,
  barometer: `${ball(50, 50, 40, '#c98a4b')}${ball(50, 50, 29, '#fff6e0')}${line('M30 58a21 21 0 0 1 40 0', '#8d95a8', 5)}${line('M50 52L66 34', '#f2553d', 6)}${dot(50, 52, 5)}${line('M44 70h12', INK, 4)}`,
  radio: `${line('M66 32L84 6', '#5b6277', 5)}${shape('M10 32h80v52H10z', '#f2553d')}${ball(34, 58, 16, '#fff6e0')}${line('M26 52h16M24 58h20M26 64h16', INK, 3)}${shape('M58 42h24v12H58z', '#ffe28a')}${ball(63, 68, 5, '#fff')}${ball(77, 68, 5, '#fff')}`,
  megaphone: `${shape('M12 40h20L74 14v66L32 58H12z', '#ffc63a')}${shape('M22 58h14l6 28H28z', '#f2553d')}${line('M84 30l10-6M86 47h12M84 64l10 6', '#f2553d', 6)}`,
  whistle: `${shape('M30 30h60v18H66a26 26 0 1 1-36-18z', '#ffc63a')}${ball(42, 58, 11, '#fff6e0')}${dot(42, 58, 5)}${line('M20 22L10 12M34 16l-2-12M8 36L-2 32', '#f2553d', 5)}`,
  pan: `${line('M62 62L92 92', '#8a5a33', 11)}${ball(42, 42, 34, '#3a4152')}${ball(42, 42, 24, '#565f75')}${shape('M28 42q0-14 16-12t14 14-16 10-14-12z', '#fff')}${ball(44, 41, 6, '#ffc63a')}`,
  hat: `${shape('M22 58q-14-34 28-44 42 10 28 44z', '#fff6e0')}${shape('M18 56h64v14H18z', '#2d3a66')}${shape('M12 72q38-12 76 0-8 14-38 14T12 72z', INK)}<path d="M50 24v24M42 32h16M40 42q10 12 20 0" fill="none" stroke="#e0a82e" stroke-width="5" stroke-linecap="round"/>`,
  ring: `<path d="M50 40a34 22 0 1 0 .1 0zm0 14a14 8 0 1 1-.1 0z" fill="#ffc63a" fill-rule="evenodd" stroke="${INK}" stroke-width="4.5"/>${shape('M58 46q-10-34 14-36 20 2 16 22-6 14-14 18z', '#ffc63a')}${shape('M88 22l12 4-12 8z', '#ff9a3c')}${dot(78, 22, 4)}`,
  banana: `${shape('M22 14q-4 58 56 66 14-2 12-10Q48 62 36 12q-6-8-14 2z', '#ffd84a')}${line('M34 22q8 38 48 52', '#c99a10', 4)}${line('M24 12l6-6', '#6b3f22', 8)}`,
  parrot: `${shape('M36 88Q14 50 34 24q14-18 32-8 14 10 10 32-2 26-22 40z', '#f2553d')}${shape('M40 46q18 6 14 38-20-8-14-38z', '#5cb8ff')}${ball(56, 28, 10, '#fff')}${dot(58, 29, 4)}${shape('M68 24q18 0 14 20-8-4-14-6z', '#ffc63a')}${line('M20 92h60', '#8a5a33', 7)}`,
  coffee: `${shape('M16 10h62v20H60v36h18v22H16z', '#5b6277')}${shape('M42 40h26l-4 24H46z', '#fff6e0')}<path d="M45 50h20l-3 12H48z" fill="#6b3f22"/>${ball(28, 22, 5, '#f2553d')}${ball(42, 22, 5, '#8d95a8')}${line('M78 80q18 4 14-16', INK, 4)}${line('M88 62v-8M96 62v-8', INK, 4)}`,
  ukulele: `<g transform="rotate(38 50 50)">${shape('M45 0h10v46H45z', '#6b3f22')}${shape('M50 40q18-2 16 14 14 8 8 24-8 16-24 16T26 78q-6-16 8-24-2-16 16-14z', '#c98a4b')}${ball(50, 64, 8, INK)}${line('M48 2v82M53 2v82', '#fff6e0', 1.5)}${line('M40 82h20', INK, 5)}</g>`,
};

const svg = (art: string, box = '-4 -4 108 104') => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
const icon = (art: string) => h('i.isl-icon', { html: svg(art) });
export const itemArt = (id: ItemId) => icon(ITEM_ART[id]);

export const SUPPLY = { food: FISH, water: DROP, wood: LOG };
export const supplyIcon = (what: keyof typeof SUPPLY) => icon(SUPPLY[what]);

const JOBS: Record<Job, string> = { fish: FISH, water: DROP, wood: LOG, wreck: WRECK };
export const jobArt = (job: Job) => icon(JOBS[job]);

const CLOUD = 'M24 70a18 18 0 0 1 2-36 24 22 0 0 1 44-6 20 21 0 0 1 8 42z';
const SKY: Record<Weather | 'storm', string> = {
  sun: `${line('M50 6v10M50 84v10M6 50h10M84 50h10M19 19l7 7M74 74l7 7M19 81l7-7M74 26l7-7', '#f0951f', 7)}${ball(50, 50, 25, '#ffc63a')}`,
  cloud: `${ball(66, 32, 18, '#ffc63a')}${shape(CLOUD, '#fff')}`,
  rain: `${shape(CLOUD, '#b9c6d8')}${line('M30 80l-5 12M50 80l-5 12M70 80l-5 12', '#4aa8e8', 7)}`,
  storm: `${shape(CLOUD, '#4b5272')}${shape('M52 58L36 82h12l-6 18 24-28H54l8-14z', '#ffc63a')}`,
};
export const skyIcon = (what: Weather | 'storm') => icon(SKY[what]);

const CRAB = `${line('M22 66l-14 10M24 76l-10 14M78 66l14 10M76 76l10 14', '#b5321c', 6)}${line('M26 52Q8 44 16 28M74 52q18-8 10-24', '#b5321c', 7)}${shape('M4 24q2-16 18-14l-6 10 10 4q-8 10-22 0zM96 24q-2-16-18-14l6 10-10 4q8 10 22 0z', '#f2553d')}<ellipse cx="50" cy="64" rx="32" ry="22" fill="#f2553d" stroke="${INK}" stroke-width="4.5"/>${ball(40, 42, 8, '#fff')}${ball(60, 42, 8, '#fff')}${dot(41, 43)}${dot(59, 43)}${line('M40 70q10 8 20 0', INK, 4)}`;
const DEED_ART: Record<Deed, string> = { basket: ITEM_ART.basket, drift: LOG, crab: CRAB, squall: SKY.storm, nut: NUT };
export const deedArt = (deed: Deed) => icon(DEED_ART[deed]);
