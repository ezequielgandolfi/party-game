import { IDEA, type IdeaArt } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame, type Point } from './stage.ts';

const NORBERT = `<path d="M0-62v-22" stroke="${INK}" stroke-width="6"/><circle cy="-88" r="9" fill="${TOMATO}"/><rect x="-58" y="-62" width="116" height="96" rx="16" fill="#8fa9b8"/><circle cx="-24" cy="-22" r="19" fill="#fff"/><circle cx="24" cy="-22" r="19" fill="#fff"/><circle cx="-22" cy="-18" r="8" fill="${INK}"/><circle cx="26" cy="-18" r="8" fill="${INK}"/><path d="M-48-46l36 9M48-46l-36 9" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><rect x="-28" y="8" width="56" height="14" rx="4" fill="${INK}"/>`;
const SPEAKERS = [
  { art: NORBERT, name: 'NORBERT SAYS' },
  { art: `<g transform="translate(0 -14) scale(1.3)">${IDEA.goose}</g>`, name: 'THE GOOSE SAYS' },
  { art: `<g transform="translate(0 -14) scale(1.1)">${IDEA.bear}</g>`, name: 'THE BEAR SAYS' },
];
const says: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#5b6786') + band(w, 330, 70, '#2f3648'));
  const x = w / 2;
  const pictures = SPEAKERS.map((s) => draw(s.art, x, 128));
  const bubble = draw('');
  const light = draw('', x, 366);
  // What each order is, with at least one to follow and one to ignore.
  const orders = Array.from({ length: turn.n }, (_, i) => {
    const real = i < 2 ? (i === 0) === (random(40) < 0.5) : random(i + 1) < 0.5;
    const who = real ? 0 : 1 + Math.floor(random(i + 9) * 2);
    // Sometimes it is Norbert who says no.
    return !real && random(i + 20) < 0.4 ? { tap: false, who: 0, text: 'DO NOT TAP!' } : { tap: real, who, text: 'TAP!' };
  });
  const slot = (ms * 0.95) / turn.n;
  const pause = 220;
  let now = 0;
  let tapped = -1;
  const place = () => ({ i: Math.floor(now / slot), t: now % slot });
  touch({
    down() {
      const { i, t } = place();
      if (i >= turn.n || t < pause || tapped === i) return;
      if (orders[i].tap) tapped = i;
      else end('fail');
    },
  });
  let shown = '';
  each((at) => {
    now = at;
    const { i, t } = place();
    if (i > 0 && orders[i - 1].tap && tapped < i - 1) {
      end('fail');
      return;
    }
    const order = i < turn.n && t >= pause ? orders[i] : undefined;
    pictures.forEach((p, k) => {
      p.shown = order?.who === k;
      p.to(x, 128, Math.sin(at / 70) * 3);
    });
    const done = tapped === i;
    const key = order ? `${i}${done}` : '';
    if (key === shown) return;
    shown = key;
    const size = Math.min(25, w / 14);
    bubble.html = order ? `<path d="M${x - 14} 212l14-22 14 22z" fill="${PAPER}"/>${box(x - w * 0.46, 208, w * 0.92, 108, PAPER, 'rx="18"')}${words(x, 242, size, SPEAKERS[order.who].name, '#5b6786')}${words(x, 294, order.tap || order.text === 'TAP!' ? 46 : 32, order.text, order.text === 'TAP!' ? TOMATO : INK)}` : '';
    light.html = done ? `<circle r="24" fill="${MINT}"/><path d="M-11 0l8 9 14-17" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` : '';
  });
};

