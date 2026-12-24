import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { carry, within, type Piece } from './crafts.ts';
import { flickable, flicks } from './drags.ts';
import { spins } from './moves.ts';
import { band, between, box, H, words, type Minigame, type Point } from './stage.ts';

const sink: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const edge = w - 74;
  draw(band(w, 0, H, '#cdeff5'));
  const tall = H / turn.n;
  const start = 56;
  const speed = (edge - start) / between(ms * 0.42, 1500, 2700);
  const arts = [IDEA.toaster, IDEA.radio, IDEA.iron];
  const all = Array.from({ length: turn.n }, (_, i) => {
    const y = tall * (i + 1) - 24;
    draw(`<path d="M-760 ${y - 6}H${edge + 6}v18H-760z" fill="#b98a63"/>` + box(edge + 6, y - 22, 900, 60, '#e9eef2') + box(edge + 16, y - 16, 900, 44, SKY));
    return { y: y - 42, x: start + random(i + 1) * 40, pace: 0.85 + random(i + 4) * 0.35, held: -1, since: 0, from: 0, el: draw(arts[i], 0, 0, 0.9) };
  });
  const grip = between(ms * 0.16, 550, 1000);
  touch({
    down(p, id) {
      const o = all.find((one) => one.held < 0 && Math.abs(one.x - p.x) < 72 && Math.abs(one.y - p.y) < tall / 2);
      if (o) Object.assign(o, { held: id, since: performance.now(), from: o.x - p.x });
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (o) o.x = between(p.x + o.from, 46, edge);
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (o) o.held = -1;
    },
  });
  each((at, dt) => {
    for (const [i, o] of all.entries()) {
      // Wet hands, so nobody can hold on for long.
      if (o.held >= 0 && performance.now() - o.since > grip) o.held = -1;
      if (o.held < 0) o.x += speed * o.pace * dt;
      const near = between((o.x - start) / (edge - start), 0, 1);
      o.el.to(o.x, o.y, near * 12 + (near > 0.6 ? Math.sin(at / 25 + i) * 5 : 0), o.held >= 0 ? 1 : 0.9);
      if (o.x >= edge) {
        end('fail');
        return;
      }
    }
  });
};

const RIBS = `<path d="M0-38v76" stroke="${PAPER}" stroke-width="11" stroke-linecap="round"/><path d="M-32-26q32-14 64 0M-36-4q36-14 72 0M-30 18q30-12 60 0" fill="none" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/>`;
const HIP = `<path d="M-36-16q36 20 72 0-2 32-24 34L0 6l-12 12q-22-2-24-34z" fill="${PAPER}"/>`;
const LEGS = `<path d="M-20-44v80M20-44v80" stroke="${PAPER}" stroke-width="12" stroke-linecap="round"/><path d="M-20 38h-18M20 38h18" stroke="${PAPER}" stroke-width="12" stroke-linecap="round"/>`;
const ARM = `<path d="M-14-32q26 20 14 40-8 14 6 26" fill="none" stroke="${PAPER}" stroke-width="11" stroke-linecap="round"/><circle cx="6" cy="38" r="9" fill="${PAPER}"/>`;
const bones: Minigame = (play) => {
  const { turn, w, each, draw, random } = play;
  draw(band(w, 0, H, '#4a4472') + band(w, 366, 34, '#2f2a4a'));
  const x = w / 2;
  const parts = [
    { art: IDEA.skull, to: { x, y: 58 }, size: 0.82 }, { art: RIBS, to: { x, y: 152 }, size: 1 },
    { art: HIP, to: { x, y: 222 }, size: 1 }, { art: LEGS, to: { x, y: 304 }, size: 1 }, { art: ARM, to: { x: x + 64, y: 160 }, size: 1 },
  ].slice(0, turn.n);
  for (const part of parts) draw(part.art.split(PAPER).join('#7a73a8').split(INK).join('#4a4472'), part.to.x, part.to.y, part.size);
  const far = Math.min(w / 2 - 44, 180);
  const homes: Point[] = [{ x: x - far, y: 66 }, { x: x + far, y: 312 }, { x: x - far, y: 206 }, { x: x + far, y: 60 }, { x: x - far, y: 330 }];
  const order = parts.map((_, i) => i).sort((a, b) => random(a + 1) - random(b + 1));
  const all = parts.map((part, i): Piece => {
    const home = homes[order[i]];
    const el = draw(part.art, home.x, home.y, part.size * 0.92);
    return { el, home, fits: within(part.to, 36) };
  });
  carry(play, all, (piece) => {
    const { to, size } = parts[all.indexOf(piece)];
    piece.el.to(to.x, to.y, 0, size);
  });
  each((at) => all.forEach((o, i) => !o.done && o.held === undefined && o.el.to(o.home.x, o.home.y, Math.sin(at / 130 + i * 2) * 12)));
};

