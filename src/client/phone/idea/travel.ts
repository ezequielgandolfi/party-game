import { IDEA } from '../../lib/idea-art.ts';
import { INK, PAPER, PINK, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { tunnel } from './drags.ts';
import { lift } from './floats.ts';
import { balance } from './moves.ts';
import { band, between, box, H, type Minigame, type Point } from './stage.ts';

const umbrella: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#8d9aa5') + band(w, 340, 60, '#5b6786'));
  const DROPS = 26;
  const drops = Array.from({ length: DROPS }, (_, i) => ({ x: (w * (i + random(i) * 0.8)) / DROPS, from: random(i + 40) * 420, el: draw('<path d="M4-14L-4 14" stroke="#cfe8ff" stroke-width="6" stroke-linecap="round"/>') }));
  const cloud = draw(`<g fill="#4a5160"><ellipse rx="96" ry="28"/><ellipse cx="-44" cy="-18" rx="46" ry="26"/><ellipse cx="34" cy="-22" rx="56" ry="30"/></g>`, w / 2, 26);
  const me = person(84, w / 2, 304);
  const cover = draw(IDEA.umbrella, w / 2, 214, 1.25);
  const meter = draw('', w / 2, 380);
  const most = between(ms * 0.17, 620, 1100);
  const reach = w / 2 - 46;
  const pace = 1 + turn.level * 0.06;
  let goal = w / 2;
  let wet = 0;
  const from = random(1) * 6;
  const walk = (at: number) => {
    const t = (at / 1000) * pace;
    // Two walks together, so nobody can guess the next turn.
    return (Math.sin(t * 1.5 + from) * 0.68 + Math.sin(t * 3.1 + from * 2) * 0.32 - Math.sin(from) * 0.68 * Math.exp(-t * 2) - Math.sin(from * 2) * 0.32 * Math.exp(-t * 2)) * Math.min(reach, 210);
  };
  const lead = (p: Point) => (goal = between(p.x, 40, w - 40));
  touch({ down: lead, move: lead });
  each((at, dt) => {
    const x = w / 2 + between(walk(at), -reach, reach);
    const before = me.x;
    me.to(x, 304 - Math.abs(Math.sin(at / 80)) * 8, between((x - before) * 3, -14, 14));
    cover.to(cover.x + (goal - cover.x) * 0.45, 214);
    cloud.to(x * 0.7 + w * 0.15, 26);
    const dry = Math.abs(cover.x - x) < 50;
    wet = dry ? Math.max(0, wet - dt * 0.25) : wet + dt;
    me.mood = dry ? 'idle' : 'sad';
    for (const d of drops) {
      const y = 50 + ((at * 0.62 + d.from) % 300);
      const hidden = y > 160 && Math.abs(d.x - cover.x) < 62;
      d.el.to(d.x - (y - 50) * 0.12, hidden ? -900 : y);
    }
    meter.html = box(-84, -9, 168, 18, INK, 'rx="9"') + box(-80, -5, 160 * Math.min(1, wet / most), 10, SKY, 'rx="5"');
    if (wet >= most) end('fail');
  });
};

