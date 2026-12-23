import { boardOf, type Board } from '../../games/board/boards.ts';
import { AWARDS, formatOf, WHEEL } from '../../games/board/content.ts';
import { MOST_ITEMS, PRICE, type AwardsTv, type BoardSeat, type BoardTv, type ContestSeat, type ContestTv, type Now } from '../../games/board/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { bananaArt, coinArt, eventArt, itemArt, NUMBERS, spaceArt, spaceSvg, STANDS, trapArt, trophyArt } from '../lib/board.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { tumblingDie } from '../lib/tumble.ts';
import * as audio from './audio.ts';
import { mapArt } from './board-maps.ts';
import { introScene, podiumScene } from './common.ts';
import { put, walk, type Spot } from './pieces.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './board.css';

const nameOf = (state: TvState, id: string) => byId(state, id).name;
const standOf = (state: TvState, id: string) => STANDS[state.players.findIndex((p) => p.id === id) % STANDS.length];
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Where every piece stands. Pieces on the same space share it. */
function places(board: Board, seats: BoardSeat[]) {
  const spots = new Map<string, Spot>();
  for (const seat of seats) {
    const here = seats.filter((s) => s.at === seat.at);
    const i = here.indexOf(seat);
    const { x, y } = board.spaces[seat.at];
    const wide = Math.min(48, 150 / here.length);
    spots.set(seat.id, { x: x + (i - (here.length - 1) / 2) * wide, y: y - 8 + (here.length > 1 ? (i % 2) * 22 - 6 : 0) });
  }
  return spots;
}

function sidePanel(state: TvState, d: BoardTv) {
  const label = h('div.bd-round-text.display');
  const dots = Array.from({ length: d.rounds }, (_, i) => h('i', { class: i >= d.rounds - 2 ? 'double' : '' }));
  const rows = d.seats.map((s) => {
    const p = byId(state, s.id);
    const face = avatar(p);
    const trophies = h('b.display');
    const money = h('b.display');
    const items = h('div.bd-items');
    const flag = h('div.bd-flag');
    const el = h('div.bd-row', {}, h('div.bd-face', { style: `background:${standOf(state, s.id)}` }, face),
      h('div.bd-who', {}, h('div.bd-name', {}, p.name), h('div.bd-purse', {}, trophyArt(), trophies, coinArt(), money)), items, flag);
    return { id: s.id, el, face, trophies, money, items, flag, shown: '' };
  });
  const el = h('aside.bd-panel', { 'data-few': d.seats.length < 6 ? 'yes' : undefined }, h('div.bd-round', {}, label, h('div.bd-dots', {}, ...dots)), h('div.bd-rows', { style: `--rows:${Math.max(4, d.seats.length)}` }, ...rows.map((r) => r.el)));
  return {
    el,
    update(next: TvState, now: BoardTv) {
      label.textContent = now.round ? `Round ${now.round} of ${now.rounds}` : `${now.rounds} rounds`;
      dots.forEach((dot, i) => dot.classList.toggle('on', i < now.round));
      const best = Math.max(...now.seats.map((s) => s.trophies * 1000 + s.coins));
      for (const row of rows) {
        const seat = now.seats.find((s) => s.id === row.id)!;
        const change = now.now?.coins?.find((c) => c.id === row.id)?.n;
        row.trophies.textContent = String(seat.trophies);
        row.money.textContent = String(seat.coins);
        const items = seat.items.join();
        if (row.shown !== items) {
          row.shown = items;
          replace(row.items, ...seat.items.map(itemArt));
        }
        const chooses = now.choosing?.find((c) => c.id === row.id)?.what;
        row.el.classList.toggle('active', now.now?.who === row.id || (!!chooses && !seat.done));
        row.el.classList.toggle('first', now.round > 1 && seat.trophies * 1000 + seat.coins === best);
        row.el.classList.toggle('away', !byId(next, row.id).connected);
        const waits = now.step === 'roll' || !!chooses;
        row.flag.textContent = waits ? (seat.done ? 'Ready' : '...') : change ? signed(change) : '';
        row.flag.className = `bd-flag ${waits ? (seat.done ? 'ready' : 'waits') : change ? (change > 0 ? 'plus' : 'minus') : ''}`;
        setMood(row.face, change ? (change > 0 ? 'happy' : 'sad') : seat.done && waits ? 'happy' : 'idle');
      }
    },
  };
}

