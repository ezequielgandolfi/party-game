import { CHORES, ROOMS, type Pantry, type RoomId, type Task } from '../../games/gremlin/view.ts';
import { h, replay } from '../lib/dom.ts';

interface Job {
  arena: HTMLElement;
  /** How much there is to do. */
  n: number;
  random(i: number): number;
  win(): void;
  /** Shows how much is done, from 0 to 1. */
  progress(done: number): void;
  /** Calls `fn` on every frame with the seconds since the last one. */
  each(fn: (dt: number, at: number) => void): void;
}
interface At { x: number; y: number }

const INK = '#1d1a2f';
const COLORS = ['#f2553d', '#ffc63a', '#3fc7a0', '#5cb8ff', '#ff8fb8'];
const SHAPES = [
  '<circle cx="50" cy="50" r="30"/>', '<path d="M24 24h52v52H24z"/>', '<path d="M50 16l36 64H14z"/>',
  '<path d="M38 14h24v24h24v24H62v24H38V62H14V38h24z"/>', '<path d="M50 10l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 40l29-3z"/>',
];
const shape = (i: number, fill: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${fill}" stroke="${INK}" stroke-width="6" stroke-linejoin="round">${SHAPES[i]}</g></svg>`;
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const tick = () => navigator.vibrate?.(12);

const spot = (el: HTMLElement, e: PointerEvent): At => {
  const box = el.getBoundingClientRect();
  return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
};

function drag(arena: HTMLElement, { down, move, up }: { down?(at: At): void; move(at: At): void; up?(at: At): void }) {
  arena.addEventListener('pointerdown', (e) => {
    arena.setPointerCapture(e.pointerId);
    down?.(spot(arena, e));
    move(spot(arena, e));
  });
  arena.addEventListener('pointermove', (e) => arena.hasPointerCapture(e.pointerId) && move(spot(arena, e)));
  for (const kind of ['pointerup', 'pointercancel'] as const) arena.addEventListener(kind, (e) => up?.(spot(arena, e)));
}

function order(n: number, random: Job['random'], from = 0) {
  return Array.from({ length: n }, (_, i) => ({ i, at: random(from + i) })).sort((a, b) => a.at - b.at).map((o) => o.i);
}

function wires({ arena, n, random, win, progress }: Job) {
  const right = order(n, random);
  const y = (i: number) => (i + 0.5) / n;
  const lines = h('div.gremlin-wires', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${COLORS.slice(0, n).map((c) => `<path fill="none" stroke="${INK}" stroke-width="17"/><path fill="none" stroke="${c}" stroke-width="11"/>`).join('')}</svg>` });
  const paths = [...lines.querySelectorAll('path')];
  const plugs = Array.from({ length: n }, (_, i) => h('div.gremlin-plug', { style: `left:9%;top:${y(i) * 100}%`, html: shape(i, COLORS[i]) }));
  const sockets = right.map((c, i) => h('div.gremlin-plug.socket', { style: `left:91%;top:${y(i) * 100}%`, html: shape(c, COLORS[c]) }));
  arena.append(lines, ...plugs, ...sockets);
  const draw = (i: number, to?: At) => {
    const d = to ? `M14 ${y(i) * 100}C45 ${y(i) * 100} ${Math.max(20, to.x * 100 - 30)} ${to.y * 100} ${to.x * 100} ${to.y * 100}` : '';
    paths[i * 2].setAttribute('d', d);
    paths[i * 2 + 1].setAttribute('d', d);
  };
  const connected = new Set<number>();
  let held: number | undefined;
  drag(arena, {
    down: (at) => {
      const i = Math.floor(clamp(at.y, 0, 0.999) * n);
      held = at.x < 0.42 && !connected.has(i) ? i : undefined;
    },
    move: (at) => {
      if (held !== undefined) draw(held, { x: clamp(at.x), y: clamp(at.y) });
    },
    up: (at) => {
      if (held === undefined) return;
      const goal = Math.floor(clamp(at.y, 0, 0.999) * n);
      if (at.x > 0.6 && right[goal] === held) {
        connected.add(held);
        draw(held, { x: 0.86, y: y(goal) });
        tick();
        progress(connected.size / n);
        if (connected.size === n) win();
      } else {
        draw(held);
        if (at.x > 0.6) replay(sockets[goal], 'gremlin-no');
      }
      held = undefined;
    },
  });
}

const TURNS = 3;
function bolts({ arena, n, random, win, progress }: Job) {
  const columns = n > 4 ? 3 : 2;
  const numbers = order(n, random);
  let next = 0;
  let turns = 0;
  arena.append(...numbers.map((number, i) => {
    const x = ((i % columns) + 0.5 + (random(i + 20) - 0.5) * 0.3) / columns;
    const y = (Math.floor(i / columns) + 0.5 + (random(i + 40) - 0.5) * 0.24) / Math.ceil(n / columns);
    const head = h('i', { html: `<svg viewBox="-50 -50 100 100"><path d="M-22-40h44l24 40-24 40h-44l-24-40z" fill="#aeb9cf" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M0-38v14" stroke="${INK}" stroke-width="7"/></svg>` });
    const bolt = h('button.gremlin-bolt', { style: `left:${x * 100}%;top:${y * 100}%` }, head, h('b', {}, String(number + 1)));
    bolt.addEventListener('pointerdown', () => {
      if (number < next) return;
      if (number !== next) {
        replay(bolt, 'gremlin-no');
        return;
      }
      turns++;
      tick();
      head.style.transform = `rotate(${turns * 60}deg) scale(${1 - 0.07 * turns})`;
      if (turns < TURNS) return;
      bolt.classList.add('tight');
      turns = 0;
      next++;
      progress(next / n);
      if (next === n) win();
    });
    return bolt;
  }));
}