const rescue: Minigame = ({ turn, w, ms, end, each, touch, draw, person, look, random }) => {
  const ground = 336;
  const wall = Math.max(64, w * 0.2);
  draw(band(w, 0, H, '#ffcf8f') + band(w, ground + 14, 60, '#6b6780') + box(-760, 30, 760 + wall, ground, '#a33b2a') + [0, 1, 2].map((i) => box(wall - 48, 52 + i * 92, 34, 46, SUN)).join(''));
  const fires = [0, 1, 2].map((i) => draw(IDEA.flame, wall - 31, 78 + i * 92, 0.6));
  draw(box(w - 40, ground - 52, 800, 66, '#fff') + box(w - 40, ground - 30, 800, 10, TOMATO) + `<path d="M${w - 22} ${ground - 82}h12v10h10v12h-10v10h-12v-10h-10v-12h10z" fill="${TOMATO}"/>`);
  const pad = draw(IDEA.trampoline, w / 2, ground - 20, 1.15);
  const wide = Math.min(w - wall - 96, 330);
  const spots = [0, 1, 2].map((i) => wall + 38 + (wide * i) / 2);
  const T = turn.n === 1 ? between(ms * 0.21, 760, 1400) : ms * 0.195;
  const top = 74;
  const all = Array.from({ length: turn.n }, (_, i) => ({ at: ms * 0.09 + i * T * 1.5, seen: 0, el: person(56, wall - 20, top, (look + 5 + i * 9) % 24) }));
  let goal = w / 2;
  let bounced = -9999;
  const follow = (p: Point) => (goal = between(p.x, 50, w - 50));
  touch({ down: follow, move: follow });
  each((at) => {
    pad.to(pad.x + (goal - pad.x) * 0.5, ground - 20 + (at - bounced < 120 ? 8 : 0));
    fires.forEach((f, i) => f.to(f.x, f.y, Math.sin(at / 80 + i) * 8, 0.6 + Math.sin(at / 60 + i * 2) * 0.05));
    for (const o of all) {
      const t = (at - o.at) / T;
      if (t < 0) {
        o.el.to(wall - 20, top + Math.sin(at / 40) * 3);
        continue;
      }
      const low = ground - 48;
      // The first fall is half an arc, and after the third one everybody is safe.
      const step = t < 0.7 ? 0 : 1 + Math.floor(t - 0.7);
      if (step > o.seen) {
        o.seen = step;
        if (step <= 3 && Math.abs(pad.x - spots[step - 1]) > 60) {
          end('fail');
          return;
        }
        bounced = at;
      }
      if (step === 0) {
        const f = t / 0.7;
        o.el.to(wall - 20 + (spots[0] - wall + 20) * f, top + (low - top) * f * f, f * 200);
      } else if (step <= 3) {
        const f = (t - 0.7) % 1;
        const from = spots[step - 1];
        const to = step < 3 ? spots[step] : w - 6;
        o.el.to(from + (to - from) * f, low - 4 * (150 + random(step) * 20) * f * (1 - f), f * 360);
      } else o.el.shown = false;
    }
    if (all.every((o) => o.seen > 3)) end('win');
  });
};

const auto = (paint: string, away: boolean) => `<rect x="-29" y="-48" width="58" height="96" rx="15" fill="${paint}"/><path d="M-21${away ? '-20q21-12 42 0l-4 20h-34z' : ' 20q21 12 42 0l-4-20h-34z'}" fill="#cfe6f5"/><circle cx="-19" cy="${away ? -42 : 42}" r="6" fill="${SUN}"/><circle cx="19" cy="${away ? -42 : 42}" r="6" fill="${SUN}"/><path d="M-34-30h6v20h-6zM28-30h6v20h-6zM-34 14h6v20h-6zM28 14h6v20h-6z" fill="${INK}"/>`;
const lanes: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const wide = Math.min(w / turn.n, 112);
  const left = w / 2 - (wide * turn.n) / 2;
  const x = (lane: number) => left + (lane + 0.5) * wide;
  draw(band(w, 0, H, '#5aa04a') + box(left, -10, wide * turn.n, 420, '#4a5160') + box(left - 6, -10, 7, 420, PAPER) + box(left + wide * turn.n - 1, -10, 7, 420, PAPER));
  const marks = draw(Array.from({ length: 7 }, (_, i) => Array.from({ length: turn.n - 1 }, (_, k) => box(left + (k + 1) * wide - 3, i * 80 - 80, 6, 42, PAPER)).join('')).join(''));
  const size = Math.min(1, wide / 78);
  const fall = between(ms * 0.27, 950, 1500);
  const every = Math.max(720, ms * 0.18);
  const count = Math.floor((ms * 0.86 - fall) / every) + 1;
  let free = Math.floor(turn.n / 2);
  const colors = [TOMATO, SKY, '#a05ad6', PAPER];
  const waves = Array.from({ length: count }, (_, i) => {
    const others = Array.from({ length: turn.n }, (_, k) => k).filter((k) => k !== free && Math.abs(k - free) < 3);
    free = others[Math.floor(random(i + 1) * others.length)];
    const open = free;
    const cars = Array.from({ length: turn.n }, (_, k) => k).filter((k) => k !== open).map((k) => ({ lane: k, el: draw(auto(colors[(i + k) % 4], false), -2000, 0, size) }));
    return { at: ms * 0.04 + i * every, cars };
  });
  const me = draw(auto(SUN, true) + `<circle cy="14" r="10" fill="${INK}"/>`, x(Math.floor(turn.n / 2)), 330, size);
  let lane = Math.floor(turn.n / 2);
  const steer = (p: Point) => (lane = between(Math.floor((p.x - left) / wide), 0, turn.n - 1));
  touch({ down: steer, move: steer });
  each((at, dt) => {
    marks.to(0, (at * 0.5) % 80);
    const go = between(x(lane) - me.x, -dt * 1.1, dt * 1.1);
    me.to(me.x + go, 330, go * 1.4);
    for (const wave of waves) {
      const y = -60 + (390 * (at - wave.at)) / fall;
      for (const car of wave.cars) {
        car.el.to(x(car.lane), y);
        if (Math.abs(y - 330) < 72 * size && Math.abs(car.el.x - me.x) < 48 * size) {
          end('fail');
          return;
        }
      }
    }
  });
};

