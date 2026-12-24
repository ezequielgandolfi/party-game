import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, type Minigame, type Play, type Point, type Sprite } from './stage.ts';

const BLOBS = 13;
const sick: Minigame = ({ w, end, touch, draw, random }) => {
  draw(band(w, 0, H, '#d9b48c') + Array.from({ length: 6 }, (_, i) => band(w, i * 70, 4, '#c49b70')).join(''));
  const blobs = Array.from({ length: BLOBS }, (_, i) => {
    const angle = i * 2.4;
    const far = Math.sqrt(i / BLOBS);
    const r = 40 + random(i) * 16;
    const x = w / 2 + Math.cos(angle) * far * (w / 2 - 56);
    const y = H / 2 + Math.sin(angle) * far * (H / 2 - 60);
    const bit = `<circle cx="${r * 0.3}" cy="${-r * 0.2}" r="7" fill="${i % 2 ? '#ff9a2e' : '#d9603a'}"/>`;
    return { r, dirt: 1, el: draw(`<circle r="${r}" fill="${i % 3 ? '#a8c93a' : '#98b832'}"/>${bit}`, x, y) };
  });
  const cloth = draw(`<path d="M-44-30q44-16 88 0 10 34-4 60-40 14-80 0-14-28-4-60z" fill="${SKY}"/><path d="M-30-14h60M-32 4h62M-28 20h54" stroke="#fff" stroke-width="5"/>`, w / 2, H - 50);
  let last: Point | undefined;
  touch({
    down(p) {
      last = p;
      cloth.to(p.x, p.y);
    },
    move(p) {
      const moved = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0;
      last = p;
      cloth.to(p.x, p.y, p.x % 20);
      for (const b of blobs) {
        if (b.dirt <= 0 || !b.el.near(p, b.r + 26)) continue;
        b.dirt -= moved / 120;
        b.el.alpha = Math.max(0, b.dirt);
      }
      if (blobs.every((b) => b.dirt <= 0.15)) end('win');
    },
  });
};

const REACH = 37;

interface Tool {
  /** What the finger moves along the line, and where it is compared to the point. */
  art: string;
  size: number;
  turned: number;
  dy: number;
  /** The line that stays behind it. */
  color: string;
  width: number;
}

