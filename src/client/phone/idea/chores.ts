import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { carry, within, type Piece } from './crafts.ts';
import { flickable, flicks, trace } from './drags.ts';
import { spins } from './moves.ts';
import { band, between, box, H, words, type Minigame, type Point } from './stage.ts';
import { tempting } from './taps.ts';

const heavy: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  const x = w / 2;
  draw(band(w, 0, H, '#ffd9a0') + band(w, 330, 70, '#8a5a3a'));
  const cracks = [0, 1, 2, 3].map((i) => draw(`<path d="M0 0l${i % 2 ? 22 : -22} 14 ${i % 2 ? 12 : -12} 18 ${i % 2 ? 26 : -26} 20" fill="none" stroke="${INK}" stroke-width="7"/>`, x + (i - 1.5) * 44, 332));
  const goal = draw(box(-w / 2, -3, w, 6, MINT) + words(0, -12, 20, 'UP HERE', '#2f7d63'), x, 62);
  const me = person(108, x, 278);
  const arms = draw('');
  const bar = draw(IDEA.barbell, x, 200, 1.9);
  let lifted = 0.12;
  touch({
    down() {
      lifted += 1 / turn.n;
      if (lifted >= 1) end('win');
    },
  });
  let shown = 0;
  each((at, dt) => {
    lifted = Math.max(0, lifted - (0.4 * dt) / ms);
    shown += (lifted - shown) * 0.3;
    const y = 214 - shown * 140;
    bar.to(x, y, Math.sin(at / 45) * 3);
    me.to(x + Math.sin(at / 25) * 1.5, 278 + (1 - shown) * 12, 0, 1 - (1 - shown) * 0.12);
    me.mood = shown > 0.6 ? 'idle' : 'panic';
    arms.html = `<path d="M${x - 42} 270L${x - 34} ${y}M${x + 42} 270L${x + 34} ${y}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
    goal.alpha = 0.6 + Math.sin(at / 100) * 0.4;
    cracks.forEach((c, i) => (c.shown = at / ms > 0.15 + i * 0.2));
  });
};

const turkey: Minigame = ({ turn, w, ms, end, each, touch, draw, person, look }) => {
  const c = { x: w / 2, y: 236 };
  const size = Math.min(2.5, (w - 20) / 116);
  draw(band(w, 0, H, '#ffcf8f') + band(w, 206, 200, '#a33b2a') + box(w / 2 - 46, 16, 92, 192, '#26305a', 'rx="8"'));
  const guests = [0, 1].map((i) => person(74, w / 2, 140, (look + 6 + i * 8) % 24));
  draw(`<ellipse cx="${c.x}" cy="${c.y + 40}" rx="${62 * size}" ry="${52 * size}" fill="#fff"/><ellipse cx="${c.x}" cy="${c.y + 40}" rx="${54 * size}" ry="${44 * size}" fill="none" stroke="#dbe7ef" stroke-width="6"/>`);
  const bird = draw(`<g transform="translate(0 ${-4 * size})">${IDEA.turkey.replace(/^<ellipse[^>]*>/, '')}</g>`, c.x, c.y + 24, size);
  const bites = draw('', c.x, c.y);
  const chunks = Array.from({ length: turn.n }, (_, i) => {
    const far = Math.sqrt((i + 0.5) / turn.n);
    return { x: Math.cos(i * 2.4) * far * 44 * size, y: -4 + Math.sin(i * 2.4) * far * 25 * size, eaten: false };
  });
  const r = 17 * size;
  touch({
    down(p) {
      const left = chunks.filter((o) => !o.eaten).sort((a, b) => Math.hypot(a.x + c.x - p.x, a.y + c.y - p.y) - Math.hypot(b.x + c.x - p.x, b.y + c.y - p.y));
      left[0].eaten = true;
      bites.html = chunks.filter((o) => o.eaten).map((o) => `<circle cx="${o.x}" cy="${o.y}" r="${r}" fill="#fff"/>`).join('');
      if (left.length === 1) end('win');
    },
  });
  each((at) => {
    bird.to(c.x, c.y + 24, Math.sin(at / 60) * 1.5);
    guests.forEach((g, i) => g.to(w / 2 + (i ? 1 : -1) * 24 * (0.4 + at / ms), 128 + (at / ms) * 42, Math.sin(at / 90 + i) * 7, 0.45 + (at / ms) * 0.55));
  });
};

const wetpaint = tempting(`<g transform="translate(0 2) scale(.9)"><path d="M-56-26H56v44H-56z" fill="#3fb4a0"/><path d="M-50 18v18M-28 18v9M22 18v22M46 18v12" stroke="#3fb4a0" stroke-width="7" stroke-linecap="round"/><path d="M-34-18h68v24h-68z" fill="${PAPER}"/>${words(0, -1, 14, 'WET', TOMATO)}</g>`,
  ['IS IT DRY?', 'ONE FINGER', 'LOOKS DRY', 'JUST CHECK', 'SO SHINY', 'NOBODY SEES'], ['#5aa0c4', '#5aa04a']);

const tiptoe: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#3a3550') + band(w, 300, 100, '#5b5770') + `<path d="M${w - 40} 300v-74q0-30 40-30v104z" fill="${SUN}"/>`);
  const beast = draw(IDEA.bear, w / 2, 176, 2);
  const lids = draw('<g fill="#7a4a24"><circle cx="-13" cy="-32" r="7"/><circle cx="13" cy="-32" r="7"/></g><path d="M-19-32q6 5 12 0M7-32q6 5 12 0" fill="none" stroke="#1d1a2f" stroke-width="2.5" stroke-linecap="round"/>', w / 2, 176, 2);
  const bubble = draw(`<circle r="30" fill="${SKY}" opacity=".7"/><circle cx="-9" cy="-10" r="6" fill="#fff"/>`, w / 2 + 34, 176);
  const snore = draw(words(0, 0, 50, 'ZZZ', SUN), w / 2, 56);
  const me = person(66, 46, 336);
  const cycle = between(ms * 0.155, 640, 1250);
  const start = cycle * 0.6;
  const LONG = 0.56;
  const GRACE = 90;
  let now = 0;
  let steps = 0;
  let last = -1;
  let woken = -9999;
  let slips = 0;
  const phase = () => ({ i: Math.floor((now - start) / cycle), t: (((now - start) % cycle) + cycle) % cycle });
  const snoring = (grace: number) => now >= start - grace && (phase().t < cycle * LONG + grace || phase().t > cycle - grace);
  touch({
    down() {
      const { i, t } = phase();
      const breath = t > cycle - GRACE ? i + 1 : i;
      if (snoring(GRACE) && breath !== last) {
        last = breath;
        if (++steps >= turn.n) end('win');
        return;
      }
      if (snoring(GRACE)) return;
      woken = now;
      if (++slips > 1) end('fail');
    },
  });
  let run = 0;
  each((at) => {
    now = at;
    const on = snoring(0);
    const awake = at - woken < 600;
    run += (steps / turn.n - run) * 0.15;
    snore.shown = on && !awake;
    snore.to(w / 2, 58, Math.sin(at / 60) * 5, 1 + Math.sin(at / 70) * 0.06);
    lids.shown = !awake;
    beast.to(w / 2, 176, 0, on ? 2.08 : 2);
    lids.to(w / 2, 176, 0, beast.size);
    bubble.shown = !awake;
    bubble.to(w / 2 + 34, 176, 0, bubble.size + ((on ? 1.1 : 0.35) - bubble.size) * 0.14);
    me.to(46 + (w - 92) * run, 336 - Math.sin(Math.PI * ((run * turn.n) % 1)) * 14, on ? 0 : Math.sin(at / 50) * 4);
    me.mood = awake ? 'panic' : 'idle';
  });
};

const spikes: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#c6e39a') + Array.from({ length: 12 }, (_, i) => `<path d="M${(i * 71) % w} ${(i * 47) % 390}l-6-14M${(i * 71) % w} ${(i * 47) % 390}l6-14" stroke="#8fbf4d" stroke-width="5" stroke-linecap="round"/>`).join(''));
  const cells = Array.from({ length: 6 }, (_, i) => i).sort((a, b) => random(a + 1) - random(b + 1)).slice(0, turn.n);
  const gap = Math.min(w / 2, 200);
  const change = between(ms * 0.15, 640, 1050);
  const all = cells.map((cell, i) => {
    const x = w / 2 + ((cell % 2) - 0.5) * gap;
    const y = 72 + Math.floor(cell / 2) * 128;
    return { x, y, from: random(i + 9) * 2, stroked: false, calm: draw(IDEA.porcupine, x, y, 1.15), angry: draw(IDEA.spiky, x, y, 1.15), love: draw('') };
  });
  let now = 0;
  const mood = (o: (typeof all)[number]) => (now / change + o.from) % 2;
  touch({
    down(p) {
      const hit = all.find((o) => !o.stroked && Math.hypot(o.x - p.x, o.y - p.y) < 64);
      if (!hit) return;
      const m = mood(hit);
      // A finger that was already on its way is forgiven.
      if (m > 1 + 190 / change) {
        end('fail');
        return;
      }
      hit.stroked = true;
      hit.love.html = '<path d="M0 14C-26-4-14-24 0-11 14-24 26-4 0 14z" fill="#ff5d8a"/>';
      hit.love.to(hit.x + 44, hit.y - 38);
      if (all.every((o) => o.stroked)) end('win');
    },
  });
  each((at) => {
    now = at;
    for (const o of all) {
      const m = mood(o);
      const calm = o.stroked || m < 1;
      o.calm.shown = calm;
      o.angry.shown = !calm;
      const nervous = !o.stroked && m > 1 - 260 / change && m < 1;
      o.calm.to(o.x + (nervous ? Math.sin(at / 16) * 5 : 0), o.y, 0, o.stroked ? 0.95 : 1.15);
      o.angry.to(o.x, o.y, Math.sin(at / 40) * 4, 1.15 + Math.sin(at / 60) * 0.05);
    }
  });
};

const ghosts: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#2f2a4a') + band(w, 330, 70, '#1d1a2f') + box(w / 2 - 120, 250, 240, 92, '#7a4a8a', 'rx="16"') + box(w / 2 - 110, 236, 90, 36, PAPER, 'rx="12"') + box(24, 28, 70, 84, '#4a4472', 'rx="6"') + `<circle cx="60" cy="66" r="20" fill="${PAPER}"/>`);
  const ghost = (i: number, small: boolean, x: number, y: number) => ({ small, gone: false, x, y, way: random(i + 20) * 6.3, phase: random(i + 40) * 6.3, el: draw(IDEA.spook, x, y, small ? 0.78 : 1.35) });
  const all = Array.from({ length: turn.n }, (_, i) => ghost(i, false, w * ((i + 0.5) / turn.n), 90 + random(i + 1) * 170));
  touch({
    down(p) {
      const hit = all.filter((o) => !o.gone && Math.hypot(o.x - p.x, o.y - p.y) < (o.small ? 52 : 74)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (!hit) return;
      hit.gone = true;
      hit.el.shown = false;
      if (!hit.small) for (const side of [-1, 1]) all.push({ ...ghost(all.length, true, between(hit.x + side * 48, 40, w - 40), hit.y), way: side > 0 ? 0 : Math.PI });
      if (all.every((o) => o.gone)) end('win');
    },
  });
  each((at, dt) => {
    for (const o of all) {
      if (o.gone) continue;
      const speed = o.small ? 0.075 : 0.05;
      o.x += Math.cos(o.way) * speed * dt;
      o.y += Math.sin(o.way) * speed * dt;
      if (o.x < 40 || o.x > w - 40) o.way = Math.PI - o.way;
      if (o.y < 50 || o.y > 340) o.way = -o.way;
      o.x = between(o.x, 40, w - 40);
      o.y = between(o.y, 50, 340);
      o.el.alpha = 0.62 + Math.sin(at / 260 + o.phase) * 0.38;
      o.el.to(o.x, o.y + Math.sin(at / 170 + o.phase) * 7, Math.sin(at / 200 + o.phase) * 7);
    }
  });
};

const petals: Minigame = (play) => {
  const { turn, w, ms, end, each, draw } = play;
  const c = { x: w / 2, y: 188 };
  const r = Math.min(w / 2 - 46, 96);
  draw(band(w, 0, H, '#ffd6e4') + band(w, 344, 60, '#6cb04a') + `<path d="M${c.x} ${c.y}q20 90 0 170" fill="none" stroke="#3c8a4c" stroke-width="14"/>`);
  const all = Array.from({ length: turn.n }, (_, i) => {
    const a = (i / turn.n) * 2 * Math.PI - Math.PI / 2;
    return { ...flickable(draw(`<ellipse rx="${Math.min(33, (r * 3.05) / turn.n + 4)}" ry="50" fill="#fff" stroke="#d9cdb4" stroke-width="4"/>`, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)), turned: (a * 180) / Math.PI + 90 };
  });
  draw(`<circle r="46" fill="${SUN}"/><circle cx="-14" cy="-6" r="6" fill="${INK}"/><circle cx="14" cy="-6" r="6" fill="${INK}"/><path d="M-12 12q12 10 24 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`, c.x, c.y);
  const bee = draw(IDEA.wasp, w / 2, 40, 0.8);
  const label = draw('', c.x, 384);
  const hop = between(ms * 0.2, 950, 1400);
  const from = Math.floor(play.random(1) * turn.n);
  let now = 0;
  // It visits a petal, and then it flies for a while.
  const visit = () => {
    const i = Math.floor(now / hop);
    const t = (now % hop) / hop;
    const left = all.filter((o) => !o.away);
    return { petal: left[(from + i * 2) % Math.max(1, left.length)], sits: t > 0.4 };
  };
  let onIt: (typeof all)[number] | undefined;
  let since = 0;
  const say = (n: number) => (label.html = words(0, 0, Math.min(26, w / 13), n % 2 ? 'LOVES ME' : 'LOVES ME NOT', PAPER));
  flicks(play, all, (o) => {
    if (o.el === onIt?.el && now - since > 220) {
      end('fail');
      return;
    }
    if (o.el === onIt?.el) onIt = undefined;
    const gone = all.filter((one) => one.away).length;
    say(gone);
    if (gone === all.length) end('win');
  }, (o, at, i) => o.el.to(o.home.x, o.home.y, (o as (typeof all)[number]).turned + Math.sin(at / 150 + i) * 3));
  each((at) => {
    now = at;
    const { petal, sits } = visit();
    if (sits && petal && !onIt) {
      onIt = petal;
      since = at;
    } else if (!sits || onIt?.away) onIt = undefined;
    const goal: Point = onIt ? { x: onIt.home.x, y: onIt.home.y - 20 } : { x: w / 2 + Math.sin(at / 170) * w * 0.3, y: 44 + Math.sin(at / 90) * 14 };
    bee.to(bee.x + (goal.x - bee.x) * 0.22, bee.y + (goal.y - bee.y) * 0.22, Math.sin(at / 30) * 6);
    bee.front();
  });
};

const hare: Minigame = (play) => {
  const { turn, w, end, draw, random } = play;
  draw(band(w, 0, H, '#ffd9a0') + band(w, 40, 360, '#a9713e'));
  const across = Math.max(3, Math.min(5, Math.floor(w / 92)));
  const rows = Math.ceil(turn.n / across);
  const spots = Array.from({ length: turn.n }, (_, i) => {
    const row = Math.floor(i / across);
    const inRow = Math.min(across, turn.n - row * across);
    return { x: w / 2 + ((i % across) - (inRow - 1) / 2) * Math.min(112, (w - 16) / across) + (random(i) - 0.5) * 14, y: 44 + ((row + 0.5) * 330) / rows + (random(i + 20) - 0.5) * 14 };
  });
  const hidden = Math.floor(random(50) * turn.n);
  const other = (hidden + 1 + Math.floor(random(51) * (turn.n - 1))) % turn.n;
  draw(IDEA.apple, spots[other].x, spots[other].y, 0.5);
  const animal = draw(IDEA.rabbit, spots[hidden].x, spots[hidden].y + 6, 0.62);
  const all = spots.map((s, i) => ({ ...flickable(draw(IDEA.leaf, s.x, s.y, 1.02)), turned: random(i + 70) * 360 }));
  flicks(play, all, (o) => {
    if (o.el === all[hidden].el) end('win');
  }, (o, at, i) => {
    // The right leaf moves now and then, for whoever looks well.
    const twitch = i === hidden && at % 1300 > 1000 ? Math.sin(at / 22) * 9 : 0;
    o.el.to(o.home.x, o.home.y, (o as (typeof all)[number]).turned + twitch);
    if (i === hidden) animal.to(animal.x, animal.y, twitch);
  });
};

const screws: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#bfe3c0') + band(w, 330, 70, '#4b8b3f'));
  const beast = draw(IDEA.bear, w / 2, 90, 1.5);
  draw(band(w, 150, 74, '#c98f5e') + band(w, 150, 6, '#a9713e') + band(w, 250, 74, '#c98f5e') + band(w, 250, 6, '#a9713e'));
  const gap = Math.min((w - 20) / turn.n, 130);
  const full = between(ms * 0.135, 560, 900);
  const FROM = 0.6;
  const all = Array.from({ length: turn.n }, (_, i) => ({ x: w / 2 + (i - (turn.n - 1) / 2) * gap, y: (i + (random(1) < 0.5 ? 1 : 0)) % 2 ? 187 : 287, depth: 0, done: false, broken: 0, el: draw('') }));
  const drill = draw(`<g transform="rotate(90) translate(-62 0)">${IDEA.drill}</g>`, -2000, 0, 0.95);
  let held: (typeof all)[number] | undefined;
  const letGo = () => {
    if (held && held.depth >= FROM) held.done = true;
    held = undefined;
    if (all.every((o) => o.done)) end('win');
  };
  touch({
    down(p) {
      held = all.filter((o) => !o.done).find((o) => Math.abs(o.x - p.x) < Math.max(34, gap / 2) && Math.abs(o.y - p.y) < 56);
    },
    up: letGo,
  });
  each((at, dt) => {
    if (held) {
      held.depth += dt / full;
      // Too far. The screw jumps out, and it starts again.
      if (held.depth > 1) {
        held.depth = 0;
        held.broken = at;
        held = undefined;
      }
    }
    for (const o of all) {
      const part = 2 * Math.PI * 27;
      const ready = o.depth >= FROM;
      const high = o.done ? 0 : 26 * (1 - o.depth);
      o.el.html = (o.done ? `<circle r="27" fill="${MINT}"/>` : `<circle r="27" fill="none" stroke="${INK}" stroke-width="9" opacity=".3"/><circle r="27" fill="none" stroke="${MINT}" stroke-width="9" stroke-dasharray="${part * (1 - FROM)} ${part}" stroke-dashoffset="${-part * FROM}" transform="rotate(-90)" opacity=".7"/><circle r="27" fill="none" stroke="${ready ? MINT : SUN}" stroke-width="9" stroke-dasharray="${part * o.depth} ${part}" transform="rotate(-90)"/>`)
        + `<path d="M-4 ${-high}h8V4h-8z" fill="#5b6786"/><ellipse cy="${-high}" rx="13" ry="8" fill="#8d9aa5"/><path d="M-8 ${-high}h16" stroke="${INK}" stroke-width="3"/>${at - o.broken < 450 && o.broken ? words(0, -34, 24, 'POP!', TOMATO) : ''}`;
      o.el.to(o.x, o.y);
    }
    drill.shown = held !== undefined;
    if (held) drill.to(held.x + Math.sin(at / 12) * 2, held.y - 30 * (1 - held.depth) - 6);
    drill.front();
    beast.to(w / 2 + Math.sin(at / 500) * w * 0.22, 96 - (at / ms) * 34 + Math.sin(at / 90) * 5, Math.sin(at / 130) * 5);
  });
};

