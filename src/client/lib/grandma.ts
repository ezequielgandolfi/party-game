import { DISTRICTS, HEIGHT, HOME, LINKS, stopAt, STOPS, WIDTH, type District, type Link } from '../../games/grandma/town.ts';
import type { Gadget, Ticket, Trick } from '../../games/grandma/chase.ts';
import type { Prop } from '../../games/grandma/reasons.ts';
import { MODES } from '../../games/grandma/view.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../tv/palette.ts';

export const TINTS = ['#f2553d', '#5cb8ff', '#ffc63a', '#a98cf0', '#6fcf5b', '#ff8fb8'];
const GROUND: Record<District, string> = { old: '#ecca9c', park: '#9fd47c', market: '#f6dc86', hill: '#cbb8ea', harbour: '#a7dfe2' };
const ROOFS = ['#d9583f', '#c8643c', '#8a5a9e', '#4f7fb5', '#d98a2b', '#5b8f5a'];

type Point = [x: number, y: number];
const random = (i: number) => {
  const x = Math.sin(i * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
const at = (x: number, y: number, art: string, size = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;

/** Points along the curve between two stops, which bends just enough to stay away from all the other stops. */
function curve({ a, b, mode }: Link) {
  const [p, q] = [stopAt(a), stopAt(b)];
  const middle = (bend: number): Point => [(p.x + q.x) / 2 - (q.y - p.y) * bend, (p.y + q.y) / 2 + (q.x - p.x) * bend];
  const points = (bend: number) => Array.from({ length: 21 }, (_, i): Point => {
    const t = i / 20;
    const [mx, my] = middle(bend);
    const mix = (from: number, via: number, to: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * via + t * t * to;
    return [mix(p.x, mx, q.x), mix(p.y, my, q.y)];
  });
  const room = (bend: number) => Math.min(...points(bend).flatMap(([x, y]) => [
    ...STOPS.filter((s) => s.n !== a && s.n !== b).map((s) => Math.hypot(s.x - x, s.y - y)), 52 + Math.min(x, WIDTH - x, y, HEIGHT - y) - 18,
  ]));
  const bends = mode === 'foot' ? [0] : Array.from({ length: 61 }, (_, i) => (Math.ceil(i / 2) * (i % 2 ? 1 : -1)) / 50);
  const bend = bends.find((v) => room(v) >= 52) ?? bends.reduce((best, v) => (room(v) > room(best) ? v : best));
  const [mx, my] = middle(bend);
  return { d: `M${p.x} ${p.y}Q${mx.toFixed(1)} ${my.toFixed(1)} ${q.x} ${q.y}`, points: points(bend), room: room(bend) };
}

export const CURVES = LINKS.map((link) => ({ ...link, ...curve(link) }));

/** The way of a hop, from its first stop to its last. */
export function wayOf(from: number, to: number, mode: Link['mode']) {
  const line = CURVES.find((c) => c.mode === mode && ((c.a === from && c.b === to) || (c.a === to && c.b === from)));
  if (!line) return [stopAt(from), stopAt(to)].map(({ x, y }) => ({ x, y }));
  const points = line.points.map(([x, y]) => ({ x, y }));
  return line.a === from ? points : points.reverse();
}

/** The part of the ground that is nearer to this stop than to any other. */
function land(n: number) {
  const s = stopAt(n);
  let shape: Point[] = [[-20, -20], [WIDTH + 20, -20], [WIDTH + 20, HEIGHT + 20], [-20, HEIGHT + 20]];
  for (const o of STOPS) {
    if (o === s) continue;
    const side = ([x, y]: Point) => (x - (s.x + o.x) / 2) * (o.x - s.x) + (y - (s.y + o.y) / 2) * (o.y - s.y);
    shape = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length];
      const [d, e] = [side(p), side(q)];
      const cut = d < 0 !== e < 0 ? [[p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)] as Point] : [];
      return d < 0 ? [p, ...cut] : cut;
    });
  }
  return `M${shape.map(([x, y]) => `${x.toFixed()} ${y.toFixed()}`).join('L')}z`;
}

