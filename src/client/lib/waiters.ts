import { COLORS } from '../../games/waiters/view.ts';
import { cellsOf, type CardKind, type Place } from '../../games/waiters/world.ts';
import { avatarSvg } from './avatar.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';

/** Cells are 100 x 100 in all of this art. */
const cell = (x: number, y: number, art: string) => `<g transform="translate(${x * 100} ${y * 100})">${art}</g>`;
const box = (view: string, art: string) => `<svg viewBox="${view}" aria-hidden="true">${art}</svg>`;

const ICONS: Record<CardKind, string> = {
  f1: '', f2: '', f3: '',
  b1: `<path d="M30 54L10 32h12V8h16v24h12z" fill="#b8447a"/>`,
  left: `<path d="M50 54V36Q50 20 34 20H26" fill="none" stroke="#1f6fb0" stroke-width="11"/><path d="M28 4v32L6 20z" fill="#1f6fb0"/>`,
  right: `<path d="M10 54V36Q10 20 26 20h8" fill="none" stroke="#1f6fb0" stroke-width="11"/><path d="M32 4v32l22-16z" fill="#1f6fb0"/>`,
  around: `<path d="M46 54V28Q46 10 30 10T15 28v6" fill="none" stroke="#1f6fb0" stroke-width="11"/><path d="M0 32h30L15 54z" fill="#1f6fb0"/>`,
  turbo: `<path d="M30 2l20 24H39v14H21V26H10z" fill="#a82412"/><path d="M20 43h7l-4 14zM33 43h7l-3 14z" fill="#f2553d"/><path d="M27 43h6l-3 17z" fill="#fff"/>`,
  dance: `<path d="M22 44V12l28-6v32" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="15" cy="46" rx="10" ry="8" fill="${INK}"/><ellipse cx="43" cy="40" rx="10" ry="8" fill="${INK}"/><path d="M19 12l34-8v9l-34 8z" fill="${INK}"/>`,
  horn: `<path d="M4 24h12L38 8v44L16 38H4z" fill="${INK}"/><path d="M45 20q7 10 0 20M52 12q12 18 0 36" fill="none" stroke="#a82412" stroke-width="5" stroke-linecap="round"/>`,
};
for (const n of [1, 2, 3]) {
  const heads = Array.from({ length: n }, (_, i) => `<path d="M30 ${6 + i * 14}l20 18H10z" fill="#12694f" stroke="#8fe0c6" stroke-width="3"/>`).reverse().join('');
  ICONS[`f${n}` as CardKind] = `<path d="M23 ${20 + (n - 1) * 14}h14V56H23z" fill="#12694f"/>${heads}`;
}
export const cardIcon = (kind: CardKind) => box('0 0 60 60', ICONS[kind]);

const soupIn = (soup: number) => (soup ? `<circle r="${[0, 8, 12, 16][soup]}" fill="#f08a24"/><circle cx="-4" cy="-3" r="3" fill="#ffd873"/>${soup > 1 ? '<circle cx="5" cy="4" r="2.6" fill="#6fae3a"/>' : ''}` : '<path d="M-7-7L7 7M7-7L-7 7" stroke="#b9a98a" stroke-width="4" stroke-linecap="round"/>');
const bowlTop = (soup: number) => `<circle r="22" fill="${INK}"/><circle r="20" fill="#fff"/><circle r="17" fill="#e2d6bd"/>${soupIn(soup)}`;
export const bowl = (soup: number) => box('-24 -24 48 48', bowlTop(soup));

/** The part of a robot that turns, looking up. The bowl is in front. */
export function chassis(seat: number, soup: number) {
  const tread = (x: number) => `<rect x="${x - 9}" y="-28" width="18" height="74" rx="8" fill="${INK}"/>${[-18, -6, 6, 18, 30].map((y) => `<path d="M${x - 6} ${y}h12" stroke="#6b6880" stroke-width="4"/>`).join('')}`;
  return `${tread(-37)}${tread(37)}<path d="M-14-26l-5-12h38l-5 12z" fill="#8d97a8" stroke="${INK}" stroke-width="3"/>
    <path d="M-30-14q0-12 12-12h36q12 0 12 12v46q0 12-12 12h-36q-12 0-12-12z" fill="${COLORS[seat]}" stroke="${INK}" stroke-width="4"/>
    <circle class="wt-lamp" cx="-21" cy="-18" r="5" fill="#fff"/><circle class="wt-lamp" cx="21" cy="-18" r="5" fill="#fff"/>
    <g transform="translate(0 -39)"><g class="wt-bowl">${bowlTop(soup)}</g></g>`;
}

