import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { balance } from './moves.ts';
import { band, between, box, H, words, type Minigame, type Point } from './stage.ts';

const bulls: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const ROWS = 4;
  const tall = H / ROWS;
  draw(band(w, 0, H, '#e2b36a') + [1, 2, 3].map((i) => band(w, i * tall - 2, 4, '#d09a4c')).join(''));
  const warning = between(ms * 0.13, 560, 850);
  const run = between(ms * 0.13, 560, 850);
  const every = (ms * 0.96 - warning - run) / Math.max(1, turn.n - 1);
  const all = Array.from({ length: turn.n }, (_, i) => ({ at: ms * 0.03 + i * every, row: -1, way: random(i + 1) < 0.5 ? 1 : -1, red: draw(box(-760, 0, w + 1520, tall, TOMATO), 0, -2000), sign: draw(words(0, 18, 54, '!', PAPER)), el: draw(IDEA.bull, -2000, 0, 0.95) }));
  const me = person(62, w / 2, tall * 1.5);
  let goal: Point = { x: w / 2, y: tall * 1.5 };
  let grip: Point | undefined;
  touch({
    down: (p) => (grip = { x: me.x - p.x, y: me.y - p.y }),
    move: (p) => grip && (goal = { x: between(p.x + grip.x, 34, w - 34), y: between(p.y + grip.y, 36, H - 36) }),
    up: () => (grip = undefined),
  });
  each((at, dt) => {
    const far = Math.hypot(goal.x - me.x, goal.y - me.y);
    const step = Math.min(1, (dt * 0.75) / Math.max(1, far));
    me.to(me.x + (goal.x - me.x) * step, me.y + (goal.y - me.y) * step, Math.sin(at / 70) * 5);
    let danger = false;
    for (const b of all) {
      const age = at - b.at;
      if (age < 0) continue;
      // It always picks the row where the player is, but waits until there is a free one next to it.
      if (b.row < 0) {
        const row = between(Math.floor(me.y / tall), 0, ROWS - 1);
        const busy = all.filter((o) => o.row >= 0 && at - o.at < warning + run).map((o) => o.row);
        if (![row - 1, row + 1].some((r) => r >= 0 && r < ROWS && !busy.includes(r))) {
          b.at = at;
          continue;
        }
        b.row = row;
      }
      const middle = (b.row + 0.5) * tall;
      const going = (age - warning) / run;
      b.red.shown = going < 1;
      b.red.to(0, b.row * tall);
      b.red.alpha = going < 0 ? 0.3 + Math.sin(at / 45) * 0.18 : 0.3;
      b.sign.shown = going < 0;
      b.sign.to(b.way > 0 ? 34 : w - 34, middle);
      if (going < 0) {
        danger ||= Math.abs(me.y - middle) < tall / 2;
        continue;
      }
      const x = b.way > 0 ? -60 + (w + 120) * going : w + 60 - (w + 120) * going;
      b.el.to(x, middle, Math.sin(at / 35) * 9);
      if (going < 1 && Math.abs(me.y - middle) < 56 && Math.abs(me.x - x) < 56) {
        end('fail');
        return;
      }
    }
    me.mood = danger ? 'panic' : 'idle';
  });
};