const ladder: Minigame = (play) => {
  const { turn, w, ms, each, draw, person } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#bfe3c0') + band(w, 352, 48, '#4b8b3f') + box(x - 70, 0, 140, 40, '#8a5a3a') + `<path d="M${x - 104} 0h208v14H${x - 104}z" fill="#6b4524"/>`);
  const beast = draw(IDEA.bear, -70, 296, 1.25);
  draw(`<path d="M${x - 44} 24v340M${x + 44} 24v340" stroke="#b8712c" stroke-width="13" stroke-linecap="round"/>`);
  const COUNT = 6;
  const y = (i: number) => 66 + i * 46;
  const plank = box(-52, -8, 104, 16, '#e2a55a', 'rx="6"') + `<circle cx="-42" r="4" fill="${INK}"/><circle cx="42" r="4" fill="${INK}"/>`;
  const gaps = Array.from({ length: COUNT }, (_, i) => i).sort((a, b) => play.random(a + 1) - play.random(b + 1)).slice(0, turn.n);
  const free = new Set(gaps);
  for (let i = 0; i < COUNT; i++) draw(gaps.includes(i) ? box(-50, -9, 100, 18, INK, 'rx="6" opacity=".22"') : plank, x, y(i));
  const me = person(56, x, 330);
  const far = Math.min(w / 2 - 40, 170);
  const all = gaps.map((_, i): Piece => {
    const home = { x: x + (i % 2 ? -far : far), y: 90 + Math.floor(i / 2) * 84 + (i % 2) * 34 };
    return {
      el: draw(plank, home.x, home.y, 0.94), home,
      fits(p) {
        const hit = [...free].find((k) => Math.abs(p.y - y(k)) < 26 && Math.abs(p.x - x) < 46);
        if (hit === undefined) return;
        free.delete(hit);
        return { x, y: y(hit) };
      },
    };
  });
  carry(play, all);
  each((at) => {
    beast.to(-80 + (x - 20) * (at / ms) ** 1.4, 296 + Math.sin(at / 80) * 5, Math.sin(at / 110) * 6);
    me.mood = at / ms > 0.55 ? 'panic' : 'idle';
    me.to(x, 330 + Math.sin(at / 90) * 3);
    all.forEach((o, i) => !o.done && o.held === undefined && o.el.to(o.home.x, o.home.y, 14 + Math.sin(at / 150 + i) * 6));
  });
};