/** A dotted line to follow with a finger, from the start of the path to its end. */
export function trace({ end, touch, draw }: Play, path: Point[], tool: Tool) {
  const d = (points: Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
  const last = path.length - 1;
  draw(`<path d="${d(path)}" fill="none" stroke="${PAPER}" stroke-width="9" stroke-dasharray="2 17" stroke-linecap="round"/>`);
  const done = draw('');
  draw(`<circle r="17" fill="none" stroke="${PAPER}" stroke-width="7"/>`, path[last].x, path[last].y);
  const el = draw(tool.art, 0, 0, tool.size).to(path[0].x, path[0].y + tool.dy, tool.turned);
  let at = 0;
  const follow = (p: Point) => {
    if (Math.hypot(p.x - path[at].x, p.y - path[at].y) >= 90) return;
    // A quick finger skips points, but cutting a corner leaves the line.
    for (let ahead = Math.min(last, at + 9); ahead > at; ahead--) {
      if (Math.hypot(path[ahead].x - p.x, path[ahead].y - p.y) < REACH) {
        at = ahead;
        break;
      }
    }
    el.to(path[at].x, path[at].y + tool.dy, tool.turned);
    done.html = `<path d="${d(path.slice(0, at + 1))}" fill="none" stroke="${tool.color}" stroke-width="${tool.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (at >= last) end('win');
  };
  touch({ down: follow, move: follow });
}

const POINTS = 60;
const mustard: Minigame = (play) => {
  const { turn, w, draw } = play;
  draw(band(w, 0, H, '#d94f3a') + Array.from({ length: 8 }, (_, i) => box((i % 4) * 200 + (i > 3 ? 100 : 0), i > 3 ? 200 : 0, 100, 200, '#e8705c')).join(''));
  const size = (w - 24) / 260;
  draw(`<g transform="scale(${size} ${Math.max(size * 2.2, 4.4)})">${IDEA.sausage}</g>`, w / 2, H / 2);
  const from = 52;
  const path = Array.from({ length: POINTS }, (_, i) => ({
    x: from + ((w - 2 * from) * i) / (POINTS - 1), y: H / 2 + Math.sin((i / (POINTS - 1)) * Math.PI * 2 * turn.n) * 56,
  }));
  trace(play, path, { art: IDEA.mustard, size: 1, turned: 180, dy: -66, color: SUN, width: 22 });
};

/** Something to lead up through a narrow lane, without touching the sides. */
export function tunnel({ w, end, each, touch, draw }: Play, lane: Point[], half: number, art: string, size = 0.8) {
  const el = draw(art, w / 2, 350, size);
  const toLane = (p: Point) => Math.min(...lane.slice(1).map((b, i) => {
    const a = lane[i];
    const t = between(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2), 0, 1);
    return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
  }));
  let held: Point | undefined;
  touch({
    // It keeps its distance from the finger, so the finger doesn't cover it.
    down: (p) => (held = { x: el.x - p.x, y: el.y - p.y }),
    move(p) {
      if (!held) return;
      const to = { x: p.x + held.x, y: Math.min(370, p.y + held.y) };
      el.to(to.x, to.y);
      if (toLane(to) > half - 14) end('fail');
      else if (to.y < 40) end('win');
    },
    up: () => (held = undefined),
  });
  each((at) => el.to(el.x, el.y, Math.sin(at / 150) * 4));
}

const toast: Minigame = (play) => {
  const { turn, w, draw, random } = play;
  const half = 54 - turn.level * 3;
  const bend = Math.min(w / 2 - half - 14, 110) * (random(1) < 0.5 ? 1 : -1);
  const lane = [[0, 420], [0, 330], [bend, 270], [bend, 210], [-bend, 150], [-bend, 100], [0, 50], [0, -20]].map(([x, y]) => ({ x: w / 2 + x, y }));
  const d = `M${lane.map((p) => `${p.x} ${p.y}`).join('L')}`;
  draw(band(w, 0, H, '#5b2a1c') + Array.from({ length: 11 }, (_, i) => `<path d="M0 ${i * 40 + 8}${Array.from({ length: Math.ceil(w / 30) + 1 }, (_, k) => `L${k * 30} ${i * 40 + (k % 2 ? 22 : 4)}`).join('')}" fill="none" stroke="#ff6a2e" stroke-width="6"/>`).join(''));
  draw(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${half * 2 + 12}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#e8edf0" stroke-width="${half * 2}" stroke-linejoin="round"/>`);
  draw(`<path d="M-34 22L0-16l34 38h-20v30h-28V22z" fill="${MINT}"/>`, w / 2, 34, 0.8);
  tunnel(play, lane, half, IDEA.toast);
};

const edge: Minigame = ({ turn, w, ms, end, each, touch, draw, person, look, random }) => {
  const rim = w * 0.8;
  const safe = w * 0.36;
  draw(band(w, 0, H, '#7fc0e6') + `<path d="M-760 0h${760 + rim}l12 40-14 50 16 60-18 60 14 60-12 50 10 80H-760z" fill="#8a6a4a"/><path d="M-760 0h${748 + rim}l10 40-14 50 16 60-18 60 14 60-12 50 10 80H-760z" fill="#5aa04a"/>`
    + box(-760, 0, 760 + safe, H, '#7cc268') + `<path d="M${safe} 0v400" stroke="${PAPER}" stroke-width="6" stroke-dasharray="16 14"/>`);
  const gap = H / turn.n;
  const all = Array.from({ length: turn.n }, (_, i) => ({
    from: w * (0.56 + random(i) * 0.08), saved: false, held: undefined as number | undefined,
    el: person(Math.min(92, gap * 0.82), 0, gap * (i + 0.5), (look + i * 5) % 24),
  }));
  all.forEach((o) => o.el.to(o.from, o.el.y));
  touch({
    down(p, id) {
      const hit = all.filter((o) => !o.saved && o.held === undefined && o.el.near(p, 74)).sort((a, b) => Math.abs(a.el.y - p.y) - Math.abs(b.el.y - p.y))[0];
      if (hit) hit.held = id;
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.el.to(Math.min(p.x, rim - 10), o.el.y, -10);
      if (o.el.x > safe - 24) return;
      o.saved = true;
      o.held = undefined;
      o.el.to(Math.min(o.el.x, safe / 2), o.el.y, 0);
      o.el.mood = 'happy';
      if (all.every((one) => one.saved)) end('win');
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (o) o.held = undefined;
    },
  });
  each((at, dt) => {
    for (const o of all) {
      if (o.saved || o.held !== undefined) continue;
      const left = Math.max(1, ms - at);
      o.el.to(o.el.x + (rim + 16 - o.el.x) * Math.min(1, dt / left), o.el.y, Math.sin(at / 160) * 6);
      o.el.mood = at / ms > 0.55 ? 'panic' : 'idle';
    }
  });
};

const dynamite: Minigame = ({ turn, w, ms, end, each, touch, draw, person, look, random }) => {
  draw(band(w, 0, H, '#ffcf8f') + band(w, 250, 150, '#d98f4e'));
  const { n } = turn;
  const goose = Math.floor(random(3) * n);
  const spots = Array.from({ length: n }, (_, i) => ({ x: (w * (i + 0.5)) / n, y: i % 2 ? 150 : 92 }));
  const size = Math.min(96, (w / n) * 0.95);
  const all = spots.map((s, i) => (i === goose ? draw(IDEA.goose, s.x, s.y, size / 105) : person(size, s.x, s.y, (look + 3 + i * 5) % 24)));
  const home = { x: w / 2, y: 316 };
  const bomb = draw(IDEA.dynamite, home.x, home.y, 1.1);
  const swapAt = turn.level > 2 ? ms * 0.3 : Infinity;
  const other = (goose + 1) % n;
  let held = false;
  let swap = 0;
  const lift = 40;
  touch({
    down: (p) => (held = bomb.near(p, 90)),
    move: (p) => held && bomb.to(p.x, p.y - lift),
    up() {
      if (!held) return;
      held = false;
      const target = all.findIndex((o) => o.near(bomb, 74));
      if (target >= 0) end(target === goose ? 'win' : 'fail');
      else bomb.to(home.x, home.y);
    },
  });
  each((at, dt) => {
    if (at > swapAt) swap = Math.min(1, swap + dt / 260);
    all.forEach((o, i) => {
      const a = spots[i];
      const b = i === goose ? spots[other] : i === other ? spots[goose] : a;
      o.to(a.x + (b.x - a.x) * swap, a.y + (b.y - a.y) * swap, i === goose ? Math.sin(at / 70) * 9 : 0);
      if (i !== goose) o.mood = held ? 'panic' : 'idle';
    });
    bomb.to(bomb.x, bomb.y, Math.sin(at / 35) * 3 * (1 + at / ms));
  });
};

const COLORS = [TOMATO, SUN, MINT, '#ff8fb8'];
const balloons: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 340, 60, '#6cb04a'));
  const hand = { x: w / 2, y: 318 };
  person(104, hand.x, hand.y + 34);
  draw(`<circle r="30" fill="none" stroke="${PAPER}" stroke-width="6" stroke-dasharray="8 8"/>`, hand.x, hand.y - 26);
  const gap = w / turn.n;
  const all = Array.from({ length: turn.n }, (_, i) => {
    const string = draw('');
    const ring = draw(`<circle r="26" fill="#fff" opacity=".35"/><circle r="13" fill="none" stroke="${INK}" stroke-width="7"/>`);
    const top = draw(`<g fill="${COLORS[i % 4]}">${IDEA.balloon}</g>`, gap * (i + 0.5), 70 + random(i) * 30, 0.95);
    ring.to(top.x + (random(i + 5) - 0.5) * 20, 190 + random(i + 7) * 40);
    return { string, ring, top, caught: false, held: undefined as number | undefined };
  });
  const tie = (o: (typeof all)[number]) => {
    const bottom = o.top.y + 30;
    o.string.html = `<path d="M${o.top.x} ${bottom}Q${(o.top.x + o.ring.x) / 2 + 14} ${(bottom + o.ring.y) / 2} ${o.ring.x} ${o.ring.y}" fill="none" stroke="${INK}" stroke-width="4"/>`;
  };
  touch({
    down(p, id) {
      const hit = all.filter((o) => !o.caught && o.held === undefined && o.ring.near(p, 60)).sort((a, b) => Math.hypot(a.ring.x - p.x, a.ring.y - p.y) - Math.hypot(b.ring.x - p.x, b.ring.y - p.y))[0];
      if (hit) hit.held = id;
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.ring.to(p.x, p.y);
      if (!o.ring.near({ x: hand.x, y: hand.y - 26 }, 48)) return;
      o.caught = true;
      o.held = undefined;
      o.ring.to(hand.x, hand.y - 26);
      if (all.every((one) => one.caught)) end('win');
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (o) o.held = undefined;
    },
  });
  each((at, dt) => {
    for (const [i, o] of all.entries()) {
      if (!o.caught && o.held === undefined) {
        const rise = (dt / ms) * 150;
        o.ring.to(o.ring.x + Math.sin(at / 300 + i) * 0.4, o.ring.y - rise);
        o.top.to(o.top.x, o.top.y - rise * 0.9, Math.sin(at / 260 + i) * 5);
      }
      tie(o);
    }
  });
};

