import { STREAK, type Challenge, type FivePhone, type Result, type Way } from '../../games/five/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replay } from '../lib/dom.ts';
import { ART, drawItem } from '../lib/five.ts';
import { introScreen, podiumScreen } from './common.ts';
import type { Screen } from './main.ts';
import './five.css';

const data = (s: PhoneState) => s.view.data as FivePhone;

interface Play {
  arena: HTMLElement;
  challenge: Challenge;
  /** The time for this challenge. */
  ms: number;
  end(result: Result): void;
  /** Calls `fn` on every frame until the challenge is over, with the ms since it began. */
  each(fn: (at: number) => void): void;
}

const random = (seed: number, i: number) => {
  const x = Math.sin((seed * 999 + i) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** Where a touch is inside the arena, from 0 to 1. */
const spot = (arena: HTMLElement, e: PointerEvent) => {
  const box = arena.getBoundingClientRect();
  return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
};

function drag(arena: HTMLElement, move: (at: { x: number; y: number }) => void, up?: () => void) {
  arena.addEventListener('pointerdown', (e) => {
    arena.setPointerCapture(e.pointerId);
    move(spot(arena, e));
  });
  arena.addEventListener('pointermove', (e) => arena.hasPointerCapture(e.pointerId) && move(spot(arena, e)));
  if (up) for (const kind of ['pointerup', 'pointercancel']) arena.addEventListener(kind, up);
}

function pick({ arena, challenge, end, each }: Play) {
  const { items = [], right = [], ordered, moving, puzzle, peek, seed } = challenge;
  const board = h('div.five-items', { 'data-count': items.length > 6 ? 'many' : 'few' });
  const left = [...right];
  const words = items.some((item) => (drawItem(item).text ?? '').length > 3);
  const buttons = items.map((item, i) => {
    const { html, text, style = '', bare } = drawItem(item);
    const el = h('button.five-item', { class: `five-item ${bare ? 'bare' : ''} ${words ? 'word' : ''}`, style, html }, text);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (el.classList.contains('hit')) return;
      // Twins, such as the two E of BEE, can be tapped in any order.
      const at = ordered ? (items[left[0]] === item ? 0 : -1) : left.indexOf(i);
      if (at < 0) {
        el.classList.add('miss');
        end('fail');
        return;
      }
      left.splice(at, 1);
      el.classList.add('hit');
      if (!left.length) end('win');
    });
    return el;
  });
  const show = () => {
    if (puzzle?.startsWith('sheep:')) {
      arena.append(h('div.five-flock', {}, ...Array.from({ length: Number(puzzle.slice(6)) }, () => h('i', { html: ART.sheep }))));
    } else if (puzzle) arena.append(h('div.five-puzzle.display', {}, puzzle));
    arena.append(board);
  };
  if (moving) {
    board.classList.add('moving');
    board.append(...buttons);
    each((at) => buttons.forEach((b, i) => {
      const x = 0.5 + 0.34 * Math.sin(at / (1100 + 500 * random(seed, i)) + random(seed, i + 20) * 7);
      const y = 0.5 + 0.36 * Math.sin(at / (900 + 500 * random(seed, i + 40)) + random(seed, i + 60) * 7);
      b.style.left = `${x * 100}%`;
      b.style.top = `${y * 100}%`;
    }));
  } else board.append(...buttons);
  if (!peek) {
    show();
    return;
  }
  const look = h('div.five-peek', { html: drawItem(peek).html });
  arena.append(look);
  setTimeout(() => {
    look.remove();
    show();
  }, 1100);
}

function target({ arena, challenge, end }: Play) {
  let left = challenge.n!;
  const el = h('button.five-target', { html: ART.target });
  const place = () => {
    el.style.left = `${12 + random(challenge.seed, left) * 76}%`;
    el.style.top = `${14 + random(challenge.seed, left + 30) * 72}%`;
    replay(el, 'fresh');
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (--left) place();
    else end('win');
  });
  place();
  arena.append(el);
}

function dodge({ arena, end }: Play) {
  arena.append(h('div.five-red.display', {}, 'Touch me'));
  arena.addEventListener('pointerdown', () => end('fail'));
}

const ARROWS = { left: 180, right: 0, up: -90, down: 90 };
function swipe({ arena, challenge, end }: Play) {
  const way = challenge.direction!;
  arena.append(h('div.five-arrow', { html: `<svg viewBox="0 0 100 100" style="transform:rotate(${ARROWS[way]}deg)"><path d="M8 36h44V12l40 38-40 38V64H8z" fill="#ffc63a"/></svg>` }));
  let from: { x: number; y: number } | undefined;
  arena.addEventListener('pointerdown', (e) => {
    arena.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY };
  });
  arena.addEventListener('pointermove', (e) => {
    if (!from) return;
    const x = e.clientX - from.x;
    const y = e.clientY - from.y;
    if (Math.hypot(x, y) < 50) return;
    from = undefined;
    const went = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    end(went === way ? 'win' : 'fail');
  });
}