const RIVER = 'M648 -30C690 60 600 150 646 262S610 400 652 470 590 590 622 760';
const SEA = 'M1070 760Q1090 690 1150 660T1216 590 1310 556V760z';

const house = (i: number) => {
  const [w, tall, roof] = [22 + random(i) * 12, 16 + random(i + 40) * 12, ROOFS[Math.floor(random(i + 80) * ROOFS.length)]];
  return `<path d="M${-w / 2 + 3} 3h${w}v5h${-w}z" opacity=".18"/><path d="M${-w / 2} ${-tall}h${w}V4h${-w}z" fill="#fffaf0"/><path d="M${-w / 2 - 4} ${-tall}L0 ${-tall - 15}l${w / 2 + 4} 15z" fill="${roof}"/>
    <path d="M-3 4v-10h7V4z" fill="#6b3f22"/><path d="M${-w / 2 + 4} ${-tall + 4}h5v5h-5zM${w / 2 - 9} ${-tall + 4}h5v5h-5z" fill="#5a7a9a"/>`;
};
const tree = (i: number) => (random(i) < 0.4
  ? '<ellipse cx="3" cy="3" rx="13" ry="4" opacity=".18"/><path d="M-3 3v-10h6V3z" fill="#7a4a25"/><path d="M0 -44l14 38h-28z" fill="#2f8a55"/><path d="M0 -44l14 38H0z" fill="#247347"/>'
  : '<ellipse cx="3" cy="3" rx="14" ry="4" opacity=".18"/><path d="M-3 3v-12h6V3z" fill="#7a4a25"/><circle cy="-20" r="14" fill="#4fa84f"/><circle cx="-5" cy="-24" r="6" fill="#74c46a"/>');