const gluecap: Minigame = (play) => {
  const { turn, w, ms, end, each, draw } = play;
  const c = { x: w / 2, y: 172 };
  const r = Math.min(w / 2 - 24, 124);
  draw(band(w, 0, H, '#c9c3e6') + band(w, 330, 70, '#8a5a3a'));
  const puddle = draw(`<path d="M-150 0q20-22 60-16 40-14 80 2 60-14 90 6 40 12-10 22-110 14-200 0-30-6-20-14z" fill="${PAPER}"/>`, w / 2, 352, 0.2);
  draw(`<path d="M${c.x - 92} 330V236q0-24 30-30h124q30 6 30 30v94z" fill="#fff"/>` + box(c.x - 92, 262, 184, 48, '#3f7fb8') + words(c.x, 296, 32, 'GLUE', PAPER));
  const drips = draw([-1, 1].map((side) => `<path d="M${side * 40} 0q${side * 24} 30 ${side * 18} 90" fill="none" stroke="${PAPER}" stroke-width="15" stroke-linecap="round"/>`).join(''), c.x, 202);
  const cap = draw(`<circle r="62" fill="${TOMATO}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0-62v12" stroke="#a92c1c" stroke-width="7" transform="rotate(${i * 30})"/>`).join('')}<circle r="40" fill="#ff7a5e"/><circle cy="-24" r="8" fill="${PAPER}"/>`, c.x, c.y);
  const arrow = draw(`<g transform="scale(${r / 150})"><path d="M-94-94A133 133 0 1 1-133 0" fill="none" stroke="${SUN}" stroke-width="15" stroke-linecap="round"/><path d="M-133-32l-26 42h52z" fill="${SUN}"/></g>`, c.x, c.y);
  const count = draw('', 44, 52);
  const need = turn.n * 2 * Math.PI;
  let total = 0;
  let angle = 0;
  let touched = -9999;
  spins(play, c, (by) => {
    total = Math.max(0, total + by);
    angle += (by * 180) / Math.PI;
    touched = performance.now();
    if (total >= need) end('win');
  });
  let shown = -1;
  each((at, dt) => {
    // The glue pushes it back open when nobody turns.
    if (performance.now() - touched > 160 && total > 0) {
      total = Math.max(0, total - dt * 0.0016);
      angle -= dt * 0.09;
    }
    const left = 1 - total / need;
    cap.to(c.x, c.y + (1 - left) * 16, angle, 1.12 - (1 - left) * 0.14);
    arrow.to(c.x, c.y, (at / 14) % 360);
    drips.alpha = left;
    puddle.to(w / 2, 352, 0, 0.2 + (at / ms) * 0.95);
    const turns = Math.max(1, Math.ceil(left * turn.n));
    if (turns === shown) return;
    shown = turns;
    count.html = words(0, 14, 44, String(turns), TOMATO);
  });
};

const bulbs: Minigame = ({ turn, w, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#26305a') + band(w, 350, 50, '#fff'));
  const gap = Math.min(w / 2, 220);
  const spots = [[-0.5, 118], [0.5, 142], [-0.5, 272], [0.5, 294]].map(([x, y]) => ({ x: w / 2 + x * gap, y }));
  const used = turn.n === 3 ? spots.filter((_, i) => i !== Math.floor(random(1) * 4)) : spots;
  draw(`<path d="M-20 40Q${w / 2} 84 ${w + 20} 56M-20 196Q${w / 2} 240 ${w + 20} 212" fill="none" stroke="#1d5a3a" stroke-width="9"/>`);
  const need = 1.2 * 2 * Math.PI;
  const colors = [SUN, TOMATO, MINT, SKY];
  const all = used.map((s, i) => {
    draw(`<path d="M0-76v26" stroke="#1d5a3a" stroke-width="8"/>` + box(-17, -58, 34, 24, '#1d5a3a', 'rx="6"'), s.x, s.y);
    const bulb = (on: boolean) => `${on ? `<circle cy="14" r="58" fill="${colors[i]}" opacity=".35"/>` : ''}${box(-13, -36, 26, 24, '#8d9aa5', 'rx="4"')}<circle cy="14" r="32" fill="${on ? colors[i] : '#5b6786'}"/><path d="M-16 6q4-10 14-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    return { ...s, turned: 0, done: false, bulb, el: draw(bulb(false), s.x, s.y + 16), ring: draw(`<path d="M-46-20A50 50 0 1 1-50 6" fill="none" stroke="${PAPER}" stroke-width="7" stroke-linecap="round"/><path d="M-50-10l-12 20h24z" fill="${PAPER}"/>`, s.x, s.y + 14) };
  });
  let held: { o: (typeof all)[number]; last: number | undefined } | undefined;
  touch({
    down(p) {
      const o = all.filter((one) => !one.done).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      held = o && Math.hypot(o.x - p.x, o.y - p.y) < 90 ? { o, last: undefined } : undefined;
    },
    move(p) {
      if (!held || held.o.done) return;
      const { o } = held;
      if (Math.hypot(p.x - o.x, p.y - o.y - 14) < 13) return;
      const now = Math.atan2(p.y - o.y - 14, p.x - o.x);
      const by = held.last === undefined ? 0 : now - held.last;
      held.last = now;
      o.turned = Math.max(0, o.turned + (by > Math.PI ? by - 2 * Math.PI : by < -Math.PI ? by + 2 * Math.PI : by));
      if (o.turned < need) return;
      o.done = true;
      o.el.html = o.bulb(true);
      o.ring.shown = false;
      if (all.every((one) => one.done)) end('win');
    },
    up: () => (held = undefined),
  });
  each((at) => all.forEach((o) => {
    o.el.to(o.x, o.y + 16 * (1 - o.turned / need), o.done ? 0 : Math.sin(o.turned * 2) * 10);
    if (!o.done) o.ring.to(o.x, o.y + 14, (at / 8) % 360);
  }));
};

