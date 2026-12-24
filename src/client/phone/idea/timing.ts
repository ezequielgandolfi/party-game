import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, type Minigame, type Point } from './stage.ts';

const traffic: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const tall = 250 / turn.n;
  const row = (i: number) => (i === 0 ? 358 : i > turn.n ? 32 : 325 - tall * (i - 0.5));
  draw(band(w, 0, H, '#6cb04a') + band(w, 75, 250, '#4a5160') + band(w, 68, 8, PAPER) + band(w, 324, 8, PAPER)
    + Array.from({ length: turn.n - 1 }, (_, i) => Array.from({ length: Math.ceil(w / 70) + 1 }, (_, k) => box(k * 70, 72 + tall * (i + 1), 38, 6, PAPER)).join('')).join(''));
  const every = between(ms * 0.3, 1500, 2100);
  // Each lane is free a little after the one before, so there is always a way across.
  let passes = random(3) * every;
  const lanes = Array.from({ length: turn.n }, (_, i) => {
    passes += 160 + random(i + 13) * 200;
    const speed = 0.19 + random(i + 1) * 0.05;
    const space = speed * every;
    const way = i % 2 ? -1 : 1;
    const art = `<g transform="scale(${way} 1)">${random(i + 5) < 0.5 ? IDEA.car : IDEA.truck}</g>`;
    return { speed, space, way, from: (((w / 2 - passes * speed) % space) + space) % space, cars: Array.from({ length: Math.ceil(w / space) + 2 }, () => draw(art, -2000, 0, 0.8)) };
  });
  const me = person(58, w / 2, row(0));
  let at0 = 0;
  touch({
    down() {
      if (Math.abs(me.y - row(at0)) > 24) return;
      at0++;
    },
  });
  each((at, dt) => {
    lanes.forEach((lane, i) => {
      const moved = (at * lane.speed + lane.from) % lane.space;
      lane.cars.forEach((car, k) => {
        const x = -lane.space + k * lane.space + moved;
        car.to(lane.way > 0 ? x : w - x, row(i + 1) + 2);
      });
    });
    const goal = row(at0);
    me.to(w / 2, me.y - Math.min(me.y - goal, dt * 0.62), Math.sin(at / 60) * (me.y > goal ? 10 : 0));
    me.mood = at0 > 0 && at0 <= turn.n ? 'panic' : 'idle';
    if (lanes.some((lane, i) => Math.abs(me.y - row(i + 1)) < tall * 0.36 && lane.cars.some((car) => Math.abs(car.x - w / 2) < 55))) end('fail');
    else if (at0 > turn.n && me.y <= goal + 6) end('win');
  });
};

const belt: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const x = w / 2;
  const y = 138;
  draw(band(w, 0, H, '#ffd9a0') + band(w, 0, 34, '#c9603a') + band(w, y + 40, 26, INK) + band(w, y + 66, 30, '#4a5160'));
  draw(`<path d="M${x - 52} ${y - 78}h104M${x - 52} ${y - 78}v16M${x + 52} ${y - 78}v16" stroke="${PAPER}" stroke-width="7" fill="none" stroke-linecap="round"/>`);
  const good = [IDEA.sandwich, IDEA.burger, IDEA.apple, IDEA.cheese, IDEA.toast];
  const bad = [IDEA.shoe, IDEA.rotten, IDEA.poison, IDEA.mine];
  const COUNT = 10;
  const space = 138;
  const speed = 96 / between(ms * 0.095, 340, 600);
  // Two in a row can be food, but never two bad ones.
  let food = true;
  const all = Array.from({ length: COUNT }, (_, i) => {
    food = !food || random(i + 1) < 0.35;
    const last = i === COUNT - 1;
    const eat = food || last;
    return { eat, gone: false, el: draw(eat ? good[Math.floor(random(i + 20) * good.length)] : bad[Math.floor(random(i + 20) * bad.length)], -2000, 0, 0.92) };
  });
  const me = person(92, x, 322);
  const arm = draw(IDEA.hand, x, 330, 0.95);
  const plate = draw('', x, 378);
  const label = () => (plate.html = Array.from({ length: turn.n }, (_, i) => `<circle cx="${(i - (turn.n - 1) / 2) * 38}" r="13" fill="${i < eaten ? MINT : 'none'}" stroke="${INK}" stroke-width="5"/>`).join(''));
  let eaten = 0;
  let reach = -9999;
  label();
  touch({
    down() {
      const now = performance.now();
      if (now - reach < 260) return;
      reach = now;
      const hit = all.find((o) => !o.gone && Math.abs(o.el.x - x) < 52);
      if (!hit) return;
      if (!hit.eat) {
        end('fail');
        return;
      }
      hit.gone = true;
      hit.el.shown = false;
      eaten++;
      label();
      if (eaten >= turn.n) end('win');
    },
  });
  each((at) => {
    const loop = COUNT * space;
    all.forEach((o, i) => {
      const place = (x - 210 + at * speed - i * space) % loop;
      const px = place < -loop / 2 ? place + loop : place;
      o.el.to(px, y - 6 + Math.sin(at / 80 + i) * 2);
      if (o.gone && (px < -80 || px > w + 80)) {
        o.gone = false;
        o.el.shown = true;
      }
    });
    const t = between((performance.now() - reach) / 240, 0, 1);
    arm.shown = t < 1;
    arm.to(x, 300 - Math.sin(Math.PI * t) * 120);
    me.to(x, 322, Math.sin(at / 150) * 4);
  });
};