const biscuits: Minigame = ({ turn, w, ms, end, each, touch, draw }) => {
  draw(band(w, 0, H, '#ffe3c2') + band(w, 330, 70, '#b8712c'));
  const x = w / 2;
  const side = Math.min(w / 2 - 44, 170);
  const plate = { x: x + side, y: 326 };
  draw(`<ellipse cx="${plate.x}" cy="${plate.y + 14}" rx="41" ry="13" fill="#fff" stroke="#b5c8d4" stroke-width="5"/><path d="M${plate.x} 214v52l-15-15M${plate.x} 266l15-15" fill="none" stroke="${TOMATO}" stroke-width="8" stroke-linecap="round"/>`);
  const need = between(ms * 0.055, 260, 420);
  const most = need + between(ms * 0.17, 800, 1300);
  const all = Array.from({ length: turn.n }, (_, i) => {
    const home = { x: x - side, y: 320 - i * 90 };
    return { home, el: draw(IDEA.cookie, home.x, home.y, 0.86), wet: 0, held: -1, done: false };
  });
  const glass = draw(`<path d="M-48-70L-40 92h80L48-70z" fill="#fff" opacity=".88"/><path d="M-54-104L-42 94h84L54-104" fill="none" stroke="#9fc3dc" stroke-width="7" stroke-linejoin="round"/>`, x, 236);
  const meter = draw('', x, 104);
  const inMilk = (o: (typeof all)[number]) => Math.abs(o.el.x - x) < 40 && o.el.y > 160;
  touch({
    down(p, id) {
      const hit = all.filter((o) => !o.done && o.held < 0 && o.el.near(p, 58)).sort((a, b) => Math.hypot(a.el.x - p.x, a.el.y - p.y) - Math.hypot(b.el.x - p.x, b.el.y - p.y))[0];
      if (hit) hit.held = id;
    },
    move(p, id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.el.to(p.x, p.y - 14);
      if (o.wet < need || !o.el.near(plate, 54)) return;
      Object.assign(o, { done: true, held: -1 });
      o.el.to(plate.x, plate.y - all.filter((one) => one.done).length * 12 + 10);
      o.el.front();
      if (all.every((one) => one.done)) end('win');
    },
    up(id) {
      const o = all.find((one) => one.held === id);
      if (!o) return;
      o.held = -1;
      o.el.to(o.home.x, o.home.y);
    },
  });
  each((at, dt) => {
    const dipped = all.find((o) => o.held >= 0 && inMilk(o));
    glass.to(x, 236, dipped ? Math.sin(at / 40) * 1.5 : 0);
    if (dipped) {
      const before = dipped.wet;
      dipped.wet += dt;
      if (before < need && dipped.wet >= need) dipped.el.html = IDEA.cookie.split('#d9a05a').join('#b07a3c');
      if (dipped.wet > most) {
        end('fail');
        return;
      }
    }
    meter.shown = dipped !== undefined;
    if (dipped) {
      const ready = dipped.wet >= need;
      const left = ready ? 1 - (dipped.wet - need) / (most - need) : dipped.wet / need;
      meter.html = box(-52, -10, 104, 20, INK, 'rx="10"') + box(-48, -6, 96 * left, 12, ready ? (left < 0.4 ? TOMATO : MINT) : SKY, 'rx="6"') + words(0, -18, 24, ready ? 'OUT!' : 'DIP', ready ? TOMATO : INK);
    }
  });
};

const candles: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#5b3a5a') + band(w, 356, 44, '#8a5a3a'));
  const wide = Math.min(w - 30, 440);
  draw(box(w / 2 - wide / 2, 270, wide, 92, '#ffd6e4', 'rx="14"') + `<path d="M${w / 2 - wide / 2} 284q${wide / 8} 40 ${wide / 4} 0t${wide / 4} 0 ${wide / 4} 0 ${wide / 4} 0v-14h-${wide}z" fill="#fff"/>`);
  const gap = (wide - 20) / turn.n;
  const all = Array.from({ length: turn.n }, (_, i) => {
    const x = w / 2 + (i - (turn.n - 1) / 2) * gap;
    const tall = 58 + random(i + 1) * 80;
    draw(box(x - 13, 276 - tall, 26, tall, i % 2 ? SKY : PINK, 'rx="4"') + `<path d="M${x} ${276 - tall}v-12" stroke="${INK}" stroke-width="5"/>`);
    const spot = { x, y: 252 - tall };
    return { spot, heat: 0, lit: false, flame: draw(IDEA.flame, spot.x, spot.y - 12, 0.1), ring: draw('', spot.x, spot.y) };
  });
  const match = draw(`<path d="M0 0l34 76" stroke="#d98a3a" stroke-width="9" stroke-linecap="round"/><g transform="translate(-2 -14) scale(.5)">${IDEA.flame}</g>`, w / 2, 60);
  const need = between(ms * 0.075, 330, 560);
  let held = false;
  const lead = (p: Point) => {
    held = true;
    match.to(p.x, p.y - 26);
  };
  touch({ down: lead, move: lead, up: () => (held = false) });
  each((at, dt) => {
    for (const o of all) {
      const on = held && !o.lit && match.near(o.spot, 42);
      o.heat = o.lit ? 1 : between(o.heat + (on ? dt : -dt * 0.6) / need, 0, 1);
      o.lit ||= o.heat === 1;
      o.flame.shown = o.lit;
      o.flame.to(o.spot.x, o.spot.y - 10, Math.sin(at / 90 + o.spot.x) * 6, 0.62);
      const part = 2 * Math.PI * 22;
      o.ring.html = o.lit ? '' : `<circle r="22" fill="none" stroke="${PAPER}" stroke-width="5" opacity=".4"/><circle r="22" fill="none" stroke="${SUN}" stroke-width="7" stroke-dasharray="${part * o.heat} ${part}" transform="rotate(-90)"/>`;
    }
    if (all.every((o) => o.lit)) end('win');
  });
};

