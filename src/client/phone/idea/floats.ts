import { IDEA } from '../../lib/idea-art.ts';
import { INK, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { balance, spins } from './moves.ts';
import { band, between, box, H, words, type Minigame, type Play, type Point } from './stage.ts';

/** A finger that holds moves it one way, and without it, it goes back. 1 is down and -1 is up. */
export function lift({ touch }: Play, way: 1 | -1) {
  let held = false;
  let y = 200;
  let speed = 0;
  touch({ down: () => (held = true), up: () => (held = false) });
  return (dt: number) => {
    speed += between((held ? 0.36 : -0.36) * way - speed, -dt * 0.0022, dt * 0.0022);
    y = between(y + speed * dt, 60, 340);
    if (y === 60 || y === 340) speed = 0;
    return { y, speed };
  };
}

const mines: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person, random } = play;
  draw(band(w, 0, H, '#2f86c9') + band(w, 0, 26, '#9edcff') + band(w, 372, 30, '#e2c98a'));
  const bubbles = draw(Array.from({ length: Math.ceil(w / 70) + 2 }, (_, i) => `<circle cx="${i * 70}" cy="${60 + ((i * 97) % 290)}" r="${5 + (i % 3) * 3}" fill="#8fd4ff" opacity=".6"/>`).join(''));
  const x = w * 0.26;
  const boat = draw(`<path d="M-50 0q0-30 34-30H20q34 0 34 30T20 30H-16q-34 0-34-30z" fill="${SUN}"/><path d="M-12-30v-18H8v-8h12v26z" fill="#d99a00"/><path d="M-48-14l-16-12V26l16-12z" fill="#d99a00"/><circle r="22" fill="${INK}"/>`);
  const me = person(36, 0, 0);
  const crossing = between(ms * 0.36, 1250, 2200);
  const first = random(1) < 0.5;
  const walls = Array.from({ length: turn.n }, (_, i) => {
    const low = first === (i % 2 === 0);
    return { at: ms * (0.3 + (0.72 * i) / turn.n), low, passed: false, all: [0, 1].map((k) => ({ y: low ? 336 - k * 68 : 64 + k * 68, el: draw(IDEA.mine, -2000, 0, 0.85) })) };
  });
  const sail = lift(play, 1);
  each((at, dt) => {
    const { y, speed } = sail(dt);
    boat.to(x, y, speed * 40);
    me.to(x, y);
    bubbles.to(-(at / 9) % 70, 0);
    for (const wall of walls) {
      const away = ((wall.at - at) / crossing) * w;
      for (const m of wall.all) {
        m.el.to(x + away, m.y, Math.sin(at / 200) * 10);
        if (Math.hypot(away, m.y - y) < 46) {
          end('fail');
          return;
        }
      }
      wall.passed ||= away < -64;
    }
    if (walls.every((o) => o.passed)) end('win');
  });
};