const canoe: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#5aa04a'));
  const river = draw('');
  const half = Math.min(w * 0.42, 128) - turn.level * 2.5;
  const swing = Math.min(w / 2 - half - 2, 120);
  const speed = 400 / between(ms * 0.4, 1550, 2400);
  const from = random(1) * 6;
  // `far` is how far along the river, from the start.
  const middle = (far: number) => w / 2 + Math.sin(far / 150 + from) * swing * between(far / 500, 0, 1);
  const y = 296;
  const first = ms * 0.3;
  const rocks = Array.from({ length: turn.n }, (_, i) => {
    const far = (first + ((ms * 0.9 - first) * i) / Math.max(1, turn.n - 1)) * speed;
    const side = (random(2) < 0.5 ? 1 : -1) * (i % 2 ? -1 : 1);
    return { far, x: middle(far) + side * half * 0.62, el: draw(IDEA.rock, -2000, 0, 0.95) };
  });
  const boat = draw(`<path d="M0-58Q34-24 26 22 18 52 0 58-18 52-26 22-34-24 0-58z" fill="${TOMATO}"/><path d="M0-44Q22-18 17 18 12 38 0 43-12 38-17 18-22-18 0-44z" fill="#a92c1c"/>`);
  const me = person(44, w / 2, y);
  let x = w / 2;
  let grip: number | undefined;
  touch({
    down: (p) => (grip = boat.x - p.x),
    move: (p) => grip !== undefined && (x = between(p.x + grip, 20, w - 20)),
    up: () => (grip = undefined),
  });
  boat.to(x, y);
  each((at, dt) => {
    const gone = at * speed;
    const banks = [-1, 1].map((side) => Array.from({ length: 22 }, (_, i) => `${(middle(gone + y - (i * 20 - 10)) + side * half).toFixed(1)} ${i * 20 - 10}`));
    const d = `M${banks[0].join('L')}L${banks[1].slice().reverse().join('L')}z`;
    river.html = `<path d="${d}" fill="#2f86c9" stroke="#e2c98a" stroke-width="14" stroke-linejoin="round"/>${[0, 1, 2, 3].map((i) => {
      const top = ((i * 110 + gone) % 440) - 20;
      return `<path d="M${middle(gone + y - top) - 24} ${top}q12-9 24 0t24 0" fill="none" stroke="#6bb6ea" stroke-width="5" stroke-linecap="round"/>`;
    }).join('')}`;
    const to = boat.x + between(x - boat.x, -dt * 0.6, dt * 0.6);
    boat.to(to, y, between((x - to) * 0.4, -26, 26));
    me.to(to, y + 4);
    for (const r of rocks) {
      const top = y - (r.far - gone);
      r.el.to(r.x, top);
      if (Math.hypot((r.x - to) * 1.05, Math.max(0, Math.abs(top - y) - 26)) < 40) {
        end('fail');
        return;
      }
    }
    if (Math.abs(to - middle(gone)) > half - 20) end('fail');
  });
};

const dishes: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#cdeff5') + band(w, 0, 30, '#b98a63') + band(w, 340, 60, '#8a5a3a'));
  const me = person(84, w / 2, 344);
  const tray = draw(box(-54, -6, 108, 12, '#8d9aa5', 'rx="6"'));
  const flat = '<ellipse rx="44" ry="12" fill="#fff" stroke="#3f7fb8" stroke-width="5"/>';
  const fall = between(ms * 0.32, 1050, 1900);
  let from = random(1);
  const all = Array.from({ length: turn.n }, (_, i) => {
    from = (from + 0.3 + random(i + 3) * 0.35) % 1;
    return { at: ms * 0.05 + (i * (ms * 0.9 - fall)) / Math.max(1, turn.n - 1), x: 50 + from * (w - 100), place: -1, el: draw(IDEA.dish, -2000, 0, 0.85) };
  });
  let x = w / 2;
  let speed = 0;
  let pile = 0;
  const follow = (p: Point) => (x = between(p.x, 46, w - 46));
  touch({ down: follow, move: follow });
  each((at) => {
    const step = (x - tray.x) * 0.45;
    tray.to(tray.x + step, 290);
    speed += (step - speed) * 0.2;
    me.to(tray.x, 344);
    const top = 278 - pile * 17;
    for (const o of all) {
      if (o.place >= 0) {
        // The higher ones stay behind a little.
        o.el.to(tray.x - speed * o.place * 0.5 + Math.sin(at / 130 + o.place) * o.place * 0.6, 278 - o.place * 17, -speed * 0.6);
        continue;
      }
      const t = (at - o.at) / fall;
      if (t < 0) continue;
      const y = -46 + 340 * t * t;
      o.el.to(o.x, y, Math.sin(at / 90) * 16);
      if (y >= top - 12 && Math.abs(o.x - tray.x) < 60) {
        o.place = pile++;
        o.el.html = flat;
        o.el.front();
      } else if (y > 300) {
        end('fail');
        return;
      }
    }
    if (pile === all.length) end('win');
  });
};

