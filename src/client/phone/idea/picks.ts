import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame, type Play, type Point, type Sprite } from './stage.ts';

const closest = <T extends { el: Sprite }>(all: T[], p: Point, reach: number): T | undefined =>
  all.filter((o) => o.el.near(p, reach)).sort((a, b) => Math.hypot(a.el.x - p.x, a.el.y - p.y) - Math.hypot(b.el.x - p.x, b.el.y - p.y))[0];

const shuffled = <T>(items: readonly T[], random: Play['random'], from: number) =>
  items.map((item, i) => ({ item, at: random(from + i) })).sort((a, b) => a.at - b.at).map((o) => o.item);

/** The middles of `count` cells of a grid that fills the scene, and the size of a cell. */
function grid(w: number, count: number, top = 0, bottom = H) {
  const tall = bottom - top;
  let across = 1;
  const size = (n: number) => Math.min(w / n, tall / Math.ceil(count / n));
  for (let n = 2; n <= count; n++) if (size(n) > size(across)) across = n;
  const down = Math.ceil(count / across);
  const wide = Math.min(w / across, (tall / down) * 1.4);
  return {
    size: size(across),
    cells: Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / across);
      const inRow = row === down - 1 ? count - across * (down - 1) : across;
      return { x: w / 2 + ((i % across) - (inRow - 1) / 2) * wide, y: top + (row + 0.5) * (tall / down) };
    }),
  };
}

const burgers: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#2f3648') + Array.from({ length: 12 }, (_, i) => band(w, i * 36 + 12, 8, '#8d9aa5')).join(''));
  const { cells, size } = grid(w, turn.n, 10, 390);
  const order = shuffled(cells, random, 1);
  const window = between(ms * 0.32, 1150, 2000);
  const all = order.map((c, i) => ({
    at: ms * (0.05 + (0.46 * (i + random(i + 30) * 0.5)) / turn.n), flipped: 0, el: draw('', c.x, c.y),
    smoke: draw(`<g fill="#fff" opacity=".75"><circle cx="-16" r="10"/><circle cx="2" cy="-12" r="13"/><circle cx="20" cy="-2" r="9"/></g>`, -2000, 0),
  }));
  const s = Math.min(1.5, size / 116);
  let now = 0;
  touch({
    down(p) {
      const hit = closest(all.filter((o) => !o.flipped && now > o.at), p, Math.max(56, size * 0.5));
      if (!hit) return;
      hit.flipped = now;
      if (all.every((o) => o.flipped)) end('win');
    },
  });
  const patty = (color: string, done: boolean) => `<ellipse rx="46" ry="38" fill="${INK}" opacity=".4" cy="8"/><ellipse rx="46" ry="38" fill="${color}"/>${done ? `<path d="M-34-18L18 34M-14-34l52 50M-42 4l26 30" stroke="#3a1c0c" stroke-width="6"/><path d="M-30-30h60l8 34h-76z" fill="${SUN}"/>` : ''}`;
  each((at) => {
    now = at;
    for (const o of all) {
      const heat = o.flipped ? 0 : (at - o.at) / window;
      o.smoke.shown = !o.flipped && heat > 0;
      const color = heat <= 0 ? '#e58a7a' : heat < 0.6 ? '#a8552c' : '#4a2412';
      const turned = o.flipped ? Math.min(1, (at - o.flipped) / 220) : 0;
      o.el.html = patty(o.flipped ? '#8a4a24' : color, turned > 0.5);
      o.el.to(o.el.x, o.el.y, turned * 180, s * (1 + Math.sin(Math.PI * turned) * 0.35));
      o.smoke.to(o.el.x + Math.sin(at / 160) * 5, o.el.y - 34 * s - (at / 14) % 16, 0, s * (0.5 + Math.max(0, heat) * 0.7));
      if (heat >= 1) {
        end('fail');
        return;
      }
    }
  });
};