const PICTURES: [string, IdeaArt][] = [
  ['BEAR', 'bear'], ['GOOSE', 'goose'], ['SHARK', 'shark'], ['TOAST', 'toast'], ['PIANO', 'piano'], ['TRAIN', 'train'], ['PANDA', 'panda'], ['HEART', 'heart'],
  ['CHEESE', 'cheese'], ['APPLE', 'apple'], ['BURGER', 'burger'], ['TOWER', 'tower'], ['CANNON', 'cannon'], ['BASKET', 'basket'], ['BUCKET', 'bucket'], ['FLOWER', 'flower'],
  ['CANDLE', 'candle'], ['CARROT', 'carrot'], ['PENGUIN', 'penguin'], ['LADDER', 'ladder'], ['RADIO', 'radio'], ['BALLOON', 'balloon'], ['SNOWMAN', 'snowman'], ['METEOR', 'meteor'],
  ['BIRD', 'bird'], ['POTION', 'potion'], ['FEATHER', 'feather'], ['VOLCANO', 'volcano'], ['TOASTER', 'toaster'], ['HOUSE', 'house'], ['TREE', 'tree'], ['BICYCLE', 'bicycle'],
  ['BUTTON', 'button'], ['FENCE', 'fence'], ['CHEST', 'chest'], ['TORCH', 'torch'], ['TRUCK', 'truck'], ['DOLPHIN', 'dolphin'],
];
const letters: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  const [word, art] = PICTURES[Math.floor(random(1) * PICTURES.length)];
  draw(band(w, 0, H, '#2c5a4b') + band(w, 230, 170, '#1f4438'));
  const picture = draw(art === 'balloon' ? `<g fill="${TOMATO}">${IDEA[art]}</g>` : IDEA[art], w / 2, 78, 1.05);
  const wide = Math.min(48, (w - 20) / word.length);
  const missing = Array.from(word, (_, i) => i).sort((a, b) => random(a + 2) - random(b + 2)).slice(0, turn.n).sort((a, b) => a - b);
  const boxes = Array.from(word, (letter, i) => {
    const el = draw('', w / 2 + (i - (word.length - 1) / 2) * wide, 186);
    const show = (text: string, back: string, ink: string) => (el.html = box(-wide / 2 + 2, -28, wide - 4, 56, back, 'rx="8"') + words(0, 13, wide * 0.72, text, ink));
    show(missing.includes(i) ? '' : letter, missing.includes(i) ? '#173329' : PAPER, INK);
    return { show, letter };
  });
  const needed = [...new Set(missing.map((i) => word[i]))];
  const others = [...'ABCDEGHILMNOPRSTU'].filter((l) => !needed.includes(l)).sort((a, b) => random(a.charCodeAt(0)) - random(b.charCodeAt(0)));
  const COUNT = 4;
  const gap = Math.min(110, (w - 12) / COUNT);
  const tiles = [...needed, ...others].slice(0, COUNT).sort((a, b) => random(a.charCodeAt(0) + 50) - random(b.charCodeAt(0) + 50))
    .map((letter, i) => ({ letter, el: draw(box(-30, -34, 60, 68, SUN, 'rx="12"') + box(-30, 26, 60, 9, '#d99a00', 'rx="4"') + words(0, 14, 40, letter, INK), w / 2 + (i - (COUNT - 1) / 2) * gap, 314) }));
  let done = 0;
  touch({
    down(p) {
      const tile = tiles.find((t) => Math.abs(t.el.x - p.x) < gap / 2 && Math.abs(t.el.y - p.y) < 64);
      if (!tile) return;
      const next = boxes[missing[done]];
      if (tile.letter !== next.letter) {
        end('fail');
        return;
      }
      next.show(next.letter, MINT, INK);
      if (++done === missing.length) end('win');
    },
  });
  each((at) => {
    picture.to(w / 2, 78, Math.sin(at / 160) * 5);
    boxes.forEach((b, i) => i === missing[done] && b.show('?', Math.sin(at / 90) > 0 ? '#2f7d63' : '#173329', PAPER));
  });
};

