import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame, type Play, type Point } from './stage.ts';

const leaks: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#a0672f') + Array.from({ length: 6 }, (_, i) => band(w, i * 70 + 30, 5, '#7a4a1c')).join(''));
  const spots = [[0.24, 0.24], [0.76, 0.34], [0.42, 0.62]];
  const holes = Array.from({ length: turn.n }, (_, i) => {
    const x = w / 2 + (spots[i][0] - 0.5) * Math.min(w, 420) + (random(i) - 0.5) * 30;
    const y = spots[i][1] * H + (random(i + 4) - 0.5) * 30;
    draw(`<circle r="34" fill="${INK}"/><circle r="40" fill="none" stroke="${SUN}" stroke-width="5" stroke-dasharray="9 8"/>`, x, y);
    const jet = draw('<path class="idea-jet" d="M-22 0Q-20-26 0-26T22 0L40 150Q0 172-40 150z" fill="#5cb8ff"/><path d="M-9-4L-16 130M10-4L18 120" stroke="#dff1ff" stroke-width="6" stroke-linecap="round"/>', x, y);
    const plug = draw(`<circle r="38" fill="${MINT}"/>`, x, y);
    return { jet, plug, by: undefined as number | undefined };
  });
  const water = draw(`<path d="M-780 0q30-16 60 0${'t60 0'.repeat(38)}v420H-780z" fill="${SKY}" opacity=".6"/>`, 0, H);
  const meter = draw('', w / 2, 24);
  const need = ms * 0.17;
  let held = 0;
  touch({
    down(p, id, e) {
      const hole = holes.find((o) => o.jet.near(p, 58));
      // A mouse has only one finger, so its plugs stay in.
      if (hole) hole.by = e.pointerType === 'mouse' ? -1 : id;
    },
    move(p, id) {
      const hole = holes.find((o) => o.by === id);
      if (hole && !hole.jet.near(p, 78)) hole.by = undefined;
    },
    up(id) {
      const hole = holes.find((o) => o.by === id);
      if (hole) hole.by = undefined;
    },
  });
  each((at, dt) => {
    for (const o of holes) {
      o.plug.shown = o.by !== undefined;
      o.jet.shown = o.by === undefined;
    }
    held = holes.every((o) => o.by !== undefined) ? held + dt : 0;
    meter.html = box(-100, -10, 200, 20, INK, 'rx="10"') + box(-96, -6, 192 * Math.min(1, held / need), 12, MINT, 'rx="6"');
    water.to(-((at / 20) % 60), H - (at / ms) * 300);
    if (held >= need) end('win');
  });
};

const dive: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const ground = 330;
  const wide = between(w * 0.3, 90, 150) - turn.level * 5;
  const from = 58;
  const pool = w * 0.5 + random(1) * (w * 0.5 - wide / 2 - 14);
  draw(band(w, 0, H, '#a7dcff') + band(w, ground, 70, '#b9b3a6') + box(pool - wide / 2, ground - 8, wide, 56, '#3fb4e0', 'rx="10"') + box(8, 150, 12, 184, '#7f8b95') + box(48, 150, 8, 184, '#7f8b95'));
  const board = draw(box(-50, -6, 106, 12, PAPER, 'rx="6"'), from, 150);
  const mark = draw(`<path d="M0 0l-22-34h44z" fill="${TOMATO}"/>`, 0, 0);
  const me = person(78, from + 14, 106);
  const sweep = ms * 0.27;
  const reach = w - from - 30;
  let since = 0;
  let power = 0;
  let jump: number | undefined;
  touch({
    down: () => jump === undefined && (since = performance.now()),
    up() {
      if (!since || jump !== undefined) return;
      jump = 0;
    },
  });
  each((_, dt) => {
    mark.shown = since > 0;
    if (jump === undefined) {
      const t = since ? ((performance.now() - since) / sweep) % 2 : 0;
      power = t < 1 ? t : 2 - t;
      me.to(from + 14, 106 + power * 22, 0, 1 - power * 0.1);
      board.to(from, 150 + power * 14, power * 10);
      mark.to(from + 30 + power * (reach - 30), ground - 12);
      return;
    }
    jump += dt / 480;
    const goal = from + 30 + power * (reach - 30);
    me.to(from + 14 + (goal - from - 14) * jump, 106 + (ground - 116) * jump - Math.sin(Math.PI * jump) * 110, jump * 540, 0.9);
    if (jump >= 1) end(Math.abs(goal - pool) < wide / 2 ? 'win' : 'fail');
  });
};