export interface Flicked {
  el: Sprite;
  home: Point;
  away?: Point;
  from?: Point & { at: number };
  id: number;
}
export const flickable = (el: Sprite): Flicked => ({ el, home: { x: el.x, y: el.y }, id: -1 });

/** Things that fly away after a quick flick. A slow pull only moves them a little. */
export function flicks({ each, touch }: Play, all: Flicked[], gone: (o: Flicked) => void, rest: (o: Flicked, at: number, i: number) => void) {
  touch({
    down(p, id) {
      const hit = all.filter((o) => !o.away && !o.from && o.el.near(p, 66)).sort((a, b) => Math.hypot(a.el.x - p.x, a.el.y - p.y) - Math.hypot(b.el.x - p.x, b.el.y - p.y))[0];
      if (hit) Object.assign(hit, { from: { ...p, at: performance.now() }, id });
    },
    move(p, id) {
      const o = all.find((one) => one.id === id && one.from);
      if (!o?.from) return;
      const x = p.x - o.from.x;
      const y = p.y - o.from.y;
      const far = Math.hypot(x, y);
      o.el.to(o.home.x + x * 0.6, o.home.y + y * 0.6);
      // A slow pull starts again from here, because only a quick flick counts.
      if (performance.now() - o.from.at > 260) o.from = { ...p, at: performance.now() };
      else if (far > 58) {
        o.away = { x: x / far, y: y / far };
        o.from = undefined;
        gone(o);
      }
    },
    up(id) {
      for (const o of all) if (o.id === id) Object.assign(o, { from: undefined, id: -1 });
    },
  });
  each((at, dt) => {
    for (const [i, o] of all.entries()) {
      if (o.away) o.el.to(o.el.x + o.away.x * dt * 1.4, o.el.y + o.away.y * dt * 1.4, o.el.turned + dt);
      else if (!o.from) rest(o, at, i);
    }
  });
}