const glider: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 386, 20, '#5aa04a'));
  const clouds = draw(Array.from({ length: Math.ceil(w / 180) + 2 }, (_, i) => `<ellipse cx="${i * 180}" cy="${70 + (i % 3) * 110}" rx="46" ry="15" fill="#fff"/>`).join(''));
  const x = w * 0.26;
  const crossing = between(ms * 0.36, 1300, 2200);
  const open = 74 - turn.level * 2;
  let y0 = 200;
  const flocks = Array.from({ length: turn.n }, (_, i) => {
    const step = (70 + random(i + 1) * 70) * (y0 > 250 ? -1 : y0 < 150 ? 1 : random(i + 7) < 0.5 ? -1 : 1);
    y0 = between(y0 + step, 100, 300);
    const birds = Array.from({ length: 9 }, () => draw(`<g transform="scale(-1 1)">${IDEA.bird}</g>`, -2000, 0, 0.72));
    return { at: ms * (0.3 + (0.62 * i) / Math.max(1, turn.n - 1)), y: y0, birds, phase: random(i + 30) * 6 };
  });
  const wing = draw('<path d="M-64 0L10-40 62 2 6-8z" fill="#f2553d"/><path d="M10-40L6-8-64 0z" fill="#ffc63a"/>');
  const me = person(46, x, 200);
  let y = 200;
  let goal = 200;
  let grip: number | undefined;
  touch({
    down: (p) => (grip = y - p.y),
    move: (p) => grip !== undefined && (goal = between(p.y + grip, 40, 360)),
    up: () => (grip = undefined),
  });
  each((at, dt) => {
    const go = between(goal - y, -dt * 0.42, dt * 0.42);
    y += go;
    me.to(x, y + 10, go * 3);
    wing.to(x, y - 14, go * 3);
    clouds.to(-(at / 9) % 180, 0);
    for (const f of flocks) {
      const px = x + ((f.at - at) / crossing) * w;
      const gap = f.y + Math.sin(at / 420 + f.phase) * 14;
      f.birds.forEach((b, i) => {
        // Half of them above the gap, and half below.
        const up = i < 4;
        const by = up ? gap - open - i * 62 : gap + open + (i - 4) * 62;
        b.to(px + (i % 2) * 14, by, Math.sin(at / 60 + i) * 9);
      });
      if (Math.abs(px + 6 - x) < 42 && Math.abs(y - gap) > open - 26) {
        end('fail');
        return;
      }
    }
  });
};

const spoon: Minigame = (play) => {
  const { w, ms, draw, person, random } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#a7dcff') + band(w, 316, 90, '#6cb04a') + `<path d="M-60 20q50 40 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0" fill="none" stroke="${TOMATO}" stroke-width="8"/>`);
  const stones = [0.26, 0.52, 0.76].map((t, i) => ({ at: ms * t, side: random(i + 5) < 0.5 ? -1 : 1, el: draw(IDEA.rock, -2000, 0, 0.5) }));
  const me = person(96, x, 288);
  const ladle = draw(box(-6, 8, 12, 60, '#8d9aa5', 'rx="6"') + '<path d="M-92-6Q0 34 92-6 60 22 0 22T-92-6z" fill="#c9d3da"/><path d="M-92-6Q0 34 92-6" fill="none" stroke="#8d9aa5" stroke-width="5"/>', x, 184);
  const egg = draw(IDEA.egg, x, 150, 0.8);
  balance(play, 362, (lean, at) => {
    const bump = stones.find((s) => Math.abs(at - s.at) < 130);
    const up = Math.abs(Math.sin(at / 130)) * 5 + (bump ? 16 : 0);
    me.to(x, 288 - up, Math.sin(at / 130) * 4);
    ladle.to(x, 184 - up, lean * 0.25);
    egg.to(x + lean * 2, 146 - up - Math.abs(lean) * 0.35, lean * 1.6);
    me.mood = Math.abs(lean) > 24 ? 'panic' : 'idle';
    for (const s of stones) s.el.to(x + ((s.at - at) / 1300) * w, 334);
  }, (at) => {
    const bump = stones.find((s) => at > s.at && at < s.at + 260);
    return Math.sin(at / 420) * 26 + (bump ? bump.side * 230 : 0);
  });
};