const roll: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person, look, random } = play;
  draw(band(w, 0, H, '#cdeff5') + Array.from({ length: 5 }, (_, i) => band(w, i * 84, 4, '#fff')).join('') + Array.from({ length: Math.ceil(w / 84) + 1 }, (_, i) => box(i * 84, 0, 4, H, '#fff')).join(''));
  const c = { x: w / 2, y: 200 };
  draw('<circle r="66" fill="#fff" opacity=".7"/>', c.x, c.y);
  const paper = draw(IDEA.roll, c.x, c.y, 1.1);
  const walk = between(ms * 0.62, 2100, 4000);
  const from = random(1) * 6;
  const all = Array.from({ length: turn.n }, (_, i) => {
    // Spread around the roll, and never two from the same side.
    const angle = from + (i * 2 * Math.PI) / turn.n;
    const start = { x: c.x + Math.cos(angle) * (w / 2 + 20), y: c.y + Math.sin(angle) * 215 };
    return { ...flickable(person(68, start.x, start.y, (look + 3 + i * 5) % 24)), start, at: (i % 3) * ms * 0.07 };
  });
  each((at) => {
    paper.to(c.x, c.y, Math.sin(at / 120) * 5);
    for (const o of all) {
      if (o.away) continue;
      const t = between((at - o.at) / walk, 0, 1);
      o.home = { x: o.start.x + (c.x - o.start.x) * t, y: o.start.y + (c.y - o.start.y) * t };
      if (Math.hypot(o.home.x - c.x, o.home.y - c.y) < 52) {
        end('fail');
        return;
      }
    }
  });
  flicks(play, all, () => all.every((o) => o.away) && end('win'), (o, at, i) => o.el.to(o.home.x, o.home.y, Math.sin(at / 80 + i) * 9));
};

