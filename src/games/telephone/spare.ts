import type { Stroke } from '../../shared/drawing.ts';

/** What Norbert makes when somebody leaves a page empty, so that the book can go on. */
const oval = (c: number, x: number, y: number, rx: number, ry = rx, from = 0, to = 1): Stroke => ({
  c, w: 0,
  p: Array.from({ length: 33 }, (_, i) => {
    const angle = 2 * Math.PI * (from + ((to - from) * i) / 32);
    return [Math.round(x + Math.cos(angle) * rx), Math.round(y + Math.sin(angle) * ry)];
  }).flat(),
});
const line = (c: number, ...p: number[]): Stroke => ({ c, w: 0, p });
const thick = (c: number, ...p: number[]): Stroke => ({ c, w: 1, p });
const face = (x: number, y: number, size: number): Stroke[] => [
  oval(0, x - size, y, size * 0.2), oval(0, x + size, y, size * 0.2), oval(0, x, y + size * 1.6, size * 0.8, size * 0.5, 0.55, 0.95),
];

export const SPARE_DRAWINGS: Stroke[][] = [
  // A potato
  [oval(5, 300, 310, 170, 120), ...face(300, 280, 45), line(5, 190, 250, 200, 256), line(5, 400, 370, 410, 376), line(5, 230, 380, 236, 390)],
  // A fish
  [oval(4, 270, 300, 150, 85), line(4, 415, 300, 510, 220, 510, 380, 415, 300), oval(0, 190, 280, 14), line(0, 130, 330, 170, 335), oval(4, 80, 200, 14), oval(4, 100, 140, 20)],
  // A snail
  [oval(5, 330, 280, 100), oval(5, 330, 280, 62), oval(5, 330, 280, 26), line(3, 460, 385, 160, 385, 130, 300, 100, 240), line(3, 145, 320, 160, 235), oval(0, 98, 228, 10), oval(0, 162, 222, 10)],
  // A house that has seen things
  [line(0, 170, 500, 170, 280, 430, 280, 430, 500, 170, 500), line(1, 140, 285, 300, 140, 460, 285), line(5, 270, 500, 270, 410, 330, 410, 330, 500), oval(4, 225, 345, 26), oval(4, 375, 345, 26)],
  // A cactus
  [thick(3, 300, 470, 300, 170), thick(3, 300, 350, 210, 350, 210, 260), thick(3, 300, 300, 390, 300, 390, 200), line(5, 230, 470, 370, 470, 345, 560, 255, 560, 230, 470), ...face(300, 500, 20)],
  // A cloud with a bad day
  [oval(9, 230, 230, 80, 60), oval(9, 330, 200, 90, 75), oval(9, 420, 240, 70, 55), line(4, 240, 330, 225, 390), line(4, 320, 330, 305, 400), line(4, 400, 330, 385, 390), ...face(325, 215, 30)],
  // A snowman
  [oval(0, 300, 430, 110), oval(0, 300, 250, 75), ...face(300, 235, 26), line(2, 300, 258, 350, 268), line(5, 200, 400, 110, 330), line(5, 400, 400, 490, 330), thick(0, 240, 175, 360, 175)],
  // A ghost
  [line(0, 190, 480, 190, 250, 230, 160, 300, 130, 370, 160, 410, 250, 410, 480, 365, 440, 320, 480, 275, 440, 235, 480, 190, 480), oval(0, 260, 260, 22, 30), oval(0, 345, 260, 22, 30), oval(0, 302, 350, 26, 36)],
  // A boat
  [line(5, 130, 390, 470, 390, 400, 480, 200, 480, 130, 390), line(0, 300, 390, 300, 130), line(1, 300, 140, 430, 330, 300, 330), line(4, 60, 500, 130, 480, 200, 505, 270, 485, 340, 505, 410, 485, 480, 505, 550, 485)],
  // An umbrella nobody needs
  [oval(7, 300, 290, 180, 160, 0.5, 1), line(7, 120, 290, 480, 290), line(0, 300, 290, 300, 480, 285, 510, 255, 505, 250, 480), line(7, 300, 130, 240, 290), line(7, 300, 130, 360, 290)],
];

export const SPARE_TEXTS = [
  'A potato, looking for work', 'A spoon with stage fright', 'Two eggs who no longer speak', 'A chair that nobody invited', 'An owl waiting for a bus',
  'A cow doing the taxes', 'A sock on its last holiday', 'A small cloud in a big hurry', 'A pigeon with a briefcase', 'A sandwich that knows too much',
  'A horse stuck in a phone box', 'A snowman reading the weather', 'A teapot in a swimming pool', 'An angry sun with a moustache', 'A bear trying on hats',
  'A fish who hates water', 'A toaster at the seaside', 'A carrot running from soup', 'A ghost doing the laundry', 'A frog in a very tall chair',
];