const FRIDGE = `<rect x="-36" y="-62" width="72" height="122" rx="8" fill="#e9eef2"/><path d="M-36-18h72" stroke="#8d9aa5" stroke-width="5"/><path d="M22-46v18M22-6v26" stroke="#8d9aa5" stroke-width="7" stroke-linecap="round"/><circle cx="-10" cy="16" r="5" fill="${INK}"/><circle cx="8" cy="16" r="5" fill="${INK}"/><path d="M-9 30q8 7 16 0" fill="none" stroke="${INK}" stroke-width="4"/><path d="M-26-52l14 14M-12-52l-14 14M-19-54v18" stroke="${SKY}" stroke-width="4"/>`;
const switches: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#ffe3c2') + band(w, 128, 10, '#b98a63') + band(w, 254, 10, '#b98a63') + band(w, 386, 14, '#b98a63'));
  const things: IdeaArt[] = ['iron', 'toaster', 'radio', 'furnace', 'basin', 'candle'];
  const count = turn.n + 1;
  const kinds = things.sort((a, b) => random(a.length * 7 + a.charCodeAt(1)) - random(b.length * 7 + b.charCodeAt(1))).slice(0, turn.n);
  const cells = Array.from({ length: 6 }, (_, i) => i).sort((a, b) => random(a + 3) - random(b + 3)).slice(0, count);
  const gap = Math.min(w / 2, 190);
  const all = cells.map((cell, i) => {
    const at = { x: w / 2 + ((cell % 2) - 0.5) * gap, y: 68 + Math.floor(cell / 2) * 128 };
    const cold = i === turn.n;
    const glow = draw(`<circle r="54" fill="${cold ? '#bfe6ff' : SUN}" opacity=".7"/>`, at.x, at.y);
    const el = draw(cold ? FRIDGE : IDEA[kinds[i]], at.x, at.y, cold ? 0.92 : 0.9);
    const mark = draw('', at.x + 46, at.y - 38);
    return { at, cold, glow, el, mark, on: true };
  });
  const label = (o: (typeof all)[number]) => (o.mark.html = o.cold ? '' : box(-22, -13, 44, 26, o.on ? TOMATO : INK, 'rx="13"') + words(0, 7, 17, o.on ? 'ON' : 'OFF', PAPER));
  all.forEach(label);
  let backAt = turn.level >= 2 ? ms * 0.34 : Infinity;
  touch({
    down(p) {
      const hit = all.find((o) => o.el.near(p, 62));
      if (!hit?.on) return;
      if (hit.cold) {
        end('fail');
        return;
      }
      hit.on = false;
      label(hit);
      if (all.every((o) => !o.on || o.cold)) end('win');
    },
  });
  each((at) => {
    // One of them has a mind of its own.
    if (at > backAt) {
      backAt = Infinity;
      const first = all.find((o) => !o.on);
      if (first) {
        first.on = true;
        label(first);
      }
    }
    all.forEach((o, i) => {
      o.glow.shown = o.on;
      o.glow.to(o.at.x, o.at.y, 0, 1 + Math.sin(at / 110 + i) * 0.08);
      o.el.to(o.at.x, o.at.y, o.on && !o.cold ? Math.sin(at / 28 + i) * 5 : 0);
      o.el.alpha = o.on ? 1 : 0.4;
    });
  });
};