function valve({ arena, n, random, win, progress, each }: Job) {
  const half = n > 4 ? 0.13 : 0.18;
  const zone = h('i.gremlin-zone', { style: `width:${half * 200}%` });
  const needle = h('i.gremlin-needle');
  const wheel = h('div.gremlin-wheel', { html: `<svg viewBox="-60 -60 120 120"><g fill="none" stroke="${INK}" stroke-width="22"><circle r="42"/><path d="M0-42V42M-36-21l72 42M-36 21l72-42"/></g><g fill="none" stroke="#f2553d" stroke-width="13"><circle r="42"/><path d="M0-42V42M-36-21l72 42M-36 21l72-42"/></g><circle r="13" fill="#ffc63a" stroke="${INK}" stroke-width="5"/></svg>` });
  const gauge = h('div.gremlin-gauge', {}, zone, needle);
  arena.append(gauge, wheel);
  let held = false;
  let at = 0;
  let done = 0;
  let turn = 0;
  drag(arena, { down: () => (held = true), move() {}, up: () => (held = false) });
  each((dt, now) => {
    at = clamp(at + (held ? 0.62 : -0.5) * dt);
    turn += (held ? 200 : -120) * dt;
    const goal = 0.56 + 0.24 * Math.sin(now * 0.8 + random(1) * 6);
    const good = Math.abs(at - goal) < half;
    if (good) done += dt;
    zone.style.left = `${goal * 100}%`;
    needle.style.left = `${at * 100}%`;
    wheel.style.transform = `rotate(${turn}deg)`;
    gauge.classList.toggle('good', good);
    progress(done / n);
    if (done >= n) win();
  });
}

