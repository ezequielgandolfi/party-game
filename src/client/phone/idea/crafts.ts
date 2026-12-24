import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { flickable, flicks, trace } from './drags.ts';
import { band, between, box, H, words, type Minigame, type Play, type Point, type Sprite } from './stage.ts';

const lawn: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  const wide = Math.min(w - 16, 420);
  const left = (w - wide) / 2;
  const across = Math.floor(wide / 56);
  const cell = wide / across;
  const down = 6;
  const tall = 372 / down;
  draw(band(w, 0, H, '#5aa04a') + box(left, 14, wide, 372, '#86c96a', 'rx="16"'));
  // Every flower has its own part of the garden, so there is always a way around it.
  const flowers = Array.from({ length: turn.n }, (_, i) => {
    const row = turn.n === 1 ? 0.5 : (i + 0.5) / turn.n;
    return draw(IDEA.flower, left + wide * (0.22 + 0.56 * random(i + 1)), 14 + 372 * between(row, 0.2, 0.8), 0.8);
  });
  const tufts = Array.from({ length: across * down }, (_, i) => ({ x: left + ((i % across) + 0.5) * cell, y: 14 + (Math.floor(i / across) + 0.5) * tall }))
    .filter((p) => !flowers.some((f) => f.near(p, 58)))
    .map((p) => ({ cut: false, el: draw('<path d="M-22 18L-18-16-8 8-2-24 6 8 16-18 22 18z" fill="#2f7d3c"/>', p.x, p.y, cell / 58) }));
  const mower = draw(IDEA.mower, left + 34, 352, 0.9);
  let before: Point | undefined;
  const mow = (p: Point) => {
    const steps = before ? Math.ceil(Math.hypot(p.x - before.x, p.y - before.y) / 16) : 1;
    const from = before ?? p;
    before = p;
    for (let i = 1; i <= steps; i++) {
      const at = { x: from.x + ((p.x - from.x) * i) / steps, y: from.y + ((p.y - from.y) * i) / steps };
      if (flowers.some((f) => f.near(at, 25))) {
        end('fail');
        return;
      }
      for (const t of tufts) {
        if (t.cut || !t.el.near(at, cell * 0.86)) continue;
        t.cut = true;
        t.el.shown = false;
      }
    }
    mower.to(p.x, p.y);
    if (tufts.every((t) => t.cut)) end('win');
  };
  touch({ down: mow, move: mow, up: () => (before = undefined) });
  each((at) => {
    mower.to(mower.x, mower.y, Math.sin(at / 30) * 3);
    flowers.forEach((f, i) => f.to(f.x, f.y, Math.sin(at / 200 + i) * 8));
  });
};

const campfire: Minigame = ({ turn, w, end, each, touch, draw, person }) => {
  const x = w / 2;
  draw(band(w, 0, H, '#26305a') + band(w, 300, 100, '#dfeaf2'));
  const flakes = Array.from({ length: 12 }, (_, i) => draw('<circle r="4" fill="#fff"/>', (i * 73) % w, i * 33));
  const me = person(96, x - Math.min(w * 0.3, 130), 250);
  const fire = draw(IDEA.flame, x + 10, 250, 0.1);
  draw(box(x - 70, 306, 170, 24, '#6b4524', 'rx="10"') + `<ellipse cx="${x + 14}" cy="309" rx="17" ry="6" fill="${INK}"/>`);
  const stick = draw(box(-7, -120, 14, 128, '#a9713e', 'rx="6"') + [0, 1, 2, 3].map((i) => box(-7, -110 + i * 26, 14, 5, '#6b4524')).join(''), x + 14, 300);
  const smoke = draw('<g fill="#fff" opacity=".6"><circle cx="-10" r="10"/><circle cx="8" cy="-14" r="13"/></g>', -2000, 0);
  const meter = draw('', x, 30);
  const need = 1700 + turn.level * 120;
  let heat = 0;
  let last: number | undefined;
  touch({
    down: (p) => (last = p.x),
    move(p) {
      if (last === undefined) return;
      heat += Math.abs(p.x - last) / need;
      last = p.x;
      stick.to(x + 14, 300, between((p.x - x) / 5, -34, 34));
      if (heat >= 1) end('win');
    },
    up: () => (last = undefined),
  });
  each((at, dt) => {
    heat = Math.max(0, heat - dt / 9000);
    fire.shown = heat > 0.45;
    fire.to(x + 14, 306 - 44 * heat * 1.3, 0, heat * 1.3);
    smoke.to(x + 14 + Math.sin(at / 160) * 8, 270 - ((at / 12) % 50), 0, 0.4 + heat);
    smoke.shown = heat > 0.15;
    me.to(me.x + Math.sin(at / 25) * (1 - heat) * 1.5, 250);
    me.mood = heat > 0.6 ? 'happy' : 'sad';
    meter.html = box(-90, -10, 180, 20, INK, 'rx="10"') + box(-86, -6, 172 * Math.min(1, heat), 12, TOMATO, 'rx="6"');
    flakes.forEach((f, i) => f.to(f.x, (f.y + 1 + (i % 3) * 0.5) % 310));
  });
};