const hoops: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person, random } = play;
  draw(band(w, 0, H, '#ffd6e4') + band(w, 370, 40, '#c94f7c') + [0, 1, 2, 3].map((i) => `<path d="M${(i * w) / 3 - 40} 0h80l-40 70z" fill="${i % 2 ? SUN : TOMATO}"/>`).join(''));
  const x = w * 0.28;
  const crossing = between(ms * 0.36, 1250, 2200);
  let y0 = 200;
  const all = Array.from({ length: turn.n }, (_, i) => {
    const step = (60 + random(i + 1) * 60) * (y0 > 240 ? -1 : y0 < 160 ? 1 : random(i + 7) < 0.5 ? -1 : 1);
    y0 = between(y0 + step, 110, 290);
    // The far half is drawn before the player, and the near half after.
    const back = draw(`<path d="M0-66A34 66 0 0 0 0 66" fill="none" stroke="#d99a00" stroke-width="13"/>`, -2000, 0);
    return { y: y0, at: ms * (0.34 + (0.56 * i) / Math.max(1, turn.n - 1)), back, done: false };
  });
  const pack = draw(`<path d="M-38-8h16v34h-16z" fill="${INK}"/>`);
  const fire = draw(IDEA.flame, 0, 0, 0.4);
  const me = person(58, x, 200);
  const fronts = all.map(() => draw(`<path d="M0-66A34 66 0 0 1 0 66" fill="none" stroke="${SUN}" stroke-width="13"/>`, -2000, 0));
  const fly = lift(play, -1);
  each((at, dt) => {
    const { y, speed } = fly(dt);
    me.to(x, y, speed * 40);
    pack.to(x, y, speed * 40);
    fire.shown = speed < 0;
    fire.to(x - 36, y + 34, 180, 0.34 + Math.sin(at / 30) * 0.06);
    all.forEach((o, i) => {
      const away = ((o.at - at) / crossing) * w;
      o.back.to(x + away, o.y);
      fronts[i].to(x + away, o.y);
      if (o.done || away > 0) return;
      o.done = true;
      fronts[i].alpha = 0.5;
      if (Math.abs(y - o.y) > 52) end('fail');
    });
    if (all.every((o) => o.done)) end('win');
  });
};

const penguin: Minigame = ({ turn, w, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#cfe8f7') + `<path d="M-200 352L${w * 0.2} 210 ${w * 0.5} 352 ${w * 0.8} 230 ${w + 200} 352z" fill="#b5d3e6"/>` + band(w, 350, 50, '#fff'));
  const me = person(70, w / 2, 344);
  me.mood = 'panic';
  const hard = 1 + turn.level * 0.06;
  const all = Array.from({ length: turn.n }, (_, i) => ({ el: draw(IDEA.penguin, 0, 0, 1.05), x: w * (turn.n === 1 ? 0.5 : 0.28 + i * 0.44), y: 70 + i * -110, vx: (random(i + 1) - 0.5) * 0.12, vy: -0.3, flap: 0 }));
  touch({
    down(p) {
      const hit = all.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < 78).sort((a, b) => b.y - a.y)[0];
      if (!hit) return;
      hit.vy = -0.4 * hard;
      hit.vx = between((hit.x - p.x) * 0.004, -0.16, 0.16);
      hit.flap = 300;
    },
  });
  each((at, dt) => {
    for (const o of all) {
      o.vy += 0.00072 * hard * hard * dt;
      o.x += o.vx * dt;
      o.y = Math.max(-120, o.y + o.vy * dt);
      if (o.x < 40 || o.x > w - 40) {
        o.x = between(o.x, 40, w - 40);
        o.vx *= -1;
      }
      o.flap = Math.max(0, o.flap - dt);
      o.el.to(o.x, o.y, o.flap ? Math.sin(at / 18) * 14 : between(o.vy * 60, -10, 40));
      if (o.y > 322) {
        end('fail');
        return;
      }
    }
    const low = all.slice().sort((a, b) => b.y - a.y)[0];
    me.to(me.x + between(low.x - me.x, -dt * 0.08, dt * 0.08), 344);
  });
};