const bicycle: Minigame = (play) => {
  const { turn, w, end, each, draw, person, random } = play;
  const x = w / 2;
  draw(band(w, 0, H, '#a7dcff') + band(w, 300, 100, '#8d9aa5'));
  const me = person(140, x, 196);
  const far = Math.min(w / 2 - 42, 180);
  const real = [
    { art: IDEA.bikehelmet, to: { x, y: 112 }, size: 1.12 }, { art: IDEA.pads, to: { x, y: 272 }, size: 0.9 },
    { art: IDEA.gloves, to: { x, y: 212 }, size: 1.15 }, { art: IDEA.shoe, to: { x, y: 336 }, size: 0.9 },
  ].slice(0, turn.n);
  const wrong = [{ art: IDEA.salmon, size: 0.9 }, { art: IDEA.cheese, size: 0.8 }].slice(0, turn.level < 3 ? 1 : 2);
  const homes = [[-1, 62], [1, 62], [-1, 200], [1, 200], [-1, 338], [1, 338]].map(([side, y]) => ({ x: x + side * far, y })).sort((a, b) => random(a.y + (a.x > x ? 1 : 0)) - random(b.y + (b.x > x ? 1 : 0)));
  const marks = real.map((o) => draw(`<circle r="26" fill="${PAPER}" opacity=".3"/><circle r="26" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="8 8"/>`, o.to.x, o.to.y));
  const right = real.map((o, i): Piece => ({ el: draw(o.art, homes[i].x, homes[i].y, 0.72), home: homes[i], fits: within(o.to, 40) }));
  const others = wrong.map((o, i): Piece => {
    const home = homes[real.length + i];
    return {
      el: draw(o.art, home.x, home.y, 0.72), home,
      fits(p) {
        if (Math.abs(p.x - x) < 50 && p.y > 90 && p.y < 330) end('fail');
        return undefined;
      },
    };
  });
  carry(play, [...right, ...others], (piece) => {
    const i = right.indexOf(piece);
    marks[i].shown = false;
    piece.el.to(real[i].to.x, real[i].to.y, 0, real[i].size);
    if (right.every((o) => o.done)) end('win');
  });
  each((at) => {
    me.to(x, 196, Math.sin(at / 160) * 2);
    [...right, ...others].forEach((o, i) => !o.done && o.held === undefined && o.el.to(o.home.x, o.home.y, Math.sin(at / 140 + i * 2) * 8));
  });
};

