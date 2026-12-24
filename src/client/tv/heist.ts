import {
  diamondsWorth, money, paintingsWorth, type AuditTv, type GangView, type HeistTv, type LootKind, type LootView, type StepView,
} from '../../games/heist/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import {
  BOO, CLICK_FLAG, CRATE, FEATHER, FRAME, GEM, GHOST, GLOVE, GUNS, HAT, LAMP, lootArt, PLASTER, POW, SHEET, SPRING, TINTS, warehouse,
  WOUND_ART,
} from '../lib/heist.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './heist.css';

interface Spot { x: number; y: number }
const CENTRE: Spot = { x: 960, y: 505 };
const GUN = 112;

function layout(count: number) {
  const size = count < 6 ? 150 : count < 8 ? 134 : 116;
  const step = (2 * Math.PI) / count;
  const [rx, ry] = [count < 8 ? 650 : 672, count === 4 ? 325 : count < 6 ? 262 : 278];
  /** Clockwise, and never with anybody under the lamp. */
  const spots = Array.from({ length: count }, (_, i) => {
    const angle = Math.PI / 2 + step * (count % 2 ? i : i + 0.5);
    return { x: CENTRE.x + rx * Math.cos(angle), y: CENTRE.y + ry * Math.sin(angle) };
  });
  return { size, spots };
}

const TAKES: Record<LootKind, string> = {
  note5: 'cash', note10: 'cash', note20: 'cash', diamond: 'a diamond', painting: 'a painting', kit: 'the first aid kit', bullet: 'a real shot', hat: 'the hat',
};
const icon = (art: string, off = false) => h('i', { html: art, class: off ? 'off' : undefined });

/** Puts a scene inside the warehouse. */
const inWarehouse = (scene: Scene): Scene => (root, first) => {
  root.append(h('div.heist-back', { html: warehouse() }));
  return scene(root, first);
};

const prices = () => {
  const row = (first: Node, text: (n: number) => string) => h('div', {}, first, ...[1, 2, 3, 4, 5, 6].map((n) => h('span', {}, text(n))));
  return h('div.heist-prices', {}, row(h('i'), String), row(icon(GEM), (n) => money(diamondsWorth(n))), row(icon(FRAME), (n) => money(paintingsWorth(n))));
};

