import { IDEA } from '../../lib/idea.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame } from './stage.ts';

const stripes = (w: number, y: number, color: string) =>
  Array.from({ length: Math.ceil(w / 60) + 2 }, (_, i) => box(i * 60, y, 30, 8, color)).join('');

const bear: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#bfe3c0') + band(w, 270, 130, '#4b8b3f'));
  const trees = [0, 1, 2, 3].map((i) => draw(IDEA.tree, (i * w) / 3, 200, 1.7));
  const lines = draw(stripes(w, 340, '#3c7432'));
  const cabin = draw(IDEA.house, w * 0.86, 218, 1.3);
  const beast = draw(IDEA.bear, -40, 236, 1.5);
  const me = person(96, w * 0.3, 262);
  me.mood = 'panic';
  let taps = 0;
  let run = 0;
  touch({
    down() {
      taps++;
      if (taps >= turn.n) end('win');
    },
  });
  each((at) => {
    const done = taps / turn.n;
    run += (done - run) * 0.25;
    const x = w * (0.3 + 0.5 * run);
    me.to(x, 262 - Math.abs(Math.sin(run * turn.n * 1.6)) * 26, Math.sin(run * turn.n * 3) * 8);
    beast.to(-60 + (x - 20) * (at / ms) ** 1.3, 236 + Math.sin(at / 60) * 6, Math.sin(at / 90) * 7);
    trees.forEach((t, i) => t.to(((((i * w) / 3 - run * w * 0.8) % (w * 1.33)) + w * 1.33) % (w * 1.33) - 40, 200));
    lines.to(-(run * 600) % 60, 0);
    cabin.alpha = between(run * 2 - 0.5, 0, 1);
  });
};

const scissors: Minigame = ({ turn, w, end, each, touch, draw, person }) => {
  const near = 0.18 * w;
  const far = 0.8 * w;
  draw(band(w, 0, H, '#ffd9a0') + band(w, 170, 230, '#c9603a') + band(w, 200, 5, PAPER) + box(far + 46, 60, 8, 130, PAPER));
  draw(box(far + 6, 128, 48, 12, TOMATO));
  const me = person(84, near, 140);
  const blades = draw(IDEA.scissors, near + 42, 130, 0.7);
  const feet = [0, 1].map((i) => {
    const x = w * (0.27 + 0.46 * i);
    const pad = draw(box(-w * 0.2, -62, w * 0.4, 124, i ? SKY : SUN, 'rx="26"') + words(0, 12, Math.min(34, w * 0.085), i ? 'RIGHT' : 'LEFT', INK), x, 304);
    return pad;
  });
  let steps = 0;
  let next = 0;
  let down = 0;
  touch({
    down({ x, y }) {
      if (y < 200 || performance.now() < down) return;
      if ((x > w / 2 ? 1 : 0) !== next) {
        down = performance.now() + 350;
        return;
      }
      steps++;
      next = 1 - next;
      if (steps >= turn.n) end('win');
    },
  });
  let run = 0;
  each((at) => {
    const fallen = performance.now() < down;
    run += (steps / turn.n - run) * 0.3;
    const x = near + (far - near) * run;
    me.mood = fallen ? 'sad' : 'idle';
    me.to(x, 140 - Math.abs(Math.sin(run * turn.n * 1.57)) * 16, fallen ? 70 : 0);
    blades.to(x + 42, 130, 60 + Math.sin(at / 60) * 14);
    feet.forEach((pad, i) => {
      pad.alpha = fallen ? 0.3 : i === next ? 1 : 0.4;
      pad.to(pad.x, 304, 0, i === next && !fallen ? 1 + Math.sin(at / 70) * 0.03 : 0.92);
    });
  });
};

