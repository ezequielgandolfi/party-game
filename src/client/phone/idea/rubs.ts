import { IDEA } from '../../lib/idea-art.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame, type Play, type Point } from './stage.ts';

/** Calls `rubbed` with the finger, and how far it moved. */
function rubs({ touch }: Play, rubbed: (p: Point, far: number, y: number) => void, lifted?: () => void) {
  let last: Point | undefined;
  touch({
    down(p) {
      last = p;
      rubbed(p, 0, 0);
    },
    move(p) {
      const from = last ?? p;
      last = p;
      rubbed(p, Math.hypot(p.x - from.x, p.y - from.y), Math.abs(p.y - from.y));
    },
    up() {
      last = undefined;
      lifted?.();
    },
  });
}

const helmet: Minigame = (play) => {
  const { w, ms, end, each, draw, person, random } = play;
  const c = { x: w / 2, y: 204 };
  const rx = Math.min(w / 2 - 14, 200);
  const ry = 158;
  draw(band(w, 0, H, '#1d1a2f') + Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 83) % w}" cy="${(i * 61) % H}" r="${2 + (i % 3)}" fill="#fff"/>`).join(''));
  draw(`<ellipse rx="${rx + 12}" ry="${ry + 24}" fill="#c9d3da"/><ellipse rx="${rx}" ry="${ry}" fill="#3b4a86"/><circle cx="${-rx * 0.5}" cy="-70" r="24" fill="${SKY}"/>`, c.x, c.y);
  const me = person(150, c.x, c.y + 24);
  const COUNT = 13;
  const all = Array.from({ length: COUNT }, (_, i) => {
    const late = i >= COUNT - 3;
    const angle = i * 2.4;
    const far = Math.sqrt((i % 10) / 10) * 0.78;
    const r = 38 + random(i) * 16;
    const el = draw(`<circle r="${r}" fill="${i % 2 ? '#a98f6a' : '#8f7753'}"/><circle cx="${r * 0.3}" cy="${-r * 0.3}" r="6" fill="#6b5638"/>`, c.x + Math.cos(angle) * far * rx, c.y + Math.sin(angle) * far * ry);
    el.shown = !late;
    // Space is full of dust, so some of it arrives later.
    return { r, el, dirt: 1, at: late ? ms * (0.2 + (i - COUNT + 3) * 0.13) : 0 };
  });
  draw(`<path d="M${-rx * 0.72} -84q34-46 96-52" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".7"/>`, c.x, c.y);
  const glove = draw(`<circle r="30" fill="#fff"/><path d="M-26-14v-26q10-10 18 0v14q2-24 18-22v24q6-14 16-8v34" fill="#fff" stroke="#c9d3da" stroke-width="4"/>`, c.x, 372, 0.9);
  let now = 0;
  rubs(play, (p, far) => {
    glove.to(p.x, p.y);
    for (const o of all) {
      if (o.dirt <= 0 || o.at > now || !o.el.near(p, o.r + 24)) continue;
      o.dirt -= far / 120;
      o.el.alpha = Math.max(0, o.dirt);
    }
    if (all.every((o) => o.dirt <= 0.15)) end('win');
  });
  each((at) => {
    now = at;
    for (const o of all) if (o.at && at > o.at) {
      o.el.shown = true;
      o.el.to(o.el.x, o.el.y, 0, Math.min(1, (at - o.at) / 160));
    }
    me.to(c.x, c.y + 24 + Math.sin(at / 200) * 5);
    me.mood = all.filter((o) => o.dirt > 0.15).length > 4 ? 'sad' : 'happy';
  });
};