const LANDMARKS: [x: number, y: number, size: number, art: string][] = [
  // The retirement home, with an open window and a rope of sheets.
  [146, 292, 0.78, `<ellipse cy="26" rx="60" ry="8" opacity=".18"/><path d="M-48 -34h96v60h-96z" fill="#f7a8b8"/><path d="M-56 -32L0 -66l56 34z" fill="#b3486b"/><path d="M-10 26V2h20v24z" fill="#6b2f45"/>
    <path d="M-38 -20h16v16h-16zM22 -20h16v16H22z" fill="#5a7a9a"/><path d="M-38 6h16v14h-16z" fill="#5a7a9a"/><path d="M30 -8q10 12 2 20t4 18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-26" y="-52" width="52" height="17" rx="4" fill="${PAPER}"/><text y="-38" font-family="Chango" font-size="13" text-anchor="middle" fill="#b3486b">HOME</text>`],
  // A church
  [340, 366, 0.8, '<ellipse cy="26" rx="44" ry="7" opacity=".18"/><path d="M-14 -14h50v40h-50z" fill="#fffaf0"/><path d="M-20 -12L11 -36l31 24z" fill="#8a5a9e"/><path d="M-34 -40h22v66h-22z" fill="#f2e6cf"/><path d="M-38 -40l15-34 15 34z" fill="#8a5a9e"/><path d="M-23 -88v16M-29 -82h12" stroke="#1d1a2f" stroke-width="3"/><circle cx="-23" cy="-26" r="7" fill="#fff" stroke="#1d1a2f" stroke-width="2.5"/><path d="M-23 -30v4h3" stroke="#1d1a2f" stroke-width="2" fill="none"/><path d="M6 26V10q6-8 12 0v16z" fill="#6b3f22"/>'],
  // The lake
  [456, 440, 0.7, '<path d="M-86 4q-10-44 44-46 30-20 66-2 62-2 58 38 2 38-46 36-28 18-60 4-56 8-62-30z" fill="#7cb85c"/><path d="M-76 4q-8-36 40-38 28-18 60-2 52-2 50 32 0 30-42 28-26 16-54 4-48 6-54-24z" fill="#56b9e0"/><path d="M-50 -4q10-8 20 0t20 0M6 14q10-8 20 0t20 0" stroke="#bfe9f7" stroke-width="4" fill="none" stroke-linecap="round"/><g transform="translate(14 -12)"><path d="M-14 2q14 14 30 0l-4-6h-22z" fill="#fff"/><path d="M10 -2q8-20-2-20-8 2-4 8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-1 -20l-7 4 7 1z" fill="#f08a24"/></g>'],
  // A market
  [806, 292, 0.95, `<ellipse cy="24" rx="50" ry="7" opacity=".18"/><path d="M-40 -8h80v32h-80z" fill="#a86a3a"/><path d="M-46 -34h92l6 22q-9 10-17 0-9 10-17 0-9 10-18 0-9 10-18 0-9 10-17 0-9 10-17 0z" fill="${PAPER}"/><path d="M-46 -34h16l-4 22q-9 10-18 0zM-14 -34h14v22q-9 10-18 0zM16 -34h15l4 22q-9 10-17 0z" fill="${TOMATO}"/><circle cx="-24" cy="4" r="7" fill="#f08a24"/><circle cx="-10" cy="4" r="7" fill="#f08a24"/><circle cx="8" cy="4" r="7" fill="#6fae3a"/><circle cx="24" cy="4" r="7" fill="${TOMATO}"/>`],
  // The casino on the hill
  [1142, 180, 0.74, `<ellipse cy="26" rx="52" ry="7" opacity=".18"/><path d="M-42 -20h84v46h-84z" fill="#6a4fa8"/><path d="M-30 -20q30-44 60 0z" fill="${SUN}"/><path d="M0 -44v-16" stroke="${INK}" stroke-width="3"/><path d="M0 -60h18l-5 6 5 6H0z" fill="${TOMATO}"/><path d="M-32 26V-2M-14 26V-2M14 26V-2M32 26V-2" stroke="${PAPER}" stroke-width="7"/><path d="M-6 26V4H6v22z" fill="${INK}"/><path d="M-42 -14h84" stroke="${SUN}" stroke-width="6" stroke-dasharray="1 9" stroke-linecap="round"/>`],
  // A big wheel
  [1022, 494, 1.08, `<ellipse cy="36" rx="44" ry="7" opacity=".18"/><path d="M-26 36L0 -12l26 48" stroke="#5b5470" stroke-width="7" fill="none"/><circle cy="-14" r="38" fill="none" stroke="${PAPER}" stroke-width="7"/><path d="M-38 -14h76M0 -52v76M-27 -41l54 54M27 -41l-54 54" stroke="${PAPER}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${(38 * Math.cos((i * Math.PI) / 4)).toFixed(1)}" cy="${(38 * Math.sin((i * Math.PI) / 4) - 14).toFixed(1)}" r="8" fill="${[TOMATO, SUN, SKY, PINK][i % 4]}"/>`).join('')}`],
  // A sailing boat and a lighthouse
  [1218, 676, 0.9, `<path d="M-34 12h68l-12 18h-44z" fill="${TOMATO}"/><path d="M-2 10V-46l32 50z" fill="#fff"/><path d="M-6 10V-34L-30 6z" fill="${SUN}"/><path d="M-46 36q12-8 24 0t24 0 24 0" stroke="#e2f7fb" stroke-width="4" fill="none" stroke-linecap="round"/>`],
  [1246, 600, 0.75, `<path d="M-13 30L-8 -28H8l5 58z" fill="#fff"/><path d="M-11 8h22l-1-14h-20zM-13 30h26l-1-10h-24z" fill="${TOMATO}"/><path d="M-9 -28v-14H9v14z" fill="${SUN}"/><path d="M-12 -42L0 -54l12 12z" fill="${TOMATO}"/>`],
];

const NAMES: Record<District, Point> = { old: [346, 40], park: [178, 474], market: [822, 438], hill: [1128, 46], harbour: [950, 706] };
const far = ([x, y]: Point, points: Point[]) => Math.min(...points.map(([a, b]) => Math.hypot(a - x, b - y)));

/** Houses and trees wherever nothing else is. */
function scatter() {
  const lines = CURVES.flatMap((c) => c.points);
  const river: Point[] = Array.from({ length: 24 }, (_, i) => [636, i * 32]);
  const placed: Point[] = [];
  const big = LANDMARKS.map(([x, y]): Point => [x, y]);
  const named = ([x, y]: Point) => Object.values(NAMES).some(([a, b]) => Math.abs(a - x) < 105 && y > b - 32 && y < b + 58);
  for (let i = 0; i < 2600; i++) {
    const p: Point = [14 + random(i) * (WIDTH - 28), 44 + random(i + 5000) * (HEIGHT - 56)];
    const wet = p[0] > 1060 && p[1] > 560;
    if (wet || p[0] < 262 && p[1] > 556 || far([p[0], p[1] - 14], lines) < 34 || named(p) || far(p, STOPS.map((s): Point => [s.x, s.y + 8])) < 52 || far(p, big) < 66 || far(p, river) < 60 || far(p, placed) < 36) continue;
    placed.push(p);
  }
  return placed.sort((a, b) => a[1] - b[1]).map(([x, y], i) => {
    const { district } = STOPS.reduce((best, s) => (Math.hypot(s.x - x, s.y - y) < Math.hypot(best.x - x, best.y - y) ? s : best));
    const green = { old: 0.2, park: 0.95, market: 0.15, hill: 0.55, harbour: 0.2 }[district];
    return at(Math.round(x), Math.round(y), random(i + 300) < green ? tree(i) : house(i));
  }).join('');
}

export function lines(size = 1) {
  const all = (mode: Link['mode']) => CURVES.filter((c) => c.mode === mode).map((c) => c.d).join('');
  const stroke = (d: string, color: string, width: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width * size}" stroke-linecap="round" ${more}/>`;
  return stroke(all('foot'), '#fffaf0', 15) + stroke(all('foot'), '#7a6a5a', 5.5, `stroke-dasharray="0.1 ${11 * size}"`)
    + stroke(all('tram'), '#fff', 15) + stroke(all('tram'), MODES.tram.color, 11) + stroke(all('tram'), '#fff', 3.2, `stroke-dasharray="${2 * size} ${11 * size}"`)
    + stroke(all('bus'), '#fff', 13) + stroke(all('bus'), MODES.bus.color, 8);
}