const laces: Minigame = (play) => {
  const { w, draw } = play;
  const c = { x: w / 2, y: 176 };
  const r = Math.min(w / 2 - 34, 190);
  draw(band(w, 0, H, '#c9603a') + `<path d="M${c.x - r - 30} 420V60Q${c.x - r - 20}-40 ${c.x} -50T${c.x + r + 30} 60V420z" fill="${TOMATO}"/><path d="M${c.x - 54} 420V250l54-40 54 40v170z" fill="#a92c1c"/>`
    + [0, 1, 2].map((i) => `<path d="M${c.x - 54} ${290 + i * 40}l108 24M${c.x + 54} ${290 + i * 40}l-108 24" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/>`).join(''));
  const at = (t: number): Point => {
    // One end of the lace, then the left loop, the right loop, and the other end.
    if (t < 0.18) return { x: c.x - 74 * (1 - t / 0.18), y: c.y + 92 * (1 - t / 0.18) };
    if (t > 0.82) return { x: c.x + (74 * (t - 0.82)) / 0.18, y: c.y + (92 * (t - 0.82)) / 0.18 };
    const a = ((t - 0.18) / 0.64) * 2 * Math.PI;
    return { x: c.x - Math.sin(a) * r * 0.94, y: c.y - Math.sin(a) ** 2 * 26 - Math.sin(2 * a) * 62 };
  };
  trace(play, Array.from({ length: 80 }, (_, i) => at(i / 79)), { art: IDEA.hand, size: 0.9, turned: 0, dy: 52, color: PAPER, width: 15 });
};

const heart: Minigame = (play) => {
  const { w, draw } = play;
  const s = Math.min((w - 60) / 32, 10.6);
  const c = { x: w / 2, y: 184 };
  const points = Array.from({ length: 80 }, (_, i) => {
    const t = (i / 79) * 2 * Math.PI;
    return { x: c.x + 16 * Math.sin(t) ** 3 * s, y: c.y - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s };
  });
  draw(band(w, 0, H, '#b98a63') + box(c.x - 17.5 * s, 8, 35 * s, 384, PINK, 'rx="6"') + `<path d="M${points.map((p) => `${p.x} ${p.y}`).join('L')}z" fill="${TOMATO}"/>`);
  trace(play, points, { art: IDEA.scissors, size: 0.9, turned: 180, dy: -30, color: INK, width: 7 });
};