/** Norbert's cleaning robot. */
export const mopArt = `<g class="wt-brush"><path d="M-38-38Q0-62 38-38L30-22h-60z" fill="#5cb8ff" stroke="${INK}" stroke-width="4"/><path d="M-26-42l3 16M-9-48l1 20M9-48l-1 20M26-42l-3 16" stroke="${PAPER}" stroke-width="5"/></g>
  <circle cy="4" r="36" fill="#a3b6c9" stroke="${INK}" stroke-width="4"/><circle cy="4" r="27" fill="#6c8097"/>`;
export const mopFace = `<rect x="-24" y="-14" width="48" height="38" rx="9" fill="${INK}"/><circle cx="-10" cy="4" r="8" fill="#fff"/><circle cx="10" cy="4" r="8" fill="#fff"/><circle cx="-10" cy="7" r="3.5" fill="${INK}"/><circle cx="10" cy="7" r="3.5" fill="${INK}"/><path d="M-19-4h18M1-4h18" stroke="#6c8097" stroke-width="5"/><path d="M-7 18h14" stroke="#ffc63a" stroke-width="4"/>`;

export const screen = `<rect x="-24" y="-24" width="48" height="48" rx="11" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;

/** A whole robot in the middle of 0,0, for the map of the phone. */
export const smallBot = (seat: number, look: number, dir: number, soup: number) => `<g transform="rotate(${dir * 90})">${chassis(seat, soup)}</g>${screen}
  ${avatarSvg(look).replace('<svg ', '<svg x="-19" y="-20" width="38" height="40" ')}`;
export const smallMop = (dir: number) => `<g transform="rotate(${dir * 90})">${mopArt}</g>${mopFace}`;

const number = (n: number, x: number, y: number, size: number) => `<text x="${x}" y="${y}" font-family="Chango" font-size="${size}" text-anchor="middle" fill="${INK}">${n}</text>`;

const HEADS: [skin: string, hat: string][] = [
  ['#f2b48c', '<path d="M27 26q-4-26 23-26t23 26q-10-12-23-12t-23 12z" fill="#7a3b8f"/><circle cx="50" cy="-2" r="10" fill="#7a3b8f"/>'],
  ['#c98a5e', `<path d="M34-14h32v26H34z" fill="${INK}"/><path d="M34 2h32v7H34z" fill="#f2553d"/><path d="M22 12h56" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`],
  ['#8fc266', '<path d="M38 8Q34-10 26-12M62 8q4-18 12-20" fill="none" stroke="#5f8a12" stroke-width="5"/><circle cx="26" cy="-12" r="6" fill="#ffc63a"/><circle cx="74" cy="-12" r="6" fill="#ffc63a"/>'],
  ['#ffd9b8', '<path d="M26 14q4-22 24-22t24 22z" fill="#8d97a8"/><path d="M28 6Q12 4 14-14q8 10 18 10zM72 6q16-2 14-20-8 10-18 10z" fill="#fff6e0"/><path d="M24 14h52" stroke="#ffc63a" stroke-width="7" stroke-linecap="round"/>'],
  ['#e8a87c', '<g fill="#eee7f5"><circle cx="30" cy="10" r="11"/><circle cx="42" cy="0" r="11"/><circle cx="58" cy="0" r="11"/><circle cx="70" cy="10" r="11"/></g>'],
  ['#b9a3e8', '<path d="M30 14L24-14l20 14zM70 14l6-28L56 0z" fill="#8766cf"/>'],
];
const MOODS = [
  '<path d="M38 36q12 12 24 0" fill="none" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M41 40h18" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/><path d="M33 16h12M55 16h12" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M40 43q10-9 20 0" fill="none" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/><path d="M33 13l12 5M67 13l-12 5" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M37 45l5-7 5 7 5-7 5 7 5-7" fill="none" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/><path d="M31 11l15 8M69 11l-15 8" stroke="#1d1a2f" stroke-width="5" stroke-linecap="round"/>',
];
/** 0 is happy and 3 is furious. */
export const moodOf = (waited: number) => (waited < 2 ? 0 : waited < 4 ? 1 : waited < 6 ? 2 : 3);

/** A cloth in the colours of the robots that should come. */
const cloth = (seats: number[], path: string) => {
  const colors = seats.length ? seats.map((s) => COLORS[s]) : ['#fff'];
  const width = 92 / colors.length;
  return colors.map((color, i) => `<svg x="${4 + i * width}" y="0" width="${width}" height="100" viewBox="${4 + i * width} 0 ${width} 100"><path d="${path}" fill="${color}"/></svg>`).join('');
};

export function tableArt(n: number, seats: number[], waited: number) {
  const [skin, hat] = HEADS[n - 1];
  const mood = waited < 0 ? 0 : moodOf(waited);
  const fury = mood === 3 ? '<g class="wt-fury" fill="#fff"><circle cx="16" cy="8" r="8"/><circle cx="6" cy="-4" r="6"/><circle cx="84" cy="8" r="8"/><circle cx="94" cy="-4" r="6"/></g>' : '';
  return box('0 0 100 100', `<ellipse cx="50" cy="90" rx="46" ry="9" fill="#000" opacity=".2"/>
    <g class="wt-guest" data-angry="${mood}"><path d="M22 70q0-26 28-26t28 26z" fill="${INK}"/><circle cx="50" cy="26" r="24" fill="${mood === 3 ? '#e8543c' : skin}"/>${hat}${waited < 0 ? '<path d="M35 26h11M54 26h11" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/>' : '<circle cx="41" cy="25" r="6" fill="#fff"/><circle cx="59" cy="25" r="6" fill="#fff"/><circle cx="41" cy="26" r="3" fill="#1d1a2f"/><circle cx="59" cy="26" r="3" fill="#1d1a2f"/>'}${MOODS[mood]}${fury}</g>
    ${cloth(seats, 'M4 62v22q8 10 16 2 8 8 15 2 8 8 15 2 8 6 15-2 8 6 15-2 8 6 16-2V62z')}<path d="M4 64h92v8H4z" fill="#000" opacity=".15"/>${cloth(seats, 'M4 62a46 17 0 0 0 92 0 46 17 0 0 0-92 0z')}
    <ellipse cx="50" cy="61" rx="38" ry="12" fill="#fff" opacity=".45"/><circle cx="50" cy="76" r="17" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>${number(n, 50, 85, 24)}`);
}

/** From above, for small maps. */
export const plainTable = (n: number, seats: number[], mine: boolean) => `<circle cx="50" cy="50" r="46" fill="${INK}"/>${seats.length ? `<circle cx="50" cy="50" r="42" fill="${mine ? COLORS[seats[0]] : '#cfc6b4'}"/>` : '<circle cx="50" cy="50" r="42" fill="#cfc6b4"/>'}${number(n, 50, 70, 54)}`;

const TILES: Record<string, (x: number, y: number) => string> = {
  m: () => `<rect x="6" y="6" width="88" height="88" rx="10" fill="#f2553d" opacity=".85"/><rect x="13" y="13" width="74" height="74" rx="6" fill="none" stroke="${PAPER}" stroke-width="4" stroke-dasharray="9 7"/><path d="M26 48h48q0 26-24 26T26 48z" fill="${PAPER}"/><path d="M38 40q-6-8 0-14M50 40q-6-8 0-14M62 40q-6-8 0-14" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/>`,
  '~': () => '<path d="M8 52Q2 22 30 18t40-6 24 32-10 38-40 8T8 52z" fill="#5cb8ff" opacity=".85"/><path d="M24 40q10-10 20-8M56 66q14 2 20-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 26l17 38H33z" fill="#ffc63a" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/><path d="M50 38v11M50 55v1" stroke="#1d1a2f" stroke-width="6" stroke-linecap="round"/>',
  O: () => '<rect x="4" y="4" width="92" height="92" rx="8" fill="#6e3f17"/><rect x="12" y="12" width="76" height="76" rx="5" fill="#0c0a16"/><path d="M34 12v62M66 12v62M34 28h32M34 46h32M34 64h32" stroke="#8a5a33" stroke-width="6" opacity=".75"/><path d="M12 12h76v14H12z" fill="#000" opacity=".5"/>',
  P: () => '<ellipse cx="50" cy="86" rx="34" ry="9" fill="#000" opacity=".2"/><g fill="#2f8f4f"><path d="M50 58Q10 60 6 26q36-2 44 32zM50 58q40 2 44-32-36-2-44 32z"/><path d="M50 60Q22 28 50 0q28 28 0 60z" fill="#4fb56a"/></g><path d="M28 56h44l-6 32H34z" fill="#c0603a"/><path d="M24 52h52v11H24z" fill="#d97a50"/>',
};
const door = (way: number) => `<circle cx="50" cy="50" r="46" fill="#8d97a8"/><circle cx="50" cy="50" r="40" fill="#dfe9f2"/><g class="wt-door" style="animation-direction:${way > 0 ? 'normal' : 'reverse'}"><path d="M50 12v76M12 50h76" stroke="#8a3b2a" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="50" r="9" fill="#ffc63a"/></g>
  <g ${way > 0 ? '' : 'transform="translate(100 0) scale(-1 1)"'}><path d="M24 40a28 28 0 0 1 46-10" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M80 44L58 38l18-19z" fill="${INK}"/></g>`;