const table: Scene = (root, first) => {
  const start = first.view.data as HeistTv;
  const { size, spots } = layout(start.gang.length);
  const clock = timerBadge(root);
  const title = h('div.heist-title.display');
  const note = h('div.heist-note');
  const roundTag = h('div.heist-round');
  const pieces = h('div.heist-loot');
  const lines = h('div.heist-lines');
  const show = h('div.heist-show');
  const ring = h('div.heist-ring');
  const shown = new Map<number, HTMLElement>();

  const gang = start.gang.map(({ id }, i) => {
    const p = byId(first, id);
    const face = avatar(p);
    const extras = h('div.heist-extras');
    const hat = h('div.heist-hat', { html: HAT });
    const wounds = h('div.heist-wounds');
    const sign = h('div.heist-sign');
    const { x, y } = spots[i];
    const body = h('div.heist-body', {}, face, extras, hat);
    const el = h('div.heist-crook', { style: `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size * 1.05}px` },
      body, h('div.heist-crate', { html: CRATE }), wounds, sign);
    const pile = h('div.heist-pile');
    const third = h('div.heist-third');
    const side = x < CENTRE.x - 1 ? `right:${1920 - x + size / 2 + 6}px` : `left:${x + size / 2 + 6}px`;
    const [high, low] = [y < CENTRE.y - 180, y > CENTRE.y + 180];
    const plate = h('div.heist-plate', { class: `heist-plate ${high ? 'high' : ''}`, style: `${side};top:${y - (high ? 68 : low ? 24 : 56)}px;border-color:${TINTS[i]}` }, h('b', { 'data-long': p.name.length > 10 }, p.name), pile, third);
    const gun = h('div.heist-gun', { html: GUNS[i % GUNS.length] });
    const arm = h('div.heist-arm', { style: `left:${x}px;top:${y + size * 0.1}px` }, gun);
    ring.append(plate, el, arm);
    return { id, el, face, extras, hat, wounds, sign, pile, third, plate, gun, arm, spot: spots[i], tint: TINTS[i] };
  });
  const at = (id?: string) => gang.find((g) => g.id === id)!;

  root.append(h('div.heist-lamp', { html: LAMP }), h('div.heist-top'), title, note, roundTag, prices(), h('div.heist-table'), pieces, lines, ring, show);

  /** From the end of a barrel to the edge of the target. Two people who aim at each other get two lines. */
  function aim(from: Spot, to: Spot) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const reach = size * 0.4 + GUN;
    const point = (spot: Spot, far: number) => ({ x: spot.x + cos * far - sin * 11, y: spot.y + size * 0.1 + sin * far + cos * 11 });
    return { angle, cos, sin, start: point(from, reach), end: point(to, -size * 0.56) };
  }

  function turn(g: (typeof gang)[number], target?: string) {
    g.arm.classList.toggle('on', !!target);
    if (!target) return;
    const { angle, cos } = aim(g.spot, at(target).spot);
    g.arm.style.transform = `rotate(${angle}rad)`;
    g.gun.style.transform = `translate(${size * 0.4}px, -26px)${cos < 0 ? ' scaleY(-1)' : ''}`;
  }

  function drawLines(d: HeistTv) {
    const shooting = d.phase === 'shots' && d.step.id;
    const one = (id: string, target: string, dim: boolean) => {
      const g = at(id);
      const { start: a, end: b, cos, sin } = aim(g.spot, at(target).spot);
      const tip = (back: number, side: number) => `${b.x - cos * back - sin * side} ${b.y - sin * back + cos * side}`;
      return `<g opacity="${dim ? 0.22 : 1}"><path d="M${a.x} ${a.y}L${b.x - cos * 20} ${b.y - sin * 20}" stroke="#1d1a2f" stroke-width="13" stroke-linecap="round"/>
        <path class="heist-dash" d="M${a.x} ${a.y}L${b.x - cos * 20} ${b.y - sin * 20}" stroke="${g.tint}" stroke-width="7" stroke-linecap="round" stroke-dasharray="16 15"/>
        <path d="M${b.x} ${b.y}L${tip(32, 19)}L${tip(24, 0)}L${tip(32, -19)}z" fill="${g.tint}" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/></g>`;
    };
    lines.innerHTML = `<svg viewBox="0 0 1920 1080" fill="none">${d.gang.filter((g) => g.target && !(shooting && g.id === d.step.id && d.step.kind !== 'draw'))
      .map((g) => one(g.id, g.target!, !!shooting && g.id !== d.step.id)).join('')}</svg>`;
  }

  const pop = (spot: Spot, text: string, bad = false) =>
    h('div.heist-gain.display', { class: `heist-gain display ${bad ? 'bad' : ''}`, style: `left:${spot.x}px;top:${spot.y - size * 0.75}px` }, text);

  /** What comes out of the gun, until the next step. */
  function result(s: StepView) {
    replace(show);
    if (!/^(bang|click|miss|jam)$/.test(s.kind)) return;
    const [g, victim] = [at(s.id), at(s.to)];
    const { angle, start: muzzle, end } = aim(g.spot, victim.spot);
    if (s.kind === 'bang' || (s.kind === 'miss' && s.real)) {
      const far = Math.hypot(end.x - muzzle.x, end.y - muzzle.y) + (s.kind === 'bang' ? 14 : size * 0.6);
      show.append(h('div.heist-spring', { style: `left:${muzzle.x}px;top:${muzzle.y}px;width:${far}px;transform:rotate(${angle}rad)` },
        h('div.heist-coil', { html: SPRING }), h('div.heist-glove', { html: GLOVE })));
      if (s.kind === 'bang') show.append(h('div.heist-pow', { style: `left:${victim.spot.x}px;top:${victim.spot.y}px`, html: POW }));
    } else {
      show.append(h('div.heist-flag', { style: `left:${muzzle.x}px;top:${muzzle.y}px`, html: s.kind === 'jam' ? BOO : CLICK_FLAG }));
    }
    if (s.kind === 'bang' && s.note) show.append(pop(g.spot, s.note), pop(victim.spot, s.note.replace('+', '-'), true));
    if (s.kind === 'jam') for (const id of s.ids!) show.append(pop(at(id).spot, s.note!));
  }

  function drawLoot(d: HeistTv, live: boolean) {
    const s = d.step;
    for (const [id, el] of shown) {
      if (d.loot.some((l) => l.id === id)) continue;
      shown.delete(id);
      if (live && s.id && (s.kind === 'take' || s.kind === 'all')) {
        const gone = h('div.heist-piece', { html: el.innerHTML });
        void fly(root, gone, el, at(s.id).pile, 850);
      }
      el.classList.add('gone');
    }
    if (!live || d.step.kind === 'arrive') {
      for (const el of [...pieces.children]) if (el.classList.contains('gone')) el.remove();
      const columns = Math.ceil(d.loot.length / 2);
      pieces.style.setProperty('--each', `${columns > 6 ? 106 : columns > 5 ? 122 : 136}px`);
      pieces.style.setProperty('--columns', String(columns));
    }
    d.loot.forEach((l: LootView, i) => {
      if (shown.has(l.id)) return;
      const el = h('div.heist-piece', { html: lootArt[l.kind], style: `animation-delay:${i * 90}ms` });
      pieces.append(el);
      shown.set(l.id, el);
    });
    pieces.classList.toggle('dim', /^(count|order|nerve|shots)$/.test(d.phase));
  }

  function drawPerson(state: TvState, d: HeistTv, m: GangView) {
    const g = at(m.id);
    const s = d.step;
    const mine = s.id === m.id;
    const victim = s.to === m.id && s.kind === 'bang';
    const down = m.nerve === 'duck' && d.phase !== 'loot';
    const loser = d.phase === 'loot' && !m.out && (m.nerve === 'duck' || m.hit);
    g.el.className = `heist-crook ${m.out ? 'out' : ''} ${down ? 'ducked' : ''} ${loser ? 'loser' : ''} ${victim ? 'struck' : ''} ${mine && /^(ask|turn|draw)$/.test(s.kind) ? 'now' : ''} ${byId(state, m.id).connected ? '' : 'away'}`;
    g.plate.classList.toggle('now', mine && /^(ask|turn|take|all|draw)$/.test(s.kind));
    g.plate.classList.toggle('loser', loser);
    setMood(g.face, victim ? 'panic' : m.out ? 'sad' : mine && /^(take|all|bang)$/.test(s.kind) ? 'happy' : loser ? 'sad'
      : d.gang.some((o) => o.target === m.id) && (d.phase === 'nerve' || (d.phase === 'shots' && s.to === m.id)) ? 'panic' : 'idle');
    g.hat.hidden = d.boss !== m.id;
    replace(g.extras, ...(m.out ? [h('div', { html: GHOST })] : WOUND_ART.slice(0, m.wounds).map((art) => h('div', { html: art }))));
    replace(g.wounds, ...(m.out ? [] : Array.from({ length: m.wounds }, () => icon(PLASTER))));
    const { cash, diamonds, paintings } = m.pile;
    replace(g.pile, h('b', {}, money(cash)), !!diamonds && icon(GEM), !!diamonds && String(diamonds), !!paintings && icon(FRAME), !!paintings && String(paintings));
    const aims = m.target ?? (mine && d.phase === 'shots' ? s.to : undefined);
    if (aims) replace(g.third, h('span.heist-at', { style: `background:${g.tint}`, 'data-long': byId(state, aims).name.length > 9 }, `at ${byId(state, aims).name}`));
    else replace(g.third, ...Array.from({ length: m.reals }, (_, i) => !m.out && icon(GLOVE, i < m.fired)), !!m.ducks && icon(FEATHER), !!m.ducks && String(m.ducks), m.out && icon(SHEET), m.out && 'Ghost');
    const text = d.phase === 'plan' ? (m.ready ? 'Ready' : '')
      : d.phase === 'nerve' ? (m.out ? (m.ready ? 'Ready' : '') : m.nerve === 'duck' ? 'Ducks' : m.nerve === 'stay' ? 'Stays' : '')
        : s.kind === 'standing' && s.ids!.includes(m.id) ? 'Standing' : '';
    if (g.sign.textContent !== text) {
      g.sign.textContent = text;
      if (text) replay(g.sign, 'fresh');
    }
    g.sign.classList.toggle('low', text === 'Ducks');
    turn(g, aims);
  }

  function headline(state: TvState, d: HeistTv): [string, string] {
    const s = d.step;
    const name = (id?: string) => byId(state, id!).name;
    const names = (ids: string[] = []) => ids.map(name).join(', ');
    const takes = d.gang.filter((g) => !g.out && !g.hit && g.nerve !== 'duck').length;
    switch (s.kind) {
      case 'arrive': return ['Load and choose a target', `In secret, on your phone. ${name(d.boss)} is the boss, and takes loot first.`];
      case 'count': return s.count ? ['Point in', ''] : ['Get ready to point', 'Everybody at the same time.'];
      case 'aimed': return ['Nobody move', 'Now you see who aims at whom. Some guns are empty.'];
      case 'bets': return [`${names(s.ids)} saw it coming`, `${s.note} for guessing who gets the most guns.`];
      case 'ask': return [`${name(s.id)}, one order?`, 'The boss may send one person who aims at the hat to another target.'];
      case 'obey': return [`${name(s.id)} has to turn`, `By order of the boss. The new target is ${name(s.to)}.`];
      case 'nerve': return d.phase === 'shots' ? ['Too late to duck', 'Let us see what is in those guns.'] : ['Stay or duck?', 'Talk! Ducking is safe, but costs $5k of pride, and you get no loot. No answer means you stay.'];
      case 'draw': return [`${name(s.id)} shoots at ${name(s.to)}`, 'Real or empty?'];
      case 'bang': return s.out ? [`${name(s.to)} is a ghost now`, `Three wounds. ${name(s.to)} can still haunt the guns of the others.`]
        : [`Real! ${name(s.to)} is hit`, s.note ? `One wound, no loot, and ${name(s.id)} grabs ${s.note.slice(1)} from ${name(s.to)}.` : 'One wound, and no loot this round.'];
      case 'click': return ['Click. Empty!', `${name(s.id)} was bluffing.`];
      case 'miss': return [s.real ? 'Real! But nobody is there' : 'Empty, and nobody is there', `${name(s.to)} ducked in time.`];
      case 'jam': return ['Real, but haunted!', `${names(s.ids)} sat in the gun, for ${s.note}. ${name(s.to)} is fine.`];
      case 'standing': return [`${takes} are still standing`, `They take turns until the table is empty. ${name(s.ids![0])} starts.`];
      case 'turn': return [`${name(s.id)} takes something`, 'One piece at a time.'];
      case 'take': return [`${name(s.id)} takes ${TAKES[s.loot![0].kind]}`, s.loot![0].kind === 'diamond' ? 'Every diamond is worth more than the one before.' : s.loot![0].kind === 'painting' ? 'One painting is nearly nothing. A collection is a fortune.' : `${s.note}.`];
      case 'all': return [`${name(s.id)} takes it all: ${s.note}`, 'Nobody else is standing.'];
      case 'nobody': return ['Nobody is standing', 'The loot stays on the table for the next round.'];
      default: return ['', ''];
    }
  }

  let last = '';
  return (state) => {
    const d = state.view.data as HeistTv;
    const s = d.step;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.dataset.phase = d.phase;
    const live = last !== '';
    for (const g of d.gang) drawPerson(state, d, g);
    drawLines(d);
    const key = `${d.phase} ${s.n}`;
    if (key === last) return;
    last = key;
    const [text, why] = headline(state, d);
    replace(title, text);
    title.classList.toggle('long', text.length > 34);
    replace(note, why);
    if (live) replay(title, 'fresh');
    replace(roundTag, `Round ${d.round} of ${d.rounds}`);
    drawLoot(d, live);
    result(s);
    if (s.count) show.append(h('div.heist-count.display', {}, String(s.count)));
    if (s.kind === 'take' && s.note!.startsWith('+')) show.append(pop(at(s.id).spot, s.note!));
    if (s.kind === 'bets') for (const id of s.ids!) show.append(pop(at(id).spot, s.note!));
  };
};