const meteors: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const town = 330;
  draw(band(w, 0, H, '#26305a') + Array.from({ length: 16 }, (_, i) => `<circle cx="${random(i + 40) * w}" cy="${random(i + 60) * 300}" r="3" fill="${PAPER}"/>`).join(''));
  draw(Array.from({ length: Math.ceil(w / 60) + 1 }, (_, i) => {
    const tall = 34 + random(i + 80) * 44;
    return box(i * 60, H - 24 - tall, 52, tall + 30, '#1d1a2f') + box(i * 60 + 10, H - 12 - tall, 12, 12, SUN) + box(i * 60 + 30, H - 12 - tall, 12, 12, SUN);
  }).join(''));
  const fall = between(ms * 0.42, 1500, 2600);
  const all = Array.from({ length: turn.n }, (_, i) => ({
    at: ms * (0.03 + (0.5 * i) / turn.n), x: 46 + ((random(1) + i * 0.38 + random(i + 9) * 0.1) % 1) * (w - 92), broken: 0, el: draw(IDEA.meteor, -2000, 0, 1.1),
  }));
  let now = 0;
  touch({
    down(p) {
      const hit = closest(all.filter((o) => !o.broken), p, 68);
      if (!hit) return;
      hit.broken = now;
      hit.el.html = `<g fill="#6b6780"><path d="M-30-6l16-16 10 20-18 14zM8-26l22 10-12 16-16-8zM-6 12l22-4 4 20-20 6z"/></g><path d="M0-22l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="${SUN}"/>`;
      if (all.every((o) => o.broken)) end('win');
    },
  });
  each((at) => {
    now = at;
    for (const o of all) {
      if (o.broken) {
        const t = (at - o.broken) / 260;
        o.el.alpha = Math.max(0, 1 - t);
        o.el.to(o.el.x, o.el.y, 0, 1.1 + t);
        continue;
      }
      const t = (at - o.at) / fall;
      if (t < 0) continue;
      o.el.to(o.x + (1 - t) * 40, -50 + (town + 40) * t, Math.sin(at / 60) * 5);
      if (t >= 1) {
        end('fail');
        return;
      }
    }
  });
};

const eggs: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#ffe9ad') + Array.from({ length: 22 }, (_, i) => `<path d="M${((i * 83) % (w + 40)) - 20} ${(i * 57) % 400}l34 ${i % 2 ? 9 : -11}" stroke="#e2b36a" stroke-width="7" stroke-linecap="round"/>`).join(''));
  const bad = 2 + (turn.level >> 1);
  const { cells, size } = grid(w, turn.n + bad);
  const all = shuffled(cells, random, 1).map((c, i) => ({ good: i < turn.n, taken: false, el: draw(i < turn.n ? IDEA.egg : IDEA.rotten, c.x, c.y, Math.min(1.3, size / 118)) }));
  touch({
    down(p) {
      const hit = closest(all.filter((o) => !o.taken), p, size * 0.55);
      if (!hit) return;
      if (!hit.good) {
        end('fail');
        return;
      }
      hit.taken = true;
      if (!all.some((o) => o.good && !o.taken)) end('win');
    },
  });
  each((at, dt) => {
    for (const [i, o] of all.entries()) {
      if (o.taken) {
        o.el.alpha = 0;
        o.el.to(o.el.x, o.el.y - dt, 0);
      } else o.el.to(o.el.x, o.el.y, Math.sin(at / (o.good ? 220 : 90) + i) * (o.good ? 5 : 9));
    }
  });
};