/** Its ring says what stops there: the bus on top, and the tram below. */
export function stopArt(n: number, r = 25) {
  const uses = (mode: Link['mode']) => LINKS.some((l) => l.mode === mode && (l.a === n || l.b === n));
  const half = (up: boolean, color: string) => `<path d="M${-r} 0a${r} ${r} 0 0 ${up ? 1 : 0} ${2 * r} 0z" fill="${color}"/>`;
  return `<circle cy="3" r="${r + 3}" opacity=".3"/><circle r="${r + 3}" fill="${INK}"/><circle r="${r}" fill="#a89a88"/>${uses('bus') ? half(true, MODES.bus.color) : ''}${uses('tram') ? half(false, MODES.tram.color) : ''}
    <circle r="${r * 0.76}" fill="#fff"/><text y="${r * 0.36}" font-family="Chango" font-size="${r * (n > 9 ? 0.94 : 1.06)}" text-anchor="middle" fill="${INK}">${n}</text>`;
}

export const townArt = () => {
  const edges = (d: District) => STOPS.filter((s) => s.district === d).map((s) => land(s.n)).join('');
  const parts = Object.keys(DISTRICTS) as District[];
  return `<defs><clipPath id="gma-town"><rect width="${WIDTH}" height="${HEIGHT}" rx="22"/></clipPath></defs><g clip-path="url(#gma-town)"><rect width="${WIDTH}" height="${HEIGHT}" fill="${GROUND.park}"/>
    ${parts.map((d) => `<path d="${edges(d)}" fill="${GROUND[d]}" stroke="${GROUND[d]}" stroke-width="3"/>`).join('')}
    <path d="${SEA}" fill="#f3e2b0" stroke="#f3e2b0" stroke-width="26" stroke-linejoin="round"/><path d="${SEA}" fill="#4fb4dc"/><path d="${RIVER}" fill="none" stroke="#f3e2b0" stroke-width="66"/><path d="${RIVER}" fill="none" stroke="#4fb4dc" stroke-width="50"/>
    <path d="${RIVER}" class="gma-water" fill="none" stroke="#a5dff0" stroke-width="5" stroke-dasharray="18 46" stroke-linecap="round"/>
    <path d="M1150 700q12-8 24 0t24 0M1120 718q12-8 24 0t24 0" stroke="#a5dff0" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${scatter()}${lines()}${LANDMARKS.map(([x, y, size, art]) => at(x, y, art, size)).join('')}
    ${parts.map((d) => `<text x="${NAMES[d][0]}" y="${NAMES[d][1]}" class="gma-district" font-family="Chango" font-size="25" text-anchor="middle" fill="${INK}" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${DISTRICTS[d]}</text>`).join('')}</g>`;
};
export const stopsArt = () => STOPS.map((s) => at(s.x, s.y, stopArt(s.n))).join('');