const surf: Minigame = (play) => {
  const { w, ms, draw, person, random } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#ffd9a0') + `<circle cx="${w - 60}" cy="62" r="34" fill="${SUN}"/>`);
  const crest = (deep: number) => `<path d="M-900 0q60-44 120 0${'t120 0'.repeat(20)}v400H-900z" fill="${deep ? '#2f86c9' : '#5cb8ff'}"/>`;
  const back = draw(crest(0));
  const fin = draw(IDEA.fin, -2000, 0, 1.25);
  const board = draw(`<path d="M-86 0Q-60-15 60-13 88-10 92 0 70 13-50 13-80 11-86 0z" fill="${SUN}"/><path d="M-84 0H90" stroke="${TOMATO}" stroke-width="5"/>`);
  const me = person(88, x, 200);
  const front = draw(crest(1));
  // The big waves come from alternate sides.
  const waves = [0.2, 0.48, 0.74].map((t, i) => ({ from: ms * t, to: ms * (t + 0.15), side: (random(3) < 0.5 ? 1 : -1) * (i % 2 ? -1 : 1) }));
  const splash = draw(`<path d="M0 60Q-10-50 46-70 30-40 58-28 40-10 66 10 50 30 60 60z" fill="#dff1ff"/>`);
  balance(play, 366, (lean, at) => {
    const wave = waves.find((o) => at > o.from - 300 && at < o.to);
    const up = Math.sin(at / 260) * 12;
    const a = (lean * Math.PI) / 180;
    back.to(-(at / 5) % 240, 250 + Math.sin(at / 300) * 8);
    front.to(-(at / 3.2) % 240, 312 + up * 0.5);
    board.to(x, 286 + up, lean * 0.55);
    me.to(x + Math.sin(a) * 60, 280 + up - Math.cos(a) * 52, lean);
    me.mood = Math.abs(lean) > 24 ? 'panic' : 'happy';
    fin.to(x + Math.sin(at / 620) * w * 0.42, 262 + Math.sin(at / 200) * 6);
    splash.shown = wave !== undefined;
    if (wave) splash.to(x - wave.side * (at > wave.from ? 104 : 150), 250, 0, 1);
  }, (at) => {
    const wave = waves.find((o) => at > o.from && at < o.to);
    return (wave ? wave.side * 78 : 0) + Math.sin(at / 380) * 18;
  });
};