const HEADS = [
  '<circle r="17"/>', '<path d="M-17-17h34v34h-34z"/>', '<path d="M0-21L20 16h-40z"/>', '<path d="M0 20C-34-2-22-22-9-21q7 1 9 9 2-8 9-9C22-22 34-2 0 20z"/>',
  '<path d="M0-22l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z"/>', '<path d="M0-22L20 0 0 22-20 0z"/>',
];
const COLORS = [TOMATO, SKY, SUN, PINK, MINT, PAPER];
const key: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#e2b36a') + band(w, 196, 204, '#8a5a3a'));
  const door = draw('', w / 2, 100);
  const beast = draw(IDEA.bear, -60, 130, 1.1);
  const count = 4 + (turn.level >> 1);
  const { cells, size } = grid(w, count, 206, 396);
  const s = Math.min(1.25, size / 92);
  // Every lock takes another key, and the keys stay where they are.
  const kinds = shuffled(HEADS.map((_, i) => i), random, 1).slice(0, count);
  const locks = shuffled(kinds, random, 11).slice(0, turn.n);
  const drawKey = (k: number) => `<g fill="${COLORS[k]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round" transform="translate(-20 0)">${HEADS[k]}</g><path d="M2 0h42M28 0v13M40 0v16" stroke="${COLORS[k]}" stroke-width="9" fill="none"/>`;
  const all = kinds.map((k, i) => ({ k, el: draw(drawKey(k), cells[i].x, cells[i].y, s) }));
  let open = 0;
  const paint = () => (door.html = box(-62, -92, 124, 188, '#6b4524', 'rx="8"') + box(-50, -80, 100, 60, '#8a5a34', 'rx="6"') + `<circle cy="34" r="40" fill="${INK}"/><g fill="${COLORS[locks[open]]}" transform="translate(0 34) scale(1.35)">${HEADS[locks[open]]}</g>`
    + (turn.n > 1 ? words(0, -40, 26, `${open + 1}/${turn.n}`, PAPER) : ''));
  paint();
  touch({
    down(p) {
      const hit = closest(all, p, size * 0.6);
      if (!hit) return;
      if (hit.k !== locks[open]) {
        end('fail');
        return;
      }
      open++;
      if (open === locks.length) end('win');
      else paint();
    },
  });
  each((at) => {
    beast.to(-60 + (w / 2 - 20) * (at / ms) ** 1.4, 130 + Math.sin(at / 90) * 5, Math.sin(at / 120) * 6);
    door.to(w / 2, 100, 0, 1 + Math.sin(at / 130) * 0.015);
  });
};

const corks: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const mid = w / 2;
  const spread = Math.min(w, 460);
  draw(band(w, 0, H, '#ffcf8f') + `<path d="M${mid - spread * 0.75} 400L${mid - spread * 0.28} 40h${spread * 0.56}L${mid + spread * 0.75} 400z" fill="#7a4a3a"/>`);
  const holes = [[0, 74], [-0.24, 164], [0.24, 176], [-0.33, 290], [0, 268], [0.33, 304]].map(([x, y]) => ({ x: mid + x * spread, y }));
  draw(holes.map((o) => `<ellipse cx="${o.x}" cy="${o.y + 26}" rx="38" ry="13" fill="${INK}"/><ellipse cx="${o.x}" cy="${o.y + 26}" rx="28" ry="8" fill="#ff7a2e"/>`).join(''));
  const order = shuffled(holes, random, 1);
  const rise = between(ms * 0.32, 1100, 1900);
  const all = order.slice(0, turn.n).map((o, i) => ({ ...o, at: ms * (0.05 + (0.52 * i) / turn.n), shut: false, el: draw(IDEA.cork, o.x, o.y + 8, 1.15) }));
  touch({
    down(p) {
      const hit = closest(all.filter((o) => !o.shut), p, 60);
      if (!hit || !hit.el.turned) return;
      hit.shut = true;
      if (all.every((o) => o.shut)) end('win');
    },
  });
  each((at) => {
    for (const o of all) {
      const t = o.shut ? 0 : between((at - o.at) / rise, 0, 1);
      // Turned means that it's moving, so it can be pushed back.
      o.el.to(o.x, o.y + 10 - t * 44, t ? Math.sin(at / 30) * (3 + t * 14) || 1 : 0, o.shut ? 1 : 1.15);
      if (t >= 1) {
        end('fail');
        return;
      }
    }
  });
};