function wheelArt() {
  const colors = ['#ffc63a', '#f2553d', '#ff8fb8', '#3fc7a0', '#5cb8ff', '#ffc63a', '#8f6bd6', '#fff6e0'];
  const n = WHEEL.length;
  const point = (turn: number, r: number) => {
    const a = (turn / n) * Math.PI * 2 - Math.PI / 2;
    return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
  };
  const slices = WHEEL.map(({ label }, i) => `<path d="M200 200L${point(i - 0.5, 176)}A176 176 0 0 1 ${point(i + 0.5, 176)}z" fill="${colors[i]}" stroke="#1d1a2f" stroke-width="4"/>
    <text x="200" y="70" transform="rotate(${(i * 360) / n} 200 200)" font-family="Chango" font-size="${label.length > 4 ? 23 : 34}" fill="#1d1a2f" text-anchor="middle">${label}</text>`).join('');
  const disc = h('div.bd-disc', { html: `<svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="196" fill="#6b3f22"/>${slices}<circle cx="200" cy="200" r="34" fill="#1d1a2f"/><circle cx="200" cy="200" r="14" fill="#ffc63a"/></svg>` });
  const el = h('div.bd-wheel', {}, disc, h('div.bd-pin'));
  const angle = (i: number) => -(i * 360) / n;
  return {
    el,
    set: (i: number) => void (disc.style.transform = `rotate(${angle(i)}deg)`),
    spin(i: number) {
      this.set(i);
      disc.animate([{ transform: `rotate(${angle(i) - 1800}deg)` }, { transform: `rotate(${angle(i)}deg)` }], { duration: 2600, easing: 'cubic-bezier(.15, .6, .2, 1)' });
    },
  };
}

/** What appears large in the middle of the board. */
function popFor(state: TvState, d: BoardTv, now: Now, fresh: boolean): HTMLElement | undefined {
  const card = (cls: string, ...inside: (Node | false | undefined)[]) => h('div', { class: `bd-pop ${cls}` }, ...inside.filter((x): x is Node => !!x));
  const face = (id: string, mood: Mood) => h('div.bd-duelist', { style: `background:${standOf(state, id)}` }, avatar(byId(state, id), mood));
  if (now.kind === 'wheel') {
    const wheel = wheelArt();
    if (fresh && !now.coins && !now.paths && !now.item && now.text.includes('spins')) wheel.spin(now.wheel!);
    else wheel.set(now.wheel!);
    return card('bare', wheel.el);
  }
  if (now.kind === 'round') return card('big', h('div.display', {}, d.round ? `Round ${d.round}` : boardOf(d.board).name), d.double && h('b', {}, 'Everything counts double'), !d.round && h('div.bd-price', {}, trophyArt(), h('span', {}, '='), coinArt(), h('b.display', {}, String(PRICE))));
  if (now.kind === 'trophy') return card('bare rays', trophyArt());
  if (now.kind === 'duel' && now.other) return card('versus', face(now.who!, 'happy'), h('span.display', {}, 'vs'), face(now.other, 'panic'));
  if (now.kind === 'event' || now.kind === 'jump') return now.item ? card('', itemArt(now.item)) : card('', eventArt(now.event!));
  if (now.item && now.kind !== 'warp') return card(now.kind === 'gift' ? 'gift' : '', itemArt(now.item));
  if (now.kind === 'slip') return card('', bananaArt());
  if (now.kind === 'trap') return card('', trapArt());
  return undefined;
}