/** The old lady herself, from the shoulders up, around 0 0 and about 100 high. */
export const grandmaFace = (mood: 'smug' | 'shock' | 'glad' = 'smug') => `<path d="M-44 52q2-34 44-34t44 34z" fill="#6a4fa8"/><path d="M-16 20q16 14 32 0l-4 14h-24z" fill="#4d3885"/>
  ${[-14, -5, 5, 14].map((x) => `<circle cx="${x}" cy="${30 - Math.abs(x) * 0.35}" r="4.4" fill="#fff"/>`).join('')}
  <circle cy="-46" r="15" fill="#d9dce6"/><path d="M-9 -50q9-8 18 0M-8 -42q8 6 16 0" stroke="#a7adbf" stroke-width="3" fill="none"/><path d="M-38 -4q-6-38 38-38t38 38q-2 14-8 18h-60q-6-4-8-18z" fill="#d9dce6"/>
  <path d="M-29 -6q2-24 29-24t29 24q0 32-29 34-29-2-29-34z" fill="#ffd9bd"/><path d="M-30 -10q8-20 30-20t30 20q-14-10-30-10t-30 10z" fill="#e9ebf2"/><circle cx="-21" cy="8" r="6" fill="#ff9d9d" opacity=".7"/><circle cx="21" cy="8" r="6" fill="#ff9d9d" opacity=".7"/>
  ${[-12, 12].map((x) => `<circle cx="${x}" cy="-4" r="10.5" fill="#fff" stroke="#6b4a8a" stroke-width="4"/><circle class="gma-eye" cx="${x + (mood === 'smug' ? 3 : 0)}" cy="${mood === 'glad' ? -6 : -3}" r="${mood === 'shock' ? 3 : 4.6}" fill="${INK}"/>`).join('')}<path d="M-2 -5q2-3 4 0" stroke="#6b4a8a" stroke-width="4" fill="none"/>
  ${{ smug: '<path d="M-8 14q12 6 18-4" stroke="#a83a4a" stroke-width="4" fill="none" stroke-linecap="round"/>', shock: '<ellipse cy="16" rx="6" ry="7" fill="#6b2030"/>', glad: '<path d="M-11 11h22q-2 13-11 13t-11-13z" fill="#6b2030"/><path d="M-9 11H9v4H-9z" fill="#fff"/>' }[mood]}`;

