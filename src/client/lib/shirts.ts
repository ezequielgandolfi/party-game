import { COLORS, PAPER, WIDTHS, type Stroke } from '../../shared/drawing.ts';
import type { ShirtView } from '../../games/shirts/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const CREAM = '#fff6e0';

interface Cloth { name: string; cloth: string; /** A light patch of the same colour, on which every ink shows. */ paper: string; dark: boolean; pop: string; /** Inside letters with an edge of the main colour. */ retro: string }

export const CLOTHS: Cloth[] = [
  { name: 'White', cloth: '#f3ecdc', paper: '#e6dcc4', dark: false, pop: '#e0402a', retro: '#ffc63a' },
  { name: 'Night', cloth: '#30365e', paper: '#c3c9e6', dark: true, pop: '#ffc63a', retro: '#d9432c' },
  { name: 'Red', cloth: '#c93f34', paper: '#f3cdc6', dark: true, pop: '#ffd35c', retro: '#30365e' },
  { name: 'Yellow', cloth: '#f2b632', paper: '#fbe6b0', dark: false, pop: '#c9362a', retro: '#fff6e0' },
  { name: 'Green', cloth: '#2f8a6d', paper: '#c4e5d8', dark: true, pop: '#ffd35c', retro: '#1d4a3c' },
  { name: 'Pink', cloth: '#ee9dbd', paper: '#fadbe7', dark: false, pop: '#7b2f8f', retro: '#fff6e0' },
];

const BODY = 'M146 32C164 66 236 66 254 32L302 46Q324 54 336 72L395 154 342 194 317 166 321 378Q200 396 79 378L83 166 58 194 5 154 64 72Q76 54 98 46Z';

/** The inside of the collar, which belongs behind a neck. */
const collar = (cloth: string) => ['fill="' + cloth + '"', 'fill="#000" opacity=".42"']
  .map((fill) => `<path d="M146 32C164 66 236 66 254 32 240 22 160 22 146 32Z" ${fill} stroke="none"/>`).join('');

const front = (cloth: string) => `<path d="${BODY}" fill="${cloth}"/>
  <path d="M317 166L321 378Q290 384 262 386 306 330 296 200L302 100ZM395 154L342 194 326 176 380 134ZM5 154L58 194 74 176 20 134Z" fill="#000" opacity=".13"/>
  <path d="M83 166L79 378Q92 381 106 383 92 280 102 130ZM98 46Q76 54 64 72L44 100Q80 78 120 52Z" fill="#fff" opacity=".17"/>
  <path d="M84 170Q120 190 128 226M316 170Q284 186 274 214M86 330Q110 344 118 372M315 318Q294 340 290 372M112 74Q104 116 84 164M288 74Q298 116 316 164" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" opacity=".16"/>
  <path d="M137 36C160 82 240 82 263 36" fill="none" stroke="#000" stroke-width="4" opacity=".28"/>
  <path d="M14 144L64 184M386 144L336 184M81 366Q200 383 319 366" fill="none" stroke="#000" stroke-width="3" stroke-dasharray="8 6" opacity=".3"/>
  <path d="${BODY}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;

/** An empty shirt for a 400x400 box. */
export const teeArt = (cloth: string) => collar(cloth) + front(cloth);

const svg = (art: string) => `<svg viewBox="0 0 400 400" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">${art}</svg>`;

export const teeIcon = (color: number) => svg(teeArt(CLOTHS[color].cloth));

function trace(ctx: CanvasRenderingContext2D, { p }: Stroke) {
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  if (p.length === 2) ctx.lineTo(p[0], p[1] + 0.1);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
}

/** Like a sticker with a light edge, so that dark ink shows on dark cloth. White ink gets a dark edge. */
function printPicture(ctx: CanvasRenderingContext2D, strokes: Stroke[], height: number) {
  if (!strokes.length) return;
  let [left, top, right, bottom] = [PAPER, PAPER, 0, 0];
  for (const { p } of strokes) {
    for (let i = 0; i < p.length; i += 2) {
      [left, right] = [Math.min(left, p[i]), Math.max(right, p[i])];
      [top, bottom] = [Math.min(top, p[i + 1]), Math.max(bottom, p[i + 1])];
    }
  }
  const edge = 26;
  const scale = Math.min(204 / (right - left + 2 * edge), height / (bottom - top + 2 * edge), 0.62);
  ctx.save();
  ctx.translate(200, 70 + height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(left + right) / 2, -(top + bottom) / 2);
  ctx.lineCap = ctx.lineJoin = 'round';
  const layer = (color: string | undefined, extra: number, which: (s: Stroke) => boolean = () => true) => {
    for (const s of strokes) if (which(s)) {
      ctx.strokeStyle = color ?? COLORS[s.c];
      ctx.lineWidth = WIDTHS[s.w] + extra;
      trace(ctx, s);
    }
  };
  layer('rgba(29,26,47,.55)', 28);
  layer('#fffaf0', 20);
  layer(INK, 9, (s) => COLORS[s.c] === '#ffffff');
  layer(undefined, 0);
  ctx.restore();
}