const suncream: Minigame = (play) => {
  const { w, end, each, draw, person } = play;
  const c = { x: w / 2, y: 224 };
  draw(band(w, 0, H, '#a7dcff') + band(w, 270, 40, '#3fb4e0') + band(w, 306, 100, '#f0d59a'));
  const sun = draw(`<path d="${Array.from({ length: 10 }, (_, i) => `M${Math.cos(i * 0.628) * 44} ${Math.sin(i * 0.628) * 44}L${Math.cos(i * 0.628) * 62} ${Math.sin(i * 0.628) * 62}`).join('')}" stroke="${SUN}" stroke-width="9" stroke-linecap="round"/><circle r="38" fill="${SUN}"/><path d="M-22-12l14 6M22-12L8-6M-10 16q10-10 20 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`, w - 50, 46);
  const me = person(230, c.x, c.y);
  const spots = Array.from({ length: 24 }, (_, i) => {
    const far = Math.sqrt((i + 0.5) / 24);
    const el = draw('<circle r="25" fill="#fff" opacity=".88"/>', c.x + Math.cos(i * 2.4) * far * 88, c.y + 6 + Math.sin(i * 2.4) * far * 92);
    el.shown = false;
    return { el, done: false };
  });
  const HANDFUL = 430;
  let cream = HANDFUL;
  const blob = draw('');
  const sign = draw('', 72, 40);
  rubs(play, (p, far) => {
    cream = Math.max(0, cream - far);
    blob.html = cream ? `<circle r="${12 + 16 * (cream / HANDFUL)}" fill="#fff" stroke="#dbeaf3" stroke-width="4"/>` : '';
    blob.to(p.x, p.y);
    if (!cream) return;
    for (const s of spots) {
      if (s.done || !s.el.near(p, 33)) continue;
      s.done = s.el.shown = true;
    }
    if (spots.every((s) => s.done)) end('win');
  }, () => {
    cream = HANDFUL;
    blob.html = '';
  });
  let empty: boolean | undefined;
  each((at) => {
    sun.to(w - 50, 46, at / 30, 1 + Math.sin(at / 120) * 0.06);
    me.mood = spots.filter((s) => s.done).length > 14 ? 'happy' : 'sad';
    if (empty === !cream) return;
    empty = !cream;
    sign.html = empty ? box(-62, -22, 124, 44, TOMATO, 'rx="14"') + words(0, 9, 24, 'EMPTY', PAPER) : '';
  });
};

const fizz: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, person } = play;
  const x = w * 0.46;
  draw(band(w, 0, H, '#ffd6e4') + band(w, 340, 60, '#5b3a5a'));
  const me = person(76, w - 50, 310);
  const bottle = draw(IDEA.fizzy, x, 210, 1.9);
  const foam = draw('', x, 210);
  const sign = draw('', w / 2, 48);
  const need = 1900 + turn.level * 90;
  const patience = between(ms * 0.17, 800, 1200);
  let full = 0;
  let since: number | undefined;
  let y = 210;
  rubs(play, (p, _, up) => {
    y = between(p.y, 150, 262);
    if (since !== undefined) return;
    full = Math.min(1, full + up / need);
    if (full === 1) since = performance.now();
  }, () => since !== undefined && end('win'));
  each((at) => {
    bottle.to(x + (full > 0.7 ? Math.sin(at / 16) * 4 : 0), bottle.y + (y - bottle.y) * 0.5, Math.sin(at / 50) * full * 7, 1.9 + full * 0.14);
    foam.to(bottle.x, bottle.y);
    foam.html = Array.from({ length: Math.round(full * 9) }, (_, i) => `<circle cx="${((i * 37) % 70) - 35}" cy="${80 - ((at / 8 + i * 31) % 120)}" r="${4 + (i % 3) * 2}" fill="${PAPER}" opacity=".8"/>`).join('');
    me.mood = full > 0.7 ? 'panic' : 'idle';
    sign.html = since === undefined
      ? box(-94, -13, 188, 26, INK, 'rx="13"') + box(-89, -8, 178 * full, 16, full > 0.7 ? TOMATO : SUN, 'rx="8"')
      : box(-100, -34, 200, 68, TOMATO, 'rx="18"') + words(0, 13, 36, 'LET GO!', PAPER);
    if (since !== undefined && performance.now() - since > patience) end('fail');
  });
};