const marshmallow: Minigame = ({ turn, w, ms, end, each, touch, draw }) => {
  draw(band(w, 0, H, '#26305a') + band(w, 330, 70, '#2f4a33'));
  const x = w * 0.4;
  const fire = draw(IDEA.fire, x, 300, 1.7);
  const treat = draw('', x, 100, 1.4);
  const zone = [0.52, 0.8 - turn.level * 0.02];
  const tall = 300;
  const top = 50;
  const y = (heat: number) => top + tall * (1 - heat);
  draw(box(w - 62, top, 38, tall, '#5cb8ff', 'rx="8"') + box(w - 62, y(zone[1]), 38, tall * (zone[1] - zone[0]), SUN) + box(w - 62, top, 38, y(zone[1]) - top, TOMATO));
  const needle = draw(`<path d="M-14 0l-26-15v30z" fill="${PAPER}"/><path d="M-14 0h52" stroke="${INK}" stroke-width="7"/>`, w - 62, 0);
  const meter = draw('', x, 24);
  let heat = 0;
  let good = 0;
  let held = false;
  touch({ down: () => (held = true), up: () => (held = false) });
  each((at, dt) => {
    const t = dt / ms;
    heat = between(heat + (held ? 4.6 : -3.6) * t, 0, 1);
    if (heat > zone[0] && heat < zone[1]) good += t;
    needle.to(w - 62, y(heat));
    const color = good < 0.12 ? '#fffaf0' : good < 0.24 ? '#ffe2ae' : '#f0b45e';
    treat.html = IDEA.marshmallow.split('#fffaf0').join(color).replace(/fill="#fff"/, `fill="${color}"`);
    treat.to(x, 84 + heat * 92, 0);
    fire.to(x, 300, 0, 1.6 + heat * 0.35 + Math.sin(at / 60) * 0.04);
    meter.html = box(-90, -10, 180, 20, INK, 'rx="10"') + box(-86, -6, 172 * Math.min(1, good / 0.34), 12, SUN, 'rx="6"');
    if (heat >= 1) end('fail');
    else if (good >= 0.34) end('win');
  });
};

/** Calls `turned` with how far the finger went around the middle, in radians. Clockwise is positive. */
export function spins({ touch }: Play, c: Point, turned: (by: number, angle: number) => void) {
  const angleOf = (p: Point) => Math.atan2(p.y - c.y, p.x - c.x);
  let last: number | undefined;
  touch({
    down: (p) => (last = angleOf(p)),
    move(p) {
      if (last === undefined || Math.hypot(p.x - c.x, p.y - c.y) < 24) return;
      const now = angleOf(p);
      const by = now - last;
      last = now;
      turned(by > Math.PI ? by - 2 * Math.PI : by < -Math.PI ? by + 2 * Math.PI : by, now);
    },
    up: () => (last = undefined),
  });
}

const hammer: Minigame = (play) => {
  const { turn, w, end, each, draw, person } = play;
  const c = { x: w / 2, y: 210 };
  const arm = Math.min(w / 2 - 40, 130);
  draw(band(w, 0, H, '#6cb04a') + `<circle cx="${c.x}" cy="${c.y}" r="${arm + 24}" fill="#5a9a3c"/><circle cx="${c.x}" cy="${c.y}" r="${arm}" fill="none" stroke="${PAPER}" stroke-width="5" stroke-dasharray="10 14"/>`);
  const chain = draw('');
  const me = person(96, c.x, c.y);
  const ball = draw(IDEA.ball, c.x + arm, c.y);
  const count = draw('', c.x, 40);
  let total = 0;
  let angle = 0;
  let shown = -1;
  // Going back undoes the swing.
  spins(play, c, (by, now) => {
    total += by;
    angle = now;
    if (Math.abs(total) >= turn.n * 2 * Math.PI) end('win');
  });
  each(() => {
    const x = c.x + Math.cos(angle) * arm;
    const y = c.y + Math.sin(angle) * arm;
    ball.to(x, y);
    chain.html = `<path d="M${c.x} ${c.y}L${x} ${y}" stroke="${INK}" stroke-width="6" stroke-dasharray="9 5"/>`;
    me.to(c.x, c.y, (angle * 180) / Math.PI);
    const left = Math.max(1, Math.ceil(turn.n - Math.abs(total) / (2 * Math.PI)));
    if (left === shown) return;
    shown = left;
    count.html = words(0, 14, 44, String(left), PAPER);
  });
};

