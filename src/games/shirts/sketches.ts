import { pick } from '../../server/random.ts';
import type { Stroke } from '../../shared/drawing.ts';

const [INK, RED, YELLOW, GREEN, BLUE, BROWN, PINK, WHITE] = [0, 1, 2, 3, 4, 5, 6, 10];

const shaky = (n: number) => Math.max(0, Math.min(600, Math.round(n + (Math.random() - 0.5) * 6)));
const line = (c: number, w: number, ...p: number[]): Stroke => ({ c, w, p: p.map(shaky) });

/** Part of an ellipse, in turns. */
function arc(c: number, w: number, x: number, y: number, rx: number, ry: number, from = 0, to = 1.02): Stroke {
  const steps = Math.max(8, Math.round((to - from) * 34));
  return line(c, w, ...Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (from + ((to - from) * i) / steps) * 2 * Math.PI;
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  }).flat());
}

/** Somebody colouring in an ellipse, quickly. */
function blob(c: number, x: number, y: number, rx: number, ry: number): Stroke {
  const rows = Math.ceil((2 * ry) / 15);
  return line(c, 1, ...Array.from({ length: rows + 1 }, (_, i) => {
    const dy = -ry + (2 * ry * i) / rows;
    const dx = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2));
    return i % 2 ? [x + dx, y + dy, x - dx, y + dy] : [x - dx, y + dy, x + dx, y + dy];
  }).flat());
}

const dot = (x: number, y: number): Stroke => ({ c: INK, w: 1, p: [x, y, x + 2, y + 2] });
const eyes = (x: number, y: number, apart: number) => [
  blob(WHITE, x - apart, y, 20, 24), blob(WHITE, x + apart, y, 20, 24),
  arc(INK, 0, x - apart, y, 32, 36), arc(INK, 0, x + apart, y, 32, 36), dot(x - apart + 6, y + 8), dot(x + apart + 6, y + 8),
];
const smile = (x: number, y: number, r: number) => arc(INK, 0, x, y, r, r * 0.6, 0.05, 0.45);