const whale: Minigame = (play) => {
  const { turn, w, ms, end, each, draw, random } = play;
  const wide = Math.min(w - 20, 420);
  const left = w / 2 - wide / 2;
  const across = 4;
  const cell = wide / across;
  draw(band(w, 0, H, '#9edcff') + band(w, 340, 60, '#2f86c9') + box(left - 6, 92, wide + 12, 250, '#5b1c2c', 'rx="40"') + `<ellipse cx="${w / 2}" cy="300" rx="${wide * 0.3}" ry="42" fill="${PINK}"/>`);
  const order = Array.from({ length: across * 2 }, (_, i) => i).sort((a, b) => random(a + 1) - random(b + 1)).slice(0, turn.n);
  const jaws = [0, 1].map((low) => draw(`<path d="${low ? `M${-wide / 2 - 14} 62V${10}q${wide / 2 + 14} 34 ${wide + 28} 0v400h-${wide + 28}z` : `M${-wide / 2 - 14}-62V-10q${wide / 2 + 14}-20 ${wide + 28} 0V-260h-${wide + 28}z`}" fill="${low ? '#dff1ff' : '#3f7fb8'}"/>`, w / 2, low ? 334 : 100));
  const eyes = draw([-1, 1].map((side) => `<circle cx="${side * wide * 0.33}" cy="-52" r="17" fill="#fff"/><circle cx="${side * wide * 0.33}" cy="-49" r="8" fill="${INK}"/>`).join(''), w / 2, 100);
  const teeth = Array.from({ length: across * 2 }, (_, i) => {
    const low = i >= across;
    const x = left + ((i % across) + 0.5) * cell;
    const shape = low ? `M${-cell * 0.4} 30V-14q${cell * 0.4}-24 ${cell * 0.8} 0v44z` : `M${-cell * 0.4}-30V14q${cell * 0.4} 24 ${cell * 0.8} 0v-44z`;
    const el = draw(`<path d="${shape}" fill="#fff" stroke="#c9d3da" stroke-width="4"/>`, x, low ? 306 : 128);
    const slime = draw(order.includes(i) ? `<path d="${shape}" fill="#8fbf4d"/><circle cx="-8" r="6" fill="#5a8a3c"/><circle cx="10" cy="6" r="5" fill="#5a8a3c"/>` : '', x, el.y);
    return { low, x, y: el.y, el, slime, dirt: order.includes(i) ? 1 : 0 };
  });
  const brush = draw(box(-8, 8, 16, 110, TOMATO, 'rx="8"') + box(-22, -14, 44, 26, '#fff', 'rx="6"') + box(-22, -20, 44, 12, SKY, 'rx="4"'), w / 2, 216);
  const sign = draw('', w / 2, 40);
  const closes = [0.27, 0.62].map((t) => ms * t);
  const WARNING = 520;
  const shut = between(ms * 0.1, 420, 750);
  let inside = false;
  rubs(play, (p, far) => {
    inside = p.y > 70 && p.y < 350;
    brush.to(p.x, p.y);
    for (const t of teeth) {
      if (t.dirt <= 0 || Math.abs(t.x - p.x) > cell * 0.6 || Math.abs(t.y - p.y) > 58) continue;
      t.dirt -= far / 210;
      t.slime.alpha = Math.max(0, t.dirt);
    }
    if (teeth.every((t) => t.dirt <= 0.1)) end('win');
  }, () => (inside = false));
  let said = '';
  each((at) => {
    const next = closes.find((t) => at > t - WARNING && at < t + shut);
    const closed = next !== undefined && at > next;
    const bite = next === undefined ? 0 : closed ? Math.min(1, (at - next) / 90, (next + shut - at) / 90) : 0;
    const shake = next !== undefined && !closed ? Math.sin(at / 22) * 4 : 0;
    jaws[0].to(w / 2 + shake, 100 + bite * 58);
    eyes.to(w / 2 + shake, 100 + bite * 58);
    jaws[1].to(w / 2 + shake, 334 - bite * 58);
    for (const t of teeth) for (const el of [t.el, t.slime]) el.to(t.x + shake, t.y + bite * (t.low ? -58 : 58));
    const text = next === undefined ? '' : 'OUT!';
    if (text !== said) sign.html = text && box(-64, -30, 128, 60, TOMATO, 'rx="16"') + words(0, 13, 36, text, PAPER);
    said = text;
    if (closed && inside && at > next + 60) end('fail');
  });
};