const tightrope: Minigame = (play) => {
  const { w, ms, draw, person, random } = play;
  const rope = 268;
  const x = w / 2;
  draw(band(w, 0, H, '#a7dcff') + `<path d="M-760 420V330q200-40 380-10t380 0 380 0 380 10v90z" fill="#8a6a4a"/>`);
  const towers = draw([0, 1].map((i) => box(i * w * 1.5 - 80, rope - 6, 130, 200, '#6b4524') + box(i * w * 1.5 - 90, rope - 14, 150, 16, '#8a5a3a')).join(''));
  draw(band(w, rope, 7, '#e2b36a'));
  const pole = draw(box(-110, -5, 220, 10, '#6b4524', 'rx="5"'));
  const me = person(88, x, rope - 44);
  // Each bird lands on one end of the pole, and leaves again.
  const birds = [0, 1, 2].map((i) => ({ from: ms * (0.16 + i * 0.27), to: ms * (0.35 + i * 0.27), side: (random(5) < 0.5 ? 1 : -1) * (i % 2 ? -1 : 1), el: draw(IDEA.bird, -2000, 0, 0.72) }));
  balance(play, 366, (lean, at) => {
    towers.to(w * 0.16 - w * 1.32 * (at / ms), 0);
    const a = (lean * Math.PI) / 180;
    me.to(x + Math.sin(a) * 44, rope - 44 * Math.cos(a) + Math.abs(Math.sin(at / 110)) * -4, lean);
    me.mood = Math.abs(lean) > 24 ? 'panic' : 'idle';
    pole.to(me.x, me.y + 14, lean);
    for (const b of birds) {
      const t = at < b.from ? between((b.from - at) / 420, 0, 3) : at > b.to ? between((at - b.to) / 420, 0, 3) : 0;
      b.el.to(me.x + Math.cos(a) * 96 * b.side + b.side * t * 90, me.y + 14 + Math.sin(a) * 96 * b.side - 30 - t * 90, Math.sin(at / 60) * (t ? 16 : 4));
    }
  }, (at) => {
    const bird = birds.find((b) => at > b.from && at < b.to);
    return (bird ? bird.side * 62 : 0) + Math.sin(at / 330) * 16;
  });
};

const straw: Minigame = (play) => {
  const { turn, w, draw, random } = play;
  const half = 46 - turn.level * 1.5;
  const bend = Math.min(w / 2 - half - 16, 120) * (random(1) < 0.5 ? 1 : -1);
  const lane = [[0, 420], [0, 332], [bend, 292], [bend, 246], [-bend, 196], [-bend, 158], [bend * 0.7, 100], [0, 50], [0, -20]].map(([x, y]) => ({ x: w / 2 + x, y }));
  const d = `M${lane.map((p) => `${p.x} ${p.y}`).join('L')}`;
  const pipe = (color: string, wide: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${wide}" stroke-linejoin="round"/>`;
  draw(band(w, 0, H, '#bfe6e0') + band(w, 372, 40, '#8a5a3a') + `<path d="M${w / 2 - 110} 300h220l-22 82h-176z" fill="${PINK}"/>`);
  draw(pipe(TOMATO, half * 2 + 16) + pipe('#ffe9f0', half * 2) + `<path d="${d}" fill="none" stroke="${PINK}" stroke-width="${half * 2}" stroke-dasharray="8 34" stroke-linejoin="round" opacity=".35"/>`);
  draw(`<path d="M-34 22L0-16l34 38h-20v30h-28V22z" fill="${TOMATO}"/>`, w / 2, 34, 0.7);
  tunnel(play, lane, half, `<circle r="34" fill="${PINK}"/><circle cx="-10" cy="-6" r="6" fill="${INK}"/><circle cx="12" cy="-6" r="6" fill="${INK}"/><path d="M-10 10q11 9 22 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="-16" cy="-20" r="6" fill="#fff"/>`, 0.72);
};

export const TRAVEL = { umbrella, rescue, lanes, hoops, penguin, tightrope, straw };