const weights: Minigame = ({ turn, w, end, each, touch, draw, person, random }) => {
  const x = w / 2;
  draw(band(w, 0, H, '#5b3a5a') + band(w, 330, 70, '#a9713e') + `<path d="M-700 0H40Q30 200-30 330H-700zM${w + 700} 0H${w - 40}q10 200 70 330h${630}z" fill="#a92c1c"/>`);
  const me = person(104, x, 282);
  const arms = draw('');
  const reach = Math.min(w / 2 - 34, 150);
  const bar = draw(box(-reach - 24, -5, 2 * reach + 48, 10, '#c9d3da') + [-1, 1].map((side) => box(side * reach - 12, -46, 24, 92, INK, 'rx="8"') + box(side * (reach - 22) - 8, -32, 16, 64, TOMATO, 'rx="6"')).join(''), x, 150);
  const pads = [-1, 1].map((side) => draw(`<path d="M0-40L34 2H14v32h-28V2h-20z" fill="${PAPER}"/>`, x + side * Math.min(w / 2 - 44, 170), 352, 0.85));
  const hard = 1 + turn.level * 0.09;
  const high = [0.72, 0.72];
  const from = random(1) * 6;
  touch({ down: (p) => (high[p.x < x ? 0 : 1] = Math.min(1, high[p.x < x ? 0 : 1] + 0.17)) });
  each((at, dt) => {
    for (const i of [0, 1]) high[i] -= dt * 0.00023 * hard * (1 + 0.75 * Math.sin(at / 620 + from + i * Math.PI));
    const y = (v: number) => 236 - v * 150;
    const tilt = (Math.atan2(y(high[1]) - y(high[0]), 2 * reach) * 180) / Math.PI;
    const middle = (y(high[0]) + y(high[1])) / 2;
    bar.to(x, middle, tilt);
    const slope = Math.tan((tilt * Math.PI) / 180) * 34;
    arms.html = `<path d="M${x - 40} 268L${x - 34} ${middle - slope}M${x + 40} 268L${x + 34} ${middle + slope}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
    me.to(x + Math.sin(at / 25) * 1.5, 282, tilt * 0.3);
    const off = Math.abs(high[0] - high[1]);
    me.mood = off > 0.28 || Math.min(...high) < 0.3 ? 'panic' : 'idle';
    pads.forEach((p, i) => (p.alpha = high[i] < 0.45 || high[i] < high[1 - i] - 0.12 ? 1 : 0.3));
    if (off > 0.55 || Math.min(...high) <= 0.04) end('fail');
  });
};

const pisa: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  const x = w * 0.44;
  const ground = 330;
  draw(band(w, 0, H, '#a7dcff') + band(w, ground, 70, '#6cb04a') + `<ellipse cx="${w * 0.2}" cy="60" rx="46" ry="15" fill="#fff"/>`);
  const floor = (i: number) => box(-46, -64 - i * 58, 92, 56, PAPER) + box(-54, -70 - i * 58, 108, 10, '#d9cdb4') + [-28, 0, 28].map((dx) => box(dx - 8, -50 - i * 58, 16, 34, '#8a6a4a', 'rx="8"')).join('');
  const tower = draw([0, 1, 2, 3].map(floor).join('') + box(-34, -276, 68, 34, PAPER) + box(-42, -282, 84, 9, '#d9cdb4'), x, ground + 4);
  const me = person(74, 0, 0);
  const wide = Math.min(w - 40, 280);
  const zone = [0.34, 0.68 - turn.level * 0.012];
  draw(box(-wide / 2, -14, wide, 28, TOMATO, 'rx="8"') + box(-wide / 2 + wide * zone[0], -14, wide * (zone[1] - zone[0]), 28, MINT), w / 2, 372);
  const needle = draw(`<path d="M-5-22H5v44H-5z" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`, w / 2, 372);
  const camera = draw(box(-30, -18, 60, 40, INK, 'rx="8"') + box(-10, -26, 24, 10, INK) + `<circle r="14" cy="2" fill="${SKY}"/>`, w - 44, 40);
  const meter = draw('', w - 44, 78);
  const NEED = 0.4;
  let held = false;
  let v = 0.5;
  let speed = 0;
  let good = 0;
  touch({ down: () => (held = true), up: () => (held = false) });
  each((at, dt) => {
    // Pushing moves it to the left. By itself it falls to the right.
    const top = 0.00036 + turn.level * 0.00002;
    speed += between((held ? -top : top) - speed, -dt * 0.0000017, dt * 0.0000017);
    v += speed * dt;
    if (v > zone[0] && v < zone[1]) good += dt / ms;
    const lean = (v - 0.22) * 34;
    tower.to(x, ground + 4, lean);
    const a = (lean * Math.PI) / 180;
    me.to(x + 50 + Math.sin(a) * 90 + 36, ground - 40, held ? -16 : 0);
    me.mood = v > 0.82 || v < 0.2 ? 'panic' : 'idle';
    needle.to(w / 2 - wide / 2 + wide * between(v, 0, 1), 372);
    camera.to(w - 44, 40, Math.sin(at / 200) * 4);
    meter.html = box(-34, -6, 68, 12, INK, 'rx="6"') + box(-31, -3, 62 * Math.min(1, good / NEED), 6, SUN, 'rx="3"');
    if (good >= NEED) end('win');
    else if (v >= 1 || v <= 0) end('fail');
  });
};

export const SPORTS = { bulls, canoe, dishes, glider, spoon, surf, weights, pisa };
