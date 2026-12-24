import {
  counted, FINE, GUESS_PAYS, INFO, isLegal, MOST_BONUS, SORRY, START_COINS, WANTED_REWARD, worthOf, type CustomsBag, type CustomsSeat, type CustomsTv,
} from '../../games/customs/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { cash, COIN } from '../lib/cash.ts';
import { CAP, good, suitcase } from '../lib/customs.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './customs.css';

const INK = '#1d1a2f';
/** The hall: windows with a plane, signs, the floor, and the frame of the belt. */
const HALL = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M0 0h1920v640H0z" fill="#2f6f8f"/><path d="M0 0h1920v216H0z" fill="#28607c"/>
  ${[330, 770, 1210].map((x) => `<rect x="${x}" y="250" width="400" height="270" rx="26" fill="#16394b"/><rect x="${x + 14}" y="264" width="372" height="242" rx="16" fill="#8fd0ee"/><path d="M${x + 14} 440h372v50q0 16-16 16H${x + 30}q-16 0-16-16z" fill="#7fb98a"/>`).join('')}
  <path d="M380 340q30-34 60-10 30-20 52 14zM1300 330q34-40 70-8 26-16 44 10zM1010 300q24-28 50-6 20-14 34 8z" fill="#fff" opacity=".8"/>
  <g class="customs-plane"><path d="M560 400q130-34 330-24l44-52h28l-14 62q10 18-20 24-190 26-340 10-44-6-28-20z" fill="#fff6e0" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M700 404l-70 68h44l110-66z" fill="#f2553d" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M600 388h40v14h-40z" fill="${INK}"/>${[680, 720, 760, 800, 840].map((x) => `<circle cx="${x}" cy="392" r="8" fill="#5cb8ff"/>`).join('')}</g>
  ${[754, 1194].map((x) => `<path d="M${x} 216h-8v424h24V216z" fill="#24556d"/>`).join('')}
  <path d="M0 640h1920v440H0z" fill="#1f4c63"/><path d="M0 640h1920v12H0z" fill="#16394b"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${i * 340 - 260} 1080L${i * 210 + 330} 652" stroke="#1a4156" stroke-width="6"/>`).join('')}
  <path d="M-20 806h1960v64H-20z" fill="${INK}"/><path d="M-20 826h1960v34H-20z" fill="#4b5272"/>${Array.from({ length: 17 }, (_, i) => `<circle cx="${i * 120 + 10}" cy="843" r="11" fill="${INK}"/><circle cx="${i * 120 + 10}" cy="843" r="4" fill="#8d95a8"/>`).join('')}</svg>`;

/** The desk that the officer sits behind. */
const DESK = `<svg viewBox="0 0 360 230" aria-hidden="true"><path d="M20 20h320l16 206H4z" fill="#8a5227" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M4 6h352v26H4z" fill="#b3743a" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M60 62h240v96H60z" fill="#28406b" stroke="${INK}" stroke-width="5"/><text x="180" y="122" font-family="Chango" font-size="35" text-anchor="middle" fill="#ffc63a">CUSTOMS</text><path d="M286 6V-6h-10v-18q0-10 14-10t14 10v18h-10V6z" fill="#f2553d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`;

const capped = (face: HTMLElement) => h('div.customs-capped', {}, face, h('div.customs-cap', { html: CAP }));
const title = (text: string, small = '') => h('div.customs-title', {}, h('div.display', {}, text), small && h('p', {}, small));
const nameOf = (state: TvState, id: string) => byId(state, id).name;
const seatOf = (d: CustomsTv, id: string) => d.seats.findIndex((s) => s.id === id);

function poster(d: CustomsTv, cls = '') {
  return h('div', { class: `customs-poster ${cls}` }, h('b.display', {}, 'Wanted'), good(d.wanted!), h('span', {}, INFO[d.wanted!].label));
}