function pump({ arena, n, win, progress }: Job) {
  const handle = h('div.gremlin-handle', { html: `<svg viewBox="0 0 120 300"><path d="M52 40h16v260H52z" fill="#aeb9cf" stroke="${INK}" stroke-width="6"/><rect x="6" y="8" width="108" height="40" rx="20" fill="#f2553d" stroke="${INK}" stroke-width="6"/></svg>` });
  const water = h('div.gremlin-water');
  arena.append(water, h('div.gremlin-barrel'), h('div.gremlin-tube', {}, handle));
  let strokes = 0;
  let down = true;
  drag(arena, { move: ({ y }) => {
    const at = clamp((y - 0.12) / 0.62);
    handle.style.top = `${at * 58}%`;
    if (down ? at < 0.82 : at > 0.18) return;
    down = !down;
    strokes++;
    tick();
    water.style.transform = `scaleY(${1 - strokes / n})`;
    progress(strokes / n);
    if (strokes >= n) win();
  } });
}

const GRID = { across: 8, down: 6 };
function wipe({ arena, n, random, win, progress }: Job) {
  const cells = Array.from({ length: GRID.across * GRID.down }, (_, i) => ({ left: n, last: '', el: h('i', { style: `border-radius:${35 + random(i) * 30}% ${35 + random(i + 50) * 30}%;opacity:1` }) }));
  arena.append(h('div.gremlin-slime', {}, ...cells.map((c) => c.el)));
  const all = cells.length * n;
  let stroke = 0;
  let before = '';
  drag(arena, { down: () => void stroke++, move: ({ x, y }) => {
    const column = Math.floor(x * GRID.across);
    const row = Math.floor(y * GRID.down);
    const now = `${stroke}:${column}:${row}`;
    if (now === before) return;
    before = now;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (column + dx < 0 || column + dx >= GRID.across || row + dy < 0 || row + dy >= GRID.down) continue;
      const cell = cells[(row + dy) * GRID.across + column + dx];
      // One pass of the hand counts once, however many cells it crosses.
      const pass = `${stroke}:${dx < 0 ? 'a' : 'b'}`;
      if (!cell.left || cell.last === pass) continue;
      cell.last = pass;
      cell.left--;
      cell.el.style.opacity = String(cell.left / n);
    }
    const left = cells.reduce((sum, c) => sum + c.left, 0);
    progress(1 - left / all);
    if (left <= all * 0.05) win();
  } });
}

const SOCK = (fill: string) => `<svg viewBox="0 0 100 100"><path d="M30 8h34v46l26 18q10 20-12 22-32 2-48-24z" fill="${fill}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M30 22h34" stroke="${INK}" stroke-width="6"/></svg>`;
const SHIRT = (fill: string) => `<svg viewBox="0 0 100 100"><path d="M34 12q16 12 32 0l28 20-16 20-10-7v45H32V45l-10 7L6 32z" fill="${fill}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg>`;
function sort({ arena, n, random, win, progress }: Job) {
  let done = 0;
  let busy = false;
  const item = h('div.gremlin-cloth');
  const baskets = ['Socks', 'Shirts'].map((name, i) => h('div.gremlin-basket', { style: i ? 'right:0' : 'left:0', html: (i ? SHIRT : SOCK)('#fff6e0') }, h('b', {}, name)));
  arena.append(...baskets, item);
  const side = () => (random(done) < 0.5 ? 0 : 1);
  const next = () => {
    item.innerHTML = (side() ? SHIRT : SOCK)(COLORS[Math.floor(random(done + 60) * COLORS.length)]);
    item.style.transition = 'none';
    item.style.transform = 'translate(-50%, -50%)';
    replay(item, 'gremlin-new');
    busy = false;
  };
  const put = (to: number) => {
    if (busy) return;
    busy = true;
    if (to !== side()) {
      replay(baskets[to], 'gremlin-no');
      setTimeout(next, 650);
      return;
    }
    item.style.transition = 'transform .14s';
    item.style.transform = `translate(${to ? 90 : -190}%, -50%) scale(.6)`;
    tick();
    done++;
    progress(done / n);
    if (done >= n) win();
    else setTimeout(next, 150);
  };
  let from: At | undefined;
  drag(arena, {
    down: (at) => (from = at),
    move: (at) => {
      if (!from || Math.abs(at.x - from.x) < 0.13) return;
      put(at.x > from.x ? 1 : 0);
      from = undefined;
    },
    up: (at) => {
      if (from && Math.abs(at.x - 0.5) > 0.2) put(at.x > 0.5 ? 1 : 0);
      from = undefined;
    },
  });
  next();
}