const PROPS: Record<Prop, string> = {
  cards: `<g transform="rotate(-14)"><rect x="-26" y="-34" width="42" height="60" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-5 -16l11 13-11 13-11-13z" fill="${TOMATO}"/></g><g transform="translate(16 2) rotate(12)"><rect x="-20" y="-32" width="42" height="60" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M1 -18c14 14 18 22 8 26-4 1-6-2-7-4l2 12h-6l2-12c-1 2-3 5-7 4-10-4-6-12 8-26z" fill="${INK}"/></g>`,
  guitar: `<g transform="rotate(38)"><path d="M-4 -58h8v50h-8z" fill="#6b3f22"/><path d="M-9 -72H9l-3 18H-6z" fill="${INK}"/><path d="M-20 -12l12 6h16l12-8 6 20-10 12 10 28-22-10H-4l-22 10 10-28-10-12z" fill="${TOMATO}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M0 -50V26" stroke="#fff" stroke-width="2"/><path d="M-9 26H9v6H-9z" fill="${INK}"/></g>`,
  cake: `<ellipse cy="34" rx="46" ry="9" fill="#d5dbe6"/><path d="M-34 -2h68v34h-68z" fill="#f7a8b8"/><path d="M-34 -2h68v10q-8 10-17 0-8 12-17 0-8 10-17 0-8 12-17 0z" fill="#fff"/><path d="M-4 -26h8v24h-8z" fill="${SKY}"/><path d="M0 -44q10 10 0 17-10-7 0-17z" fill="${SUN}"/><circle cx="-20" cy="-6" r="6" fill="${TOMATO}"/><circle cx="20" cy="-6" r="6" fill="${TOMATO}"/>`,
  helmet: `<path d="M-42 18q-6-58 44-58 40 2 40 46v12H4q-6-18-46 0z" fill="${TOMATO}" stroke="${INK}" stroke-width="4"/><path d="M-4 18q2-24 46-22v22z" fill="#9fd8f0" stroke="${INK}" stroke-width="4"/><path d="M-20 -34Q-28 -12 -26 12M-8 -40q-8 20-8 44" stroke="#fff" stroke-width="7" fill="none"/><path d="M-42 18q46-16 50 12h30" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
  suitcase: `<path d="M-14 -22v-14h28v14" fill="none" stroke="${INK}" stroke-width="7"/><rect x="-44" y="-22" width="88" height="58" rx="10" fill="#a86a3a" stroke="${INK}" stroke-width="4"/><path d="M-26 -22v58M26 -22v58" stroke="#6b3f22" stroke-width="7"/><circle cx="2" cy="8" r="13" fill="${SUN}"/><path d="M-8 12q10-16 20 0z" fill="${MINT}"/>`,
  cup: `<path d="M-28 -34h-16q0 32 24 34M28 -34h16q0 32-24 34" fill="none" stroke="#d99512" stroke-width="7"/><path d="M-30 -42h60q2 52-30 58-32-6-30-58z" fill="${SUN}" stroke="${INK}" stroke-width="4"/><path d="M-5 16H5l3 12H-8z" fill="#d99512"/><rect x="-22" y="27" width="44" height="12" rx="4" fill="#6b3f22"/><path d="M-16 -32q0 24 10 34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`,
  balloon: `<path d="M0 -56q38 2 38 38 0 22-26 42h-24q-26-20-26-42 0-36 38-38z" fill="${SKY}" stroke="${INK}" stroke-width="4"/><path d="M0 -56q16 14 16 38 0 24-8 42H-8q-8-18-8-42 0-24 16-38z" fill="${PAPER}"/><path d="M-10 24l2 12M10 24l-2 12" stroke="${INK}" stroke-width="3"/><path d="M-11 36h22l-3 16H-8z" fill="#a86a3a"/>`,
  fish: `<path d="M-46 0q26-34 62-10l24-18-4 28 4 28-24-18q-36 24-62-10z" fill="#5fb7c9" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="-24" cy="-5" r="7" fill="#fff"/><circle cx="-24" cy="-4" r="3" fill="${INK}"/><path d="M-8 -12q10 12 0 24M6 -12q8 12 0 22" stroke="#2f7f92" stroke-width="4" fill="none"/><path d="M-44 4q8 2 12-2" stroke="${INK}" stroke-width="3" fill="none"/>`,
};
export const propArt = (prop: Prop) => PROPS[prop];