const salmon: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#bfe3c0') + band(w, 330, 70, '#2f86c9'));
  const me = person(80, w / 2, 326);
  const basket = draw(IDEA.basket, w / 2, 280, 1.05);
  const fall = between(ms * 0.34, 1150, 2000);
  const all = Array.from({ length: turn.n }, (_, i) => {
    const side = random(i) < 0.5 ? -1 : 1;
    return { at: 0.1 * ms + (i * (ms * 0.86 - fall)) / Math.max(1, turn.n - 1), x: 50 + random(i + 3) * (w - 100), side, caught: false, el: draw(IDEA.salmon, -2000, 0, 1) };
  });
  let x = w / 2;
  const follow = (p: Point) => (x = between(p.x, 44, w - 44));
  touch({ down: follow, move: follow });
  each((at) => {
    basket.to(basket.x + (x - basket.x) * 0.5, 280);
    me.to(basket.x, 332);
    for (const f of all) {
      if (f.caught) {
        f.el.to(basket.x + f.side * 12, 262, f.side * 60, 0.8);
        continue;
      }
      const t = (at - f.at) / fall;
      if (t < 0) continue;
      f.el.to(f.x - f.side * 90 * (1 - t), -40 + 310 * t * t, f.side * t * 300);
      if (t > 0.94 && Math.abs(f.el.x - basket.x) < 62) {
        f.caught = true;
        basket.front();
      } else if (t >= 1) {
        end('fail');
        return;
      }
    }
    if (all.every((f) => f.caught)) end('win');
  });
};

const downhill: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  draw(band(w, 0, H, '#eef6fb'));
  const tracks = draw(Array.from({ length: 14 }, (_, i) => box((i * 97) % w, i * 60, 26, 5, '#cfe0ec')).join(''));
  const y = 110;
  const trail = draw(`<path d="M-14-150V20M14-150V20" stroke="#cfe0ec" stroke-width="7"/>`);
  const me = person(70, w / 2, y);
  const lanes = Math.max(3, Math.floor(w / 100));
  let gap = Math.floor(lanes / 2);
  const rows = Array.from({ length: turn.n }, (_, i) => {
    // The first gap is never where the player already is.
    const step = 1 + Math.floor(random(i) * (lanes - 1));
    gap = (gap + step) % lanes;
    const open = gap;
    return {
      at: ms * (0.3 + (0.62 * i) / turn.n),
      trees: Array.from({ length: lanes }, (_, lane) => lane).filter((lane) => lane !== open).map((lane) => ({ x: ((lane + 0.5) * w) / lanes, el: draw(IDEA.tree, -2000, 0, 0.92) })),
    };
  });
  const speed = 400 / between(ms * 0.24, 720, 1300);
  let x = w / 2;
  const follow = (p: Point) => (x = between(p.x, 34, w - 34));
  touch({ down: follow, move: follow });
  each((at, dt) => {
    const to = me.x + between(x - me.x, -dt * 0.75, dt * 0.75);
    me.to(to, y, between((to - x) * 0.3, -24, 24));
    trail.to(to, y);
    tracks.to(0, -((at * speed) % 60));
    let left = false;
    for (const row of rows) {
      const top = y + (row.at - at) * speed;
      left ||= top > y - 60;
      for (const t of row.trees) {
        t.el.to(t.x, top);
        if (Math.abs(top + 20 - y) < 26 && Math.abs(t.x - to) < 44) {
          end('fail');
          return;
        }
      }
    }
    if (!left) end('win');
  });
};

