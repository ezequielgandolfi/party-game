import { areaOf, centreOf, HEIGHT, WIDTH, type Point } from '../../games/slice/cut.ts';
import type { Cake, PieceView } from '../../games/slice/view.ts';

const INK = '#1d1a2f';
const p = (d: string, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const c = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const dots = (at: [number, number][], r = 1.6, fill = INK) => at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`).join('');

/** Each one is about 40x40 around 0,0. */
const ART: Record<string, string> = {
  strawberry: p('M0 19Q-19 5-16-7q3-9 16-7 13-2 16 7Q19 5 0 19z', '#e8344a') + p('M-10-12l6 1 4 5 4-5 6-1-5-6-5 2-5-2z', '#4fb04a') + dots([[-8, -1], [0, 2], [8, -1], [-4, 8], [5, 8]], 1.6, '#ffe08a'),
  chilli: p('M10-12q8 22-8 28-10 4-18 0 14-4 14-26z', '#e02f2f') + p('M-3-10q6-6 14-2l2-7', 'none') + p('M-3-9q7-7 14-2l-1 4q-6-5-12 1z', '#4fb04a'),
  tomato: c(0, 0, 18, '#e8402f') + c(0, 0, 13, '#ff7a5c') + p('M0-11V11M-10-6L10 6M-10 6L10-6', 'none', 'stroke="#e8402f"') + dots([[-5, -7], [5, -7], [-9, 0], [9, 0], [-5, 7], [5, 7]], 2, '#ffe08a'),
  lemon: c(0, 0, 18, '#ffd52e') + c(0, 0, 13, '#fff3a0') + p('M0-12V12M-11-6L11 6M-11 6L11-6', 'none', 'stroke="#ffd52e"'),
  cheese: p('M-18 10V-2L10-15q8 4 8 13v12z', '#ffc21f') + p('M-18-2h36', 'none') + c(-8, 5, 3, '#e09a10') + c(6, 4, 4, '#e09a10'),
  banana: p('M-17-9q4 18 24 16 8-1 10-6 3 8-4 13-14 8-26-4-8-8-8-18z', '#ffe03a') + p('M-17-9l-2-6 5 1 1 5', '#8a5a34'),
  pickle: c(0, 0, 18, '#3f8a3a') + c(0, 0, 13, '#a8d860') + dots([[-5, -4], [5, -4], [0, 6], [-7, 4], [7, 4], [0, -8]], 2, '#5fa84f'),
  broccoli: p('M-5 2h10l3 16H-8z', '#a8d860') + p('M-12 4q-9-3-5-11 0-9 9-8Q0-24 8-15q10-1 9 8 4 8-5 11-6 4-12 0-6 4-12 0z', '#3f9a3f'),
  gummy: p('M-9-10a5 5 0 1 1 6-5h6a5 5 0 1 1 6 5l1 8 8 2-1 6-8-1 2 14H2l-2-6-2 6h-9l2-14-8 1-1-6 8-2z', '#6fd84a') + dots([[-4, -9], [4, -9]], 1.8),
  egg: p('M-16-6Q-12-20 2-16 20-16 17 0q4 14-10 15-10 6-17-4-12-4-6-17z', '#ffffff') + c(0, -1, 8, '#ffb31f'),
  tooth: p('M-13-14q7-5 13 0 6-5 13 0 6 9 0 18-1 14-6 14-3 0-4-10h-6q-1 10-4 10-5 0-6-14-6-9 0-18z', '#f7f7ff') + p('M-7-9q-3 4-1 8', 'none', 'stroke="#b9bdd8"'),
  eye: c(0, 0, 18, '#ffffff') + c(1, 1, 9, '#3f9ad0') + dots([[1, 1]], 5) + p('M-16-6l5 2M-14 8l5-3M8-15l-1 5', 'none', 'stroke="#e8344a" stroke-width="2"'),
  sock: p('M-9-18H7V3l9 5q4 9-5 10-14 0-20-9z', '#3f7fe0') + p('M-9-18H7v7H-9z', '#ffffff') + p('M-9-4H7', 'none', 'stroke="#ffffff"'),
  sardine: p('M-19 0Q-6-14 9-2l10-8v20L9 2Q-6 14-19 0z', '#6fb0dc') + dots([[-11, -2]], 2) + p('M-4-6q4 6 0 12M3-4q3 4 0 8', 'none', 'stroke-width="2"'),
  button: c(0, 0, 18, '#2f5fd0') + c(0, 0, 12, '#5a8cf0') + dots([[-4, -4], [4, -4], [-4, 4], [4, 4]], 2.4),
  pretzel: p('M-8 14Q12 2 12-7q-2-10-12-2-10-8-12 2 0 9 20 21', 'none', 'stroke-width="11"') + p('M-8 14Q12 2 12-7q-2-10-12-2-10-8-12 2 0 9 20 21', 'none', 'stroke="#b8702e" stroke-width="6"') + dots([[-11, -8], [11, -8], [-5, 8], [5, 8]], 1.3, '#fff6e0'),
  mushroom: p('M-6 0H6l2 17H-8z', '#f3e2c4') + p('M-19 2q0-19 19-19T19 2z', '#a8683a') + dots([[-8, -6], [2, -10], [10, -4]], 2.6, '#f3e2c4'),
  snail: p('M-18 14q-2-12 2-14l4 7h28q4 6 2 7z', '#e0b080') + c(4, -1, 13, '#a8683a') + p('M4-1q4-6-3-7-8 1-6 9 4 8 13 4', 'none') + p('M-15 0l-3-9M-12 1l1-9', 'none', 'stroke-width="2.4"'),
  olive: `<ellipse rx="18" ry="14" fill="#4a3a5e"/>` + c(8, -1, 6, '#e8344a') + p('M-11-5q4-5 9-5', 'none', 'stroke="#8f7fb0"'),
  grapes: [[-9, -7], [1, -9], [10, -5], [-5, 2], [6, 4], [0, 13]].map(([x, y]) => c(x, y, 7, '#6a3f9a')).join('') + p('M1-14q0-4 5-6', 'none'),
  onion: c(0, 0, 14, 'none').replace('/>', ' stroke-width="11"/>') + c(0, 0, 14, 'none').replace('/>', ' stroke="#8a4fa8" stroke-width="6"/>'),
  shrimp: p('M14-14q-26-8-30 10-1 18 16 20 8 0 10-6-12 2-13-9 0-9 17-7z', '#ff9a8a') + p('M-4-15l3 9M-15-5l11 2M-12 9l9-6M1 15l1-7M14-14l6-4M13-10l7 1', 'none', 'stroke-width="2.4"') + dots([[8, -11]], 1.8),
  doughnut: c(0, 0, 18, '#ff8fc0') + c(0, 0, 6, '#fff6e0') + p('M-10-7l3 3M8-11l-2 4M12 4l-4 1M-9 9l3-3M3 14l-1-4', 'none', 'stroke="#fff6e0"'),
  ham: p('M-17 2Q-18-14-2-15 17-16 18 0q0 14-16 16-17 1-19-14z', '#ffa0b0') + c(5, -3, 4.5, '#fff6e0') + p('M-11 6q6 6 14 4', 'none', 'stroke="#ffd6dc"'),
};

const inked = (inner: string) => `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
export const toppingArt = (id: string) => `<svg viewBox="-22 -22 44 44" aria-hidden="true">${inked(ART[id])}</svg>`;

const path = (shape: Point[]) => `M${shape.map((q) => q.map((n) => Math.round(n * 10) / 10).join(' ')).join('L')}z`;

export const plateArt = `<ellipse cx="${WIDTH / 2}" cy="${HEIGHT / 2 + 4}" rx="277" ry="233" fill="#fff" stroke="${INK}" stroke-width="5"/><ellipse cx="${WIDTH / 2}" cy="${HEIGHT / 2 + 4}" rx="258" ry="215" fill="#dfe4f0"/>`;

/** One piece with its toppings. `name` has to be different for every piece in the document. */
export function pieceArt(cake: Cake, toppings: string[], piece: PieceView, name: string) {
  const d = path(piece.shape);
  const spots = piece.spots.map((s) => {
    const { kind, x, y, turn } = cake.spots[s];
    return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1.3)">${inked(ART[toppings[kind]])}</g>`;
  }).join('');
  return `<path d="${d}" transform="translate(0 13)" fill="#c98a4a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="${d}" fill="${cake.icing}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <clipPath id="${name}"><path d="${d}"/></clipPath><g clip-path="url(#${name})">${spots}</g>`;
}

/** How far a piece moves away from the others, so everybody sees where the cuts are. */
export function apart(cake: Cake, piece: PieceView, by: number): Point {
  const [cx, cy] = centreOf(cake.shape);
  const [x, y] = centreOf(piece.shape);
  const far = Math.hypot(x - cx, y - cy) || 1;
  const push = piece.shape === cake.shape || areaOf(piece.shape) > 0.98 * areaOf(cake.shape) ? 0 : by;
  return [(push * (x - cx)) / far, (push * (y - cy)) / far];
}