const TRAY = `<svg viewBox="0 0 200 150"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M46 40h32l-5 66H51z" fill="#bfe6ff"/><path d="M88 20h30v86H88z" fill="#3fc7a0"/><path d="M96 4h14v18H96z" fill="#ffc63a"/><path d="M128 62h36q0 44-18 44t-18-44z" fill="#ff8fb8"/><path d="M8 106h184q-6 18-40 18H48q-34 0-40-18z" fill="#d9a441"/><path d="M84 124h32v22H84z" fill="#e8c39a"/></g></svg>`;
const FASTEST = 0.55;
function tray({ arena, n, win, progress, each }: Job) {
  const el = h('div.gremlin-tray', { html: TRAY });
  const goal = h('div.gremlin-goal', { html: `<svg viewBox="0 0 60 100"><path d="M6 100V30q0-26 24-26t24 26v70z" fill="#ffc63a" stroke="${INK}" stroke-width="6"/><circle cx="42" cy="60" r="5" fill="${INK}"/></svg>` });
  const words = h('div.gremlin-word.display');
  arena.append(goal, el, words);
  let trip = 0;
  let at = 0;
  let finger: number | undefined;
  let offset = 0;
  let tilt = 0;
  let before = 0;
  const left = () => (trip % 2 ? 1 - at : at);
  const place = () => {
    el.style.left = `${12 + left() * 76}%`;
    goal.style.left = trip % 2 ? '0' : 'auto';
    goal.style.right = trip % 2 ? 'auto' : '0';
  };
  const along = (x: number) => { const p = (x - 0.12) / 0.76; return trip % 2 ? 1 - p : p; };
  drag(arena, {
    down: ({ x }) => {
      if (Math.abs(along(x) - at) > 0.25) return;
      offset = along(x) - at;
      finger = at;
    },
    move: ({ x }) => {
      if (finger !== undefined) finger = clamp(along(x) - offset);
    },
    up: () => (finger = undefined),
  });
  each((dt) => {
    if (finger !== undefined) at = finger;
    const speed = (at - before) / Math.max(dt, 0.008);
    before = at;
    tilt += (speed - tilt) * Math.min(1, dt * 6);
    el.style.transform = `translate(-50%, 0) rotate(${clamp(tilt / FASTEST, -1.2, 1.2) * 24 * (trip % 2 ? -1 : 1)}deg)`;
    if (Math.abs(tilt) > FASTEST) {
      finger = undefined;
      at = before = tilt = 0;
      words.textContent = 'Slower!';
      replay(words, 'gremlin-new');
      replay(el, 'gremlin-spill');
      navigator.vibrate?.(60);
    } else if (at >= 0.97) {
      trip++;
      finger = undefined;
      at = before = tilt = 0;
      words.textContent = trip < n ? 'And back!' : '';
      tick();
      if (trip >= n) win();
    }
    progress((trip + at) / n);
    place();
  });
}