function hold({ arena, challenge, ms, end, each }: Play) {
  const fill = h('i');
  const button = h('div.five-hold.display', {}, fill, h('span', {}, 'Hold'));
  arena.append(button);
  const need = Math.min(challenge.n! * 1000, ms * 0.5);
  let since = 0;
  arena.addEventListener('pointerdown', (e) => {
    arena.setPointerCapture(e.pointerId);
    since = performance.now();
    button.classList.add('down');
  });
  const release = () => {
    if (since) end('fail');
  };
  arena.addEventListener('pointerup', release);
  arena.addEventListener('pointercancel', release);
  each(() => {
    if (!since) return;
    const done = (performance.now() - since) / need;
    fill.style.transform = `scaleX(${Math.min(1, done)})`;
    if (done >= 1) end('win');
  });
}

function mash({ arena, challenge, end }: Play) {
  let taps = 0;
  const balloon = h('div.five-pump', { html: ART.balloon });
  const grow = () => (balloon.style.transform = `scale(${0.3 + (0.7 * taps) / challenge.n!})`);
  arena.append(balloon, h('div.five-hint', {}, 'Tap, tap, tap!'));
  grow();
  arena.addEventListener('pointerdown', () => {
    taps++;
    grow();
    if (taps >= challenge.n!) end('win');
  });
}

function fallingCake({ arena, challenge, ms, end, each }: Play) {
  const cake = h('div.five-cake', { html: ART.cake });
  const plate = h('div.five-plate', { html: ART.plate });
  arena.append(cake, plate);
  let at = 0.5;
  const goal = random(challenge.seed, 1) < 0.5 ? 0.12 + random(challenge.seed, 2) * 0.2 : 0.68 + random(challenge.seed, 2) * 0.2;
  const sway = 0.1 * (random(challenge.seed, 3) - 0.5);
  const move = (x: number) => {
    at = between(x, 0.1, 0.9);
    plate.style.left = `${at * 100}%`;
  };
  move(at);
  drag(arena, (p) => move(p.x));
  each((now) => {
    const t = now / (ms * 0.8);
    const x = goal + sway * Math.sin(t * 9);
    cake.style.left = `${x * 100}%`;
    cake.style.top = `${t * 84}%`;
    if (t >= 1) end(Math.abs(x - at) < 0.16 ? 'win' : 'fail');
  });
}

function waitForGreen({ arena, challenge, ms, end }: Play) {
  const light = h('div.five-light.display', {}, 'Wait');
  arena.append(light);
  let green = false;
  setTimeout(() => {
    green = true;
    light.classList.add('green');
    light.textContent = 'Now!';
  }, ms * challenge.n!);
  arena.addEventListener('pointerdown', () => end(green ? 'win' : 'fail'));
}