const TEMPTING = ['PRESS', 'GO ON', 'FREE CAKE', 'WHY NOT', 'JUST ONCE', 'IT IS FINE'];
const button: Minigame = ({ w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#46506a') + band(w, 330, 70, '#2f3648'));
  const arrow = draw(`<path d="M-26-60h52v50h26L0 40l-52-50h26z" fill="${SUN}"/>`, w / 2, 110);
  const red = draw(IDEA.button, w / 2, 280, 2.3);
  const sign = draw('', w / 2, 50);
  let said = -1;
  touch({
    down({ x, y }) {
      if (Math.abs(x - w / 2) < 120 && y > 200) end('wrong');
    },
  });
  each((at) => {
    const now = Math.floor((at / ms) * 4);
    if (now !== said) {
      said = now;
      sign.html = words(0, 0, 26, TEMPTING[Math.floor(random(9) * 6 + now) % 6], PAPER);
    }
    arrow.to(w / 2, 125 + Math.sin(at / 110) * 14);
    red.to(w / 2, 280, Math.sin(at / 80) * 2, 2.3 + Math.sin(at / 130) * 0.1);
  });
};

const pole: Minigame = ({ w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#cfe8f7') + band(w, 330, 70, '#fff'));
  const flakes = Array.from({ length: 12 }, (_, i) => draw('<circle r="4" fill="#fff"/>', (i * 73) % w, i * 33));
  const x = w / 2;
  draw(IDEA.pole, x + 70, 236, 1.6);
  const tongue = draw('');
  const me = person(150, x - 70, 230);
  const bubble = draw(box(-78, -28, 156, 52, INK, 'rx="26"') + words(0, 9, 24, 'LICK IT', SUN), x, 372);
  touch({ down: () => end('wrong') });
  each((at) => {
    const long = 20 + 34 * (0.5 + 0.5 * Math.sin(at / 420)) * (0.6 + at / ms);
    tongue.html = `<path d="M0-9h${long}q10 0 10 9t-10 9H0z" fill="#ff8fb8"/>`;
    tongue.to(x - 34, 272, Math.sin(at / 100) * 4);
    tongue.front();
    me.to(x - 70, 230, Math.sin(at / 300) * 4);
    bubble.to(x, 372, 0, 1 + Math.sin(at / 120) * 0.07);
    flakes.forEach((f, i) => f.to(f.x, (f.y + 1.2 + (i % 3) * 0.5) % 340));
  });
};

const SWING_MS = 170;
const DUCK_MS = 560;
const duck: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#a7dcff') + band(w, 310, 90, '#6cb04a'));
  const x = w / 2;
  const beast = draw(IDEA.bear, x + 80, 222, 1.9);
  const me = person(120, x - 62, 254);
  const bat = draw(IDEA.bat, x + 40, 180, 1.7);
  const alarm = draw(words(0, 0, 70, '!', TOMATO), x + 82, 88);
  const first = 0.4 + random(1) * (turn.n > 1 ? 0.08 : 0.35);
  const swings = turn.n > 1 ? [first, first + 0.28 + random(2) * 0.12] : [first];
  const warning = between(ms * 0.1, 300, 550);
  let next = 0;
  let ducked = -9999;
  touch({
    down() {
      const now = performance.now();
      if (now - ducked > DUCK_MS + 250) ducked = now;
    },
  });
  each((at) => {
    const hit = (swings[next] ?? 9) * ms;
    const low = performance.now() - ducked < DUCK_MS;
    me.to(x - 62, low ? 296 : 254, 0, low ? 0.6 : 1);
    me.mood = low ? 'panic' : 'idle';
    const close = hit - at;
    alarm.shown = close < warning && close > 0;
    // From behind the shoulder, through the head of the player, and back.
    const swing = close > SWING_MS ? 58 + Math.sin(at / 130) * 12 : 58 - 150 * (1 - close / SWING_MS);
    bat.to(x + 44, 236, swing);
    beast.to(x + 80, 222, close < warning ? 6 : Math.sin(at / 200) * 3);
    if (close > 0) return;
    if (!low) {
      end('fail');
      return;
    }
    if (++next === swings.length) end('win');
  });
};

const sharks: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const sea = 290;
  const x = w * 0.27;
  draw(band(w, 0, H, '#9edcff'));
  const me = person(84, x, sea - 46);
  const ski = draw(`<path d="M-46 0H40q14 0 18-12" fill="none" stroke="${TOMATO}" stroke-width="10" stroke-linecap="round"/>`);
  const crossing = between(ms * 0.24, 800, 1300);
  const jump = between(ms * 0.14, 500, 720);
  // Always enough time to land before the next one.
  const gap = Math.max(jump + 330, (ms * 0.56) / turn.n);
  const all = Array.from({ length: turn.n }, (_, i) => ({
    at: ms * 0.34 + i * gap + random(i) * Math.min(260, ms * 0.05), fin: draw(IDEA.shark, -2000, 0, 1), passed: false,
  }));
  draw(band(w, sea + 26, H, '#2f86c9'));
  const waves = draw(stripes(w, sea + 50, '#5aa9e0') + stripes(w, sea + 80, '#5aa9e0'));
  let jumped = -9999;
  touch({
    down() {
      const now = performance.now();
      if (now - jumped > jump) jumped = now;
    },
  });
  each((at) => {
    const t = (performance.now() - jumped) / jump;
    const up = t < 1 ? 4 * t * (1 - t) : 0;
    me.to(x, sea - 46 - up * 150, up ? -14 : Math.sin(at / 120) * 4);
    ski.to(x, sea - 2 - up * 150, up ? -14 : 0);
    waves.to(-(at / 4) % 60, 0);
    for (const s of all) {
      const fromMe = ((s.at - at) / crossing) * w;
      s.fin.to(x + fromMe, sea + 4 - Math.max(0, 18 - Math.abs(fromMe) / 6), 0);
      if (Math.abs(fromMe) < 30 && up < 0.36) {
        end('fail');
        return;
      }
      s.passed ||= fromMe < -32;
    }
    if (all.every((s) => s.passed)) end('win');
  });
};