const badge: Minigame = (play) => {
  const { w, draw } = play;
  const c = { x: w / 2, y: 206 };
  const r = Math.min(w / 2 - 30, 160);
  draw(band(w, 0, H, '#e9e2d0') + Array.from({ length: 12 }, (_, i) => band(w, i * 36, 3, '#d9cdb4')).join('') + `<circle cx="${c.x}" cy="${c.y}" r="${r + 22}" fill="#3f7fb8"/>`);
  const corner = (i: number): Point => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const far = i % 2 ? r * 0.5 : r;
    return { x: c.x + Math.cos(a) * far, y: c.y + Math.sin(a) * far };
  };
  const points = Array.from({ length: 101 }, (_, k) => {
    const from = corner(Math.floor(k / 10));
    const to = corner(Math.floor(k / 10) + 1);
    return { x: from.x + ((to.x - from.x) * (k % 10)) / 10, y: from.y + ((to.y - from.y) * (k % 10)) / 10 };
  });
  draw(`<path d="M${points.map((p) => `${p.x} ${p.y}`).join('L')}z" fill="${SUN}"/>`);
  trace(play, points, { art: `<path d="M0 0l10-72q8-12 14 0L4 4z" fill="#8d9aa5" stroke="${INK}" stroke-width="3"/><path d="M18-74q30-20 50 6" fill="none" stroke="${TOMATO}" stroke-width="5"/>`, size: 1, turned: 0, dy: 0, color: TOMATO, width: 9 });
};