/** Grandma on the run, about 300 wide and 420 high, with her feet at y = 0. */
export const grandmaRuns = (prop: Prop) => `<ellipse cy="4" rx="120" ry="14" opacity=".25"/>
  <g class="gma-leg-a"><path d="M-14 -104q-40 40-66 62" stroke="#c9b49a" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M-108 -50l34-6 14 34-38 6q-18-10-10-34z" fill="${TOMATO}"/><path d="M-112 -30q22 18 56 6" stroke="#fff" stroke-width="7" fill="none"/></g>
  <g class="gma-leg-b"><path d="M20 -104q34 36 34 76" stroke="#c9b49a" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M34 -34h34q34 8 34 34H34z" fill="${TOMATO}"/><path d="M34 -4h68" stroke="#fff" stroke-width="8"/></g>
  <path d="M-52 -236q50-26 104 0l26 146q-78 30-156 0z" fill="#6a4fa8"/><path d="M-78 -96q78 30 156 0l4 18q-82 32-164 0z" fill="#4d3885"/>${[[-30, -190], [10, -160], [40, -200], [-44, -140], [-6, -120], [46, -130], [0, -212]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#ffc63a"/>`).join('')}
  <path d="M-46 -214q-48 10-62 62" stroke="#57408f" stroke-width="28" fill="none" stroke-linecap="round"/><circle cx="-110" cy="-144" r="15" fill="#ffd9bd"/><path d="M-138 -128q26-30 54 0" stroke="${INK}" stroke-width="7" fill="none"/><path d="M-150 -128h78l8 56h-94z" fill="#4a7f6a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="-111" cy="-122" r="8" fill="${SUN}"/>
  <path d="M46 -214q56-6 76-54" stroke="#57408f" stroke-width="28" fill="none" stroke-linecap="round"/><circle cx="126" cy="-276" r="15" fill="#ffd9bd"/><g transform="translate(150 -318) scale(1.15)">${PROPS[prop]}</g><g transform="translate(0 -292) scale(1.6)">${grandmaFace('glad')}</g>`;

export const dogArt = (barks = false) => `<ellipse cx="2" cy="34" rx="34" ry="6" opacity=".25"/><path d="M-22 6v26M-8 10v22M14 10v22M24 6v26" stroke="#8a5a2f" stroke-width="9" stroke-linecap="round"/><g class="gma-tail"><path d="M-26 -4q-20-6-16-26" stroke="#b57a42" stroke-width="9" fill="none" stroke-linecap="round"/></g>
  <path d="M-30 -8q28-12 56 0v18q-28 10-56 0z" fill="#b57a42"/><g transform="translate(26 -18)"><path d="M-16 -14q18-14 32 2l14 8q2 10-10 10l-12 2q-22 4-24-22z" fill="#c98d54"/><path d="M-14 -14q-10 4-8 26 10 4 12-10z" fill="#7a4a25"/><circle cx="6" cy="-7" r="3.4" fill="${INK}"/><circle cx="28" cy="-2" r="4.6" fill="${INK}"/>${barks ? '<path d="M12 6l16 4-4 6-12-4z" fill="#a83a4a"/>' : ''}</g><path d="M8 -8q6 8 12 6" stroke="${TOMATO}" stroke-width="6" fill="none"/>`;

const ICONS: Record<Ticket | 'bike' | 'wait' | Trick | Gadget, string> = {
  foot: `<path d="M-24 -8q2-20 14-20t12 18l-2 14h-20zM-22 10h18q0 12-9 12t-9-12z" fill="${INK}"/><path d="M4 8q2-20 14-20t12 18l-2 14H8zM6 26h18q0 12-9 12T6 26z" fill="${INK}"/>`,
  bus: `<rect x="-34" y="-26" width="68" height="46" rx="9" fill="#fff"/><path d="M-27 -18h16v15h-16zM-7 -18H9V-3H-7zM13 -18h15V-3H13z" fill="${INK}"/><path d="M-34 6h68" stroke="${INK}" stroke-width="4"/><circle cx="-17" cy="22" r="9" fill="${INK}"/><circle cx="17" cy="22" r="9" fill="${INK}"/><circle cx="-17" cy="22" r="3.5" fill="#fff"/><circle cx="17" cy="22" r="3.5" fill="#fff"/>`,
  tram: '<path d="M-12 -34L0 -26l12-8" stroke="#fff" stroke-width="5" fill="none"/><path d="M-24 -24h48q6 24 2 44h-52q-4-20 2-44z" fill="#fff"/><path d="M-18 -16h36l2 18h-40z" fill="#1d2f6b"/><circle cx="-14" cy="11" r="4.5" fill="#ffc63a"/><circle cx="14" cy="11" r="4.5" fill="#ffc63a"/><path d="M-20 24l-8 10M20 24l8 10M-24 32h48" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  black: '<text y="22" font-family="Chango" font-size="60" text-anchor="middle" fill="#fff6e0">?</text>',
  bike: `<circle cx="-20" cy="12" r="15" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="20" cy="12" r="15" fill="none" stroke="${INK}" stroke-width="6"/><path d="M-20 12l12-24h20l8 24M-8 -12L2 12h-22M12 -12L2 12M12 -12v-10h9M-14 -14h12" stroke="${INK}" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
  wait: `<path d="M-30 4h60v9h-60zM-30 -14h60v9h-60zM-24 10v20M24 10v20" stroke="${INK}" stroke-width="5" fill="${INK}"/>`,
  double: `<path d="M-30 -24L-4 0l-26 24zM0 -24L28 0 0 24z" fill="${INK}"/>`,
  disguise: `<circle cx="-15" cy="-10" r="12" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="15" cy="-10" r="12" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-3 -11h6" stroke="${INK}" stroke-width="5"/><path d="M0 12q-10-10-20-2-6 6-14 2 4 14 20 12 10-2 14-8 4 6 14 8 16 2 20-12-8 4-14-2-10-8-20 2z" fill="${INK}"/>`,
  block: `<path d="M-24 -4v34M24 -4v34" stroke="${INK}" stroke-width="7"/><rect x="-36" y="-22" width="72" height="26" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-32 2l14-22h14L-18 2zM0 2l14-22h14L14 2z" fill="${TOMATO}"/>`,
  biscuits: `<ellipse cy="18" rx="36" ry="11" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="-13" cy="6" r="14" fill="#d99a4e" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="6" r="14" fill="#d99a4e" stroke="${INK}" stroke-width="3"/><circle cy="-10" r="14" fill="#e8b06a" stroke="${INK}" stroke-width="3"/><g fill="#6b3f22"><circle cx="-4" cy="-13" r="3"/><circle cx="5" cy="-8" r="3"/><circle cx="-16" cy="8" r="3"/><circle cx="17" cy="8" r="3"/></g>`,
  neighbour: `<path d="M-32 -30h64v60h-64z" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-30 -28h22q2 34-20 44zM30 -28H8q-2 34 20 44z" fill="${PINK}"/><circle cy="4" r="14" fill="#ffd9bd"/><circle cx="-5" cy="3" r="2.6" fill="${INK}"/><circle cx="5" cy="3" r="2.6" fill="${INK}"/><path d="M-14 0q0-16 14-16T14 0q-14-8-28 0z" fill="#8a5a2f"/><path d="M-16 28q4-12 16-12t16 12z" fill="${SKY}"/>`,
  strike: `<g transform="rotate(-8)"><path d="M-3 4h7v32h-7z" fill="#6b3f22"/><rect x="-36" y="-30" width="72" height="38" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-22 -20l22 20M0 -20l-22 20" stroke="${TOMATO}" stroke-width="6" stroke-linecap="round"/><path d="M12 -20v12M12 -1v1M25 -20v12M25 -1v1" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>`,
};
export const icon = (kind: keyof typeof ICONS) => `<svg viewBox="-40 -40 80 80" aria-hidden="true">${ICONS[kind]}</svg>`;
export const iconArt = (kind: keyof typeof ICONS) => ICONS[kind];
export const homeStop = HOME;