const melons: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 320, 80, '#6cb04a') + [0, 1, 2].map((i) => `<ellipse cx="${w * (0.2 + i * 0.35)}" cy="${50 + (i % 2) * 36}" rx="40" ry="13" fill="#fff"/>`).join(''));
  const x = 66;
  const me = person(96, x, 276);
  const bat = draw(box(-8, -84, 16, 78, '#d98a3a', 'rx="8"') + box(-6, -14, 12, 30, '#6b4524', 'rx="5"'), x + 30, 292);
  const travel = between(ms * 0.21, 720, 1150);
  const gap = Math.max(690, (ms * 0.62) / turn.n);
  const all = Array.from({ length: turn.n }, (_, i) => ({ at: ms * 0.28 + i * gap + random(i + 1) * 110, high: 60 + random(i + 4) * 90, hit: 0, el: draw(IDEA.melon, -2000, 0, 0.95) }));
  const spot = { x: x + 74, y: 250 };
  let swung = -9999;
  touch({
    down() {
      const now = performance.now();
      if (now - swung > 430) swung = now;
    },
  });
  each((at) => {
    const since = performance.now() - swung;
    const t = between(since / 240, 0, 1);
    bat.to(x + 30, 292, since < 240 ? -50 + 170 * t : -50 + 170 * Math.max(0, 1 - (since - 240) / 190));
    for (const o of all) {
      if (o.hit) {
        const gone = at - o.hit;
        o.el.to(spot.x + gone * 0.9, spot.y - gone * 0.75, gone);
        continue;
      }
      const left = (o.at - at) / travel;
      if (left > 1) continue;
      o.el.to(spot.x + left * (w + 60 - spot.x), spot.y - Math.sin(Math.PI * Math.max(0, left)) * o.high, at / 3);
      if (since < 230 && Math.abs(o.at - at) < 130) o.hit = at;
      else if (at > o.at + 110) {
        end('fail');
        return;
      }
    }
    me.mood = all.some((o) => !o.hit && o.at - at < 400) ? 'panic' : 'idle';
    if (all.every((o) => o.hit && at - o.hit > 200)) end('win');
  });
};

const vault: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  const ground = 322;
  const high = 172;
  const far = w * 0.6;
  draw(band(w, 0, H, '#ffd9a0') + band(w, ground, 80, '#c9603a') + band(w, ground + 26, 5, PAPER));
  draw(box(far - 4, high, 8, ground - high, '#8d9aa5') + box(far - 14, high - 6, 74, 12, TOMATO, 'rx="5"') + box(far + 46, high, 8, ground - high, '#8d9aa5') + box(far + 66, ground - 22, 90, 26, SKY, 'rx="8"'));
  const tall = 250;
  const top = 52;
  const bar = 26;
  const zone = [0.52, 0.86 - turn.level * 0.012];
  const y = (v: number) => top + tall * (1 - v);
  draw(box(bar - 17, top, 34, tall, INK, 'rx="8"') + box(bar - 13, y(zone[1]), 26, tall * (zone[1] - zone[0]), SUN));
  const needle = draw(`<path d="M-18-6h36v12h-36z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>`);
  const pole = draw(box(-4, -130, 8, 134, '#6b4524', 'rx="4"'));
  const me = person(72, 0, 0);
  const from = Math.max(92, w * 0.28);
  const sweep = between(ms * 0.2, 800, 1250);
  let value = 0;
  let start: (Point & { value: number }) | undefined;
  let jump: { t: number; good: boolean } | undefined;
  const inside = (v: number) => v >= zone[0] - 0.02 && v <= zone[1] + 0.02;
  touch({
    down: (p) => (start = { ...p, value }),
    move(p) {
      if (!start || jump) return;
      if (start.y - p.y > 34) jump = { t: 0, good: inside(value) || inside(start.value) };
    },
    up: () => (start = undefined),
  });
  each((at, dt) => {
    if (!jump) {
      const t = (at / sweep) % 2;
      value = t < 1 ? t : 2 - t;
      needle.to(bar, y(value));
      me.to(from, ground - 34 - Math.abs(Math.sin(at / 75)) * 12, Math.sin(at / 75) * 6);
      pole.to(from + 34, ground - 46, 68);
      return;
    }
    jump.t = Math.min(1, jump.t + dt / 400);
    const { t, good } = jump;
    const goal = good ? far + 108 : far - 20;
    const peak = good ? 190 : 96;
    me.to(from + (goal - from) * t, ground - 34 - Math.sin(Math.PI * t * (good ? 1 : 0.6)) * peak, good ? t * 360 : t * 70);
    pole.to(from + 50, ground, 50 - t * 100);
    if (t === 1) end(good ? 'win' : 'fail');
  });
};