const polar: Minigame = (play) => {
  const { turn, w, ms, end, each, draw } = play;
  draw(band(w, 0, H, '#cfe8f7') + band(w, 330, 70, '#fff'));
  const beast = draw(IDEA.polarbear, w / 2, 228, 2.7);
  const love = [0, 1, 2].map(() => draw('<path d="M0 12C-22-4-12-20 0-9 12-20 22-4 0 12z" fill="#ff5d8a"/>', -2000, 0));
  const hand = draw(IDEA.hand, -2000, 0, 1);
  const wide = Math.min(w - 40, 300);
  const bar = { x: w / 2, y: 34 };
  // The needle goes from 0 to 1, and the green part is in the middle.
  const zone = [0.3, 0.76 - turn.level * 0.015];
  draw(box(-wide / 2, -15, wide, 30, SKY, 'rx="8"') + box(-wide / 2 + wide * zone[0], -15, wide * (zone[1] - zone[0]), 30, MINT) + box(-wide / 2 + wide * zone[1], -15, wide * (1 - zone[1]), 30, TOMATO)
    + words(-wide / 2 + wide * 0.15, 6, 15, 'SLOW', INK) + words(wide / 2 - wide * 0.12, 6, 15, 'FAST', PAPER), bar.x, bar.y);
  const needle = draw(`<path d="M-5-24H5v48H-5z" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`, bar.x, bar.y);
  const meter = draw('', w / 2, 70);
  const need = ms * 0.42;
  let moved = 0;
  let speed = 0;
  let good = 0;
  let cross = 0;
  rubs(play, (p, far) => {
    moved += far;
    hand.to(p.x, p.y + 40);
  }, () => hand.to(-2000, 0));
  each((at, dt) => {
    // About 1200 a second is the end of the scale.
    speed += (moved / Math.max(1, dt) / 1.2 - speed) * Math.min(1, dt / 170);
    moved = 0;
    const v = between(speed, 0, 1);
    const calm = v > zone[0] && v < zone[1];
    if (calm) good += dt;
    cross = between(cross + (calm ? -dt / 900 : dt / (ms * (v >= zone[1] ? 0.3 : 0.62))), 0, 1);
    needle.to(bar.x - wide / 2 + wide * v, bar.y);
    beast.to(w / 2 + (cross > 0.55 ? Math.sin(at / 20) * 4 : 0), 228, calm ? Math.sin(at / 140) * 3 : 0);
    love.forEach((l, i) => {
      const t = (at / 900 + i / 3) % 1;
      l.shown = calm;
      l.to(w / 2 + (i - 1) * 70 + Math.sin(at / 150 + i) * 8, 150 - t * 60, 0, 1 - t * 0.4);
    });
    meter.html = box(-90, -8, 180, 16, INK, 'rx="8"') + box(-86, -4, 172 * Math.min(1, good / need), 8, PINK, 'rx="4"') + (cross > 0.55 ? words(0, 46, 30, 'GRRR', TOMATO) : '');
    if (good >= need) end('win');
    else if (cross >= 1) end('fail');
  });
};

const SHADES = [TOMATO, SUN, MINT, SKY, '#a05ad6'];
const paintegg: Minigame = (play) => {
  const { turn, w, end, each, draw, random } = play;
  const c = { x: w / 2, y: 204 };
  draw(band(w, 0, H, '#ffe9ad') + band(w, 330, 70, '#8fbf4d'));
  const shell = 'M0-164C78-164 122-62 122 14 122 104 66 150 0 150S-122 104-122 14C-122-62-78-164 0-164z';
  const egg = draw(`<path d="${shell}" fill="#fff" stroke="#d9cdb4" stroke-width="6"/>`, c.x, c.y);
  const paint = draw('', c.x, c.y);
  const line = draw(`<path d="${shell}" fill="none" stroke="${INK}" stroke-width="5" opacity=".25"/>`, c.x, c.y);
  const spots = Array.from({ length: 28 }, (_, i) => {
    const far = Math.sqrt((i + 0.5) / 28);
    return { x: Math.cos(i * 2.4) * far * 98, y: Math.sin(i * 2.4) * far * 128, done: false };
  });
  const shade = Math.floor(random(1) * SHADES.length);
  const brush = draw(box(-7, 14, 14, 90, '#d98a3a', 'rx="7"') + box(-14, -8, 28, 26, '#8d9aa5') + `<path d="M-14-8q14-34 28 0z" fill="${SHADES[shade]}"/>`, w / 2, 372, 0.9);
  const speed = (random(2) < 0.5 ? 1 : -1) * (0.045 + turn.level * 0.006);
  let angle = 0;
  rubs(play, (p) => {
    brush.to(p.x, p.y);
    const a = (-angle * Math.PI) / 180;
    const x = (p.x - c.x) * Math.cos(a) - (p.y - c.y) * Math.sin(a);
    const y = (p.x - c.x) * Math.sin(a) + (p.y - c.y) * Math.cos(a);
    let more = false;
    for (const s of spots) {
      if (s.done || Math.hypot(s.x - x, s.y - y) > 40) continue;
      s.done = more = true;
    }
    if (!more) return;
    // Stripes, one colour for each height.
    paint.html = spots.filter((s) => s.done).map((s) => `<circle cx="${s.x.toFixed(0)}" cy="${s.y.toFixed(0)}" r="27" fill="${SHADES[(shade + Math.floor((s.y + 130) / 53)) % SHADES.length]}"/>`).join('');
    if (spots.every((s) => s.done)) end('win');
  });
  each((_, dt) => {
    angle += speed * dt;
    for (const el of [egg, paint, line]) el.to(c.x, c.y, angle);
  });
};

export const RUBS = { helmet, suncream, fizz, whale, polar, paintegg };