const FUSES = 6;
const fuse = (code: number) => {
  const color = COLORS[code % 4];
  const kind = Math.floor(code / 4) % 4;
  const rings = Math.floor(code / 16) % 2;
  return `<svg viewBox="0 0 160 80"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M4 22h28v36H4zM128 22h28v36h-28z" fill="#aeb9cf"/><rect x="28" y="8" width="104" height="64" rx="12" fill="${color}"/>${rings ? '<path d="M42 8v64M118 8v64" stroke-width="7"/>' : ''}</g><svg x="53" y="13" width="54" height="54" viewBox="0 0 100 100"><g fill="#fff6e0" stroke="${INK}" stroke-width="8" stroke-linejoin="round">${SHAPES[kind]}</g></svg></svg>`;
};
function fuses({ arena, n, random, win, progress }: Job) {
  let done = 0;
  let locked = false;
  const wanted = h('div.gremlin-wanted');
  const box = h('div.gremlin-fuses');
  arena.append(wanted, box);
  function next() {
    const base = done * 100;
    const codes = order(32, random, base).slice(0, FUSES);
    // One that is nearly the same, so that a quick look is not enough.
    const goal = codes[0];
    const twin = goal ^ 16;
    if (!codes.includes(twin)) codes[1] = twin;
    wanted.innerHTML = fuse(goal);
    box.textContent = '';
    for (const i of order(FUSES, random, base + 50)) {
      const el = h('button.gremlin-fuse', { html: fuse(codes[i]) });
      el.addEventListener('pointerdown', () => {
        if (locked) return;
        if (codes[i] !== goal) {
          locked = true;
          replay(el, 'gremlin-no');
          setTimeout(() => (locked = false), 700);
          return;
        }
        tick();
        done++;
        progress(done / n);
        if (done >= n) win();
        else next();
      });
      box.append(el);
    }
  }
  next();
}

const STRIPS = 4;
function peel({ arena, n, win, progress }: Job) {
  const potato = h('div.gremlin-potato');
  arena.append(potato);
  let done = 0;
  let strips: { el: SVGElement; way: number }[] = [];
  const next = () => {
    potato.innerHTML = `<svg viewBox="0 0 200 160"><defs><clipPath id="gremlin-potato"><path d="M30 90Q16 30 76 20q30-8 60 6 50 14 46 66-6 52-66 54-72 4-86-56z"/></clipPath></defs>
      <path d="M30 90Q16 30 76 20q30-8 60 6 50 14 46 66-6 52-66 54-72 4-86-56z" fill="#f6dc8a" stroke="${INK}" stroke-width="6"/><g clip-path="url(#gremlin-potato)">${Array.from({ length: STRIPS }, (_, i) =>
        `<g class="gremlin-strip"><path d="M${14 + i * 43} 0q16 80 0 160h46q16-80 0-160z" fill="#9a6a3a" stroke="#6d4724" stroke-width="4"/><circle cx="${40 + i * 43}" cy="${50 + (i % 2) * 40}" r="5" fill="#6d4724"/></g>`).join('')}</g></svg>`;
    strips = [...potato.querySelectorAll<SVGElement>('.gremlin-strip')].map((el) => ({ el, way: 0 }));
    replay(potato, 'gremlin-new');
  };
  let last: At | undefined;
  drag(arena, { down: (at) => (last = at), move: (at) => {
    const box = potato.getBoundingClientRect();
    const own = arena.getBoundingClientRect();
    const x = (own.left + at.x * own.width - box.left) / box.width;
    const strip = strips[Math.floor(clamp((x - 0.09) / 0.84, 0, 0.999) * STRIPS)];
    if (last && strip && x > 0 && x < 1) strip.way += Math.abs(at.y - last.y) * own.height;
    last = at;
    if (!strip || strip.way < box.height * 0.5 || strip.el.classList.contains('off')) return;
    strip.el.classList.add('off');
    tick();
    const off = strips.filter((s) => s.el.classList.contains('off')).length;
    progress((done + off / STRIPS) / n);
    if (off < STRIPS) return;
    done++;
    if (done >= n) win();
    else setTimeout(next, 120);
  } });
  next();
}

