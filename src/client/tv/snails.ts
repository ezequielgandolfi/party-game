import { coins, CRAWL_MS, PRICES, RACES, SNAILS, type EnvelopeView, type FinishTv, type SnailRow, type SnailsTv } from '../../games/snails/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { coin, COLORS, ENVELOPE, face, garden, snail } from '../lib/snails.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { put, walk, type Spot } from './pieces.ts';
import { GARDEN, SPACES, stackAt } from './snails-garden.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './snails.css';

const ANTS_CHEER = new Set(['crawl', 'over', 'garden']);
const PLACES = ['1st', '2nd'];

const list = (snails: number[]) => snails.map((s) => SNAILS[s]).join(' and ').replace(/ and (?=.* and )/g, ', ');
const order = (track: number[][]) => track.reduce<number[]>((all, stack) => all.concat(stack), []).reverse();

function headline(state: TvState, d: SnailsTv): [string, string] {
  const { now, hit } = d;
  const name = now ? SNAILS[now.snail] : '';
  const [first, second] = order(d.track);
  switch (d.phase) {
    case 'choose': return ['Everybody, choose!', 'Buy a ticket, bet on the race, use the garden, or wait.'];
    case 'choices': return ['Here is what you did', 'Taken tickets are cheaper now. Race bets stay secret.'];
    case 'draw': return ['Who crawls now?', d.waiting.length > 1 ? `${d.waiting.length} snails are left in this leg.` : `Only ${SNAILS[d.waiting[0]]} is left in this leg.`];
    case 'drawn': return [`${name} crawls ${now!.steps}`, now!.riders.length ? `And carries ${list(now!.riders)}.` : 'All alone.'];
    case 'crawl': {
      const { passed, under, riders } = now!;
      const others = passed.filter((s) => s !== under);
      const news = [
        riders.length && `Carries ${list(riders)}.`,
        others.length && `Overtakes ${list(others)}.`,
        under !== undefined && `Now on top of ${SNAILS[under]}.`,
      ].filter(Boolean).join(' ');
      return [`${name} crawls ${now!.steps}`, news || 'Nobody is overtaken.'];
    }
    case 'garden': return hit!.kind === 'lettuce'
      ? ['Lettuce! One ahead', `${coins(2)} for ${byId(state, hit!.by).name}, who put it there.`]
      : ['Salt! One back', `${coins(2)} for ${byId(state, hit!.by).name}, who put it there.`];
    case 'over': return [`${SNAILS[first]} wins the race!`, 'First the tickets are paid, and then the race bets.'];
    default: return [`${SNAILS[first]} leads the leg`, `Tickets: 1st pays its price, ${SNAILS[second]} pays 1, others cost 1.`];
  }
}

const DID: Record<NonNullable<SnailRow['did']>, string> = {
  ticket: 'New ticket', race: 'Race bet', garden: 'Garden', wait: 'Waits, +1', late: 'Too slow',
};

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