const RUB = { across: 6, down: 5 };
function rub({ arena, end }: Play) {
  const cells = Array.from({ length: RUB.across * RUB.down }, () => h('i'));
  arena.append(h('div.five-window', {}, ...cells));
  let clean = 0;
  drag(arena, ({ x, y }) => {
    for (const [dx, dy] of [[0, 0], [0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) {
      const column = Math.floor((x + dx) * RUB.across);
      const row = Math.floor((y + dy) * RUB.down);
      if (column < 0 || row < 0 || column >= RUB.across || row >= RUB.down) continue;
      const cell = cells[row * RUB.across + column];
      if (cell.className) continue;
      cell.className = 'clean';
      clean++;
    }
    if (clean >= cells.length * 0.85) end('win');
  });
}

function slide({ arena, end }: Play) {
  const knob = h('b');
  arena.append(h('div.five-bolt', {}, knob));
  let holding = false;
  let at = 0;
  const move = (x: number) => {
    at = between((x - 0.14) / 0.72, 0, 1);
    knob.style.left = `${at * 78}%`;
  };
  arena.addEventListener('pointerdown', (e) => {
    arena.setPointerCapture(e.pointerId);
    holding = spot(arena, e).x < 0.4;
  });
  arena.addEventListener('pointermove', (e) => {
    if (!holding) return;
    move(spot(arena, e).x);
    if (at >= 0.97) end('win');
  });
  arena.addEventListener('pointerup', () => {
    holding = false;
    move(0);
  });
}

function stopBar({ arena, challenge, end, each }: Play) {
  const hand = h('i');
  arena.append(h('div.five-meter', {}, h('b'), hand), h('div.five-hint', {}, 'Tap to stop it'));
  let at = 0;
  const speed = 620 + random(challenge.seed, 5) * 200;
  each((now) => {
    const t = (now / speed) % 2;
    at = t < 1 ? t : 2 - t;
    hand.style.left = `${at * 100}%`;
  });
  arena.addEventListener('pointerdown', () => end(Math.abs(at - 0.5) < 0.12 ? 'win' : 'fail'));
}

const LANES = [0.2, 0.5, 0.8];
const CAR_AT = 0.8;
function steer({ arena, challenge, ms, end, each }: Play) {
  const car = h('div.five-car', { html: ART.car });
  let lane = 1;
  const place = () => (car.style.left = `${LANES[lane] * 100}%`);
  const rocks = [0, 1, 2].map((i) => ({ lane: i === 0 ? 1 : Math.floor(random(challenge.seed, i) * 3), at: 0.25 + i * 0.22, el: h('div.five-rock', { html: ART.rock }) }));
  arena.append(h('div.five-road'), ...rocks.map((r) => r.el), car);
  place();
  drag(arena, ({ x }) => {
    lane = between(Math.floor(x * 3), 0, 2);
    place();
  });
  each((now) => {
    const t = now / ms;
    for (const r of rocks) {
      const y = CAR_AT + (t - r.at) * 3.2;
      r.el.style.left = `${LANES[r.lane] * 100}%`;
      r.el.style.top = `${y * 100}%`;
      if (r.lane === lane && Math.abs(y - CAR_AT) < 0.13) end('fail');
    }
  });
}

const WAYS: Record<Way, (play: Play) => void> = {
  pick, target, dodge, swipe, hold, mash, catch: fallingCake, wait: waitForGreen, rub, slide, stop: stopBar, steer,
};
/** Here, doing nothing wrong until the end is enough. */
const SURVIVE: Way[] = ['dodge', 'steer'];

const lives = (n: number) => h('div.five-lives', {}, ...Array.from({ length: n }, () => h('i', { html: ART.heart })));

const ready: Screen = (root, first) => {
  const d = data(first);
  document.body.classList.add('full');
  root.append(h('div.five-ready', {}, h('div.display', {}, d.challenge.text),
    d.lives ? lives(d.lives) : h('p', {}, d.canReturn ? `You are out. Win ${STREAK - (d.streak ?? 0)} in a row to come back!` : 'You are out, but play on')));
};

/** Shows a challenge with its burning fuse, and calls `finished` once with the result. Other games may use it too. */
export function playChallenge(root: HTMLElement, challenge: Challenge, ms: number, finished: (result: Result) => void) {
  const fill = h('i');
  const arena = h('div.five-arena', { 'data-way': challenge.way });
  root.append(h('div.five-fuse', {}, fill), h('div.five-text', {}, challenge.text), arena);
  const start = performance.now();
  let over = false;
  const frames: ((at: number) => void)[] = [];
  const end = (outcome: Result) => {
    if (over) return;
    over = true;
    finished(outcome);
    if (outcome === 'fail') navigator.vibrate?.(120);
    arena.append(h('div.five-verdict.display', { class: `five-verdict display ${outcome}` }, outcome === 'win' ? 'Yes!' : 'No!'));
  };
  WAYS[challenge.way]({ arena, challenge, ms, end, each: (fn) => void frames.push(fn) });
  const frame = () => {
    if (over || !root.isConnected) return;
    const at = performance.now() - start;
    fill.style.transform = `scaleX(${Math.max(0, 1 - at / ms)})`;
    for (const fn of frames) fn(at);
    if (at >= ms) end(SURVIVE.includes(challenge.way) ? 'win' : 'fail');
    requestAnimationFrame(frame);
  };
  frame();
}

const play: Screen = (root, first, ctx) => {
  const { challenge, ms, result } = data(first);
  document.body.classList.add('full');
  if (result) root.append(h('div.five-text', {}, challenge.text), h('div.five-arena', {}, h('p.lead', {}, 'Look at the TV')));
  else playChallenge(root, challenge, ms, (outcome) => ctx.act('result', outcome));
};

const ended: Screen = (root, first) => {
  const d = data(first);
  document.body.classList.add('full');
  root.append(h('div.five-ready', { class: `five-ready ${d.result}` }, h('div.display', {}, d.result === 'win' ? 'Well done' : 'Too bad'),
    d.lives ? lives(d.lives) : h('p', {}, d.canReturn && d.streak ? `${d.streak} of ${STREAK} to come back` : 'You are out')));
};

export const fiveScreens: Record<string, Screen> = {
  'five:intro': introScreen,
  'five:ready': ready,
  'five:play': play,
  'five:result': ended,
  'five:final': podiumScreen('Fastest thumbs in the room'),
};