const sneeze: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#5b5770') + band(w, 330, 70, '#3a3550'));
  const beast = draw(IDEA.bear, w - 58, 96, 0.95);
  const snore = draw(words(0, 0, 26, 'Zzz', PAPER), w - 100, 40);
  const me = person(210, w * 0.46, 258);
  const nose = { x: w * 0.46, y: 272 };
  const fingers = draw(IDEA.hand, nose.x, nose.y + 52, 1.25);
  const feather = draw(IDEA.feather, -2000, 0, 1.2);
  const alarm = draw(words(0, 0, 40, 'AH... AAH...', SUN), w * 0.42, 128, Math.min(1, w / 420));
  const air = draw('', w * 0.4, 28);
  const tickle = between(ms * 0.19, 600, 1200);
  const WARNING = 420;
  const GRACE = 280;
  const breath = tickle + WARNING + 900;
  const times = Array.from({ length: turn.n }, (_, i) => ms * (0.14 + 0.42 * i + random(i) * 0.08));
  let held = false;
  let left = breath;
  touch({ down: () => (held = true), up: () => (held = false) });
  each((at, dt) => {
    const now = times.find((t) => at > t - WARNING && at < t + tickle);
    const inside = now !== undefined && at > now;
    left = held ? left - dt : Math.min(breath, left + dt * 3);
    fingers.shown = held;
    alarm.shown = now !== undefined && !held;
    feather.shown = now !== undefined;
    if (now !== undefined) {
      const t = between((at - now + WARNING) / WARNING, 0, 1);
      feather.to(nose.x + 40 + (1 - t) * 160 + Math.sin(at / 60) * 14, nose.y - 20 - (1 - t) * 120, Math.sin(at / 60) * 14);
    }
    me.mood = held ? 'panic' : now !== undefined ? 'sad' : 'idle';
    me.to(w * 0.46, 258, 0, 1 + (held ? (1 - left / breath) * 0.12 : now !== undefined ? 0.04 + Math.sin(at / 40) * 0.02 : 0));
    beast.to(w - 58, 96 + Math.sin(at / 400) * 4, 12);
    snore.to(w - 104, 44 - ((at / 60) % 14), -8);
    air.html = box(-84, -12, 168, 24, INK, 'rx="12"') + box(-79, -7, 158 * Math.max(0, left / breath), 14, left < 500 ? TOMATO : SKY, 'rx="7"') + words(0, 6, 15, 'AIR', left / breath > 0.55 ? INK : PAPER);
    if ((inside && !held && at > now + GRACE) || left <= 0) end('fail');
    else if (at > times[times.length - 1] + tickle) end('win');
  });
};

const pump: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 330, 70, '#6cb04a'));
  const x = w * 0.68;
  const beast = draw(IDEA.bear, -60, 262, 1.2);
  const balloon = draw(`<g fill="${TOMATO}">${IDEA.balloon}</g>`, w * 0.34, 200);
  const me = person(72, w * 0.34, 296);
  const rod = draw(box(-5, 0, 10, 130, '#8d9aa5') + box(-52, -14, 104, 26, INK, 'rx="12"'), x, 150);
  draw(box(x - 26, 230, 52, 112, TOMATO, 'rx="8"') + box(x - 50, 336, 100, 14, INK) + `<path d="M${x - 26} 320Q${w * 0.5} 380 ${w * 0.36} 336" fill="none" stroke="${INK}" stroke-width="9"/>`);
  const arrow = draw(`<path d="M-9-34H9V6h15L0 34-24 6h15z" fill="${PAPER}"/>`, x + 62 > w - 24 ? x - 74 : x + 74, 190);
  const top = 130;
  const low = 216;
  const need = turn.n * 72;
  let done = 0;
  let last: number | undefined;
  let y = top;
  touch({
    down: (p) => (last = p.y),
    move(p) {
      if (last === undefined) return;
      const next = between(y + p.y - last, top, low);
      last = p.y;
      done += Math.max(0, next - y);
      y = next;
      if (done >= need) end('win');
    },
    up: () => (last = undefined),
  });
  let shown = 0;
  each((at) => {
    shown += (done / need - shown) * 0.25;
    rod.to(x, y);
    arrow.to(arrow.x, 190 + Math.sin(at / 90) * 14, y > (top + low) / 2 ? 180 : 0);
    const size = 0.45 + shown * 1.25;
    balloon.to(w * 0.34, 252 - size * 34 - shown * 20, Math.sin(at / 200) * 4, size);
    me.to(w * 0.34, 296 - shown * 14);
    me.mood = at / ms > 0.6 ? 'panic' : 'idle';
    beast.to(-60 + (w * 0.34 - 10) * (at / ms) ** 1.5, 262 + Math.sin(at / 80) * 5, Math.sin(at / 110) * 6);
  });
};