const PARTS: Record<AuditTv['part'], { title: string; note: string; art?: string }> = {
  cash: { title: 'First, the cash', note: 'All banknotes, and what you took from each other.' },
  diamonds: { title: 'Then the diamonds', note: 'The more you have, the more each of them is worth.', art: GEM },
  paintings: { title: 'And the paintings', note: 'Collections pay. Single ones do not.', art: FRAME },
  pride: { title: 'Minus your pride', note: '$5k for every time you ducked.', art: FEATHER },
};

const audit: Scene = (root, first) => {
  const title = h('div.heist-title.display');
  const note = h('div.heist-note');
  const { people } = first.view.data as AuditTv;
  const list = h('div.heist-books', { style: `--rows:${people.length}` });
  const rows = people.map((p, i) => {
    const change = h('div.heist-change');
    const fill = h('i', { style: `background:${TINTS[i]}` });
    const sum = h('div.heist-sum.display');
    const face = avatar(byId(first, p.id));
    list.append(h('div.heist-row', {}, face, h('b', {}, byId(first, p.id).name, p.out && icon(SHEET)), change, h('div.heist-bar', {}, fill), sum));
    return { change, fill, sum, face };
  });
  root.append(h('div.heist-top'), title, note, list);
  let last = '';
  return (state) => {
    const d = state.view.data as AuditTv;
    if (d.part === last) return;
    const { title: text, note: why, art } = PARTS[d.part];
    last = d.part;
    replace(title, text);
    replace(note, why);
    const top = Math.max(60, ...d.people.map((p) => p.total)) * 1.15;
    d.people.forEach((p, i) => {
      const r = rows[i];
      replace(r.change, !!p.count && h('span.fresh', { style: `animation-delay:${i * 90}ms` }, !!art && icon(art), !!art && `${p.count}`, h('b', {}, `${p.change < 0 ? '' : '+'}${money(p.change)}`)));
      r.fill.style.transform = `scaleX(${Math.max(0.01, p.total / top)})`;
      r.sum.textContent = money(p.total);
      setMood(r.face, p.change > 20 ? 'happy' : p.change < 0 ? 'sad' : 'idle');
    });
  };
};

export const heistScenes: Record<string, Scene> = {
  'heist:intro': inWarehouse(introScene('The Heist', [
    ['Aim', 'Load a real shot or an empty one, in secret. Then everybody points at somebody.'],
    ['Stay', 'Threaten, bluff, or duck. Ducking is safe, but you get no loot.'],
    ['Take', 'Whoever is still standing shares the loot. 3 wounds, and you are a ghost.'],
  ])),
  'heist:table': inWarehouse(table),
  'heist:audit': inWarehouse(audit),
  'heist:final': inWarehouse(podiumScene),
};