const race: Scene = (root, first) => {
  const start = first.view.data as SnailsTv;
  const clock = timerBadge(root);
  const title = h('div.snails-title.display');
  const why = h('div.snails-why');
  const leg = h('b');
  const queue = SNAILS.map((_, i) => face(i));

  const trails = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  trails.setAttribute('class', 'snails-trails');
  trails.setAttribute('viewBox', '0 0 1920 1080');
  const racers = SNAILS.map((_, i) => ({ el: h('div.snails-racer', {}, snail(i)), space: -1, level: 0 }));
  const field = h('div.snails-field');
  const sign = h('div.snails-sign');
  const pot = h('div.snails-pot', {}, sign, h('div', { html: POT }));

  const heads = SNAILS.map((name, i) => {
    const stubs = PRICES.map((n) => h('u', {}, String(n)));
    const el = h('div.snails-head', { style: `--c:${COLORS[i]}` }, h('em.display'), face(i), ...stubs);
    return { el, stubs, name };
  });
  const count = start.rows.length;
  const height = Math.min(196, 636 / count);
  const rows = new Map(start.rows.map(({ id }) => {
    const p = byId(first, id);
    const look = avatar(p);
    const note = h('span');
    const cells = SNAILS.map(() => h('div.snails-cell'));
    const total = h('b.display');
    const seals = h('small');
    const plus = h('em.display');
    const purse = h('div.snails-purse', {}, total, plus, seals);
    const el = h('div.snails-row', { style: `height:${height - 5}px;margin-bottom:5px` }, look, h('div.snails-who', {}, h('b', {}, p.name), note), ...cells, purse);
    return [id, { el, look, note, cells, total, seals, plus, purse, shown: '', sealed: -1 }];
  }));

  root.append(
    h('div.snails-garden', { html: GARDEN }), trails, title, why,
    h('div.snails-queue', {}, h('span', {}, 'Still to crawl'), h('div', {}, ...queue)),
    field, ...racers.map((r) => r.el), pot,
    h('div.snails-leg', {}, h('span', {}, `Race ${start.race} of ${RACES}`), leg),
    h('div.snails-booth', {}, h('div.snails-awning'),
      h('div.snails-heads', {}, h('div.snails-pays', {}, h('span', {}, 'Leg tickets'), h('small', {}, 'Next in white')), ...heads.map((c) => c.el), h('div.snails-pays.last', {}, coin())),
      h('div.snails-rows', { class: `snails-rows ${count < 5 ? 'snails-few' : ''}` }, ...[...rows.values()].map((r) => r.el))),
  );

  const trail = (path: Spot[], color: string, ms: number) => {
    if (path.length < 2) return;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', `M${path.map(({ x, y }) => `${x} ${y + 4}`).join('L')}`);
    line.setAttribute('stroke', color);
    trails.append(line);
    const length = line.getTotalLength();
    line.style.strokeDasharray = String(length);
    line.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: ms, easing: 'linear' });
    setTimeout(() => line.remove(), 14_000);
  };

  const turn = (i: number, space: number) => racers[i].el.classList.toggle('left', space > 9);

  /** Moves whoever is not where the server says. Those who are carried stay on top all the way. */
  const settle = (track: number[][], live: boolean, mover?: number) => {
    const moved = track.reduce<number[]>((all, stack, space) => all.concat(stack.filter((s) => racers[s].space !== space)), []);
    track.forEach((stack, space) => stack.forEach((s, level) => {
      const r = racers[s];
      const from = r.space;
      if (from === space && r.level === level) return;
      r.space = space;
      r.level = level;
      const z = (space > 9 ? 20 : 5) + 6 - level;
      if (!live || from < 0 || from === space) {
        put(r.el, stackAt(space, level));
        r.el.style.zIndex = String(z);
        turn(s, space);
        return;
      }
      const seat = moved.indexOf(s);
      const way = Math.sign(space - from);
      const between = Array.from({ length: Math.abs(space - from) - 1 }, (_, i) => from + way * (i + 1));
      const at = r.el.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number);
      r.el.style.zIndex = String(40 - seat);
      r.el.classList.add('moving');
      turn(s, Math.min(from, space));
      void walk(r.el, [{ x: at[0], y: at[1] }, ...between.map((n) => stackAt(n, seat, 12)), stackAt(space, level)], {
        ms: CRAWL_MS, hop: 0, onStep: (i) => turn(s, from + way * i),
      }).then(() => {
        r.el.style.zIndex = String(z);
        r.el.classList.remove('moving');
      });
      if (s === mover) trail([from, ...between, space].map((n) => SPACES[n]), COLORS[s], CRAWL_MS * (between.length + 1));
    }));
  };

  let step = '';
  let planted = '';
  return (state) => {
    const d = state.view.data as SnailsTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.dataset.phase = d.phase;
    root.classList.toggle('cheering', ANTS_CHEER.has(d.phase));
    const key = [d.leg, d.waiting.length, d.phase].join();
    const live = step !== '' && key !== step;
    if (key !== step) {
      const [text, note] = headline(state, d);
      replace(title, text);
      replace(why, note);
      if (live) replay(title, 'fresh');
      replace(leg, `Leg ${d.leg}. A race bet pays ${d.racePays}.`);
      replace(sign, d.phase === 'drawn' && d.now ? h('div', {}, snail(d.now.snail), h('b.display', {}, String(d.now.steps)), h('span', {}, d.now.steps > 1 ? 'spaces' : 'space')) : false);
      if (d.phase === 'over') confetti(root, 50);
    }
    const before = step;
    step = key;
    queue.forEach((el, i) => el.classList.toggle('gone', !d.waiting.includes(i) || (d.phase === 'crawl' && d.now?.snail === i)));

    const plants = JSON.stringify(d.pieces);
    if (plants !== planted) {
      const known: string[] = planted ? (JSON.parse(planted) as SnailsTv['pieces']).map((p) => `${p.by}${p.space}`) : [];
      planted = plants;
      replace(field, ...d.pieces.map((p) => {
        const { x, y } = SPACES[p.space];
        return h('div.snails-plant', { class: `snails-plant ${before && !known.includes(`${p.by}${p.space}`) ? 'fresh' : ''}`, 'data-space': p.space, style: `left:${x}px;top:${y}px` },
          garden(p.kind), avatar(byId(state, p.by)));
      }));
    }
    settle(d.track, !!before, d.now?.snail);

    const [lead, second] = order(d.track);
    const paid = d.phase === 'pay';
    heads.forEach((c, i) => {
      c.stubs.forEach((s, at) => {
        s.classList.toggle('sold', at < d.sold[i]);
        s.classList.toggle('next', at === d.sold[i]);
      });
      c.el.classList.toggle('won', paid && (i === lead || i === second));
      replace(c.el.firstElementChild!, paid && i === lead ? PLACES[0] : paid && i === second ? PLACES[1] : '');
    });

    for (const r of d.rows) {
      const row = rows.get(r.id)!;
      const wanted = JSON.stringify([r, d.phase]);
      if (row.shown === wanted) continue;
      row.shown = wanted;
      const won = r.gained ?? 0;
      row.el.className = `snails-row ${d.phase === 'choose' && r.ready ? 'ready' : ''} ${won > 0 ? 'rich' : ''} ${byId(state, r.id).connected ? '' : 'away'}`;
      setMood(row.look, won > 0 ? 'happy' : won < 0 ? 'sad' : 'idle');
      replace(row.note, d.phase === 'choose' ? (r.ready ? 'Ready' : 'Choosing') : r.did ? DID[r.did] : '');
      row.cells.forEach((cell, i) => {
        const mine = r.tickets.filter((t) => t.snail === i);
        replace(cell, ...mine.map((t, at) => h('u', {
          class: `${t.won === undefined ? '' : t.won > 0 ? 'good' : 'bad'} ${d.phase === 'choices' && r.did === 'ticket' && r.tickets[r.tickets.length - 1] === t && at === mine.length - 1 ? 'fresh' : ''}`,
          style: `background-color:${COLORS[i]}`,
        }, t.won === undefined ? String(t.pays) : signed(t.won))));
      });
      replace(row.total, String(r.coins));
      if (row.sealed !== r.sealed) {
        row.sealed = r.sealed;
        row.seals.innerHTML = ENVELOPE.repeat(r.sealed);
      }
      replace(row.plus, r.gained !== undefined && signed(won));
      if (!live) continue;
      if (d.phase === 'choices' && r.did === 'wait') void fly(root, coin(), heads[2].el, row.total, 700);
      if (d.phase === 'garden' && d.hit?.by === r.id) {
        const from = field.querySelector(`[data-space="${d.hit.space}"]`);
        if (from) [0, 140].forEach((wait) => setTimeout(() => root.isConnected && from.isConnected && void fly(root, coin(), from, row.total, 900), wait));
      }
      if (paid) Array.from({ length: Math.min(6, Math.max(0, won)) }, (_, n) =>
        setTimeout(() => root.isConnected && void fly(root, coin(), heads[lead].el, row.total, 700), 400 + n * 110));
    }
  };
};