interface Lettering { name: string; font: (size: number) => string; upper: boolean; /** Line height, and extra room at the sides, in ems. */ line: number; side: number }
export const LETTERING: Lettering[] = [
  { name: 'Loud', font: (size) => `${size}px Chango`, upper: true, line: 1.04, side: 0 },
  { name: 'Retro', font: (size) => `${size}px Chango`, upper: false, line: 1.16, side: 0.12 },
  { name: 'Wobbly', font: (size) => `800 ${size}px Grandstander`, upper: false, line: 1.12, side: 0.2 },
  { name: 'Label', font: (size) => `800 ${size}px Grandstander`, upper: true, line: 1.24, side: 0.7 },
];
const LONGEST_WORD = 13;
const TEXT_WIDTH = 216;

const textHeight = (text: string) => (text.length <= 10 ? 62 : text.length <= 22 ? 92 : 124);

/** The largest size at which the words fit, and how they are spread over the lines. */
function layOut(ctx: CanvasRenderingContext2D, text: string, style: Lettering, height: number) {
  const words = text.split(' ').flatMap((w) => w.match(new RegExp(`.{1,${LONGEST_WORD}}`, 'gu')) ?? []);
  for (let size = 54; ; size -= 1) {
    ctx.font = style.font(size);
    const room = TEXT_WIDTH - style.side * size;
    const lines: string[] = [];
    for (const word of words) {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && ctx.measureText(longer).width <= room) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    const fits = lines.length * size * style.line <= height && lines.every((l) => ctx.measureText(l).width <= room);
    if (fits || size <= 8) return { size, lines };
  }
}

function printText(ctx: CanvasRenderingContext2D, { text, color, font }: ShirtView, top: number, height: number) {
  const { dark, pop, retro } = CLOTHS[color];
  const style = LETTERING[font];
  const main = dark ? CREAM : INK;
  const { size, lines } = layOut(ctx, style.upper ? text.toUpperCase() : text, style, height);
  const step = size * style.line;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  let letter = 0;
  lines.forEach((words, i) => {
    const y = top + (height - lines.length * step) / 2 + (i + 0.5) * step;
    if (font === 0) {
      ctx.fillStyle = main;
      ctx.fillText(words, 200, y);
    } else if (font === 1) {
      ctx.fillStyle = main;
      for (const d of [0.09, 0.06, 0.03]) ctx.fillText(words, 200 + d * size, y + d * size);
      ctx.strokeStyle = main;
      ctx.lineWidth = size * 0.1;
      ctx.strokeText(words, 200, y);
      ctx.fillStyle = retro;
      ctx.fillText(words, 200, y);
    } else if (font === 2) {
      let x = 200 - ctx.measureText(words).width / 2;
      for (const char of words) {
        const width = ctx.measureText(char).width;
        const swing = letter++ % 2 ? 1 : -1;
        ctx.save();
        ctx.translate(x + width / 2, y + swing * size * 0.05);
        ctx.rotate(swing * 0.11);
        ctx.fillStyle = letter % 4 < 2 ? main : pop;
        ctx.fillText(char, 0, 0);
        ctx.restore();
        x += width;
      }
    } else {
      const width = ctx.measureText(words).width + size * 0.6;
      ctx.fillStyle = main;
      ctx.fillRect(200 - width / 2, y - step * 0.47, width, step * 0.94);
      ctx.fillStyle = dark ? INK : CREAM;
      ctx.fillText(words, 200, y + size * 0.06);
    }
  });
}

/** A shirt as wide as its box, drawn with `pixels` across. On a model, the model brings the back of the collar. */
export function tee(pixels: number, first?: ShirtView, worn = false) {
  const cloth = h('div', { style: 'position:absolute;left:0;top:0;width:100%;height:100%' });
  const canvas = h('canvas', { width: pixels, height: pixels, style: 'position:absolute;left:0;top:0;width:100%;height:100%' }) as HTMLCanvasElement;
  const el = h('div', { role: 'img', style: 'position:relative;width:100%;height:100%' }, cloth, canvas);
  let shown: ShirtView | undefined;
  let color = -1;
  const paint = () => {
    if (!shown) return;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(pixels / 400, 0, 0, pixels / 400, 0, 0);
    ctx.clearRect(0, 0, 400, 400);
    const height = textHeight(shown.text);
    printPicture(ctx, shown.strokes, 298 - height);
    printText(ctx, shown, 372 - height, height);
  };
  const set = (next: ShirtView) => {
    shown = next;
    el.setAttribute('aria-label', next.text);
    if (color !== next.color) cloth.innerHTML = svg((worn ? front : teeArt)(CLOTHS[next.color].cloth));
    color = next.color;
    paint();
  };
  if (first) set(first);
  // A canvas does not ask for fonts by itself.
  if (document.fonts) Promise.all(LETTERING.map((l) => document.fonts.load(l.font(20)))).then(paint, () => {});
  return { el, set };
}