const knife: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  const y = 226;
  const long = Math.min(w - 40, 460);
  const left = w / 2 - long / 2;
  draw(band(w, 0, H, '#cdeff5') + band(w, 120, 280, '#d98a3a') + box(left - 14, 140, long + 28, 176, '#f0c27a', 'rx="22"'));
  draw(`<path d="M${left + long - 10} ${y - 20}q30-44 44-30-6 18-14 26 20-8 26 4-10 18-30 20 22 6 20 20-22 8-46-14z" fill="#5aa04a"/><path d="M${left} ${y}q10-26 60-34H${left + long - 14}q18 34 0 68H${left + 60}q-50-8-60-34z" fill="#ff9a2e"/>`);
  const gap = (long - 50) / turn.n;
  const marks = Array.from({ length: turn.n }, (_, i) => {
    const x = left + 40 + gap * (i + 0.5);
    return { x, cut: false, el: draw(`<path d="M0-52V52" stroke="${INK}" stroke-width="6" stroke-dasharray="11 9"/>`, x, y) };
  });
  const paw = draw(`<path d="M-24-190h48V-26h-48z" fill="#8a5a3a"/><ellipse rx="36" ry="33" fill="#8a5a3a"/><path d="M-20 24v12M0 28v13M20 24v12" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/>`, 0, 0);
  const blade = draw(`<g transform="rotate(-90) translate(0 20)">${IDEA.cleaver}</g>`, -2000, 0, 1.2);
  const pace = between(ms * 0.5, 2300, 3600);
  const from = random(1) * 6;
  let last: Point | undefined;
  touch({
    down(p) {
      last = p;
      blade.to(p.x, p.y);
    },
    move(p) {
      const before = last ?? p;
      last = p;
      blade.to(p.x, p.y);
      if (before.y >= y || p.y < y) return;
      const x = before.x + ((p.x - before.x) * (y - before.y)) / Math.max(1, p.y - before.y);
      if (Math.abs(x - paw.x) < 44) {
        end('fail');
        return;
      }
      const mark = marks.find((m) => !m.cut && Math.abs(m.x - x) < Math.max(20, gap / 2));
      if (!mark) return;
      mark.cut = true;
      mark.el.html = box(-7, -40, 14, 80, '#f0c27a');
      if (marks.every((m) => m.cut)) end('win');
    },
    up() {
      last = undefined;
      blade.to(-2000, 0);
    },
  });
  each((at) => {
    const t = Math.sin((at / pace) * 2 * Math.PI + from);
    paw.to(w / 2 + t * (long / 2 - 10), y - 22 + Math.sin(at / 90) * 4, t * -5);
  });
};

export const CHORES = { heavy, turkey, wetpaint, tiptoe, spikes, ghosts, petals, hare, screws, gluecap, bulbs, bicycle, badge, knife };
