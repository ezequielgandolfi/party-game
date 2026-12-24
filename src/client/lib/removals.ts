import { ABYSS, DROP_GAP, quarter, RATE, type Pose } from '../../games/removals/physics.ts';
import { extent, PIECES, SOLIDS, type PieceId } from '../../games/removals/pieces.ts';
import type { FallView, LiftView } from '../../games/removals/view.ts';
import { h } from './dom.ts';
import './removals.css';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const WOOD = '#a0622d';
const DARK = '#6e4220';
const GOLD = '#ffc63a';
const RED = '#f2553d';
const PLUM = '#7a4fa3';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';

const r = (x: number, y: number, w: number, h: number, fill: string, rx = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const o = (cx: number, cy: number, rx: number, fill: string, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const p = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const flat = (...parts: string[]) => `<g stroke="none">${parts.join('')}</g>`;
const face = (x: number, y: number) => flat(o(x - 7, y, 3, INK), o(x + 7, y, 3, INK));

/** The outlines are the shapes of `PIECES`, so things touch where they seem to touch. */
const ART: Record<PieceId, string> = {
  sofa: r(16, 2, 138, 60, PLUM, 12) + p('M85 4v36') + r(2, 28, 28, 50, '#935fc0', 10) + r(140, 28, 28, 50, '#935fc0', 10) + r(28, 42, 114, 36, '#935fc0', 6) + p('M85 42v22'),
  armchair: r(2, 2, 25, 96, MINT, 9) + r(2, 50, 86, 48, '#2fa584', 9) + r(26, 50, 62, 18, MINT, 8) + p('M34 84h44'),
  fridge: r(2, 2, 66, 146, '#dfeaf2', 9) + p('M2 52h66M14 24v16M14 64v26') + flat(r(42, 66, 14, 14, RED, 2), r(34, 84, 12, 12, GOLD, 2), o(52, 102, 6, MINT)),
  wardrobe: r(8, 12, 88, 136, WOOD) + r(2, 2, 100, 14, DARK) + p('M52 18v110M8 128h88') + r(18, 28, 24, 88, '#b97a3e') + r(62, 28, 24, 88, '#b97a3e') + flat(o(46, 76, 3, GOLD), o(58, 76, 3, GOLD)),
  clock: p('M25 2L44 21V120L48 129V163H2V129L6 120V21z', DARK) + o(25, 36, 16, PAPER) + p('M25 36V26M25 36l7 4') + r(14, 62, 22, 54, '#3a2214') + p('M25 62v34') + o(25, 100, 8, GOLD),
  piano: r(2, 2, 48, 106, INK, 5) + r(2, 54, 91, 20, INK, 4) + r(82, 72, 9, 26, INK, 2) + r(2, 98, 91, 10, INK, 3) + flat(r(44, 57, 46, 7, PAPER, 1), r(10, 12, 32, 34, '#3a3458'), r(10, 78, 32, 14, '#3a3458'), r(52, 57, 3, 5, INK, 0), r(60, 57, 3, 5, INK, 0), r(72, 57, 3, 5, INK, 0), r(80, 57, 3, 5, INK, 0)),
  bath: p('M7 10H153L137 60H23z', PAPER) + r(2, 2, 156, 11, '#fff', 6) + p('M30 60l-6 8M130 60l6 8') + r(24, 59, 112, 9, GOLD) + flat(o(50, 34, 6, SKY), o(70, 26, 4, SKY), o(62, 44, 4, SKY)),
  toilet: r(2, 2, 25, 55, '#fff', 5) + r(2, 44, 68, 14, PAPER, 7) + p('M10 58h50L47 90H10z', '#fff') + p('M8 14h12') + p('M22 74h22'),
  table: r(2, 2, 146, 11, WOOD) + r(10, 13, 10, 61, DARK, 2) + r(130, 13, 10, 61, DARK, 2),
  chair: r(2, 2, 7, 96, DARK, 3) + r(43, 56, 7, 42, DARK, 3) + r(2, 49, 48, 10, RED),
  lamp: r(27, 40, 6, 100, DARK, 2) + p('M15 2H45L58 41H2z', GOLD) + r(10, 140, 40, 8, DARK) + p('M42 42v18') + flat(o(42, 62, 3, INK)),
  mattress: r(2, 2, 176, 24, PAPER, 10) + p('M4 14h172') + `<g opacity=".4">${p('M30 4v20M60 4v20M90 4v20M120 4v20M150 4v20')}</g>`,
  safe: r(2, 2, 74, 74, '#5b6b7d', 6) + r(12, 12, 54, 54, '#74879b') + o(39, 39, 14, GOLD) + p('M39 28v22M28 39h22'),
  ball: o(42, 42, 40, RED) + p('M4 42q38 18 76 0M42 2q18 40 0 80M42 2q-18 40 0 80'),
  aquarium: r(2, 2, 116, 68, '#a9e4f5', 5) + flat(r(5, 14, 110, 53, SKY, 3), r(5, 58, 110, 9, GOLD, 3)) + p('M36 34q16-14 30 0-14 14-30 0l-12-9v18z', RED) + flat(o(58, 32, 2.5, INK)) + p('M92 58q-8-10 0-18t0-16', 'none'),
  cactus: r(32, 2, 18, 88, '#3b9b56', 9) + p('M8 18q6-2 6 4v22h18v14H8q-6 0-6-6V24q0-6 6-6z', '#3b9b56') + p('M76 28q-4-2-4 4v26H50v12h26q6 0 6-6V34q0-6-6-6z', '#3b9b56') + p('M18 88h46l-7 40H25z', '#c9663a') + face(41, 28) + p('M36 38h10'),
  moose: p('M46 32H8Q2 32 2 24V2h10v24h34zM84 32h38q6 0 6-8V2h-10v24H84z', '#e2c48a') + p('M44 28h42l-6 74H50z', '#8a5a34') + face(65, 50) + o(65, 84, 14, '#6e4220', 10) + flat(o(60, 84, 2.5, INK), o(70, 84, 2.5, INK)),
  cannon: p('M6 36L133 3l5 20L12 60z', '#4a5262') + p('M112 8l5 20') + o(46, 48, 32, WOOD) + p('M46 18v60M16 48h60') + o(46, 48, 8, GOLD),
  trunk: p('M15 2h82l13 17v45H2V19z', '#8a5a34') + p('M2 28h108M28 4v60M84 4v60') + r(48, 22, 16, 16, GOLD),
  bed: r(2, 2, 10, 76, DARK) + r(164, 22, 10, 56, DARK) + r(10, 36, 156, 24, PAPER, 6) + r(56, 36, 110, 24, SKY, 6) + r(14, 30, 34, 14, '#fff', 6),
  ladder: p('M26 12L2 124h10L38 12zM58 12l24 112H72L46 12z', GOLD) + r(26, 2, 32, 11, RED) + r(15, 71, 54, 8, '#e0a51c') + p('M22 34h40', 'none'),
  gnome: p('M8 40h38l6 24v32H2V64z', '#2f7fd6') + p('M10 44q17 48 34 0z', '#fff') + o(27, 47, 10, '#ffd2a8', 8) + p('M27 2L45 41H9z', RED) + face(27, 46) + r(2, 80, 50, 8, INK, 2),
  tv: r(14, 64, 66, 12, INK) + r(2, 2, 90, 66, DARK, 8) + r(10, 10, 58, 50, '#2b3f58', 10) + p('M20 24l10-6') + flat(o(80, 20, 5, GOLD), o(80, 36, 5, GOLD)) + p('M76 48h8M76 54h8'),
  surfboard: p('M4 10Q12 2 28 2H160q18 0 28 8-10 8-28 8H28Q12 18 4 10z', MINT) + p('M4 10h184') + flat(p('M60 3h16l-8 14H52zM84 3h8l-8 14h-8z', PAPER)),
  jukebox: p('M21 2h40l19 25v101H2V27z', RED) + p('M27 14h28l12 18H15z', GOLD) + r(14, 40, 54, 34, PAPER) + p('M14 57h54M41 40v34') + r(14, 84, 54, 36, '#8f2a22') + p('M28 84v36M41 84v36M54 84v36'),
  bust: p('M24 42h16v10q22 2 22 12H2q0-10 22-12z', '#c9cfd8') + o(32, 24, 22, '#dfe4ea') + r(14, 63, 36, 25, '#9aa4b2') + face(32, 22) + p('M26 33h12') + p('M12 18q20-16 40 0', 'none') + flat(r(20, 72, 24, 6, GOLD, 2)),
};

export const pieceArt = (id: PieceId, pad = 0) => {
  const { w, h: high } = PIECES[id];
  return `<svg viewBox="${-pad} ${-pad} ${w + 2 * pad} ${high + 2 * pad}" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${ART[id]}</g></svg>`;
};

function pieceEl(id: PieceId, cls = '') {
  const { w, h: high } = PIECES[id];
  const { x, y } = SOLIDS[id].centre;
  return h('div', { class: `removals-piece ${cls}`, style: `width:${w}px;height:${high}px;left:${-x}px;top:${-y}px;transform-origin:${x}px ${y}px`, html: pieceArt(id) });
}
const put = (el: HTMLElement, x: number, y: number, a: number) => {
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a.toFixed(3)}rad)`;
};

interface LiftOptions {
  onKnock?(hard: number): void;
  onBreak?(): void;
}

/** A lift with its pile, which plays each fall once. Call `size` before the first `set`. */
export function liftView({ onKnock, onBreak }: LiftOptions = {}) {
  const pile = h('div.removals-pile');
  const beam = h('i.removals-beam');
  const ghostBox = h('div.removals-hand', {}, beam);
  const platform = h('div.removals-platform', {}, h('i'), h('i'));
  const world = h('div.removals-world', {}, platform, ghostBox, pile);
  const el = h('div.removals-lift', {}, world);
  let [width, height, below, seen] = [100, 100, 20, 9999];
  let lift: LiftView | undefined;
  let shown = 0;
  let still = '';
  let held: { id: PieceId; el: HTMLElement } | undefined;
  let aim = { x: 0, turn: 0 };

  const top = () => lift!.height;
  const handY = () => -top() - DROP_GAP - (held ? extent(held.id, quarter(aim.turn)).bottom : 0);

  function camera() {
    if (!lift) return;
    const reach = held ? extent(held.id, quarter(aim.turn)) : { top: 0, bottom: 0 };
    const highest = top() + (held ? DROP_GAP + reach.bottom - reach.top : 0) + 25;
    const across = lift.width + 90;
    const room = height - below;
    const scale = Math.min(width / across, room / Math.max(260, Math.min(highest, seen)));
    // A close-up keeps the top of the pile in view, and the platform for as long as it fits.
    const down = Math.max(room, highest * scale);
    world.style.transform = `translate(${width / 2}px, ${down}px) scale(${scale})`;
    el.dataset.scale = String(scale);
  }

  function hold() {
    if (!held) return;
    const y = handY();
    put(held.el, aim.x, y, quarter(aim.turn));
    const { left, right, bottom } = extent(held.id, quarter(aim.turn));
    beam.style.transform = `translate(${aim.x + left}px, ${y + bottom}px) scale(${right - left}, ${top() + DROP_GAP + 60})`;
  }

  function play({ n, moves, frames, knocks }: FallView, els: HTMLElement[]) {
    shown = n;
    const start = performance.now();
    const left = [...knocks];
    const falling = new Set(moves.filter(({ at }) => at[at.length - 2] > ABYSS - 60).map((m) => m.piece));
    const frame = () => {
      if (!el.isConnected || shown !== n) return;
      const at = Math.min(frames - 1, ((performance.now() - start) / 1000) * RATE);
      const i = Math.floor(at);
      const j = Math.min(i + 1, frames - 1);
      for (const { piece, at: path } of moves) {
        const [x, y, a] = [0, 1, 2].map((k) => path[i * 3 + k] + (path[j * 3 + k] - path[i * 3 + k]) * (at - i));
        put(els[piece], x, y, a);
        if (y > ABYSS - 60 && falling.delete(piece)) onBreak?.();
      }
      while (left.length && left[0].at <= at + 0.5) {
        const { hard } = left.shift()!;
        onKnock?.(hard);
      }
      if (at < frames - 1) requestAnimationFrame(frame);
    };
    frame();
  }

  function build(poses: Pose[]) {
    const els = poses.map(({ id, x, y, a }) => {
      const one = pieceEl(id);
      put(one, x, y, a);
      return one;
    });
    pile.textContent = '';
    pile.append(...els);
    return els;
  }

  return {
    el,
    /** In pixels, with the free space under the platform, and how many cm of a high pile to show at most. */
    size(w: number, high: number, under: number, most = 9999) {
      [width, height, below, seen] = [w, high, under, most];
      camera();
    },
    get scale() {
      return Number(el.dataset.scale);
    },
    aim(x: number, turn: number) {
      aim = { x, turn };
      hold();
      camera();
    },
    /** With `holding`, the next piece hangs over the pile. */
    set(next: LiftView, holding: boolean) {
      lift = next;
      platform.style.width = `${next.width}px`;
      const id = holding && !next.fall ? next.load[0] : undefined;
      if (held?.id !== id) {
        held?.el.remove();
        held = id && { id, el: pieceEl(id, 'removals-held') };
        aim = { x: 0, turn: 0 };
        if (held) ghostBox.append(held.el);
      }
      beam.hidden = !held;
      if (next.fall) {
        if (next.fall.n !== shown) play(next.fall, build(next.pile));
        still = '';
      } else {
        const key = JSON.stringify(next.pile);
        if (key !== still) build(next.pile);
        still = key;
        shown = 0;
      }
      hold();
      camera();
    },
  };
}