const fish: Minigame = (play) => {
  const { turn, w, end, draw, random } = play;
  draw(band(w, 0, H, '#c5efe6') + band(w, 60, 340, '#4aa8c9'));
  const foot = `<path d="M-46-190h84v150q44 6 66 44 8 26-20 28h-110q-26 0-26-30 0-24 10-50z" fill="#f3b98f"/><g fill="#fff6e0"><circle cx="92" cy="14" r="9"/><circle cx="74" cy="20" r="7"/><circle cx="58" cy="22" r="6"/></g>`;
  draw(foot, w * 0.36, 236, 1.15);
  const all = Array.from({ length: turn.n }, (_, i) => {
    const angle = -0.9 + (i / Math.max(1, turn.n - 1)) * 3.3;
    return flickable(draw(IDEA.piranha, between(w * 0.42 + Math.cos(angle) * w * 0.32, 46, w - 46), between(236 + Math.sin(angle) * 110, 110, 356), 1.05));
  });
  flicks(play, all, () => all.every((o) => o.away) && end('win'),
    (o, at, i) => o.el.to(o.home.x + Math.sin(at / 60 + i) * 5, o.home.y + random(i) * 4, Math.sin(at / 80 + i * 2) * 12));
};

export const DRAGS = { sick, mustard, toast, edge, dynamite, balloons, fish };