/** Things that are only visible for a moment. */
const doors: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#c9c3e6') + band(w, 330, 70, '#6b4524'));
  const { cells, size } = grid(w, turn.n, 20, 380);
  const s = Math.min(1.35, size / 128);
  const guests = shuffled([IDEA.panda, IDEA.bear, IDEA.goose, IDEA.wasp].slice(0, turn.n), random, 1);
  const all = guests.map((art, i) => {
    const { x, y } = cells[i];
    draw(box(-50, -62, 100, 124, INK, 'rx="6"'), x, y, s);
    return { panda: art === IDEA.panda, el: draw(art, x, y + 4 * s, s * 0.82), door: draw(box(-54, -66, 108, 132, '#6b4524', 'rx="8"') + box(-44, -56, 88, 112, i % 2 ? '#3f7fb8' : TOMATO, 'rx="5"') + `<circle cx="30" cy="4" r="7" fill="${SUN}"/>`, x, y, s) };
  });
  const seen = between(ms * 0.27, 800, 1400);
  let now = 0;
  touch({
    down(p) {
      const hit = now > seen && closest(all, p, size * 0.6);
      if (hit) end(hit.panda ? 'win' : 'fail');
    },
  });
  each((at) => {
    now = at;
    const shut = between((at - seen + 220) / 220, 0, 1);
    for (const o of all) {
      o.door.el.setAttribute('transform', `translate(${o.door.x - 54 * s * (1 - shut)} ${o.door.y}) scale(${s * Math.max(0.08, shut)} ${s})`);
      o.el.shown = shut < 1;
    }
  });
};

const chests: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 90, 50, '#3fb4e0') + band(w, 130, 270, '#e9d09a'));
  const gap = Math.min(w / 3, 150);
  const spots = [-1, 0, 1].map((i) => w / 2 + i * gap);
  const s = Math.min(1.15, gap / 112);
  const y = 240;
  const show = between(ms * 0.15, 650, 1100);
  const swap = between(ms * 0.095, 330, 620);
  const coin = draw(IDEA.coin, 0, 0, 1.5);
  const all = spots.map((x, i) => ({ at: i, el: draw(IDEA.chest, x, y, s) }));
  const lucky = all[Math.floor(random(1) * 3)];
  const swaps = Array.from({ length: turn.n }, (_, i) => {
    const a = Math.floor(random(i + 2) * 3);
    return [a, (a + 1 + Math.floor(random(i + 20) * 2)) % 3];
  });
  let done = 0;
  let now = 0;
  const ready = show + turn.n * swap;
  const sign = draw(words(0, 0, 32, 'WHERE?', INK), w / 2, 62);
  touch({
    down(p) {
      const hit = now > ready && closest(all, p, gap * 0.55);
      if (hit) end(hit === lucky ? 'win' : 'fail');
    },
  });
  each((at) => {
    now = at;
    sign.shown = at > ready;
    const t = (at - show) / swap;
    while (done < turn.n && t >= done + 1) {
      const [a, b] = swaps[done++];
      for (const c of all) c.at = c.at === a ? b : c.at === b ? a : c.at;
    }
    const part = between(t - done, 0, 1);
    const [a, b] = swaps[done] ?? [-1, -1];
    for (const c of all) {
      const to = c.at === a ? b : c.at === b ? a : c.at;
      const lift = c === lucky ? Math.max(0, Math.sin(Math.PI * between(at / (show * 0.9), 0, 1))) * 74 : 0;
      c.el.to(spots[c.at] + (spots[to] - spots[c.at]) * part, y + (to > c.at ? 1 : -1) * (to === c.at ? 0 : Math.sin(Math.PI * part) * 44) - Math.min(60, lift * 1.4), 0);
    }
    coin.shown = at < show;
    coin.to(spots[lucky.at], y + 14);
  });
};