/** What Norbert draws when the players do not. */
const SKETCHES: (() => Stroke[])[] = [
  function potato() {
    return [blob(BROWN, 300, 270, 130, 170), arc(INK, 0, 300, 270, 145, 185), ...eyes(300, 220, 46), smile(300, 300, 50),
      line(INK, 0, 250, 450, 245, 540, 205, 545), line(INK, 0, 350, 450, 355, 540, 395, 545),
      line(INK, 0, 158, 290, 90, 340, 80, 300), line(INK, 0, 442, 290, 510, 240, 520, 280)];
  },
  function fish() {
    return [blob(BLUE, 260, 300, 160, 100), arc(INK, 0, 260, 300, 175, 115), line(INK, 0, 425, 290, 530, 200, 530, 400, 425, 312),
      blob(WHITE, 170, 270, 20, 22), arc(INK, 0, 170, 270, 32, 34), dot(166, 274), arc(INK, 0, 240, 300, 40, 70, -0.2, 0.2),
      arc(INK, 0, 300, 300, 40, 70, -0.2, 0.2), arc(INK, 0, 118, 335, 40, 24, 0, 0.4), arc(BLUE, 0, 70, 180, 20, 20), arc(BLUE, 0, 100, 110, 13, 13)];
  },
  function cat() {
    return [blob(YELLOW, 300, 320, 150, 125), arc(INK, 0, 300, 320, 165, 140), line(INK, 0, 170, 230, 165, 110, 255, 185),
      line(INK, 0, 430, 230, 435, 110, 345, 185), ...eyes(300, 290, 62), line(PINK, 1, 288, 345, 312, 345, 300, 356, 288, 345),
      arc(INK, 0, 275, 372, 25, 20, 0, 0.5), arc(INK, 0, 325, 372, 25, 20, 0, 0.5),
      line(INK, 0, 190, 350, 60, 330), line(INK, 0, 190, 372, 65, 390), line(INK, 0, 410, 350, 540, 330), line(INK, 0, 410, 372, 535, 390)];
  },
  function ghost() {
    return [blob(WHITE, 300, 250, 120, 140), blob(WHITE, 300, 380, 125, 70), line(INK, 0, 160, 470, 160, 250, 180, 160, 240, 105, 300, 90,
      360, 105, 420, 160, 440, 250, 440, 470, 395, 425, 350, 475, 300, 425, 250, 475, 205, 425, 160, 470),
      dot(255, 220), dot(345, 220), blob(INK, 300, 310, 22, 34)];
  },
  function snail() {
    return [blob(PINK, 330, 270, 120, 115), arc(INK, 0, 330, 270, 135, 130), arc(INK, 0, 325, 280, 85, 80, 0.2, 1.1), arc(INK, 0, 320, 285, 40, 36, 0, 0.9),
      line(GREEN, 1, 500, 420, 200, 425, 150, 400, 130, 300, 125, 250), line(INK, 0, 125, 235, 90, 160), line(INK, 0, 140, 235, 165, 155),
      dot(88, 150), dot(166, 145), smile(110, 310, 24)];
  },
  function sun() {
    return [blob(YELLOW, 300, 300, 115, 115), arc(INK, 0, 300, 300, 130, 130),
      ...Array.from({ length: 10 }, (_, i) => {
        const [x, y] = [Math.cos((i / 10) * 2 * Math.PI), Math.sin((i / 10) * 2 * Math.PI)];
        return line(YELLOW, 1, 300 + x * 160, 300 + y * 160, 300 + x * 235, 300 + y * 235);
      }),
      blob(INK, 250, 275, 36, 22), blob(INK, 350, 275, 36, 22), line(INK, 1, 185, 262, 415, 262), smile(300, 330, 60)];
  },
  function robot() {
    return [blob(BLUE, 300, 200, 105, 80), line(INK, 0, 180, 110, 420, 110, 420, 295, 180, 295, 180, 110), line(INK, 0, 300, 110, 300, 55), dot(300, 46),
      ...eyes(300, 185, 50), line(RED, 1, 250, 255, 350, 255), line(INK, 0, 215, 320, 385, 320, 385, 480, 215, 480, 215, 320),
      dot(260, 370), line(GREEN, 1, 320, 370, 350, 370), line(INK, 0, 215, 350, 120, 400, 100, 370), line(INK, 0, 385, 350, 480, 300, 500, 330),
      line(INK, 0, 255, 480, 255, 550, 220, 550), line(INK, 0, 345, 480, 345, 550, 380, 550)];
  },
  function toast() {
    return [blob(BROWN, 300, 310, 150, 140), blob(YELLOW, 300, 320, 115, 110),
      line(INK, 0, 160, 480, 160, 260, 120, 215, 140, 150, 220, 120, 380, 120, 460, 150, 480, 215, 440, 260, 440, 480, 160, 480),
      ...eyes(300, 270, 52), arc(INK, 0, 300, 400, 46, 34, 0.55, 0.95)];
  },
  function cactus() {
    return [blob(GREEN, 300, 280, 62, 180), arc(INK, 0, 300, 280, 78, 196), line(GREEN, 1, 220, 330, 140, 320, 135, 220), line(GREEN, 1, 380, 290, 460, 280, 465, 180),
      line(RED, 1, 280, 70, 300, 50, 320, 70, 300, 84, 280, 70), ...eyes(300, 230, 34), smile(300, 300, 30),
      line(BROWN, 1, 215, 470, 385, 470, 365, 555, 235, 555, 215, 470), line(INK, 0, 205, 462, 395, 462)];
  },
  function crown() {
    return [blob(YELLOW, 300, 370, 160, 60), line(INK, 0, 120, 440, 100, 180, 200, 300, 300, 130, 400, 300, 500, 180, 480, 440, 120, 440),
      line(YELLOW, 1, 150, 330, 300, 230, 450, 330), dot(300, 118), blob(RED, 300, 390, 22, 22), blob(BLUE, 200, 390, 16, 16), blob(GREEN, 400, 390, 16, 16)];
  },
];

let last = -1;

/** Never the same one twice in a row. */
export function sketch(): Stroke[] {
  last = pick(SKETCHES.map((_, i) => i).filter((i) => i !== last));
  return SKETCHES[last]();
}