/** Shakes, and then the next snail comes out. */
const POT = `<svg viewBox="0 0 240 190" aria-hidden="true"><ellipse cx="120" cy="180" rx="96" ry="10" opacity=".25"/>
  <path d="M34 48h172l-24 126q-62 14-124 0z" fill="#c8643a" stroke="#7d3519" stroke-width="5"/><path d="M22 16h196v38H22z" fill="#e07c4c" stroke="#7d3519" stroke-width="5"/>
  <path d="M46 26h40" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>
  <circle cx="88" cy="98" r="13" fill="#fff"/><circle cx="152" cy="98" r="13" fill="#fff"/><circle cx="91" cy="94" r="6"/><circle cx="149" cy="94" r="6"/><path d="M94 134q26 20 52 0" fill="none" stroke="#5a2410" stroke-width="7" stroke-linecap="round"/></svg>`;

const envelope = (e: EnvelopeView, fresh: boolean) => e.bet
  ? h('div', { class: `snails-letter open ${e.won! > 0 ? 'good' : 'bad'} ${fresh ? 'fresh' : ''}` }, face(e.bet.snail), h('span', {}, e.bet.on === 'first' ? 'wins' : 'is last'), h('b.display', {}, signed(e.won!)))
  : h('div.snails-letter', { html: ENVELOPE });