const STILL = 1.7;
function listen({ arena, n, random, win, progress, each }: Job) {
  const cup = h('div.gremlin-cup', { html: `<svg viewBox="0 0 100 100"><g stroke="${INK}" stroke-width="6" fill="#bfe6ff"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="24" fill="#e8f6ff"/></g></svg>` });
  const waves = [0, 1, 2].map(() => h('i.gremlin-sound'));
  const words = h('div.gremlin-word.display');
  arena.append(h('div.gremlin-door'), ...waves, cup, words);
  let at = { x: 0.5, y: 0.5 };
  let found = 0;
  let still = 0;
  const goal = () => ({ x: 0.14 + random(found * 2 + 1) * 0.72, y: 0.18 + random(found * 2 + 2) * 0.64 });
  drag(arena, { move: ({ x, y }) => (at = { x: clamp(x, 0.05, 0.95), y: clamp(y, 0.08, 0.92) }) });
  each((dt, now) => {
    const { x, y } = goal();
    const near = clamp(1 - Math.hypot((at.x - x) * 1.1, at.y - y) / 0.75);
    const heard = near > 0.8;
    still = heard ? still + dt : Math.max(0, still - dt * 2);
    cup.style.left = `${at.x * 100}%`;
    cup.style.top = `${at.y * 100}%`;
    waves.forEach((w, i) => {
      w.style.left = cup.style.left;
      w.style.top = cup.style.top;
      const t = (now * 1.4 + i / 3) % 1;
      w.style.transform = `translate(-50%, -50%) scale(${0.6 + t * (0.5 + near * 2.6)})`;
      w.style.opacity = String((1 - t) * near * near);
    });
    words.textContent = heard ? 'Keep still...' : near > 0.6 ? 'Louder!' : near > 0.35 ? 'Mumbling' : 'Silence';
    progress((found + still / STILL) / n);
    if (still < STILL) return;
    still = 0;
    found++;
    tick();
    if (found >= n) win();
  });
}

const JOBS: Record<RoomId | Pantry, (job: Job) => void> = {
  roof: wires, ballroom: fuses, lift: bolts, laundry: sort, kitchen: wipe, lobby: tray, boiler: valve, pool: pump, peel, listen,
};
const TITLES: Record<RoomId | Pantry, string> = {
  ...(Object.fromEntries(Object.entries(ROOMS).map(([id, r]) => [id, r.job])) as Record<RoomId, string>), ...CHORES,
};

/** Shows a repair with its clock, and calls `finished` once. */
export function playTask(root: HTMLElement, task: Task, ms: number, finished: (won: boolean) => void) {
  const fuseFill = h('i');
  const fill = h('i');
  const arena = h('div.gremlin-arena', { 'data-kind': task.kind });
  root.append(h('div.gremlin-clock', {}, fuseFill), h('div.gremlin-job', {}, TITLES[task.kind]), arena, h('div.gremlin-progress', {}, fill));
  const start = performance.now();
  let last = start;
  let over = false;
  const frames: ((dt: number, at: number) => void)[] = [];
  const end = (won: boolean) => {
    if (over) return;
    over = true;
    arena.append(h('div.gremlin-over.display', { class: `gremlin-over display ${won ? 'won' : ''}` }, won ? 'Done!' : 'Too late!'));
    navigator.vibrate?.(40);
    setTimeout(() => finished(won), 800);
  };
  JOBS[task.kind]({
    arena, n: task.n, win: () => end(true), each: (fn) => void frames.push(fn),
    progress: (done) => (fill.style.transform = `scaleX(${clamp(done)})`),
    random: (i) => {
      const x = Math.sin((task.seed * 999 + i + 1) * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    },
  });
  const frame = () => {
    if (over || !root.isConnected) return;
    const now = performance.now();
    fuseFill.style.transform = `scaleX(${Math.max(0, 1 - (now - start) / ms)})`;
    for (const fn of frames) if (!over) fn(Math.min(0.1, (now - last) / 1000), (now - start) / 1000);
    last = now;
    if (now - start >= ms) end(false);
    requestAnimationFrame(frame);
  };
  frame();
}