const snowballs: Minigame = ({ turn, w, ms, end, each, touch, draw, person, look, random }) => {
  draw(band(w, 0, H, '#cfe8f7') + band(w, 300, 100, '#fff'));
  const across = w > 420 ? 3 : 2;
  const spots = Array.from({ length: across * 3 }, (_, i) => ({ x: (w * ((i % across) + 0.5)) / across, y: 96 + Math.floor(i / across) * 122 }));
  const wrong = 1 + (turn.level >> 2);
  const count = turn.n + wrong;
  const goose = new Set(Array.from({ length: wrong }, (_, i) => 1 + i * 3));
  const step = (ms * 0.8) / count;
  const stay = between(step * 1.7, 720, 1300);
  let last = -1;
  const all = Array.from({ length: count }, (_, i) => {
    const free = spots.map((_, k) => k).filter((k) => k !== last);
    // Two at the same time never look out from the same place.
    last = free[Math.floor(random(i + 1) * free.length)];
    const spot = spots[last];
    const el = goose.has(i) ? draw(IDEA.goose, -2000, 0, 0.9) : person(72, -2000, 0, (look + 4 + i * 7) % 24);
    return { goose: goose.has(i), spot, at: 150 + i * step, el, hit: 0, done: false };
  });
  spots.forEach((s) => all.length && draw(`<path d="M-62 46v-44h26v10h24V2h24v10h24V2h26v44z" fill="#fff" stroke="#b5d3e6" stroke-width="5" stroke-linejoin="round"/>`, s.x, s.y));
  const splat = draw('');
  let hurt = 0;
  touch({
    down(p) {
      const hit = all.find((o) => !o.done && !o.hit && o.el.x > -100 && Math.abs(o.spot.x - p.x) < 64 && Math.abs(o.spot.y - 20 - p.y) < 62);
      if (!hit) return;
      if (hit.goose) {
        end('fail');
        return;
      }
      hit.hit = performance.now();
      splat.html = `<g fill="#fff" stroke="#b5d3e6" stroke-width="4"><circle r="24"/><circle cx="-26" cy="-14" r="9"/><circle cx="26" cy="-18" r="10"/><circle cx="20" cy="24" r="8"/></g>`;
      splat.to(hit.spot.x, hit.spot.y - 26);
    },
  });
  each((at) => {
    for (const o of all) {
      if (o.done) continue;
      const t = (at - o.at) / stay;
      if (o.hit) {
        const gone = (performance.now() - o.hit) / 260;
        o.el.to(o.spot.x, o.spot.y - 28 + gone * 90, gone * 50);
        if (gone < 1) continue;
      } else if (t < 0) continue;
      else if (t < 1) {
        o.el.to(o.spot.x, o.spot.y + 40 - Math.min(1, t * 6, (1 - t) * 8) * 68, o.goose ? 0 : t > 0.7 ? Math.sin(at / 25) * 8 : 0);
        continue;
      }
      if (!o.hit && !o.goose && ++hurt > 1) {
        end('fail');
        return;
      }
      if (!o.hit && !o.goose) draw(`<g fill="#fff" stroke="#b5d3e6" stroke-width="6"><circle r="62"/><circle cx="-62" cy="-34" r="18"/><circle cx="66" cy="-30" r="22"/><circle cx="40" cy="62" r="17"/></g>`, w * (0.3 + random(60) * 0.4), 200, 1.1);
      o.done = true;
      o.el.shown = false;
      splat.html = '';
    }
    if (all.every((o) => o.done || o.goose || o.hit)) end('win');
  });
};