interface Model { skin: string; shade: string; legs: string; head: string }
const eye = (x: number, y: number, r = 15, look = 3) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + look}" cy="${y + 2}" r="${r * 0.42}" fill="${INK}" stroke="none"/>`;

/** Heads end inside the collar, at 200, 50. */
const MODELS: Model[] = [
  { // A giraffe
    skin: '#f0b84a', shade: '#a3622a', legs: '#4a6fa5',
    head: `<path d="M166 60L176-70h48l10 130z" fill="#f0b84a"/><path d="M184-20l18-8 8 18-16 12zM190 26l16-8 14 12-12 14zM212-52l12-4v18z" fill="#a3622a" stroke="none"/>
      <path d="M180-122l-8-28M214-122l8-28" stroke-width="10"/><circle cx="171" cy="-154" r="9" fill="#a3622a"/><circle cx="223" cy="-154" r="9" fill="#a3622a"/>
      <path d="M160-116l-42-18 8 32 34 6zM236-116l42-18-8 32-34 6z" fill="#f0b84a"/><path d="M156-122q44-24 88 0l-6 62q-2 34-38 34t-38-34z" fill="#f0b84a"/><path d="M162-62q38-16 76 0 2 36-38 36t-38-36z" fill="#f8dca0"/>
      ${eye(178, -92)}${eye(222, -92)}<path d="M184-42q16 10 32 0"/>`,
  },
  { // A potato with a moustache
    skin: '#c9935a', shade: '#8f6234', legs: '#6b4a8a',
    head: `<path d="M172 60V20h56v40z" fill="#c9935a"/><path d="M130-20c-16-60 14-112 66-116 58-2 92 40 80 104-8 46-40 72-76 70-40 0-62-22-70-58z" fill="#c9935a"/>
      <path d="M150-86l10-8M250-60l8-4M238-104l4 8M150-10l8 6" stroke="#8f6234"/>${eye(178, -62, 19)}${eye(230, -64, 16)}
      <path d="M204-28c-14-18-44-14-52 8 18 8 38 6 52-8zM204-28c14-18 44-14 52 8-18 8-38 6-52-8z" fill="${INK}"/><path d="M190 6q14 8 28 0"/>`,
  },
  { // A cactus
    skin: '#5fae5a', shade: '#2f6f3f', legs: '#d9713a',
    head: `<path d="M152 60V-70q0-52 48-52t48 52V60z" fill="#5fae5a"/><path d="M176-100V50M200-116V50M224-100V50" stroke="#2f6f3f" stroke-width="4"/>
      <path d="M200-120c-30-10-30-36-10-34 0-20 24-20 24 0 20-2 18 26-14 34z" fill="#ff8fb8"/>${eye(178, -56, 18)}${eye(222, -56, 18)}
      <path d="M152-10h-16M248-16h16M152-84l-14-6M248-84l14-6"/><path d="M180-12q20-16 40 0" stroke-width="7"/>`,
  },
  { // A flamingo
    skin: '#ff8fb8', shade: '#c74f82', legs: '#ff8fb8',
    head: `<path d="M178 60C176 0 262-10 250-70c-6-34-60-40-74-8" fill="none" stroke="${INK}" stroke-width="54" stroke-linecap="round"/><path d="M178 60C176 0 262-10 250-70c-6-34-60-40-74-8" fill="none" stroke="#ff8fb8" stroke-width="42" stroke-linecap="round"/>
      <circle cx="190" cy="-88" r="42" fill="#ff8fb8"/><path d="M156-104q-50 0-50 60 26 4 34-24l24-4z" fill="${CREAM}"/><path d="M107-56q0 14-1 12 26 4 34-24-16 2-33 12z" fill="${INK}"/>${eye(190, -98, 16, -3)}
      <path d="M206-128q4-20 24-20M196-130q-6-20 8-28"/>`,
  },
  { // A robot
    skin: '#a3b6c9', shade: '#6c8097', legs: '#6c8097',
    head: `<path d="M178 60V10h44v50z" fill="#6c8097"/><path d="M178 26h44M178 42h44"/><path d="M200-120v-30" stroke-width="8"/><circle cx="200" cy="-156" r="12" fill="#f2553d"/>
      <rect x="130" y="-122" width="140" height="134" rx="18" fill="#a3b6c9"/><path d="M130-80h-16v40h16M270-80h16v40h-16" fill="#6c8097"/>
      <rect x="148" y="-98" width="104" height="48" rx="10" fill="${INK}"/><circle cx="176" cy="-74" r="13" fill="#7fe3ff" stroke="none"/><circle cx="224" cy="-74" r="13" fill="#7fe3ff" stroke="none"/>
      <path d="M160-20h80v16h-80zM180-20v16M200-20v16M220-20v16" fill="#ffc63a"/>`,
  },
  { // A fish in a bowl
    skin: '#e8f4fa', shade: '#7fb6cf', legs: '#3c4a8a',
    head: `<path d="M156 60h88l-10-34h-68z" fill="#c9d6e2"/><circle cx="200" cy="-52" r="88" fill="#bfe8f7"/><path d="M116-72q42 16 84 0t84 0a88 88 0 1 1-168 0z" fill="#6cc4e6" stroke="none"/>
      <path d="M244-40l34-26v54z" fill="#f28a2e"/><path d="M142-38q20-40 64-36 36 6 44 34-12 32-50 34-44-2-58-32z" fill="#ff9a3c"/><path d="M206-72q-10 34 2 66" stroke="#fff" stroke-width="10"/>${eye(172, -46, 14, -3)}
      <circle cx="134" cy="-76" r="6" fill="#fff" stroke-width="3"/><circle cx="146" cy="-96" r="4" fill="#fff" stroke-width="3"/><circle cx="200" cy="-52" r="88" fill="none"/><path d="M136-100q14-22 38-30" stroke="#fff" stroke-width="9"/>`,
  },
  { // A lamp
    skin: '#d9a441', shade: '#94681c', legs: '#8f2f3f',
    head: `<path d="M190 60V-20h20v80z" fill="#d9a441"/><path d="M160-130h80l46 110H114z" fill="#ffe28a"/><path d="M160-130h80l5 13h-90zM120-34h160l6 14H114z" fill="#f2553d"/>
      ${eye(176, -72, 18)}${eye(224, -72, 18)}<path d="M182-42q18 12 36 0"/><path d="M258-20v44" stroke-width="4"/><circle cx="258" cy="30" r="8" fill="#f2553d"/>`,
  },
  { // A pineapple
    skin: '#f5c233', shade: '#b97e08', legs: '#2f8f83',
    head: `<path d="M200-84C170-90 140-120 146-150c20 4 28 14 34 26-4-20 4-36 20-46 16 10 24 26 20 46 6-12 14-22 34-26 6 30-24 60-54 66z" fill="#3f9e54"/>
      <path d="M136-30q0-68 64-68t64 68q0 90-64 90t-64-90z" fill="#f5c233"/><path d="M146-66l92 100M140-26l70 80M176-92l84 90M254-66L160 38M260-26l-68 80M224-92L140 0" stroke="#b97e08" stroke-width="4"/>
      <path d="M144-54h112v8q-4 26-30 26-20 0-26-22-6 22-26 22-26 0-30-26z" fill="${INK}"/><path d="M158-46l14-2M214-46l14-2" stroke="#fff" stroke-width="5"/><path d="M180 6q20 14 40 0"/>`,
  },
];

/** The body behind the shirt, in the same units, from -170 to 560. */
export function modelArt(index: number, color: number) {
  const { skin, shade, legs, head } = MODELS[index];
  const arm = `<path d="M44 160Q-8 226 14 304" stroke="${INK}" stroke-width="46"/><path d="M44 160Q-8 226 14 304" stroke="${skin}" stroke-width="33"/><circle cx="18" cy="314" r="24" fill="${skin}"/><path d="M12 304l-4 16M24 304l2 18" stroke="${shade}" stroke-width="5"/>`;
  return `<svg viewBox="0 0 400 400" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible"><g stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${collar(CLOTHS[color].cloth)}${arm}<g transform="translate(400 0) scale(-1 1)">${arm}</g>
    <path d="M104 350h192l-8 164h-62l-24-92-24 92h-62z" fill="${legs}"/><path d="M108 514h70v24q-44 8-92 2 0-18 22-26zM292 514h-70v24q44 8 92 2 0-18-22-26z" fill="${INK}"/><path d="M90 540h88M222 540h88" stroke="${CREAM}" stroke-width="5"/>
    ${head}</g></svg>`;
}