const piano: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  draw(band(w, 0, H, '#6b6780') + Array.from({ length: 5 }, (_, i) => band(w, i * 90 + 10, 4, '#5b5770')).join(''));
  const shadows = Array.from({ length: turn.n }, () => draw(`<ellipse rx="70" ry="54" fill="${INK}"/>`, -2000, 0));
  const me = person(76, w / 2, 220);
  const each1 = (ms * 0.92) / turn.n;
  const drops = shadows.map((shadow, i) => ({ shadow, from: ms * 0.04 + i * each1, x: 0, y: 0, aimed: false, landed: false, art: draw(IDEA.piano, -2000, 0, 1.3) }));
  let goal: Point = { x: me.x, y: me.y };
  let grip: Point | undefined;
  touch({
    down: (p) => (grip = { x: me.x - p.x, y: me.y - p.y }),
    move: (p) => grip && (goal = { x: between(p.x + grip.x, 40, w - 40), y: between(p.y + grip.y, 44, H - 44) }),
    up: () => (grip = undefined),
  });
  each((at, dt) => {
    const far = Math.hypot(goal.x - me.x, goal.y - me.y);
    const step = Math.min(1, (dt * 0.6) / Math.max(1, far));
    me.to(me.x + (goal.x - me.x) * step, me.y + (goal.y - me.y) * step, Math.sin(at / 70) * (far > 4 ? 9 : 0));
    let danger = false;
    for (const d of drops) {
      const t = (at - d.from) / (each1 * 0.86);
      if (t < 0 || d.landed) continue;
      // The shadow follows for a moment, and then stays where it is.
      if (!d.aimed) {
        d.x = me.x;
        d.y = me.y;
        d.aimed = t > 0.3;
      }
      d.shadow.to(d.x, d.y + 20, 0, 0.35 + Math.min(1, t) * 0.75);
      d.shadow.alpha = 0.25 + Math.min(1, t) * 0.45;
      const inside = Math.hypot(d.x - me.x, (d.y - me.y) * 1.2) < 84;
      danger ||= inside;
      if (t > 0.88) d.art.to(d.x, d.y - 500 * (1 - Math.min(1, (t - 0.88) / 0.12)));
      if (t < 1) continue;
      d.landed = true;
      if (inside) {
        end('fail');
        return;
      }
    }
    me.mood = danger ? 'panic' : 'idle';
    if (drops.every((d) => d.landed)) end('win');
  });
};

const FALL = 58;
/** Something that leans more and more, and has to be pulled back by holding the other side. Leaning is in degrees. */
export function balance({ turn, w, ms, end, each, touch, draw, random }: Play, y: number, show: (lean: number, at: number) => void, push?: (at: number) => number) {
  const x = w / 2;
  const arrows = [-1, 1].map((side) => draw(`<path d="M${side * 34} 0L${side * -18}-34v68z" fill="${PAPER}"/>`, x + side * (Math.min(w, 420) / 2 - 40), y));
  let lean = (random(1) < 0.5 ? -1 : 1) * 7;
  let speed = 0;
  let pull = 0;
  const lead = (p: Point) => (pull = between((p.x - x) / 90, -1, 1));
  touch({ down: lead, move: lead, up: () => (pull = 0) });
  const hard = 1 + turn.level * 0.1;
  each((at, dt) => {
    const t = dt / 1000;
    const wave = Math.sin((at / ms) * 11 + random(2) * 6) * 55;
    speed += (lean * 5.5 * hard + (push ? push(at) : wave) * hard + pull * 330 * hard - speed * 1.4) * t;
    lean += speed * t;
    show(lean, at);
    arrows.forEach((a, i) => (a.alpha = Math.abs(lean) > 12 && (lean > 0) === (i === 0) ? 1 : 0.25));
    if (Math.abs(lean) > FALL) end('fail');
  });
}

const dolphin: Minigame = (play) => {
  const { w, draw, person } = play;
  const sea = 290;
  const x = w / 2;
  draw(band(w, 0, H, '#9edcff'));
  const animal = draw(IDEA.dolphin, x, sea - 4, 1.8);
  const me = person(110, 0, 0);
  draw(band(w, sea + 40, H, '#2f86c9'));
  balance(play, 130, (lean, at) => {
    const tip = (lean * Math.PI) / 180;
    animal.to(x, sea - 4 + Math.sin(at / 200) * 8, Math.sin(at / 200) * 5);
    me.to(x + Math.sin(tip) * 74, sea - 44 - Math.cos(tip) * 60 + Math.sin(at / 200) * 8, lean);
    me.mood = Math.abs(lean) > 26 ? 'panic' : 'idle';
  });
};

export const MOVES = { leaks, dive, marshmallow, hammer, salmon, downhill, piano, dolphin };