const dryer: Minigame = (play) => {
  const { turn, w, end, each, draw, person, look } = play;
  const c = { x: w / 2, y: 214 };
  const r = Math.min(w / 2 - 22, 150);
  draw(band(w, 0, H, '#d9c9ee') + box(c.x - r - 14, 14, 2 * r + 28, 380, '#e9eef2', 'rx="20"') + `<circle cx="${c.x}" cy="${c.y}" r="${r}" fill="#8d9aa5"/><circle cx="${c.x}" cy="${c.y}" r="${r - 16}" fill="#2f3648"/>`);
  const arrow = draw(`<g transform="scale(${r / 150})"><path d="M94-94A133 133 0 1 0 133 0" fill="none" stroke="${SUN}" stroke-width="17" stroke-linecap="round"/><path d="M70-120l46 2-12 46z" fill="${SUN}"/></g>`, c.x, c.y);
  const drum = draw([0, 1, 2].map((i) => `<path d="M0-${r - 20}v34" stroke="#8d9aa5" stroke-width="13" transform="rotate(${i * 120})"/>`).join(''), c.x, c.y);
  const sock = draw('<path d="M-14-28h24v34l22 12q6 16-10 18-24 0-36-18z" fill="#ff8fb8"/><path d="M-14-28h24v9h-24z" fill="#fff"/>');
  const friend = person(Math.min(88, r * 0.62), c.x, c.y, (look + 9) % 24);
  const count = draw('', c.x, 44);
  const need = turn.n * 2 * Math.PI;
  let total = 0;
  let angle = 0;
  let shown = -1;
  spins(play, c, (by) => {
    // Only against the clock helps. The other way makes it worse.
    total = Math.max(0, total - by);
    angle += (by * 180) / Math.PI;
    if (total >= need) end('win');
  });
  each((at, dt) => {
    const left = 1 - total / need;
    angle += dt * 0.5 * left;
    const a = (angle * Math.PI) / 180;
    const far = r * 0.42;
    drum.to(c.x, c.y, angle);
    arrow.to(c.x, c.y, -(at / 12) % 360);
    friend.to(c.x + Math.cos(a) * far, c.y + Math.sin(a) * far, angle * 1.4);
    friend.mood = left > 0.4 ? 'panic' : 'idle';
    sock.to(c.x - Math.cos(a) * far, c.y - Math.sin(a) * far, angle * 2, r / 170);
    const turns = Math.max(1, Math.ceil(left * turn.n));
    if (turns === shown) return;
    shown = turns;
    count.html = words(0, 14, 40, String(turns), TOMATO);
  });
};

const sweets: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#ffd6e4') + band(w, 330, 70, '#c98ab0'));
  const me = person(80, w / 2, 326);
  const basket = draw(IDEA.basket, w / 2, 280, 1.05);
  const fall = between(ms * 0.34, 1150, 2000);
  const count = turn.n + 2 + (turn.level >> 2);
  // Never two bottles in a row, and the last one is a sweet.
  const bad = new Set(Array.from({ length: count - turn.n }, (_, i) => 1 + i * 2));
  let from = random(1);
  const all = Array.from({ length: count }, (_, i) => {
    // Always far from the one before.
    from = (from + 0.38 + random(i + 3) * 0.24) % 1;
    return { bad: bad.has(i), at: 0.06 * ms + (i * (ms * 0.9 - fall)) / (count - 1), x: 44 + from * (w - 88), done: false, el: draw(bad.has(i) ? IDEA.poison : IDEA.candy, -2000, 0, 0.85) };
  });
  let x = w / 2;
  const follow = (p: Point) => (x = between(p.x, 44, w - 44));
  touch({ down: follow, move: follow });
  each((at) => {
    basket.to(basket.x + (x - basket.x) * 0.5, 280);
    me.to(basket.x, 332);
    for (const o of all) {
      const t = (at - o.at) / fall;
      if (o.done || t < 0) continue;
      o.el.to(o.x, -40 + 310 * t * t, Math.sin(at / 120) * 14);
      const away = Math.abs(o.x - basket.x);
      if (t <= 0.94) continue;
      if (o.bad ? away < 36 : t >= 1 && away >= 60) {
        end('fail');
        return;
      }
      if (o.bad ? t < 1 : away >= 60) continue;
      o.done = true;
      if (o.bad) o.el.alpha = 0.3;
      else o.el.shown = false;
    }
    if (all.every((o) => o.done)) end('win');
  });
};