const finish: Scene = (root, first) => {
  const start = first.view.data as FinishTv;
  const lead = h('div.snails-why');
  const rows = start.rows.map(({ id }) => {
    const p = byId(first, id);
    const look = avatar(p);
    const letters = h('div.snails-letters');
    const total = h('b.display');
    return { id, look, letters, total, shown: '', el: h('div.snails-card', {}, look, h('div.snails-card-name', {}, p.name), letters, h('div.snails-card-coins', {}, total, coin())) };
  });
  root.append(
    h('div.snails-title.display', {}, 'The sealed race bets'), lead,
    h('div.snails-result', {}, h('div.snails-best', {}, h('p.display', {}, 'First'), snail(start.first), h('b', {}, SNAILS[start.first])),
      h('div.snails-worst', {}, h('p.display', {}, 'Last'), snail(start.last), h('b', {}, SNAILS[start.last]))),
    h('div', { class: `snails-cards ${rows.length > 4 ? 'many' : ''}` }, ...rows.map((r) => r.el)),
  );
  return (state) => {
    const d = state.view.data as FinishTv;
    replace(lead, d.of ? `Early bets pay more. A wrong one costs 1 coin. ${d.opened} of ${d.of} open.` : 'Nobody made a race bet this time.');
    d.rows.forEach((r, i) => {
      const row = rows[i];
      const wanted = JSON.stringify([r, d.open?.id === r.id && d.open.index]);
      if (row.shown === wanted) return;
      row.shown = wanted;
      const at = d.open?.id === r.id ? d.open.index : -1;
      const won = r.envelopes[at]?.won;
      row.el.classList.toggle('now', at >= 0);
      setMood(row.look, won === undefined ? 'idle' : won > 0 ? 'happy' : 'sad');
      replace(row.letters, ...(r.envelopes.length ? r.envelopes.map((e, n) => envelope(e, n === at)) : [h('span', {}, 'No race bets')]));
      replace(row.total, String(r.coins));
    });
  };
};

export const snailsScenes: Record<string, Scene> = {
  'snails:intro': introScene('Snail Derby', [
    ['Race', 'Each snail crawls once per leg, 1 to 3 spaces. It carries everybody on its back. The highest is ahead.'],
    ['Bet', 'Buy tickets for the leader of the leg, or bet in secret on the first and last of the race. Early bets pay more.'],
    ['Meddle', 'Lettuce moves a snail 1 ahead, and salt 1 back. Both pay you 2 coins. The most coins after 2 races win.'],
  ]),
  'snails:race': race,
  'snails:finish': finish,
  'snails:final': finalScene,
};
