import { LOWER, type Board, type BoardId } from '../../games/board/boards.ts';

type Point = [x: number, y: number];

const random = (i: number) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const times = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const at = (x: number, y: number, art: string, size = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;
const words = (x: number, y: number, size: number, text: string, fill: string) =>
  `<text x="${x}" y="${y}" font-family="Chango" font-size="${size}" fill="${fill}" text-anchor="middle">${text}</text>`;

/** The way between the spaces, as one drawing below all of them. `uses` gets the space that a part belongs to. */
function road(board: Board, { edge, fill, dots, width = 58 }: { edge: string; fill: string; dots: string; width?: number }, uses: (from: number) => boolean = () => true) {
  const parts = board.spaces.flatMap((s, i) => s.next.filter((n) => uses(n >= mainLength(board) ? n : i)).map((n) => ({ from: s, to: board.spaces[n] })));
  const d = parts.map(({ from, to }) => `M${from.x} ${from.y}L${to.x} ${to.y}`).join('');
  const stroke = (color: string, w: number) => `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const arrows = parts.map(({ from, to }) => at((from.x + to.x) / 2, (from.y + to.y) / 2,
    `<path d="M-7 -13L7 0-7 13" fill="none" stroke="${dots}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`, 1, (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI));
  return stroke(edge, width + 14) + stroke(fill, width) + arrows.join('');
}

/** A smooth shape around the outer way of a board, that many pixels further out. */
function around(board: Board, out: number) {
  const loop = board.spaces.filter((_, i) => i < mainLength(board));
  const n = loop.length;
  const points = loop.map((s, i): Point => {
    const [a, b] = [loop[(i + n - 1) % n], loop[(i + 1) % n]];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const long = Math.hypot(dx, dy);
    return [s.x + (dy / long) * out, s.y - (dx / long) * out];
  });
  const p = (i: number) => points[(i + n) % n];
  const curve = points.map((_, i) => {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const handle = (k: 0 | 1) => [b[k] + (c[k] - a[k]) / 6, c[k] - (d[k] - b[k]) / 6];
    const [x, y] = [handle(0), handle(1)];
    return `C${x[0].toFixed()} ${y[0].toFixed()} ${x[1].toFixed()} ${y[1].toFixed()} ${c[0].toFixed()} ${c[1].toFixed()}`;
  });
  return `M${p(0)[0].toFixed()} ${p(0)[1].toFixed()}${curve.join('')}z`;
}
/** The outer way goes back to the start, and the branches come after it. */
const mainLength = (board: Board) => board.spaces.findIndex((s) => s.next.includes(0)) + 1;

function ship(board: Board) {
  const stars = times(150, (i) => `<circle cx="${(random(i) * 1920).toFixed()}" cy="${(random(i + 300) * 1080).toFixed()}" r="${(1 + random(i + 600) * 2.6).toFixed(1)}" opacity="${(0.4 + random(i + 900) * 0.6).toFixed(1)}"/>`);
  const rivets = times(46, (i) => {
    const a = (i / 46) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = 1 / (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (1 / 3.2);
    return `<circle cx="${(757 + 714 * c * r).toFixed()}" cy="${(515 + 384 * s * r).toFixed()}" r="4.5"/>`;
  });
  const hull = (grow: number) => {
    const points = Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const r = 1 / (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (1 / 3.2);
      return `${(757 + (700 + grow) * c * r).toFixed()} ${(515 + (370 + grow) * s * r).toFixed()}`;
    });
    return `M${points.join('L')}z`;
  };
  const screen = (x: number, y: number, w: number, art: string) => `<rect x="${x}" y="${y}" width="${w}" height="62" rx="9" fill="#232a4d"/><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="50" rx="5" fill="#123b4a"/>${art}`;
  return `<defs>
      <radialGradient id="bd-space" cx=".45" cy=".5" r=".8"><stop offset="0" stop-color="#3a2f7a"/><stop offset=".55" stop-color="#1f1a4d"/><stop offset="1" stop-color="#0d0c26"/></radialGradient>
      <radialGradient id="bd-core"><stop offset="0" stop-color="#eaffd0"/><stop offset=".35" stop-color="#8dff7a"/><stop offset="1" stop-color="#35d07f" stop-opacity="0"/></radialGradient>
      <linearGradient id="bd-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#a9b4c9"/></linearGradient>
      <pattern id="bd-plates" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="#4b5688"/><path d="M0 0h120v120H0z" fill="none" stroke="#3f4977" stroke-width="5"/><path d="M12 12h14M94 12h14M12 108h14M94 108h14" stroke="#5d69a0" stroke-width="5" stroke-linecap="round"/></pattern>
    </defs>
    <rect y="-70" width="1920" height="1180" fill="url(#bd-space)"/><g fill="#fff6e0">${stars}</g>
    <ellipse cx="1300" cy="1010" rx="420" ry="90" fill="#8a4fae" opacity=".25"/>
    ${at(1382, 990, `<circle r="78" fill="#ff9a6b"/><path d="M-76 -16q76 26 152 0M-72 20q72 24 144 0" stroke="#e0703f" stroke-width="13" fill="none"/><path d="M-70 26Q-150 62 -128 76 -70 92 60 26T134 -50Q134 -74 72 -28" fill="none" stroke="#ffd8a0" stroke-width="13" stroke-linecap="round"/>`)}
    <path d="M330 120L190 -10h190l180 130zM330 910L180 1060h200l190-150z" fill="#f2553d"/><path d="M330 120L250 -10h60l110 130zM330 910L240 1060h70l120-150z" fill="#ff8a6b"/>
    <path d="${hull(38)}" fill="#0a0920" opacity=".45" transform="translate(10 18)"/><path d="${hull(30)}" fill="url(#bd-hull)"/><g fill="#7c88a3">${rivets}</g><path d="${hull(0)}" fill="#2a3160"/><path d="${hull(-10)}" fill="url(#bd-plates)"/>
    <ellipse cx="760" cy="670" rx="240" ry="150" fill="url(#bd-core)" opacity=".5"/>
    ${at(330, 420, `<rect x="-86" y="-66" width="172" height="152" rx="16" fill="#38406e"/><rect x="-72" y="-52" width="144" height="56" rx="10" fill="#f2553d"/><rect x="-72" y="-52" width="44" height="56" rx="10" fill="#fff6e0"/><rect x="-72" y="18" width="144" height="56" rx="10" fill="#3fc7a0"/><rect x="-72" y="18" width="44" height="56" rx="10" fill="#fff6e0"/>
      <path d="M-20 -36h80M-20 34h80" stroke="#fff" stroke-width="5" opacity=".3" stroke-linecap="round"/><path d="M96 -60v140" stroke="#c3ccd8" stroke-width="7" stroke-linecap="round"/><path d="M96 -30h18M96 0h18M96 30h18M96 58h18M114 -60v140" stroke="#c3ccd8" stroke-width="6" stroke-linecap="round"/>`)}
    ${at(400, 630, `<rect x="-140" y="-60" width="92" height="136" rx="34" fill="#c3ccd8"/><rect x="-140" y="-14" width="92" height="18" fill="#f2553d"/><circle cx="-94" cy="-34" r="15" fill="#fff6e0"/><path d="M-94 -34l8-8" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/>
      <path d="M-48 -30h70v66h72M-48 40h40v26h140" fill="none" stroke="#ff8a3c" stroke-width="17" stroke-linejoin="round"/><path d="M-48 -34h74v66h68" fill="none" stroke="#ffc08a" stroke-width="4" stroke-linejoin="round"/><circle cx="58" cy="36" r="19" fill="#f2553d"/><path d="M58 20v32M42 36h32" stroke="#fff6e0" stroke-width="5"/>
      <path d="M58 -22c-14-14 6-22-6-38M84 -22c-14-14 6-22-6-38" class="bd-steam" stroke="#fff" stroke-width="7" opacity=".4" fill="none" stroke-linecap="round"/>`)}
    ${at(740, 672, `<ellipse cy="66" rx="104" ry="24" fill="#232a4d"/><path d="M-90 62q0 -26 90 -26t90 26v8q-20 20-90 20t-90-20z" fill="#7c88a3"/><circle class="bd-core" cy="-8" r="62" fill="url(#bd-core)"/><path d="M-46 44v-90q0-26 46-26t46 26v90" fill="#c8ffd8" opacity=".25"/><circle cy="-8" r="25" fill="#eaffd0"/><path d="M-46 44v-90M46 44v-90" stroke="#c3ccd8" stroke-width="9"/><path d="M-58 -52q0-26 58-26t58 26z" fill="#c3ccd8"/>
      <g transform="translate(0 66)"><rect x="-54" y="-14" width="108" height="28" rx="6" fill="#ffc63a"/><path d="M-40 14l16-28h16l-16 28zM-8 14L8 -14h16L8 14zM24 14l16-28h14v4L38 14z" fill="#1d1a2f"/></g>`)}
    ${at(1130, 410, `<path d="M-190 40Q-150 -76 0 -80 150 -76 190 40q-60 34-190 34T-190 40z" fill="#38406e"/><path d="M-170 34Q-130 -56 0 -60 130 -56 170 34q-60 26-170 26T-170 34z" fill="#5a66a3"/>
      ${screen(-134, -46, 78, '<path d="M-118 -8l12-16 12 12 12-20 12 14" fill="none" stroke="#9df0d2" stroke-width="5" stroke-linejoin="round"/>')}${screen(-44, -56, 88, '<circle cy="-25" r="17" fill="none" stroke="#9df0d2" stroke-width="4"/><path d="M0 -25l11-11" stroke="#9df0d2" stroke-width="4"/><circle cx="-7" cy="-31" r="3" fill="#f2553d"/>')}${screen(56, -46, 78, '<path d="M72 -28h40M72 -15h24M72 -2h34" stroke="#ffc63a" stroke-width="5" stroke-linecap="round"/>')}
      <g transform="translate(-96 34)"><circle r="8" fill="#f2553d"/><circle cx="24" r="8" fill="#ffc63a"/><circle cx="48" r="8" fill="#3fc7a0"/></g><path d="M52 40l12-26M88 40l12-26" stroke="#c3ccd8" stroke-width="7" stroke-linecap="round"/><circle cx="64" cy="13" r="8" fill="#f2553d"/><circle cx="100" cy="13" r="8" fill="#5cb8ff"/>
      <path d="M-34 124q0-44 34-44t34 44v14h-68z" fill="#f2553d"/><rect x="-44" y="130" width="88" height="20" rx="10" fill="#96281a"/>`)}
    ${road(board, { edge: '#2a3160', fill: '#8793c4', dots: '#dfe5ff' }, (i) => i < mainLength(board))}
    ${road(board, { edge: '#1c5a45', fill: '#4fd08c', dots: '#eaffd0' }, (i) => i >= mainLength(board))}`;
}

function market(board: Board) {
  const PRODUCTS = ['#f2553d', '#ffc63a', '#3fc7a0', '#5cb8ff', '#ff8fb8', '#fff6e0', '#b66bf0', '#ff8a3c'];
  let k = 0;
  const shelf = (x: number, y: number, w: number, rows = 2) => {
    const tall = rows * 54 + 14;
    const goods = times(rows, (r) => {
      let out = '';
      for (let px = 12; px < w - 26;) {
        k++;
        const [wide, high] = [16 + random(k) * 18, 22 + random(k + 50) * 17];
        const color = PRODUCTS[Math.floor(random(k + 99) * PRODUCTS.length)];
        const top = 10 + r * 54 + 42 - high;
        if (random(k + 7) > 0.12) {
          out += random(k + 20) < 0.3
            ? `<circle cx="${(px + 13).toFixed()}" cy="${10 + r * 54 + 29}" r="13" fill="${color}"/><circle cx="${(px + 9).toFixed()}" cy="${10 + r * 54 + 25}" r="4" fill="#fff" opacity=".5"/>`
            : `<rect x="${px.toFixed()}" y="${top.toFixed()}" width="${wide.toFixed()}" height="${high.toFixed()}" rx="4" fill="${color}"/><path d="M${(px + 3).toFixed()} ${(top + high * 0.42).toFixed()}h${(wide - 6).toFixed()}" stroke="#1d1a2f" stroke-width="5" opacity=".22"/>`;
        }
        px += Math.max(wide, 26) + 4;
      }
      return `<rect x="8" y="${10 + r * 54}" width="${w - 16}" height="42" fill="#2b1d3f"/>${out}<rect x="4" y="${52 + r * 54}" width="${w - 8}" height="10" fill="#c79a63"/>`;
    });
    return at(x, y, `<rect x="8" y="${tall - 6}" width="${w}" height="22" rx="8" fill="#000" opacity=".28"/><path d="M0 0l12-16h${w - 24}l12 16z" fill="#c79a63"/><rect width="${w}" height="${tall}" rx="6" fill="#8a5a34"/>${goods}`);
  };
  const ghost = (x: number, y: number, size: number, mouth: string, delay: number) => at(x, y, `<g class="bd-ghost" style="animation-delay:${delay}s"><path d="M-40 52V-6q0-50 40-50t40 50v58l-13-11-13 13-14-13-14 13-13-13z" fill="#f2f0ff" opacity=".93"/><circle cx="-14" cy="-10" r="7" fill="#1d1a2f"/><circle cx="14" cy="-10" r="7" fill="#1d1a2f"/><circle cx="-24" cy="6" r="6" fill="#ff8fb8" opacity=".6"/><circle cx="24" cy="6" r="6" fill="#ff8fb8" opacity=".6"/>${mouth}</g>`, size);
  const lamp = (x: number) => `<path d="M${x} 0v96" stroke="#120f26" stroke-width="7"/><path d="M${x - 46} 128q0-36 46-36t46 36z" fill="#3fc7a0"/><ellipse cx="${x}" cy="128" rx="46" ry="9" fill="#fff3b8"/><path d="M${x - 44} 130L${x - 190} 620h380L${x + 44} 130z" fill="url(#bd-light)"/>`;
  return `<defs>
      <pattern id="bd-tiles" width="150" height="150" patternUnits="userSpaceOnUse"><rect width="150" height="150" fill="#3d5a78"/><path d="M0 0h75v75H0zM75 75h75v75H75z" fill="#466886"/></pattern>
      <linearGradient id="bd-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8" stop-opacity=".36"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></linearGradient>
      <linearGradient id="bd-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1538"/><stop offset="1" stop-color="#3b2c63"/></linearGradient>
      <radialGradient id="bd-dim" cx=".4" cy=".48" r=".75"><stop offset=".55" stop-color="#120f26" stop-opacity="0"/><stop offset="1" stop-color="#120f26" stop-opacity=".7"/></radialGradient>
    </defs>
    <rect y="-70" width="1920" height="1180" fill="url(#bd-tiles)"/><rect y="-70" width="1920" height="176" fill="url(#bd-night)"/><path d="M0 104h1920v12H0z" fill="#ffc63a"/>
    ${times(24, (i) => `<path d="M${i * 80} 116h80v14q-40 34-80 0z" fill="${i % 2 ? '#fff6e0' : '#f2553d'}"/>`)}
    ${road(board, { edge: '#22314a', fill: '#e9dcc0', dots: '#b39a6a' }, (i) => i < mainLength(board))}
    ${road(board, { edge: '#22314a', fill: '#bfe6f5', dots: '#5b9dbd' }, (i) => i >= mainLength(board) && i < mainLength(board) + 4)}
    ${road(board, { edge: '#22314a', fill: '#b7a3e6', dots: '#6a55a8' }, (i) => i >= mainLength(board) + 4)}
    ${shelf(208, 318, 254)}${shelf(208, 466, 254)}${shelf(208, 614, 254)}
    ${shelf(618, 318, 308)}
    ${at(772, 540, `<ellipse cy="62" rx="150" ry="26" fill="#000" opacity=".25"/><path d="M-140 0h280v56q-140 22-280 0z" fill="#8a5a34"/><path d="M-150 -4h300v18q-150 16-300 0z" fill="#fff6e0"/>${times(10, (i) => `<path d="M${-150 + i * 30} 8h30v10q-15 14-30 0z" fill="${i % 2 ? '#fff6e0' : '#ffc63a'}"/>`)}
      <path d="M-120 -4v-36l96-30v66z" fill="#ffc63a"/><path d="M-120 -40l96-30 22 18-96 26z" fill="#ffe08a"/><circle cx="-90" cy="-20" r="8" fill="#d99512"/><circle cx="-54" cy="-30" r="10" fill="#d99512"/><circle cx="-60" cy="-10" r="5" fill="#d99512"/><path d="M14 -4a44 44 0 0 1 88 0z" fill="#f2553d"/><path d="M58 -48v44M58 -4L26 -34M58 -4L90 -34" stroke="#ff9d8c" stroke-width="4"/><path d="M106 -4v-44h26v44z" fill="#fff6e0"/>${words(0, 48, 26, 'CHEESE', '#fff6e0')}`)}
    ${shelf(618, 630, 308)}
    ${shelf(1090, 312, 236)}
    ${at(1382, 700, `<ellipse cy="152" rx="96" ry="16" fill="#000" opacity=".25"/><rect x="-80" y="-124" width="160" height="272" rx="14" fill="#dfeffa"/><rect x="-66" y="-108" width="132" height="150" rx="8" fill="#5cb8ff"/><path d="M-66 -40h132M-66 12h132" stroke="#dfeffa" stroke-width="7"/>
      <rect x="-54" y="-84" width="30" height="40" rx="4" fill="#fff6e0"/><rect x="-16" y="-76" width="34" height="32" rx="4" fill="#ff8fb8"/><circle cx="44" cy="-58" r="14" fill="#3fc7a0"/><rect x="24" y="-26" width="34" height="34" rx="4" fill="#ffc63a"/><path d="M-50 8v-26q0-16 16-16t16 16V8z" fill="#1d1a2f"/><path d="M-44 8v-18q0-10 10-10t10 10V8z" fill="#fff"/><circle cx="-39" cy="-18" r="2.5" fill="#1d1a2f"/><circle cx="-29" cy="-18" r="2.5" fill="#1d1a2f"/><path d="M-38 -12h8l-4 6z" fill="#ff8a3c"/>
      <path d="M-66 -108l70 0-70 84z" fill="#fff" opacity=".28"/>${words(0, 84, 27, 'FROZEN', '#2368a8')}${words(0, 120, 27, 'STUFF', '#2368a8')}<path d="M-80 -124h160l-8 18q-8 18-16 0-8 26-18 0-8 14-16 0-8 30-18 0-8 16-18 0-6 24-16 0-8 16-18 0z" fill="#fff"/>`)}
    ${ghost(1112, 640, 0.95, '<ellipse cy="10" rx="7" ry="9" fill="#1d1a2f"/>', 0)}
    ${lamp(330)}${lamp(1210)}
    ${at(1180, 965, times(4, (i) => `<g transform="translate(${i * 42} 0)"><path d="M-66 -52h16l14 66h84" fill="none" stroke="#dfe5ee" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-46 -40H56L44 0H-36z" fill="#9aa3b5" opacity=".5"/><path d="M-46 -40H56L44 0H-36zM-20 -40l6 40M8 -40V0M34 -40l-6 40M-40 -20h90" fill="none" stroke="#dfe5ee" stroke-width="4"/><circle cx="-22" cy="30" r="9" fill="#1d1a2f"/><circle cx="36" cy="30" r="9" fill="#1d1a2f"/></g>`), 1.1)}
    <rect y="-70" width="1920" height="1180" fill="url(#bd-dim)"/>`;
}

function volcano(board: Board) {
  const palm = (x: number, y: number, size: number, turn = 0) => at(x, y, `<ellipse cx="6" cy="4" rx="40" ry="10" fill="#000" opacity=".18"/><path d="M-8 4Q-2 -60 14 -106l14 4Q10 -54 10 4z" fill="#8a5a34"/><path d="M-4 -24h14M0 -50h14M6 -76h14" stroke="#6b3f22" stroke-width="5"/>
    <g class="bd-palm"><path d="M20 -108Q-20 -150 -64 -112 -24 -124 20 -100zM20 -108Q-14 -112 -44 -70 -10 -96 24 -100zM20 -108Q28 -160 76 -150 44 -134 28 -102zM20 -108Q62 -130 92 -92 56 -106 22 -100zM20 -108Q56 -98 62 -54 44 -88 18 -100z" fill="#2f9e58"/><path d="M20 -108Q-20 -150 -64 -112 -20 -134 20 -108zM20 -108Q28 -160 76 -150 40 -146 20 -108z" fill="#4fc274"/></g><circle cx="16" cy="-98" r="7" fill="#6b3f22"/><circle cx="28" cy="-94" r="7" fill="#6b3f22"/>`, size, turn);
  const parasol = (x: number, y: number, color: string) => at(x, y, `<ellipse cx="20" cy="42" rx="66" ry="12" fill="#000" opacity=".16"/><path d="M12 46h92l12-14H26z" fill="#fff6e0"/><path d="M26 32L10 8" stroke="#fff6e0" stroke-width="9" stroke-linecap="round"/><path d="M0 -38v84" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/><path d="M-66 -24Q-54 -74 0 -76 54 -74 66 -24q-14-10-26 0-14-10-26 0-14-10-28 0-14-10-26 0-14-10-26 0z" fill="${color}"/><path d="M-14 -24q0-40 14-52 14 12 14 52-14-10-28 0z" fill="#fff6e0"/>`);
  const waves = times(46, (i) => {
    const [x, y] = [random(i) * 1900, random(i + 70) * 1080];
    return `<path d="M${x.toFixed()} ${y.toFixed()}q14-12 28 0t28 0" stroke="#9be3ea" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>`;
  });
  const main = mainLength(board);
  return `<defs>
      <linearGradient id="bd-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36bcc9"/><stop offset="1" stop-color="#147a9e"/></linearGradient>
      <linearGradient id="bd-hill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f6272"/><stop offset=".5" stop-color="#7a5063"/><stop offset="1" stop-color="#533649"/></linearGradient>
      <linearGradient id="bd-lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#f2412a"/></linearGradient>
    </defs>
    <rect y="-70" width="1920" height="1180" fill="url(#bd-sea)"/>${waves}
    <path d="${around(board, 118)}" fill="#8fe6e6" opacity=".45"/><path d="${around(board, 96)}" fill="#c9f6f0" opacity=".7"/><path d="${around(board, 80)}" fill="#e3bd76"/><path d="${around(board, 68)}" fill="#f8dc9a"/><path d="${around(board, -58)}" fill="#e3bd76" opacity=".6"/><path d="${around(board, -68)}" fill="#5fbf62"/>
    ${times(34, (i) => `<path d="M${(330 + random(i + 11) * 900).toFixed()} ${(330 + random(i + 44) * 330).toFixed()}q6-14 12 0q6-14 12 0" stroke="#3f9e4c" stroke-width="5" fill="none" stroke-linecap="round"/>`)}
    ${palm(352, 420, 0.72)}${palm(1180, 400, 0.72, 4)}
    <ellipse cx="800" cy="652" rx="370" ry="36" fill="#000" opacity=".16"/><path d="M430 640Q600 560 706 316q90-34 180 0 106 244 292 324-180 46-372 40T430 640z" fill="url(#bd-hill)"/>
    <path d="M430 640Q600 560 706 316q30-12 60-16-40 210-150 360-110-4-186-20z" fill="#a87a86" opacity=".55"/>
    <path d="M706 316q90-34 180 0l20 46q-16 30-34 4-14 74-36 74t-24-76q-10 40-30 40t-26-44q-22 34-40 2-12 14-22 6z" fill="url(#bd-lava)"/><ellipse cx="796" cy="314" rx="90" ry="21" fill="#ffd84a"/><ellipse cx="796" cy="318" rx="68" ry="13" fill="#f2412a"/>
    <g fill="#fff" class="bd-smoke"><circle cx="776" cy="276" r="24"/><circle cx="812" cy="258" r="30"/><circle cx="846" cy="280" r="20"/></g>
    <path d="M880 700q20-74 190-66 210-4 206 70-6 64-190 62-190 2-206-66z" fill="#e3bd76"/><path d="M896 700q20-60 176-54 194-4 188 56-8 50-174 48-176 2-190-50z" fill="#3fb9dd"/><path d="M930 690q20-22 60-24M1150 736q50 0 76-20" stroke="#b9eef7" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${at(1000, 708, '<ellipse rx="38" ry="17" fill="#f2553d"/><ellipse cy="-3" rx="19" ry="7" fill="#3fb9dd"/><path d="M-34 -8l12 6M34 -8l-12 6M-22 14l7-9M22 14l-7-9" stroke="#fff6e0" stroke-width="8"/>')}
    ${at(1172, 700, '<ellipse cy="12" rx="40" ry="14" fill="#ff8fb8"/><path d="M20 8q22-26 4-44-16-12-22 6" fill="none" stroke="#ff8fb8" stroke-width="12" stroke-linecap="round"/><path d="M2 -32l-10 10 12-2z" fill="#1d1a2f"/><circle cx="12" cy="-38" r="3" fill="#1d1a2f"/><path d="M-40 8q-16-18-4-24 10 12 26 14z" fill="#e0668f"/>')}
    ${road(board, { edge: '#c99a52', fill: '#fff0c4', dots: '#d9a95b' }, (i) => i < main)}
    ${road(board, { edge: '#33202d', fill: '#b98a78', dots: '#ffd84a' }, (i) => i >= main && i < main + 5)}
    ${road(board, { edge: '#5c3a20', fill: '#b57d49', dots: '#5c3a20', width: 54 }, (i) => i >= main + 5)}
    ${at(330, 610, `<ellipse cy="72" rx="126" ry="20" fill="#000" opacity=".18"/><path d="M-84 -6h168v74H-84z" fill="#c98d4e"/><path d="M-60 -6v74M-36 -6v74M-12 -6v74M12 -6v74M36 -6v74M60 -6v74" stroke="#a36c35" stroke-width="5"/><path d="M-26 68V18q26-26 52 0v50z" fill="#5c3a20"/><rect x="-74" y="12" width="36" height="28" rx="4" fill="#ffd84a"/><rect x="38" y="12" width="36" height="28" rx="4" fill="#ffd84a"/>
      <path d="M-120 4Q-60 -40 -34 -100h68Q60 -40 120 4q-20 14-30 0-14 16-30 0-14 16-30 0-14 16-30 0-14 16-30 0-14 16-30 0-14 16-30 0-10 14-30 0z" fill="#e8b450"/><path d="M-70 -40q70 20 140 0M-50 -70q50 14 100 0" stroke="#c48a2a" stroke-width="5" fill="none"/><rect x="-48" y="-28" width="96" height="32" rx="6" fill="#fff6e0"/>${words(0, -3, 25, 'HOTEL', '#f2553d')}`)}
    ${palm(470, 690, 0.85, -5)}${palm(210, 600, 0.8, -8)}${parasol(620, 700, '#f2553d')}${parasol(775, 720, '#5cb8ff')}${palm(1290, 470, 0.85, 6)}
    ${at(1330, 985, `<ellipse cy="46" rx="150" ry="12" fill="#0f6484" opacity=".6"/><path d="M-130 0h270l-34 46H-104z" fill="#fff6e0"/><path d="M-122 12h252l-8 12H-114z" fill="#f2553d"/><path d="M-88 -34H86v34H-88zM-62 -62H50v28H-62z" fill="#fff"/><path d="M-72 -26h16v14h-16zM-44 -26h16v14h-16zM-16 -26h16v14h-16zM12 -26h16v14H12zM40 -26h16v14H40z" fill="#5cb8ff"/><path d="M-34 -94h22v32h-22zM8 -94h22v32H8z" fill="#f2553d"/><path d="M-34 -94h22v9h-22zM8 -94h22v9H8z" fill="#1d1a2f"/>`, 0.95)}
    ${at(560, 1010, '<g class="bd-shark"><path d="M-30 20Q-24 -34 26 -40 8 -10 22 20z" fill="#5b6b80"/><path d="M-60 24q20-12 40 0t40 0 40 0" stroke="#c9f6f0" stroke-width="8" fill="none" stroke-linecap="round"/></g>')}`;
}

const DRAW: Record<BoardId, (board: Board) => string> = { ship, market, volcano };

export function mapArt(board: Board) {
  const raised = { ...board, spaces: board.spaces.map((s) => ({ ...s, y: (s.y - LOWER.top) / LOWER.scale })) };
  return `<svg viewBox="0 0 1920 1080" aria-hidden="true"><g transform="translate(0 ${LOWER.top}) scale(1 ${LOWER.scale})">${DRAW[board.id](raised)}</g></svg>`;
}