const engine: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  const c = { x: w * 0.36, y: 214 };
  draw(band(w, 0, H, '#5b3a2a') + band(w, 330, 70, '#2f2420') + box(16, 20, 74, 56, '#9edcff', 'rx="8"'));
  const oven = draw(IDEA.furnace, c.x, c.y, 2);
  const me = person(78, c.x + Math.min(118, w * 0.3), 336);
  const lump = draw(`<path d="M-15-9l12-8 15 5 5 13-11 13-16-3z" fill="${INK}"/>`, -2000, 0);
  const zone = [0.5, 0.8 - turn.level * 0.012];
  const top = 52;
  const tall = 300;
  const y = (v: number) => top + tall * (1 - v);
  draw(box(w - 60, top, 38, tall, SKY, 'rx="8"') + box(w - 60, y(zone[1]), 38, tall * (zone[1] - zone[0]), MINT) + box(w - 60, top, 38, y(zone[1]) - top, TOMATO));
  const needle = draw(`<path d="M-12 0l-24-14v28z" fill="${PAPER}"/><path d="M-12 0h50" stroke="${INK}" stroke-width="7"/>`, w - 60, 0);
  const meter = draw('', w / 2, 24);
  const NEED = 0.4;
  let heat = 0.3;
  let good = 0;
  let thrown = -9999;
  touch({
    down() {
      heat += 0.12;
      thrown = performance.now();
      if (heat >= 1) end('fail');
    },
  });
  each((at, dt) => {
    const t = dt / ms;
    heat = Math.max(0, heat - 1.35 * t);
    if (heat > zone[0] && heat < zone[1]) good += t;
    needle.to(w - 60, y(heat));
    const throwing = between((performance.now() - thrown) / 190, 0, 1);
    lump.shown = throwing < 1;
    lump.to(me.x + (c.x - me.x) * throwing, me.y + (c.y + 30 - me.y) * throwing - Math.sin(Math.PI * throwing) * 40, throwing * 300);
    oven.to(c.x + (heat > zone[1] ? Math.sin(at / 18) * 4 : 0), c.y, 0, 2 + heat * 0.12 * Math.sin(at / 70));
    me.to(me.x, 336, throwing < 1 ? -14 : 0);
    me.mood = heat > zone[1] ? 'panic' : 'idle';
    meter.html = box(-90, -10, 180, 20, INK, 'rx="10"') + box(-86, -6, 172 * Math.min(1, good / NEED), 12, SUN, 'rx="6"');
    if (good >= NEED) end('win');
  });
};

const GIFTS = [[TOMATO, SUN], [MINT, PAPER], ['#a05ad6', SUN]];
const sleigh: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#26305a') + Array.from({ length: 14 }, (_, i) => `<circle cx="${(i * 67) % w}" cy="${(i * 53) % 330}" r="4" fill="#fff"/>`).join('') + band(w, 366, 34, '#fff'));
  const x = w / 2;
  const tall = 58;
  draw(`<path d="M${x - 92} 300q-10 44 24 44h120q36 0 38-46h-16q-4 20-22 20h-110q-12 0-14-18z" fill="${TOMATO}"/><path d="M${x - 100} 372h196q26 0 26-24M${x - 50} 344v28M${x + 44} 344v28" fill="none" stroke="${SUN}" stroke-width="9" stroke-linecap="round"/>`);
  const crane = draw(`<path d="M0-90V-8M-26-8h52" stroke="${PAPER}" stroke-width="7" stroke-linecap="round"/>`);
  const all = Array.from({ length: turn.n }, (_, i) => {
    const [paper, band1] = GIFTS[i % GIFTS.length];
    return draw(box(-44, -tall / 2, 88, tall, paper, 'rx="5"') + box(-8, -tall / 2, 16, tall, band1) + box(-44, -7, 88, 14, band1), -2000, 0);
  });
  const reach = Math.min(w / 2 - 50, 112);
  const pace = between(ms * 0.36, 1650, 2500);
  const from = random(1) * 6;
  let next = 0;
  let drop: number | undefined;
  let below = x;
  let shift = 0;
  touch({ down: () => (drop ??= 0) });
  each((at, dt) => {
    const swing = x + Math.sin((at / pace) * 2 * Math.PI + from) * reach;
    const el = all[next];
    crane.to(swing, 40);
    if (drop === undefined) {
      el.to(swing, 62);
      return;
    }
    if (!drop) shift = el.x;
    drop = Math.min(1, drop + dt / 230);
    const rest = 318 - tall / 2 - next * tall;
    el.to(shift, 62 + (rest - 62) * drop * drop);
    if (drop < 1) return;
    if (Math.abs(shift - below) > (next ? 50 : 62)) {
      end('fail');
      return;
    }
    below = shift;
    drop = undefined;
    if (++next >= turn.n) end('win');
  });
};

export const TIMING = { traffic, belt, melons, vault, engine, sleigh };