const plane: Minigame = ({ turn, w, end, each, touch, draw }) => {
  const sky = 62;
  const ground = 338;
  draw(band(w, 0, H, '#a7dcff'));
  const x = w * 0.4;
  const houses = draw(Array.from({ length: Math.ceil(w / 170) + 2 }, (_, i) => `<g transform="translate(${i * 170} ${ground - 22})" opacity=".55">${IDEA.tree}</g>`).join(''));
  draw(band(w, ground, 70, '#6cb04a'));
  const clouds = draw(Array.from({ length: Math.ceil(w / 90) + 2 }, (_, i) => `<ellipse cx="${i * 90}" cy="22" rx="64" ry="${28 + (i % 2) * 7}" fill="#6d7686"/>`).join('') + `<path d="M40 44l-10 18h10l-6 18 20-24H42l8-12zM310 44l-10 18h10l-6 18 20-24h-12l8-12z" fill="${SUN}"/>`);
  const el = draw(IDEA.plane, x, 200, 0.95);
  const trail = draw('', x - 60, 200);
  const hard = 1 + turn.level * 0.07;
  let y = 190;
  let speed = 0;
  let flying = false;
  touch({
    down() {
      flying = true;
      speed = -0.3 * hard;
    },
  });
  each((at, dt) => {
    flying ||= at > 700;
    if (flying) speed += dt * 0.00085 * hard;
    y += speed * dt;
    el.to(x, y, between(speed * 90, -28, 40));
    trail.html = [1, 2, 3].map((i) => `<circle cx="${-i * 24}" r="${7 - i}" fill="#fff"/>`).join('');
    trail.to(x - 50, y + 10);
    houses.to(-(at / 7) % 170, 0);
    clouds.to(-(at / 14) % 180, 0);
    if (y < sky || y > ground - 14) end('fail');
  });
};

const waiter: Minigame = (play) => {
  const { w, draw, person } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#e2b36a') + band(w, 330, 70, '#a33b2a') + [-1, 1].map((side) => `<path d="M${x + side * 130} 330v-60M${x + side * 90} 270h${side * 90}" stroke="#6b4524" stroke-width="12"/>`).join(''));
  const me = person(104, x, 306);
  const tray = draw(box(-60, -6, 120, 12, '#8d9aa5', 'rx="6"'));
  const dishes = Array.from({ length: 7 }, (_, i) => draw(`<ellipse rx="${46 - (i % 2) * 6}" ry="12" fill="#fff" stroke="#b5c8d4" stroke-width="4"/>${i === 6 ? `<path d="M-24-4q0-26 24-26t24 26z" fill="${TOMATO}"/><circle cy="-32" r="6" fill="${SUN}"/>` : ''}`));
  balance(play, 300, (lean, at) => {
    me.to(x - lean * 0.5, 306, -lean * 0.15);
    me.mood = Math.abs(lean) > 26 ? 'panic' : 'idle';
    let at1 = { x: x - lean * 0.5, y: 246 };
    tray.to(at1.x, at1.y, lean * 0.2);
    // Every plate leans a bit more than the one below it.
    dishes.forEach((dish, i) => {
      const tip = (lean * (0.35 + i * 0.14) * Math.PI) / 180;
      at1 = { x: at1.x + Math.sin(tip) * 23, y: at1.y - Math.cos(tip) * 21 };
      dish.to(at1.x, at1.y, lean * (0.3 + i * 0.12) + Math.sin(at / 60 + i));
    });
  });
};

export const FLOATS = { mines, sneeze, pump, dryer, sweets, plane, waiter };