const BREWS = [TOMATO, SKY, SUN, '#6bbf59'];
const potions: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#4a4472') + band(w, 306, 10, '#8a5a2c') + band(w, 316, 90, '#2f2a4a'));
  const { cells, size } = grid(w, 4, 76, 396);
  const s = Math.min(1.35, size / 118);
  const all = BREWS.map((color, i) => {
    const glow = draw(`<circle r="66" fill="${PAPER}"/>`, cells[i].x, cells[i].y, s);
    return { i, glow, poured: false, el: draw(IDEA.potion.replace('#a05ad6', color) + words(0, 34, 26, String.fromCharCode(65 + i), INK), cells[i].x, cells[i].y, s) };
  });
  const order = shuffled([0, 1, 2, 3], random, 1).slice(0, turn.n);
  const lit = between(ms * 0.105, 380, 620);
  const start = 250;
  const line = draw('', w / 2, 38);
  let next = 0;
  let now = 0;
  const show = () => {
    const gap = 50;
    line.html = order.map((id, i) => `<circle cx="${(i - (order.length - 1) / 2) * gap}" r="17" fill="${i < next ? BREWS[id] : 'none'}" stroke="${PAPER}" stroke-width="5"/>`).join('');
  };
  show();
  touch({
    down(p) {
      if (now < start + lit * turn.n) return;
      const hit = closest(all.filter((o) => !o.poured), p, size * 0.58);
      if (!hit) return;
      if (hit.i !== order[next]) {
        end('fail');
        return;
      }
      hit.poured = true;
      next++;
      show();
      if (next === order.length) end('win');
    },
  });
  each((at) => {
    now = at;
    const turnOf = Math.floor((at - start) / lit);
    const part = ((at - start) / lit) % 1;
    const watching = at < start + lit * turn.n;
    for (const o of all) {
      const on = watching && at > start && order[turnOf] === o.i && part < 0.8;
      o.glow.shown = on;
      o.el.alpha = o.poured ? 0.25 : watching && !on ? 0.5 : 1;
      o.el.to(o.el.x, o.el.y, watching ? 0 : Math.sin(at / 130 + o.i) * 4, on ? s * 1.12 : s);
    }
  });
};

const torch: Minigame = ({ turn, w, end, each, touch, draw, person, look, random }) => {
  draw(band(w, 0, H, '#8a7a68') + Array.from({ length: 5 }, (_, i) => band(w, i * 90 + 20, 5, '#6b5d4e')).join(''));
  const { cells, size } = grid(w, 6);
  const [home, ...others] = shuffled(cells, random, 1);
  const friend = person(Math.min(96, size * 0.8), home.x, home.y, (look + 7) % 24);
  const junk = [IDEA.shoe, IDEA.vase, IDEA.wasp, IDEA.goose, IDEA.cheese].slice(0, 5).map((art, i) => draw(art, others[i].x, others[i].y, Math.min(0.9, size / 125)));
  const r = 70 - turn.level * 3;
  const dark = draw(`<path fill-rule="evenodd" d="M-1600-1600h3200v3200h-3200zM${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z" fill="#0d0b18"/><circle r="${r}" fill="none" stroke="${SUN}" stroke-width="5" opacity=".6"/>`, w / 2, H / 2);
  const eyes = [home, ...others].map((c) => draw(`<g fill="${PAPER}"><circle cx="-11" r="6"/><circle cx="11" r="6"/></g>`, c.x, c.y - 8));
  let found = 0;
  const lead = (p: Point) => dark.to(p.x, p.y);
  touch({ down: lead, move: lead });
  each((at, dt) => {
    const lit = friend.near(dark, r * 0.8);
    friend.mood = lit ? 'happy' : 'panic';
    friend.to(home.x, home.y, Math.sin(at / 90) * 5);
    junk.forEach((o, i) => o.to(o.x, o.y, Math.sin(at / 200 + i) * 4));
    eyes.forEach((e, i) => (e.shown = !e.near({ x: dark.x, y: dark.y - 8 }, r) && Math.sin(at / 400 + i * 1.7) > -0.6));
    found = lit ? found + dt : 0;
    if (found > 260) end('win');
  });
};

export const PICKS = { burgers, meteors, eggs, key, corks, doors, chests, potions, torch };