const belt = (turn: number) => `<svg width="100" height="100" viewBox="0 0 100 100"><g transform="rotate(${turn * 90} 50 50)"><path d="M6-1h88v102H6z" fill="#4b5060"/><g class="wt-belt">${[-50, 0, 50, 100].map((y) => `<path d="M24 ${y + 38}l26-22 26 22" fill="none" stroke="#ffc63a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g><path d="M3-1h7v102H3zM90-1h7v102h-7z" fill="#a3adbd"/></g></svg>`;

function kitchen(place: Place) {
  const cells = cellsOf(place, 'K');
  const [[x, y]] = cells;
  const wide = cells[1][1] === y;
  const [w, h] = wide ? [200, 100] : [100, 200];
  const pot = (px: number, py: number) => `<g transform="translate(${px} ${py})"><path d="M-40-4h80v9h-80z" fill="${INK}"/><circle r="31" fill="${INK}"/><circle r="26" fill="#aebccb"/><circle r="21" fill="#f08a24"/><circle cx="-7" cy="-5" r="4" fill="#ffd873"/><circle cx="8" cy="6" r="4" fill="#6fae3a"/><g class="wt-steam" fill="#fff"><circle cx="-8" cy="-10" r="9"/><circle cx="8" cy="-16" r="11"/><circle cy="-32" r="8"/></g></g>`;
  return `<g transform="translate(${x * 100} ${y * 100})"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="10" fill="#7d1420" stroke="${INK}" stroke-width="5"/><rect x="12" y="12" width="${w - 24}" height="${h - 24}" rx="6" fill="#dfe6ee"/>${pot(50, 54)}${wide ? pot(150, 54) : pot(50, 150)}</g>`;
}