/** Who sits where, with their coins. It flies coins from one to another when some change hands. */
function purseStrip(root: HTMLElement, first: TvState) {
  const { seats } = first.view.data as CustomsTv;
  const panels = seats.map((s) => {
    const face = avatar(byId(first, s.id));
    const coins = h('b.display');
    const bags = h('div.customs-kept');
    const change = h('div.customs-change.display');
    const cap = h('div.customs-cap', { html: CAP });
    return { id: s.id, face, coins, bags, change, cap, el: h('div.customs-panel', {}, h('div.customs-capped', {}, face, cap), h('div.customs-info', {},
      h('div.nick', {}, byId(first, s.id).name), h('div.customs-coins', {}, h('i', { html: COIN }), coins), bags), change) };
  });
  root.append(h('div.customs-strip', { style: `--n:${seats.length}` }, ...panels.map((p) => p.el)));
  let last = '';
  const kept = (s: CustomsSeat, seat: number) => {
    const kinds = [...new Set(s.seen)];
    return [s.closed > 0 && h('span', {}, suitcase(seat), String(s.closed)), ...kinds.map((g) => h('span', {}, good(g), String(s.seen.filter((x) => x === g).length)))];
  };
  return {
    update(state: TvState, d: CustomsTv, animate: boolean) {
      panels.forEach((p, i) => {
        const s = d.seats[i];
        const change = d.moves.reduce((sum, m) => sum + (m.to === s.id ? m.amount : 0) - (m.from === s.id ? m.amount : 0), 0);
        const moved = d.moves.some((m) => m.to === s.id || m.from === s.id);
        p.coins.textContent = String(s.coins);
        p.change.textContent = moved ? `${change < 0 ? '−' : '+'}${Math.abs(change)}` : '';
        p.change.className = `customs-change display ${moved ? (change > 0 ? 'up' : 'down') : ''}`;
        const officer = d.officer === s.id && d.phase !== 'stall' && d.phase !== 'most';
        p.cap.style.display = officer ? '' : 'none';
        p.el.className = `customs-panel ${officer ? 'officer' : ''} ${d.bag?.id === s.id || d.stall?.id === s.id ? 'turn' : ''} ${moved ? 'moved' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
        setMood(p.face, moved ? (change > 0 ? 'happy' : 'sad') : 'idle');
        replace(p.bags, ...(d.phase === 'stall' || d.phase === 'most' ? [] : kept(s, i)));
      });
      const key = JSON.stringify([d.phase, d.moves]);
      if (key === last) return;
      last = key;
      if (!animate) return;
      for (const m of d.moves) {
        const spot = (id?: string) => panels.find((p) => p.id === id)?.el.querySelector('.customs-coins');
        const [from, to] = [spot(m.from), spot(m.to)];
        const source = from ?? root.querySelector('.customs-title') ?? root.querySelector('.customs-strip')!;
        if (to) for (let i = 0; i < Math.min(5, m.amount); i++) setTimeout(() => root.isConnected && to.isConnected && void fly(root, h('div.customs-flying', { html: COIN }), source, to, 700), i * 90);
      }
    },
  };
}

function packing(state: TvState, d: CustomsTv) {
  const busy = d.seats.filter((s) => s.id !== d.officer);
  return [
    title(`${nameOf(state, d.officer)} is the customs officer`, 'Everybody else: pack a suitcase, and say what is inside. You may lie.'),
    h('div.customs-packers', { style: `--n:${busy.length}` }, ...busy.map((s) => {
      const done = d.ready.includes(s.id);
      return h('div.customs-packer', { class: `customs-packer ${done ? 'done' : ''}`, 'data-id': s.id }, avatar(byId(state, s.id), done ? 'happy' : 'idle'), suitcase(seatOf(d, s.id), done ? '' : 'open'),
        h('b', {}, done ? 'Ready' : 'Packing'));
    })),
    h('div.customs-booth', {}, capped(avatar(byId(state, d.officer))), h('div.customs-counter', { html: DESK })),
  ];
}

const stampOf = (d: CustomsTv) => ({ open: 'Open it!', free: 'Go on!', bribe: 'Paid!', late: 'Too late!' })[d.verdict!];

/** The headline and the line below it, for each step at the desk. */
function news(state: TvState, d: CustomsTv, bag: CustomsBag): [string, string] {
  const who = nameOf(state, bag.id);
  const officer = nameOf(state, d.officer);
  const lies = bag.items.filter((g) => g !== bag.kind).length;
  const paid = d.moves[0]?.amount ?? 0;
  const short = (due: number) => (paid < due ? 'That is all the money there is.' : '');
  switch (d.phase) {
    case 'desk': return [d.heard ? `${officer}, what will it be?` : `Convince ${officer}!`, d.heard ? 'Open it, let it through, or take a bribe.' : `${who}, talk. ${officer}, ask questions.`];
    case 'verdict': return d.verdict === 'open' ? [`${officer} wants to look`, 'Everybody hold on to your socks.']
      : d.verdict === 'bribe' ? [`${who} paid ${paid} ${paid === 1 ? 'coin' : 'coins'}`, `And ${officer} saw nothing.`]
      : d.verdict === 'free' ? ['Through, without a look', `${officer} did not open it.`] : ['Time is up', 'The suitcase goes through by itself.'];
    case 'open': return ['What is inside?', `${who} said: ${counted(bag.count, bag.kind)}.`];
    case 'result': return lies
      ? [`${who} pays ${paid}`, `${lies} not declared, ${FINE} coins each. The airport keeps ${lies === 1 ? 'it' : 'them'}. ${short(lies * FINE)}`]
      : [`All true! ${officer} pays ${paid}`, `${SORRY} coins for each of the ${bag.count}, to say sorry. ${short(bag.count * SORRY)}`];
    case 'reward': return [`${officer} found it!`, `The reward for the ${INFO[d.wanted!].one} is ${WANTED_REWARD} coins.`];
    default: {
      const caught = d.verdict === 'open' && lies > 0;
      return [caught ? 'A lie was found' : 'No lie was found', d.moves.length ? `Whoever guessed that gets ${caught ? GUESS_PAYS.yes : GUESS_PAYS.no}.` : 'Nobody guessed that.'];
    }
  }
}

/** One suitcase in front of the officer. The parts stay, so the goods come out of the same suitcase one by one. */
function deskView(state: TvState, start: CustomsTv, animate: boolean) {
  const bag = start.bag!;
  const others = start.seats.filter((s) => s.id !== start.officer && s.id !== bag.id);
  const head = h('div.customs-head');
  const passenger = avatar(byId(state, bag.id), 'idle');
  const officer = avatar(byId(state, start.officer), 'idle');
  const box = suitcase(seatOf(start, bag.id), 'big');
  const slots = Array.from({ length: bag.count }, () => h('div.customs-slot', {}, h('i.display', {}, '?')));
  const row = h('div.customs-row', {}, ...slots);
  const stamp = h('div.customs-stamp.display');
  const line = h('div.customs-line');
  const crowd = others.map((s) => {
    const face = avatar(byId(state, s.id));
    const tag = h('b');
    return { id: s.id, face, tag, el: h('div.customs-guesser', {}, face, tag) };
  });
  const el = h('div', { class: `customs-desk ${animate ? 'arrive' : ''}` }, head,
    h('div.customs-claim', {}, h('small', {}, `${nameOf(state, bag.id)} says:`), h('div', {}, good(bag.kind), h('b.display', {}, counted(bag.count, bag.kind)))),
    h('div.customs-passenger', {}, passenger), line, row, box, stamp,
    h('div.customs-booth', {}, capped(officer), h('div.customs-counter', { html: DESK })),
    h('div.customs-crowd', {}, h('p', {}, h('b', {}, nameOf(state, bag.peeker)), ' saw one thing inside. Ask!'), h('div', {}, h('span', {}, 'Will a lie be found?'), ...crowd.map((c) => c.el))),
    poster(start, 'pinned'));
  let headline = '';
  return {
    el,
    update(now: TvState, d: CustomsTv) {
      const b = d.bag!;
      const text = news(now, d, b);
      if (text.join() !== headline) replace(head, title(...text));
      headline = text.join();
      const opened = d.verdict === 'open' && d.phase !== 'verdict';
      const lies = b.items.filter((g) => g !== b.kind).length;
      const done = opened && b.items.length === b.count && d.phase !== 'open';
      el.dataset.phase = d.phase;
      el.dataset.verdict = d.verdict ?? '';
      el.classList.toggle('opened', opened);
      box.classList.toggle('open', opened);
      const moods: [Mood, Mood] = !d.verdict ? ['idle', 'idle'] : d.phase === 'verdict' && !opened && d.verdict !== 'open' ? ['happy', d.verdict === 'bribe' ? 'happy' : 'idle']
        : done ? (lies ? ['sad', 'happy'] : ['happy', 'sad']) : opened && lies ? ['panic', 'happy'] : d.verdict === 'open' ? ['panic', 'idle'] : ['happy', 'idle'];
      setMood(passenger, moods[0]);
      setMood(officer, moods[1]);
      b.items.forEach((g, i) => {
        if (slots[i].dataset.good === g) return;
        slots[i].dataset.good = g;
        slots[i].className = `customs-slot out ${g === b.kind ? 'fine' : 'hidden-good'}`;
        replace(slots[i], good(g), h('b', {}, g === b.kind ? 'Declared' : isLegal(g) ? 'Not declared!' : 'Forbidden!'));
      });
      const label = d.phase === 'verdict' || (d.phase === 'guesses' && d.verdict !== 'open') ? stampOf(d) : done && d.phase !== 'guesses' ? (lies ? 'Caught!' : 'Honest!') : '';
      if (stamp.textContent !== label) {
        stamp.textContent = label;
        stamp.className = `customs-stamp display ${label ? 'on' : ''} ${label === 'Caught!' || label === 'Open it!' ? 'bad' : ''}`;
      }
      replace(line, d.queue.length > 0 && h('small', {}, 'Next'), ...d.queue.map((id) => suitcase(seatOf(d, id))));
      for (const c of crowd) {
        const guess = d.guesses?.[c.id];
        const won = d.moves.find((m) => m.to === c.id);
        c.el.className = `customs-guesser ${guess && won ? 'won' : ''} ${b.guessed.includes(c.id) ? 'done' : ''}`;
        c.tag.textContent = guess ? (guess === 'yes' ? 'Yes' : 'No') : b.guessed.includes(c.id) ? '✓' : '...';
      }
    },
  };
}

function stallView(state: TvState, d: CustomsTv) {
  const s = d.stall!;
  const seat = seatOf(d, s.id);
  const secret = s.bags.flatMap((b) => (b.items ?? []).filter((g) => g !== b.kind));
  const open = s.worth !== undefined;
  const who = nameOf(state, s.id);
  return [
    title(open ? (secret.length ? `${who} smuggled ${secret.length} ${secret.length === 1 ? 'thing' : 'things'}!` : `${who} smuggled nothing`) : `What did ${who} get away with?`,
      open ? `${secret.length ? `Secret goods for ${worthOf(secret)} coins. ` : ''}Everything together sells for ${s.worth}.` : s.bags.length ? 'Nobody ever opened these.' : 'Every suitcase was opened.'),
    h('div.customs-market', {}, h('div.customs-seller', {}, avatar(byId(state, s.id), open ? 'happy' : 'idle'), open && h('div.customs-worth', {}, cash(`+${s.worth}`))),
      h('div.customs-bags', { class: `customs-bags ${s.bags.length > 3 ? 'many' : ''}` },
        ...s.bags.map((b, i) => h('div.customs-opened', { style: `--i:${i}` }, suitcase(seat, open ? 'open' : ''), h('div', {}, h('small', {}, `Said: ${counted(b.count, b.kind)}`),
          h('div', {}, ...(b.items ?? []).map((g) => h('span', { class: g === b.kind ? '' : 'secret' }, good(g))), !b.items && h('span.closed.display', {}, '?'))))),
        s.seen.length > 0 && h('div.customs-opened.checked', {}, h('div', {}, h('small', {}, 'Opened by officers, and legal'), h('div', {}, ...s.seen.map((g) => h('span', {}, good(g))))))))];
}

function mostView(state: TvState, d: CustomsTv) {
  const { good: kind, counts } = d.most!;
  const top = Math.max(...counts.map((c) => c.count));
  const winners = top ? counts.filter((c) => c.count === top) : [];
  return [
    title(`The most ${INFO[kind].many}`, winners.length ? `${winners.map((c) => nameOf(state, c.id)).join(' and ')}: ${MOST_BONUS} extra coins${winners.length > 1 ? ' each' : ''}.` : 'Nobody has any. No bonus.'),
    h('div.customs-ranking', {}, good(kind, 'huge'), h('div', {}, ...counts.map((c) =>
      h('div', { class: `customs-count ${top && c.count === top ? 'won' : ''}` }, avatar(byId(state, c.id), top && c.count === top ? 'happy' : 'idle'), h('span', {}, nameOf(state, c.id)), h('b.display', {}, String(c.count)))))),
  ];
}

const hall: Scene = (root, first) => {
  root.append(h('div.customs-hall', { html: HALL }));
  const clock = timerBadge(root);
  const stage = h('div.customs-stage');
  const belt = h('div.customs-belt');
  const tag = h('div.customs-round');
  root.append(belt, stage, tag);
  const strip = purseStrip(root, first);
  let shown = '';
  let desk: ReturnType<typeof deskView> | undefined;
  return (state) => {
    const d = state.view.data as CustomsTv;
    const animate = shown !== '';
    clock.set(state.view.timer);
    root.classList.toggle('customs-timed', !!state.view.timer);
    root.dataset.phase = d.phase;
    const atDesk = !!d.bag && d.phase !== 'stall' && d.phase !== 'most';
    const key = atDesk ? `desk ${d.round} ${d.bag!.id}` : [d.phase, d.round, d.stall?.id, d.stall?.worth, d.most?.good].join();
    if (key !== shown) {
      shown = key;
      desk = atDesk ? deskView(state, d, animate) : undefined;
      if (desk) replace(stage, desk.el);
      else if (d.phase === 'pack') replace(stage, ...packing(state, d));
      else if (d.phase === 'wanted') {
        replace(stage, title(`Most wanted: ${INFO[d.wanted!].label.toLowerCase()}`, `If ${nameOf(state, d.officer)} finds it, there is a reward of ${WANTED_REWARD} coins.`), poster(d, 'large'),
          h('div.customs-booth', {}, capped(avatar(byId(state, d.officer), 'happy')), h('div.customs-counter', { html: DESK })));
      } else if (d.phase === 'stall') replace(stage, ...stallView(state, d));
      else replace(stage, ...mostView(state, d));
    }
    if (d.phase === 'pack') {
      for (const el of stage.querySelectorAll<HTMLElement>('.customs-packer')) {
        const done = d.ready.includes(el.dataset.id!);
        if (done === el.classList.contains('done')) continue;
        el.classList.toggle('done', done);
        el.querySelector('.customs-case')!.classList.toggle('open', !done);
        el.querySelector('b')!.textContent = done ? 'Ready' : 'Packing';
        setMood(el.firstChild as HTMLElement, done ? 'happy' : 'idle');
      }
    }
    desk?.update(state, d);
    tag.textContent = d.phase === 'stall' || d.phase === 'most' ? 'The market' : `Round ${d.round} of ${d.rounds}`;
    strip.update(state, d, animate);
  };
};

export const customsScenes: Record<string, Scene> = {
  'customs:intro': introScene('Nothing to Declare', [
    ['Pack', `Everybody starts with ${START_COINS} coins. Pack a suitcase and declare one kind of goods. The number is true. The rest may be a lie.`],
    ['Talk', 'The officer can open it, let it through, or take a bribe. Somebody in the queue saw one thing inside.'],
    ['Pay', `Hidden goods are lost, and cost ${FINE} coins each. For an honest bag, the officer pays ${SORRY} each. The richest wins.`],
  ]),
  'customs:hall': hall,
  'customs:final': finalScene,
};