function headline(state: TvState, d: BoardTv): [string, string] {
  if (d.step === 'roll') return ['Everybody rolls!', 'Choose an item or a way on your phone, then stop the die.'];
  if (d.step === 'choose') {
    const doing = { shop: 'is in the shop', duel: 'picks a rival', trap: 'sets a trap' };
    const all = d.choosing!.map((c) => `${nameOf(state, c.id)} ${doing[c.what]}`);
    return [all.length > 1 ? 'Some of you have to choose' : all[0], all.length > 1 ? (all.length > 3 ? all.slice(0, 3).concat('...') : all).join(', ') : 'On the phone.'];
  }
  return [d.now?.text ?? '', d.now?.more ?? ''];
}

const play: Scene = (root, first) => {
  const start = first.view.data as BoardTv;
  const board = boardOf(start.board);
  root.classList.add('bd-play');
  const laid = h('div.bd-layer');
  const pieces = new Map(start.seats.map((s) => {
    const face = avatar(byId(first, s.id));
    const inner = h('div.bd-piece-in', {}, h('div.bd-stand', { style: `background:${standOf(first, s.id)}` }), face);
    return [s.id, { el: h('div.bd-piece', {}, inner), inner, face }];
  }));
  const trophy = h('div.bd-prize', {}, h('div.bd-prize-in', {}, trophyArt(), h('span', {}, String(PRICE), coinArt())));
  const title = h('div.bd-title');
  const more = h('div.bd-more');
  const banner = h('div.bd-banner', {}, title, more);
  const middle = h('div.bd-middle');
  const above = h('div.bd-layer');
  const panel = sidePanel(first, start);
  root.append(
    h('div.bd-map', { html: mapArt(board) }),
    h('div.bd-layer', {}, ...board.spaces.map((s) => h('div.bd-space', { style: `left:${s.x}px;top:${s.y}px`, html: `<svg viewBox="0 0 100 100" aria-hidden="true">${spaceSvg(s.type)}</svg>` }))),
    laid, trophy, h('div.bd-layer', {}, ...[...pieces.values()].map((p) => p.el)), above, middle, banner, panel.el,
  );
  const clock = timerBadge(root);
  let shown = -1;
  let prizeAt = start.trophy;
  let spots = places(board, start.seats);
  let things = '';
  const prizeSpot = (at: number) => ({ x: board.spaces[at].x, y: board.spaces[at].y - 8 });
  put(trophy, prizeSpot(prizeAt));

  const settle = (id: string, spot: Spot) => {
    const { el } = pieces.get(id)!;
    put(el, spot);
    el.style.zIndex = String(Math.round(spot.y));
  };

  /** Moves the pieces of an event from where they were. */
  function move(now: Now, before: Map<string, Spot>) {
    const moving = new Map(now.paths?.map((p) => [p.id, p.path]));
    for (const [id, spot] of spots) {
      const path = moving.get(id);
      const from = before.get(id)!;
      const piece = pieces.get(id)!;
      if (!path) {
        settle(id, spot);
        continue;
      }
      piece.el.style.zIndex = '2000';
      const done = () => (piece.el.style.zIndex = String(Math.round(spot.y)));
      if (now.kind === 'walk') {
        const way = path.slice(1, -1).map((at) => ({ x: board.spaces[at].x, y: board.spaces[at].y - 8 }));
        void walk(piece.el, [from, ...way, spot], { ms: now.hop, hop: 44, onStep: () => audio.sfx('tock') }).then(done);
      } else if (now.kind === 'jump') void walk(piece.el, [from, spot], { ms: 1100, hop: 180 }).then(done);
      else {
        put(piece.el, from);
        const out = piece.inner.animate([{ transform: 'none' }, { transform: 'rotate(540deg) scale(0)' }], { duration: 550, easing: 'ease-in', fill: 'forwards' });
        out.onfinish = () => {
          out.cancel();
          settle(id, spot);
          piece.inner.animate([{ transform: 'rotate(-540deg) scale(0)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
        };
      }
    }
  }

  function float(state: TvState, d: BoardTv, now: Now) {
    replace(above);
    for (const { id, n } of now.coins ?? []) {
      if (!n) continue;
      const { x, y } = spots.get(id)!;
      above.append(h('div', { class: `bd-float display ${n > 0 ? 'plus' : 'minus'}`, style: `left:${x + (x > 1300 ? -100 : 100)}px;top:${y - 95}px` }, signed(n), coinArt()));
    }
    if (now.kind !== 'roll' || !now.dice) return;
    const { x, y } = spots.get(now.who!)!;
    const dice = now.dice.map((n) => ({ n, die: tumblingDie(NUMBERS) }));
    above.append(h('div.bd-dice', { style: `left:${Math.min(1330, Math.max(130, x))}px;top:${y < 330 ? y + 60 : y - 250}px` }, ...dice.map((one) => one.die.el)));
    for (const { n, die } of dice) {
      if (d.now === now && shown >= 0) void die.roll(n - 1, 600);
      else die.set(n - 1);
    }
  }

  return (state) => {
    const d = state.view.data as BoardTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    panel.update(state, d);
    root.classList.toggle('bd-waits', d.step !== 'show');
    const [text, small] = headline(state, d);
    if (title.textContent !== text) replay(banner, 'fresh');
    title.textContent = text;
    title.classList.toggle('long', text.length > 34);
    more.textContent = small;

    const lying = JSON.stringify([d.bananas, d.traps]);
    if (lying !== things) {
      things = lying;
      const thing = (at: number, by: string, art: HTMLElement, cls: string) => h('div', { class: `bd-laid ${cls}`, style: `left:${board.spaces[at].x}px;top:${board.spaces[at].y}px;--owner:${standOf(state, by)}` }, art);
      replace(laid, ...d.traps.map((t) => thing(t.at, t.by, trapArt(), 'trap')), ...d.bananas.map((b) => thing(b.at, b.by, bananaArt(), 'banana')));
    }
    if (d.trophy !== prizeAt) {
      if (shown >= 0) void walk(trophy, [prizeSpot(prizeAt), prizeSpot(d.trophy)], { ms: 1100, hop: 160 });
      else put(trophy, prizeSpot(d.trophy));
      prizeAt = d.trophy;
    }

    const { now } = d;
    if (!now) {
      if (shown !== 0) {
        replace(middle);
        replace(above);
        spots = places(board, d.seats);
        spots.forEach((spot, id) => settle(id, spot));
      }
      shown = 0;
    } else if (now.n !== shown) {
      const fresh = shown >= 0;
      const before = spots;
      spots = places(board, d.seats);
      if (fresh) move(now, before);
      else spots.forEach((spot, id) => settle(id, spot));
      replace(middle, popFor(state, d, now, fresh));
      float(state, d, now);
      shown = now.n;
    }
    for (const [id, piece] of pieces) {
      const change = now?.coins?.find((c) => c.id === id)?.n ?? 0;
      const hurt = change < 0 && now?.kind !== 'shop' && now?.kind !== 'trophy';
      setMood(piece.face, hurt || now?.kind === 'slip' && now.who === id ? 'sad' : change || (now?.kind === 'trophy' && now.who === id) ? 'happy' : 'idle');
      piece.el.classList.toggle('active', now?.who === id);
      piece.el.classList.toggle('away', !byId(state, id).connected);
    }
  };
};

// The challenges

const SIDE_NAMES = { one: { a: 'The leader', b: 'Everybody else' }, teams: { a: 'Red team', b: 'Blue team' } };

const contest: Scene = (root, first) => {
  const start = first.view.data as ContestTv;
  const format = formatOf(start.kind);
  root.classList.add('bd-contest');
  root.dataset.format = start.kind;
  if (start.seats.length < 4) root.dataset.few = 'yes';
  const order = h('div.bd-order.display');
  const how = h('div.bd-how');
  const count = h('div.bd-count');
  const duels = h('div.bd-duels');
  const racing = start.kind === 'race';
  const seats = start.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const pips = h('div.bd-pips');
    const mark = h('div.bd-mark.display');
    const bet = h('div.bd-bet');
    const runner = h('div.bd-runner', {}, face);
    const el = racing
      ? h('div.bd-lane', {}, h('div.bd-lane-name', {}, p.name), h('div.bd-track', {}, runner), mark)
      : h('div.bd-seat', {}, h('div.bd-seat-face', { style: `background:${standOf(first, s.id)}` }, face, mark), h('div.bd-seat-name', {}, p.name), pips, bet);
    return { id: s.id, side: s.side, el, face, pips, mark, bet, runner };
  });
  const sides = start.kind === 'one' || start.kind === 'teams' ? SIDE_NAMES[start.kind] : undefined;
  const averages = { a: h('b.display'), b: h('b.display') };
  const stage = sides
    ? h('div.bd-sides', {}, ...(['a', 'b'] as const).map((side) => {
      const members = seats.filter((s) => s.side === side);
      return h('div', { class: `bd-side ${side}`, style: `flex:${Math.max(1.4, members.length)}`, 'data-side': side }, h('div.bd-side-head', {}, h('span', {}, sides[side]), averages[side]), h('div.bd-seats', { style: `--n:${members.length}` }, ...members.map((m) => m.el)));
    }))
    : h('div', { class: racing ? 'bd-lanes' : 'bd-seats', style: `--n:${seats.length}` }, ...seats.map((s) => s.el));
  root.append(
    h('div.bd-curtain'), h('div.bd-head', {}, h('div.display', {}, format.name), count, start.double && h('b.bd-twice', {}, 'Double coins')),
    how, order, stage, duels,
  );
  const clock = timerBadge(root);

  function seat(row: (typeof seats)[number], s: ContestSeat, d: ContestTv) {
    const done = d.stage === 'done';
    const { result } = s;
    row.el.classList.toggle('out', !!s.out && !done);
    row.el.classList.toggle('best', !!s.won);
    if (racing) {
      row.runner.style.left = `${s.progress * 100}%`;
      row.mark.textContent = done ? signed(s.gained ?? 0) : s.place ? ['', '1st', '2nd', '3rd'][s.place] ?? `${s.place}th` : '';
    } else {
      const pips = d.stage === 'title' || d.kind === 'survive' ? [] : Array.from({ length: d.games }, (_, i) => h('i', { class: i < s.wins ? 'won' : '' }));
      replace(row.pips, ...pips);
      row.mark.textContent = done ? signed(s.gained ?? 0) : d.stage === 'result' ? (result === 'win' ? 'Yes!' : 'No') : d.stage === 'play' && result ? '...' : '';
      const time = d.stage === 'result' && s.time ? `${s.time.toFixed(1)} s` : '';
      const bets = d.stage === 'bet' ? (s.ready ? 'Bet placed' : 'Thinking') : s.bet === undefined ? '' : `Bet: ${s.bet}`;
      row.bet.textContent = [bets, time].filter(Boolean).join(', ') || (s.out ? 'Out' : '');
    }
    row.mark.className = `bd-mark display ${done ? ((s.gained ?? 0) < 0 ? 'fail' : 'coins') : d.stage === 'result' ? result ?? '' : 'soft'}`;
    if (done && row.mark.childElementCount === 0) row.mark.append(coinArt());
    setMood(row.face, done ? ((s.gained ?? 0) > 2 ? 'happy' : 'sad') : d.stage === 'result' ? (result === 'win' ? 'happy' : 'sad') : d.stage === 'play' && !result ? 'panic' : 'idle');
  }

  let shown = '';
  return (state) => {
    const d = state.view.data as ContestTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const text = { title: '', bet: 'Place your bets!', ready: d.text, play: d.text, result: d.text, race: `First to ${d.games} wins`, done: d.verdict ?? '' }[d.stage];
    how.textContent = d.stage === 'title' ? format.how : '';
    if (text !== shown && text) replay(order, 'fresh');
    shown = text;
    order.textContent = text;
    order.classList.toggle('done', d.stage === 'done');
    root.dataset.stage = d.stage;
    count.textContent = racing || !d.game ? '' : d.kind === 'survive' ? `Challenge ${d.game}` : `Challenge ${d.game} of ${d.games}`;
    for (const s of d.seats) seat(seats.find((r) => r.id === s.id)!, s, d);
    if (d.averages) for (const side of ['a', 'b'] as const) averages[side].textContent = d.stage === 'title' ? '' : String(Math.round(d.averages[side] * 10) / 10);
    replace(duels, ...d.duels.slice(0, 3).map((duel) => {
      const loser = duel.winner === duel.by ? duel.rival : duel.by;
      const line = d.stage !== 'done' ? `${nameOf(state, duel.by)} against ${nameOf(state, duel.rival)} for ${duel.stake}`
        : duel.winner ? `${nameOf(state, duel.winner)} takes ${duel.stake} from ${nameOf(state, loser)}` : 'A tie, and nobody pays';
      return h('div.bd-duel', {}, h('b', {}, 'Duel'), h('span', {}, line), coinArt());
    }));
    if (d.stage === 'done' && !root.querySelector('.confetti')) confetti(root, 36);
  };
};

const awards: Scene = (root, first) => {
  const start = first.view.data as AwardsTv;
  root.classList.add('bd-contest', 'bd-awards');
  const { name, for: why } = AWARDS[start.award];
  const row = start.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const trophies = h('b.display');
    return { id: s.id, face, trophies, el: h('div.bd-seat', {}, h('div.bd-seat-face', { style: `background:${standOf(first, s.id)}` }, face), h('div.bd-seat-name', {}, p.name), h('div.bd-purse', {}, trophyArt(), trophies)) };
  });
  const verdict = h('div.bd-verdict.display');
  root.append(h('div.bd-curtain'), h('div.bd-which', {}, `Extra trophy ${start.which} of 2`), h('div.bd-award-name.display', {}, name), h('div.bd-award-why', {}, `For whoever ${why}`),
    h('div.bd-award-cup', {}, trophyArt()), verdict, h('div.bd-seats', { style: `--n:${row.length}` }, ...row.map((r) => r.el)));
  return (state) => {
    const d = state.view.data as AwardsTv;
    for (const r of row) {
      r.trophies.textContent = String(d.seats.find((s) => s.id === r.id)!.trophies);
      r.el.classList.toggle('best', r.id === d.winner);
      r.el.classList.toggle('out', !!d.winner && r.id !== d.winner);
      setMood(r.face, r.id === d.winner ? 'happy' : 'idle');
    }
    root.classList.toggle('shown', !!d.winner);
    verdict.textContent = d.winner ? `${nameOf(state, d.winner)}!` : 'Who could it be?';
    if (d.winner && !root.querySelector('.confetti')) confetti(root);
  };
};

const legend = introScene("Norbert's Board Game", [
  ['Roll', `Everybody rolls at once. Collect coins, and walk to the trophy with ${PRICE} of them.`],
  ['Play', 'After every round, a challenge for everybody. Better players get more coins.'],
  ['Win', `The most trophies win. Items help, and you can carry ${MOST_ITEMS}.`],
]);

const intro: Scene = (root, first) => {
  root.classList.add('bd-intro');
  legend(root, first);
  const about = { coins: 'Coins', lose: 'Lose coins', trap: 'Trap', shop: 'Shop', duel: 'Duel', event: 'Surprise', wheel: 'Wheel', warp: 'Warp' } as const;
  root.append(h('div.bd-legend', {}, ...Object.entries(about).map(([type, text]) => h('div', {}, spaceArt(type as keyof typeof about), h('span', {}, text)))));
};

export const boardScenes: Record<string, Scene> = {
  'board:intro': intro,
  'board:play': play,
  'board:contest': contest,
  'board:awards': awards,
  'board:final': podiumScene,
};