const laser: Minigame = ({ turn, w, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#2f3648') + Array.from({ length: 5 }, (_, i) => band(w, i * 90 + 30, 3, '#46506a')).join(''));
  draw(IDEA.painting, w / 2, 40, 0.8);
  const gap = 118 - turn.level * 5;
  const beams = Array.from({ length: turn.n }, (_, i) => ({
    y: 290 - (i * 180) / Math.max(1, turn.n - 1), x: 0, swing: Math.min(w / 2 - gap / 2 - 8, 90), phase: random(i + 1) * 6 + i * 2,
    left: draw(`<path d="M-1600 0H0" stroke="#ff4d6d" stroke-width="8"/><circle r="8" fill="${PAPER}"/>`), right: draw(`<path d="M0 0H1600" stroke="#ff4d6d" stroke-width="8"/><circle r="8" fill="${PAPER}"/>`),
  }));
  const me = person(48, w / 2, 366);
  let goal: Point = { x: me.x, y: me.y };
  let grip: Point | undefined;
  touch({
    down: (p) => (grip = { x: me.x - p.x, y: me.y - p.y }),
    move: (p) => grip && (goal = { x: between(p.x + grip.x, 22, w - 22), y: between(p.y + grip.y, 30, 374) }),
    up() {
      grip = undefined;
      goal = { x: me.x, y: me.y };
    },
  });
  each((at, dt) => {
    const far = Math.hypot(goal.x - me.x, goal.y - me.y);
    const step = Math.min(1, (dt * 0.55) / Math.max(1, far));
    me.to(me.x + (goal.x - me.x) * step, me.y + (goal.y - me.y) * step);
    for (const b of beams) {
      b.x = w / 2 + Math.sin(at / (900 - turn.level * 50) + b.phase) * b.swing;
      b.left.to(b.x - gap / 2, b.y);
      b.right.to(b.x + gap / 2, b.y);
      if (Math.abs(me.y - b.y) < 22 && Math.abs(me.x - b.x) > gap / 2 - 16) {
        end('fail');
        return;
      }
    }
    if (me.y < 76) end('win');
  });
};

export interface Piece {
  el: Sprite;
  home: Point;
  /** Where it belongs, when it's dropped or dragged close enough. */
  fits(p: Point): Point | undefined;
  turned?: number;
  held?: number;
  done?: boolean;
}

/** Pieces that a finger carries to their place. A piece that is dropped elsewhere goes back. */
export function carry({ end, touch }: Play, all: Piece[], put?: (piece: Piece) => void) {
  touch({
    down(p, id) {
      const hit = all.filter((o) => !o.done && o.held === undefined && o.el.near(p, 58)).sort((a, b) => Math.hypot(a.el.x - p.x, a.el.y - p.y) - Math.hypot(b.el.x - p.x, b.el.y - p.y))[0];
      if (!hit) return;
      hit.held = id;
      hit.el.front();
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.el.to(p.x, p.y - 14);
      const place = o.fits(o.el);
      if (!place) return;
      o.done = true;
      o.held = undefined;
      o.el.to(place.x, place.y, o.turned ?? 0);
      put?.(o);
      if (all.every((one) => one.done)) end('win');
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.held = undefined;
      o.el.to(o.home.x, o.home.y);
    },
  });
}

export const within = (place: Point, reach: number) => (p: Point) => (Math.hypot(p.x - place.x, p.y - place.y) < reach ? place : undefined);

const snowman: Minigame = (play) => {
  const { turn, w, draw, each } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#cfe8f7') + band(w, 330, 70, '#fff'));
  draw(`<circle cx="${x}" cy="266" r="82" fill="#fff" stroke="#c9dcea" stroke-width="4"/><circle cx="${x}" cy="142" r="54" fill="#fff" stroke="#c9dcea" stroke-width="4"/><g fill="${INK}"><circle cx="${x - 18}" cy="130" r="7"/><circle cx="${x + 18}" cy="130" r="7"/><circle cx="${x}" cy="240" r="7"/><circle cx="${x}" cy="276" r="7"/></g><path d="M${x - 20} 168q20 14 40 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
  const twig = '<path d="M-38 10L34-10M8-3l10-20M14-5l22 14" fill="none" stroke="#6b4524" stroke-width="9" stroke-linecap="round"/>';
  const far = Math.min(w / 2 - 42, 170);
  const parts = [
    { art: '<path d="M-22-9L30 2-22 13q-8-11 0-22z" fill="#ff9a2e"/>', to: { x: x + 16, y: 148 }, from: { x: x - far, y: 66 } },
    { art: `<path d="M-46 22v-12h16v-46h60v46h16v12z" fill="${INK}"/><path d="M-30-2h60v12h-60z" fill="${TOMATO}"/>`, to: { x, y: 76 }, from: { x: x + far, y: 356 } },
    { art: twig, to: { x: x + 106, y: 226 }, from: { x: x - far, y: 356 } },
    { art: `<g transform="scale(-1 1)">${twig}</g>`, to: { x: x - 106, y: 226 }, from: { x: x + far, y: 66 } },
  ].slice(0, turn.n);
  const marks = parts.map((o) => draw(`<circle r="30" fill="${SKY}" opacity=".35"/><circle r="30" fill="none" stroke="#3f7fb8" stroke-width="5" stroke-dasharray="9 8"/>`, o.to.x, o.to.y));
  const all = parts.map((o): Piece => ({ el: draw(o.art, o.from.x, o.from.y), home: o.from, fits: within(o.to, 40) }));
  carry(play, all, (piece) => (marks[all.indexOf(piece)].shown = false));
  each((at) => all.forEach((o, i) => !o.done && o.held === undefined && o.el.to(o.home.x, o.home.y + Math.sin(at / 180 + i) * 5)));
};

const vase: Minigame = (play) => {
  const { turn, w, ms, draw, each, random } = play;
  draw(band(w, 0, H, '#c98f5e') + Array.from({ length: 6 }, (_, i) => band(w, i * 70, 4, '#b07a4c')).join(''));
  const rug = { x: w / 2, y: 92 };
  const wide = Math.min(w - 40, 330);
  const all = Array.from({ length: turn.n }, (_, i): Piece => {
    const home = { x: 44 + ((i + 0.5 + (random(i) - 0.5) * 0.4) * (w - 88)) / turn.n, y: i % 2 ? 340 : 248 };
    return {
      el: draw(IDEA.shard, home.x, home.y, 1.1), home,
      fits: (p) => (Math.abs(p.x - rug.x) < wide / 2 && p.y < 150 ? { x: between(p.x, rug.x - wide / 2 + 40, rug.x + wide / 2 - 40), y: 96 } : undefined),
    };
  });
  const cloth = draw(box(-wide / 2, -62, wide, 124, TOMATO, 'rx="8"') + box(-wide / 2 + 14, -48, wide - 28, 96, SUN, 'rx="6"') + box(-wide / 2 + 26, -36, wide - 52, 72, TOMATO, 'rx="4"') + words(0, 11, 32, 'RUG', PAPER), rug.x, rug.y);
  const steps = draw('', w / 2, 192);
  carry(play, all, (piece) => {
    piece.el.under(cloth);
    piece.el.shown = false;
  });
  each((at) => {
    const hidden = all.filter((o) => o.done).length;
    const open = all.some((o) => o.held !== undefined);
    cloth.to(rug.x, rug.y - (open ? 10 : 0), open ? -5 : 0, 1 + hidden * 0.015);
    if (!steps.el.innerHTML) steps.html = words(0, 0, 24, 'SOMEBODY IS COMING', PAPER);
    steps.alpha = at / ms > 0.5 ? 0.6 + Math.sin(at / 70) * 0.4 : 0;
  });
};

const WIRES = [TOMATO, SUN, MINT, '#a05ad6'];
const SIGNS = ['<circle r="9"/>', '<path d="M-8-8H8V8H-8z"/>', '<path d="M0-11L11 8h-22z"/>', '<path d="M0-12L12 0 0 12-12 0z"/>'];
const wires: Minigame = ({ turn, w, end, touch, each, draw, random }) => {
  draw(band(w, 0, H, '#46506a') + box(w / 2 - Math.min(w / 2 - 8, 240), 8, Math.min(w - 16, 480), 384, '#5b6786', 'rx="16"'));
  const left = w / 2 - Math.min(w / 2 - 48, 190);
  const right = w - left;
  const order = Array.from({ length: turn.n }, (_, i) => i).sort((a, b) => random(a + 1) - random(b + 1));
  // Never all of them straight across.
  if (order.every((id, i) => id === i)) order.push(order.shift()!);
  const y = (i: number) => (H * (i + 0.5)) / turn.n;
  const end1 = (id: number, x: number, at: number) => draw(`<circle r="32" fill="${INK}"/><circle r="26" fill="${WIRES[id]}"/><g fill="${INK}">${SIGNS[id]}</g>`, x, at);
  const lines = order.map(() => draw(''));
  const all = lines.map((line, id) => ({ id, line, from: end1(id, left, y(id)), to: end1(id, right, y(order.indexOf(id))), tip: undefined as Point | undefined, held: undefined as number | undefined, done: false }));
  touch({
    down(p, id) {
      const hit = all.find((o) => !o.done && o.held === undefined && o.from.near(p, 50));
      if (hit) Object.assign(hit, { held: id, tip: p });
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.tip = p;
      const goal = all.find((one) => one.to.near(p, 42));
      if (!goal || goal.done) return;
      if (goal !== o) {
        end('fail');
        return;
      }
      Object.assign(o, { done: true, held: undefined, tip: { x: o.to.x, y: o.to.y } });
      if (all.every((one) => one.done)) end('win');
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (o) Object.assign(o, { held: undefined, tip: undefined });
    },
  });
  each((at) => {
    for (const o of all) {
      const { from, tip } = o;
      o.line.html = tip ? `<path d="M${from.x} ${from.y}C${(from.x + tip.x) / 2} ${from.y} ${(from.x + tip.x) / 2} ${tip.y} ${tip.x} ${tip.y}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M${from.x} ${from.y}C${(from.x + tip.x) / 2} ${from.y} ${(from.x + tip.x) / 2} ${tip.y} ${tip.x} ${tip.y}" fill="none" stroke="${WIRES[o.id]}" stroke-width="14" stroke-linecap="round"/>` : '';
      o.from.to(from.x, from.y, 0, o.done || o.held !== undefined ? 1 : 1 + Math.sin(at / 150 + o.id) * 0.06);
    }
  });
};

const steak: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#bfe3c0') + band(w, 190, 210, '#4b8b3f'));
  const y = 124;
  const beast = draw(IDEA.bear, w / 2, y, 1.9);
  const mouth = draw(`<ellipse rx="34" ry="26" fill="#7a1c1c"/><path d="M-26-12l8 12 8-12zM10-12l8 12 8-12z" fill="#fff"/><ellipse cy="14" rx="18" ry="9" fill="${PINK}"/>`);
  const home = { x: w / 2, y: 334 };
  const meat = draw(IDEA.steak, home.x, home.y, 1.15);
  const count = draw('', 40, 372);
  const sway = Math.min(w / 2 - 70, 130);
  const pace = 900 - turn.level * 50;
  const start = random(1) * 6;
  let from: (Point & { at: number }) | undefined;
  let fly: Point | undefined;
  let fed = 0;
  const label = () => (count.html = turn.n > 1 ? words(0, 0, 30, `${fed}/${turn.n}`, PAPER) : '');
  label();
  touch({
    down: (p) => !fly && meat.near(p, 90) && (from = { ...p, at: performance.now() }),
    move(p) {
      if (!from || fly) return;
      const x = p.x - from.x;
      const up = p.y - from.y;
      const far = Math.hypot(x, up);
      meat.to(home.x + x * 0.5, home.y + up * 0.5);
      if (performance.now() - from.at > 260) from = { ...p, at: performance.now() };
      else if (far > 50 && up < -20) {
        fly = { x: x / far, y: up / far };
        from = undefined;
      }
    },
    up() {
      from = undefined;
      if (!fly) meat.to(home.x, home.y);
    },
  });
  each((at, dt) => {
    const x = w / 2 + Math.sin(at / pace + start) * sway;
    beast.to(x, y, Math.sin(at / 150) * 3);
    mouth.to(x, y - 10, 0, 1 + Math.sin(at / 110) * 0.12);
    if (!fly) return;
    meat.to(meat.x + fly.x * dt * 1.15, meat.y + fly.y * dt * 1.15, meat.turned + dt * 0.8);
    if (Math.hypot(meat.x - x, meat.y - y + 10) < 58) {
      fed++;
      label();
      if (fed >= turn.n) end('win');
    } else if (meat.y > 20 && meat.x > -30 && meat.x < w + 30) return;
    fly = undefined;
    meat.to(home.x, home.y, 0);
  });
  // The bear loses patience a little before the end.
  each((at) => at > ms * 0.8 && beast.to(beast.x, beast.y, Math.sin(at / 25) * 5));
};

const stale: Minigame = (play) => {
  const { turn, w, end, draw, random } = play;
  draw(band(w, 0, H, '#cfe6f5') + [0, 1, 2].map((i) => band(w, 124 + i * 130, 10, '#8d9aa5')).join(''));
  const fresh = 6 - Math.min(3, turn.n - 1);
  const total = turn.n + fresh;
  const foods = [IDEA.apple, IDEA.cheese, IDEA.burger, IDEA.egg, IDEA.toast];
  const hairy = `<g fill="#6bbf59" opacity=".92"><circle cx="-20" cy="-8" r="15"/><circle cx="12" cy="6" r="18"/><circle cx="24" cy="-18" r="10"/></g><path d="M-30-20l-8-14M-18-24l-1-16M-6-14l6-16M8-12l2-18M24-10l10-14M32 8l16-4M22 24l12 12M-32 2l-16 4" stroke="#2f7d3c" stroke-width="4" stroke-linecap="round"/><circle cx="-20" cy="-9" r="5" fill="#fff"/><circle cx="12" cy="4" r="6" fill="#fff"/><circle cx="-20" cy="-9" r="2.5" fill="${INK}"/><circle cx="12" cy="4" r="3" fill="${INK}"/>`;
  const order = Array.from({ length: total }, (_, i) => i).sort((a, b) => random(a + 1) - random(b + 1));
  const rows = 3;
  const all = order.map((id, i) => {
    const row = i % rows;
    const inRow = Math.ceil((total - row) / rows);
    const bad = id < turn.n;
    const x = w / 2 + (Math.floor(i / rows) - (inRow - 1) / 2) * Math.min(w / inRow, 130);
    return { bad, ...flickable(draw(foods[(id * 2 + Math.floor(random(30) * 5)) % 5] + (bad ? hairy : ''), x, 80 + row * 130, Math.min(0.92, w / inRow / 104))) };
  });
  flicks(play, all, (o) => {
    if (!(o as (typeof all)[number]).bad) end('fail');
    else if (all.every((one) => !one.bad || one.away)) end('win');
  }, (o, at, i) => o.el.to(o.home.x, o.home.y, (o as (typeof all)[number]).bad ? Math.sin(at / 90 + i) * 9 : 0));
};

export const CRAFTS = { lawn, campfire, laces, heart, laser, snowman, vase, wires, steak, stale };