const bigfish: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person } = play;
  const sea = 176;
  draw(band(w, 0, H, '#a7dcff') + band(w, sea, H, '#2f86c9'));
  const c = { x: w / 2, y: 268 };
  const r = Math.min(w / 2 - 24, 112);
  const line = draw('');
  const me = person(70, w * 0.16, sea - 34);
  const fish = draw(IDEA.bigfish, w, sea + 6, 1.1);
  draw(`<circle r="${r + 12}" fill="${INK}"/><circle r="${r}" fill="#8d9aa5"/><circle r="${r - 26}" fill="#5b6786"/>`, c.x, c.y);
  const crank = draw(box(-10, -r + 14, 20, r - 10, '#c9d3da', 'rx="10"') + `<circle cy="${-r + 18}" r="22" fill="${TOMATO}"/><circle r="18" fill="${SUN}"/>`, c.x, c.y);
  const sign = draw('', w / 2, 40);
  const strain = draw('', w / 2, 62);
  const pulls = [0.27, 0.6].map((t) => ({ from: ms * t, to: ms * t + between(ms * 0.13, 550, 950) }));
  const WARNING = 300;
  const GRACE = 260;
  const need = turn.n * 2 * Math.PI;
  let total = 0;
  let angle = 0;
  let strained = 0;
  let now = 0;
  const pulling = (early: number, late: number) => pulls.some((p) => now > p.from + early && now < p.to + late);
  spins(play, c, (by, a) => {
    angle = (a * 180) / Math.PI + 90;
    if (pulling(GRACE, 0)) {
      strained += Math.abs(by);
      if (strained > 2.4) end('fail');
      return;
    }
    total += Math.abs(by);
    if (total >= need) end('win');
  });
  let shown = '';
  each((at, dt) => {
    now = at;
    const wild = pulling(-WARNING, 0);
    if (!wild) strained = Math.max(0, strained - dt / 500);
    const done = total / need;
    const x = w * 0.92 - w * 0.6 * done + (wild ? Math.sin(at / 22) * 10 : 0);
    fish.to(x, sea - 6 + Math.sin(at / 200) * 6, wild ? Math.sin(at / 40) * 16 : 0);
    fish.under(line);
    line.html = `<path d="M${w * 0.16 + 22} ${sea - 58}L${w * 0.16 + 58} ${sea - 104}L${x - 46} ${sea + 2}" fill="none" stroke="${wild ? TOMATO : INK}" stroke-width="${wild ? 7 : 5}" stroke-linejoin="round"/>`;
    crank.to(c.x, c.y, angle);
    me.mood = wild ? 'panic' : 'idle';
    const text = wild ? 'STOP!' : 'TURN!';
    if (text !== shown) sign.html = words(0, 0, 38, text, wild ? TOMATO : INK);
    shown = text;
    strain.html = strained > 0.2 ? box(-70, -5, 140, 12, INK, 'rx="6"') + box(-67, -2, 134 * Math.min(1, strained / 2.4), 6, TOMATO, 'rx="3"') : '';
  });
};

const pedal: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person } = play;
  draw(band(w, 0, H, '#a7dcff') + band(w, 116, 60, '#5aa04a') + band(w, 150, H, '#4a5160'));
  const marks = draw(Array.from({ length: Math.ceil(w / 90) + 2 }, (_, i) => box(i * 90, 176, 44, 6, PAPER)).join(''));
  const flag = draw(box(-4, -64, 8, 70, INK) + [0, 1, 2, 3, 4, 5].map((i) => box(4 + (i % 3) * 14, -64 + Math.floor(i / 3) * 14, 14, 14, i % 2 ? INK : '#fff')).join(''), w - 58, 150);
  const goose = draw(`<g transform="translate(0 -40) scale(.8)">${IDEA.goose}</g>${IDEA.bicycle}`, 40, 110, 0.72);
  const bike = draw(IDEA.bicycle, 40, 152, 0.8);
  const me = person(48, 40, 112);
  const c = { x: w / 2, y: 296 };
  const r = Math.min(w / 2 - 26, 92);
  draw(`<circle r="${r}" fill="none" stroke="${PAPER}" stroke-width="6" stroke-dasharray="12 13"/><circle r="34" fill="${INK}"/><circle r="22" fill="#8d9aa5"/>`, c.x, c.y);
  const crank = draw(box(-9, -r, 18, r, '#c9d3da', 'rx="9"') + box(-26, -r - 12, 52, 24, TOMATO, 'rx="8"'), c.x, c.y);
  const need = turn.n * 2 * Math.PI;
  let total = 0;
  let angle = 0;
  spins(play, c, (by, a) => {
    total = Math.max(0, total + by);
    angle = (a * 180) / Math.PI + 90;
    if (total >= need) end('win');
  });
  let run = 0;
  each((at) => {
    run += (total / need - run) * 0.2;
    const far = w - 110;
    marks.to(-(run * 900) % 90, 0);
    flag.to(w - 58, 150);
    bike.to(44 + far * run, 152, Math.sin(run * 60) * 2);
    me.to(44 + far * run, 112, Math.sin(run * 60) * 5);
    goose.to(30 + far * (at / ms), 104, Math.sin(at / 70) * 3);
    me.mood = at / ms > run ? 'panic' : 'happy';
    crank.to(c.x, c.y, angle);
  });
};

export const TASKS = { sink, bones, ladder, biscuits, candles, roll, snowballs, bigfish, pedal };