const FLOORS: Record<string, [string, string]> = {
  spoon: ['#f6e7c8', '#e6cc9e'], carousel: ['#f7e3e0', '#e7bdb9'], belt: ['#e6e4f5', '#c6c1e4'],
  whale: ['#e0f0ee', '#b4d8d5'], station: ['#eee9dd', '#cfc5b0'], garden: ['#e6f0d2', '#c5da9f'],
};

/** Everything that doesn't move, without the tables. 900 x 600. */
export function floorArt(place: Place) {
  const [light, dark] = FLOORS[place.id];
  const tiles = place.rows.flatMap((row, y) => [...row].map((tile, x) => {
    const ground = `<path d="M0 0h100v100H0z" fill="${(x + y) % 2 ? dark : light}"/>`;
    const way = '^>v<'.indexOf(tile);
    const art = way >= 0 ? belt(way) : tile === 'r' || tile === 'l' ? door(tile === 'r' ? 1 : -1) : TILES[tile]?.(x, y) ?? '';
    return cell(x, y, ground + art);
  }));
  return tiles.join('') + kitchen(place);
}

export const puddleArt = box('0 0 100 100', '<path d="M18 52q-10-18 10-24 6-16 24-8 18-10 26 8 18 8 6 24 6 20-14 22-10 14-24 4-22 6-22-10-10-6-6-16z" fill="#f08a24" opacity=".92"/><circle cx="84" cy="80" r="6" fill="#f08a24"/><circle cx="14" cy="78" r="5" fill="#f08a24"/><path d="M34 40q8 8 16 0t14 4M36 58q10-8 20 2" fill="none" stroke="#ffd873" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="58" r="5" fill="#6fae3a"/><circle cx="40" cy="50" r="4" fill="#d9432b"/>');

export const tileArt = (tile: string) => {
  const way = '^>v<'.indexOf(tile);
  return box('0 0 100 100', way >= 0 ? belt(way) : tile === 'r' ? door(1) : TILES[tile](0, 0));
};