const pool: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#cdeff5') + band(w, 240, 160, '#e9d9b8') + band(w, 330, 70, '#3fb4e0'));
  draw(IDEA.balloon.replace('<path', '<path fill="#f2553d"'), w - 42, 196, 0.8);
  const light = draw('', w / 2, 80);
  const me = person(100, 60, 240);
  const wait = ms * 0.115;
  let steps = 0;
  let ready = wait * 0.8;
  let time = 0;
  let green: boolean | undefined;
  touch({
    down() {
      if (time < ready) {
        end('fail');
        return;
      }
      steps++;
      ready = time + wait;
      if (steps >= turn.n) end('win');
    },
  });
  let run = 0;
  each((at) => {
    time = at;
    if (green !== at >= ready) {
      green = at >= ready;
      light.html = box(-88, -46, 176, 88, green ? MINT : TOMATO, 'rx="22"') + words(0, 14, 40, green ? 'STEP' : 'WAIT', green ? INK : PAPER);
    }
    run += (steps / turn.n - run) * 0.12;
    me.to(60 + (w - 120) * run, 240 - Math.sin(Math.PI * ((run * turn.n) % 1)) * 10, green ? 0 : Math.sin(at / 60) * 7);
    me.mood = green ? 'idle' : 'panic';
  });
};

const wasps: Minigame = ({ turn, w, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#ffe9ad') + band(w, 330, 70, '#8fbf4d'));
  const me = person(130, w / 2, 262);
  me.mood = 'panic';
  const all = Array.from({ length: turn.n }, (_, i) => ({ lives: 2, spin: 0, body: draw(IDEA.wasp, 0, 0, 1.15), i }));
  touch({
    down(p) {
      const hit = all.filter((o) => o.lives && o.body.near(p, 62)).sort((a, b) => Math.hypot(a.body.x - p.x, a.body.y - p.y) - Math.hypot(b.body.x - p.x, b.body.y - p.y))[0];
      if (!hit) return;
      hit.lives--;
      hit.spin = 1;
      if (!all.some((o) => o.lives)) end('win');
    },
  });
  each((at, dt) => {
    const speed = 1 + turn.level * 0.09;
    for (const o of all) {
      if (!o.lives) {
        o.body.to(o.body.x + 1, o.body.y + dt * 0.7, o.body.turned + 20);
        continue;
      }
      o.spin = Math.max(0, o.spin - dt / 300);
      const t = (at * speed) / 1000;
      const x = w / 2 + (w / 2 - 46) * Math.sin(t * (1.1 + random(o.i) * 0.7) + o.i * 2.1);
      const y = 186 + 108 * Math.sin(t * (1.4 + random(o.i + 9) * 0.6) + o.i * 1.3);
      o.body.to(x, y, Math.sin(at / 40) * 8 + o.spin * 360, o.lives === 1 ? 0.9 : 1.15);
      o.body.alpha = o.lives === 1 ? 0.8 : 1;
    }
  });
};

const avalanche: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const across = turn.n > 6 || w > 420 ? Math.min(turn.n, w > 420 ? 5 : 3) : 2;
  const down = Math.ceil(turn.n / across);
  const wide = Math.min(300, w - 20);
  draw(band(w, 0, H, '#a9cfe8') + `<path d="M${w / 2 - 175} 92L${w / 2} 20l175 72z" fill="#a33b2a"/>` + box(w / 2 - wide / 2, 88, wide, 312, '#e2b36a'));
  const cell = { w: wide / across, h: 300 / down };
  const all = Array.from({ length: turn.n }, (_, i) => {
    const last = Math.floor(i / across) === down - 1 ? turn.n - across * (down - 1) : across;
    const x = w / 2 + ((i % across) - (last - 1) / 2) * cell.w;
    const y = 96 + (Math.floor(i / across) + 0.5) * cell.h;
    const size = Math.min(cell.w, cell.h, 104) * 0.8;
    return { x, y, size, shut: false, el: draw('', x, y) };
  });
  const paint = (o: (typeof all)[number]) => {
    const s = o.size / 2;
    o.el.html = o.shut
      ? box(-s, -s, 2 * s, 2 * s, '#6b4524', 'rx="6"') + box(-s + 5, -s + 5, s - 8, 2 * s - 10, '#8a5a34') + box(3, -s + 5, s - 8, 2 * s - 10, '#8a5a34')
      : box(-s, -s, 2 * s, 2 * s, INK, 'rx="6"') + box(-s + 5, -s + 5, 2 * s - 10, 2 * s - 10, SKY) + box(-s - 5, -s, 9, 2 * s, '#8a5a34') + box(s - 4, -s, 9, 2 * s, '#8a5a34');
  };
  all.forEach(paint);
  const snow = draw(`<path d="M-400-420H${w + 40}q-40 60 10 110-60 40-20 110-70 20-60 90-80 0-90 70-90-30-120 40-90-40-160 20-70-40-130 10z" fill="#fff"/>`);
  touch({
    down(p) {
      const hit = all.find((o) => !o.shut && Math.max(Math.abs(o.x - p.x), Math.abs(o.y - p.y)) < o.size / 2 + 8);
      if (!hit) return;
      hit.shut = true;
      paint(hit);
      if (all.every((o) => o.shut)) end('win');
    },
  });
  each((at) => {
    const t = at / ms;
    snow.to(Math.sin(at / 50) * 3 + random(1) * 10, -60 + t * t * 330);
  });
};

export const TAPS = { bear, scissors, button, pole, duck, sharks, pool, wasps, avalanche };