/** Up, right, down and left. */
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ROUTES = [[0, 3, 4, 5, 8], [0, 1, 4, 7, 8], [0, 3, 6, 7, 8], [0, 1, 2, 5, 8], [0, 1, 4, 5, 8], [0, 3, 4, 7, 8], [0, 3, 6, 7, 4, 5, 8], [0, 1, 2, 5, 4, 7, 8]];
const pipes: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  const size = Math.min(106, (w - 14) / 3);
  const left = w / 2 - size * 1.5;
  const top = 200 - size * 1.5;
  draw(band(w, 0, H, '#5b6786') + box(left - 6, top - 6, size * 3 + 12, size * 3 + 12, '#46506a', 'rx="12"'));
  const route = ROUTES[Math.floor(random(1) * (turn.level < 2 ? 6 : 8))];
  const middle = (cell: number): Point => ({ x: left + ((cell % 3) + 0.5) * size, y: top + (Math.floor(cell / 3) + 0.5) * size });
  const toward = (from: number, to: number) => STEPS.findIndex(([x, y]) => (from % 3) + x === to % 3 && Math.floor(from / 3) + y === Math.floor(to / 3));
  const wrong = route.map((_, i) => i).sort((a, b) => random(a + 5) - random(b + 5)).slice(0, turn.n);
  const half = size / 2;
  const all = route.map((cell, i) => {
    const sides = [i ? toward(cell, route[i - 1]) : 0, i < route.length - 1 ? toward(cell, route[i + 1]) : 2];
    const straight = Math.abs(sides[0] - sides[1]) === 2;
    const d = `M${STEPS[sides[0]].map((n) => n * half).join(' ')}Q0 0 ${STEPS[sides[1]].map((n) => n * half).join(' ')}`;
    const paint = (water: string) => box(-half + 3, -half + 3, size - 6, size - 6, '#6d7a9a', 'rx="8"') + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="42"/><path d="${d}" fill="none" stroke="#c9d3da" stroke-width="34"/><path d="${d}" fill="none" stroke="${water}" stroke-width="16"/>`;
    const el = draw(paint(INK), middle(cell).x, middle(cell).y);
    const turns = wrong.includes(i) ? (straight ? 1 : 2 + Math.floor(random(i + 30) * 2)) : 0;
    return { cell, straight, el, paint, turns, angle: turns * 90, wet: false };
  });
  const right = (o: (typeof all)[number]) => (o.straight ? o.turns % 2 : o.turns % 4) === 0;
  for (const [cell, up] of [[route[0], -1], [route[route.length - 1], 1]]) {
    const at = middle(cell);
    draw(box(-21, up < 0 ? -400 : half, 42, 400 - half, INK) + box(-17, up < 0 ? -400 : half, 34, 400 - half, '#c9d3da') + box(-8, up < 0 ? -400 : half, 16, 400 - half, up < 0 ? SKY : INK), at.x, at.y);
  }
  const flow = () => {
    let wet = true;
    for (const o of all) {
      wet &&= right(o);
      if (wet !== o.wet) o.el.html = o.paint(wet ? SKY : INK);
      o.wet = wet;
    }
    if (wet) end('win');
  };
  flow();
  touch({
    down(p) {
      const hit = all.find((o) => Math.abs(o.el.x - p.x) < half && Math.abs(o.el.y - p.y) < half);
      if (!hit) return;
      hit.turns++;
      flow();
    },
  });
  each(() => {
    for (const o of all) {
      o.angle += (o.turns * 90 - o.angle) * 0.4;
      o.el.to(o.el.x, o.el.y, o.angle);
    }
  });
};

const crossing = (a: Point, b: Point, c: Point, d: Point) => {
  const side = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0;
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
};
/** Which parts of a line cross another part of it. */
const knots = (line: Point[]) => {
  const found = new Set<number>();
  for (let i = 0; i + 1 < line.length; i++) {
    for (let j = i + 2; j + 1 < line.length; j++) if (crossing(line[i], line[i + 1], line[j], line[j + 1])) found.add(i).add(j);
  }
  return found;
};
const cable: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#c9c3e6') + Array.from({ length: 5 }, (_, i) => band(w, i * 90 + 20, 4, '#b5addb')).join(''));
  const wide = Math.min(w - 90, 380);
  const spot = (x: number, y: number): Point => ({ x: w / 2 + (x - 0.5) * wide, y });
  const first = spot(0, 340);
  const last = spot(1, 70);
  const free = [spot(0.05, 90), spot(0.5, 60), spot(0.95, 210), spot(0.9, 345), spot(0.45, 335), spot(0.05, 215)];
  let middle: Point[] = [];
  // Mix it until it's a real tangle.
  for (let k = 0; k < 60; k++) {
    middle = free.map((p, i) => ({ p, at: random(i + k * 7 + 1) })).sort((a, b) => a.at - b.at).slice(0, turn.n - 2).map(({ p }) => p);
    if (knots([first, ...middle, last]).size >= 3) break;
  }
  const line = draw('');
  draw(IDEA.phone, first.x, first.y, 0.8);
  draw(IDEA.headphones, last.x, last.y, 0.8);
  const all = middle.map((p) => ({ el: draw(`<circle r="25" fill="${PAPER}" stroke="${INK}" stroke-width="6"/><path d="M-9 0H9M0-9V9" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`, p.x, p.y), held: -1 }));
  const path = () => [first, ...all.map((o) => o.el), last];
  const show = () => {
    const points = path();
    const bad = knots(points);
    line.html = points.slice(1).map((b, i) => `<path d="M${points[i].x} ${points[i].y}L${b.x} ${b.y}" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>`).join('')
      + points.slice(1).map((b, i) => `<path d="M${points[i].x} ${points[i].y}L${b.x} ${b.y}" stroke="${bad.has(i) ? TOMATO : '#fff'}" stroke-width="8" stroke-linecap="round"/>`).join('');
    return bad.size === 0;
  };
  show();
  touch({
    down(p, id) {
      const hit = all.filter((o) => o.held < 0 && o.el.near(p, 56)).sort((a, b) => Math.hypot(a.el.x - p.x, a.el.y - p.y) - Math.hypot(b.el.x - p.x, b.el.y - p.y))[0];
      if (hit) hit.held = id;
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.el.to(between(p.x, 26, w - 26), between(p.y, 26, 374));
      show();
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.held = -1;
      if (show()) end('win');
    },
  });
  each((at) => all.forEach((o, i) => o.el.to(o.el.x, o.el.y, 0, o.held < 0 ? 1 + Math.sin(at / 140 + i) * 0.07 : 1.15)));
};

/** Half of a drawing, cut from the top to the bottom. */
const halfOf = (art: string, left: boolean) => `<svg x="${left ? -60 : 0}" y="-60" width="60" height="120" viewBox="${left ? -60 : 0} -60 60 120">${art}</svg>`;
const chop: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#cdeff5') + Array.from({ length: 4 }, (_, i) => band(w, i * 84 + 40, 4, '#fff')).join('') + band(w, 356, 44, '#b8712c'));
  const foods: IdeaArt[] = ['carrot', 'broccoli', 'melon', 'apple'];
  const fly = between(ms * 0.33, 1250, 2000);
  const wrong = 1 + (turn.level >> 2);
  const count = turn.n + wrong;
  const bad = new Set(Array.from({ length: wrong }, (_, i) => 1 + i * 3));
  const all = Array.from({ length: count }, (_, i) => {
    const art = bad.has(i) ? IDEA.toaster : IDEA[foods[Math.floor(random(i + 1) * foods.length)]];
    const el = draw(art, -2000, 0, 1.05);
    return { bad: bad.has(i), art, el, halves: [] as ReturnType<typeof draw>[], at: 80 + (i * ms * 0.44) / count, tries: 0, cut: 0, x: 0, y: 0 };
  });
  const blade = draw('');
  let trail: Point[] = [];
  let before: Point | undefined;
  touch({
    down(p) {
      before = p;
      trail = [p];
    },
    move(p) {
      if (!before) return;
      const from = before;
      const far = Math.hypot(p.x - from.x, p.y - from.y);
      if (far < 7) return;
      before = p;
      trail = [...trail.slice(-6), p];
      for (const o of all) {
        if (o.cut || o.x < -100) continue;
        const t = between(((o.x - from.x) * (p.x - from.x) + (o.y - from.y) * (p.y - from.y)) / far ** 2, 0, 1);
        if (Math.hypot(from.x + t * (p.x - from.x) - o.x, from.y + t * (p.y - from.y) - o.y) > 42) continue;
        if (o.bad) {
          end('fail');
          return;
        }
        o.cut = performance.now();
        o.el.shown = false;
        o.halves = [true, false].map((side) => draw(halfOf(o.art, side), o.x, o.y));
        if (all.every((one) => one.cut || one.bad)) end('win');
      }
    },
    up: () => (before = undefined),
  });
  each((at, dt) => {
    all.forEach((o, i) => {
      if (o.cut) {
        o.halves.forEach((h, k) => h.to(h.x + (k ? 0.16 : -0.16) * dt, h.y + (performance.now() - o.cut) * 0.0011 * dt, h.turned + (k ? 0.2 : -0.2) * dt));
        return;
      }
      const t = (at - o.at) / fly;
      if (t < 0) return;
      const from = 0.16 + 0.68 * random(i * 5 + o.tries * 3 + 2);
      const to = 0.16 + 0.68 * random(i * 5 + o.tries * 3 + 4);
      o.x = w * (from + (to - from) * t);
      o.y = 440 - 4 * (300 + (i % 3) * 30) * t * (1 - t);
      o.el.to(o.x, o.y, (at / 9) * (i % 2 ? 1 : -1));
      // Nobody loses a vegetable. It comes back.
      if (t < 1 || (o.bad && o.tries)) return;
      o.at = at + 60;
      o.tries++;
      o.x = -2000;
    });
    if (!before && trail.length) trail.shift();
    blade.html = trail.length > 1 ? `<path d="M${trail.map((p) => `${p.x} ${p.y}`).join('L')}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` : '';
    blade.front();
  });
};

export const PUZZLES = { says, letters, switches, pipes, cable, chop };
