import { ahead, boardOf, distance, forkAhead, type SpaceType } from '../../games/board/boards.ts';
import { AWARDS, formatOf, itemOf, type ItemId } from '../../games/board/content.ts';
import { PRICE, SIDES, type AwardsPhone, type BoardPhone, type Choice, type ContestPhone, type Plan } from '../../games/board/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { bananaArt, coinArt, itemArt, NUMBERS, spaceArt, trapArt, trophyArt } from '../lib/board.ts';
import { h, replace } from '../lib/dom.ts';
import { tumblingDie } from '../lib/tumble.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import { playChallenge } from './five.ts';
import type { PhoneContext, Screen } from './main.ts';
import './board.css';

const SPACE_NAMES: Record<SpaceType, string> = {
  start: 'Start', coins: 'Coins', lose: 'Lose coins', trap: 'Trap', shop: 'Shop', duel: 'Duel', event: 'Surprise', wheel: 'Wheel', warp: 'Warp',
};
const boardData = (s: PhoneState) => s.view.data as BoardPhone;
const meIn = (s: PhoneState) => boardData(s).seats.find((x) => x.id === s.me.id)!;
const playerOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!;
const say = (text: string, small?: string) => h('div.bd-say', {}, h('b', {}, text), !!small && h('span', {}, small));

function purse(state: PhoneState) {
  const { coins, trophies } = meIn(state);
  return h('div.bd-purse', {}, trophyArt(), h('b.display', {}, String(trophies)), coinArt(), h('b.display', {}, String(coins)));
}

/** The next spaces as a row of buttons or pictures, each with what waits there. */
function strip(state: PhoneState, spaces: number[], { from = 1, chosen, choose }: { from?: number; chosen?: number; choose?(at: number, step: number): void } = {}) {
  const d = boardData(state);
  const board = boardOf(d.board);
  return h('div.bd-strip', {}, ...spaces.map((at, i) => {
    const { type } = board.spaces[at];
    const foe = d.traps.find((t) => t.at === at && t.by !== state.me.id);
    const thing = at === d.trophy ? trophyArt() : d.bananas.some((b) => b.at === at) ? bananaArt() : foe ? trapArt() : undefined;
    const label = `${i + from}: ${at === d.trophy ? 'Trophy' : foe ? 'Trap' : SPACE_NAMES[type]}`;
    const inside = [h('small', {}, String(i + from)), spaceArt(type), thing && h('span.bd-thing', {}, thing)];
    return choose
      ? h('button.bd-step', { 'aria-label': label, 'aria-pressed': String(chosen === i + from), onclick: () => choose(at, i + from) }, ...inside)
      : h('div.bd-step', { 'aria-label': label }, ...inside);
  }));
}

function people(state: PhoneState, ids: string[], choose: (id: string) => void) {
  const { seats } = boardData(state);
  return h('div', { class: `bd-people ${ids.length > 4 ? 'many' : ''}` }, ...ids.map((id) => {
    const seat = seats.find((s) => s.id === id)!;
    return h('button.bd-person', { onclick: () => choose(id) }, avatar(playerOf(state, id)), h('div', {}, h('b', {}, playerOf(state, id).name), h('span', {}, `${seat.trophies}`, trophyArt(), ` ${seat.coins}`, coinArt())));
  }));
}

/** Remembers what is open while the state changes. */
interface Open {
  item?: ItemId;
}

function rolling(state: PhoneState, ctx: PhoneContext, open: Open, redraw: () => void): (Node | false)[] {
  const d = boardData(state);
  const { plan } = d;
  const me = meIn(state);
  const board = boardOf(d.board);
  const start = plan.item === 'ticket' ? d.trophy : me.at;
  const fork = forkAhead(board, start, SIDES);
  const others = d.seats.filter((s) => s.id !== state.me.id).map((s) => s.id);
  const set = (value?: Plan) => {
    open.item = undefined;
    ctx.act('use', value);
    redraw();
  };
  if (open.item && itemOf(open.item).aimed) {
    const { name, does } = itemOf(open.item);
    return [say(name, does), people(state, others, (target) => set({ item: open.item, target })), h('button.bd-back', { onclick: () => set() }, 'Back')];
  }
  if (open.item === 'remote') {
    return [say('Remote control', 'Tap where you want to land'), strip(state, ahead(board, start, SIDES, plan.way), { choose: (_, step) => set({ item: 'remote', number: step }) }), h('button.bd-back', { onclick: () => set() }, 'Back')];
  }
  const items = h('div.bd-bag', {}, ...me.items.map((id, i) => {
    const { name, passive, does, aimed } = itemOf(id);
    const used = plan.item === id && me.items.indexOf(id) === i;
    const extra = used && plan.target ? `On ${playerOf(state, plan.target).name}` : used && plan.number ? `Exactly ${plan.number}` : used ? 'In use' : passive ? 'Works by itself' : does;
    return h('button.bd-item', {
      disabled: passive,
      'aria-pressed': String(used),
      onclick: () => {
        if (used) set();
        else if (aimed || id === 'remote') {
          open.item = id;
          redraw();
        } else set({ item: id });
      },
    }, itemArt(id), h('div', {}, h('b', {}, name), h('span', {}, extra)));
  }));
  const far = distance(board, start, d.trophy);
  const toTrophy = me.coins >= PRICE ? `${far ? `Trophy: ${far} ${far === 1 ? 'space' : 'spaces'} away.` : 'The trophy is here.'} You can pay for it.` : `A trophy costs ${PRICE}. You need ${PRICE - me.coins} more.`;
  const ways = fork !== undefined && h('div.bd-ways', {}, ...board.spaces[fork].next.map((to, i) =>
    h('button.bd-way', { 'aria-pressed': String((plan.way ?? board.spaces[fork].next[0]) === to), onclick: () => ctx.act('way', to) }, board.forks[fork][i])));
  const die = tumblingDie(NUMBERS);
  void die.roll(0, 1e9);
  return [
    h('div.bd-top', {}, purse(state), h('p', {}, toTrophy)),
    h('div.bd-ahead', {}, strip(state, ahead(board, start, SIDES, plan.way), { chosen: plan.number }), ways),
    me.items.length > 0 && items,
    h('button.bd-die', { onclick: () => ctx.act('roll') }, die.el, plan.item === 'remote' ? `Go ${plan.number}` : plan.item === 'double' ? 'Stop both dice!' : 'Stop the die!'),
  ];
}

function choosing(state: PhoneState, choice: Choice, ctx: PhoneContext): (Node | false)[] {
  const { coins } = meIn(state);
  const pick = (value: unknown) => ctx.act('choose', value);
  if (choice.kind === 'duel') return [say('Who do you challenge?', `Whoever is better in the next challenge wins ${choice.stake} coins.`), people(state, choice.rivals, pick)];
  if (choice.kind === 'trap') {
    const d = boardData(state);
    const spaces = ahead(boardOf(d.board), meIn(state).at, 8);
    const el = strip(state, spaces, { choose: pick });
    el.classList.add('eight');
    [...el.children].forEach((button, i) => ((button as HTMLButtonElement).disabled = !choice.places.includes(spaces[i])));
    return [say('Set your own trap', 'How many spaces ahead of you? Whoever stops there pays you.'), el];
  }
  return [
    h('div.bd-top', {}, purse(state), h('p', {}, "Welcome to Norbert's shop. One item, please.")),
    h('div.bd-shop', {}, ...choice.offers.map((id) => {
      const { name, does, price } = itemOf(id);
      return h('button.bd-item', { disabled: price > coins, onclick: () => pick(id) }, itemArt(id), h('div', {}, h('b', {}, name), h('span', {}, does)), h('em', {}, String(price), coinArt()));
    })),
    h('button.bd-back', { onclick: () => pick('nothing') }, 'Buy nothing'),
  ];
}

function waiting(state: PhoneState): Node[] {
  const d = boardData(state);
  const { items } = meIn(state);
  const [text, small] = d.step === 'show' ? [d.text ?? 'Look at the TV', ''] : ['Look at the TV', 'The others are still choosing.'];
  return [h('div.bd-wait', {}, say(text, small), purse(state), items.length > 0 && h('div.bd-carried', {}, ...items.map(itemArt)))];
}

const play: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const body = h('div.bd-body');
  root.append(body);
  document.body.classList.add('full');
  root.classList.toggle('bd-calm', boardData(first).step === 'show');
  const refit = fitScreen(root, '.bd-body, .bd-shop, .bd-bag, .bd-people, .bd-strip, .bd-item, .bd-way, .bd-person, .bd-ahead, .bd-step');
  const open: Open = {};
  let shown = '';
  let last = first;
  const draw = () => {
    const d = boardData(last);
    const { dice = [] } = d.plan;
    if (d.mode === 'rolled') {
      const total = dice.reduce((a, b) => a + b);
      replace(body, h('div.bd-wait', {}, h('div.bd-result', {}, ...dice.map((n) => {
        const die = tumblingDie(NUMBERS);
        void die.roll(n - 1, 350);
        return die.el;
      })), say(`You move ${total}`, 'Look at the TV')));
    } else if (d.mode === 'plan') replace(body, ...rolling(last, ctx, open, draw));
    else if (d.mode === 'wait') replace(body, ...waiting(last));
    else replace(body, ...choosing(last, d.choice!, ctx));
    refit();
  };
  return (state) => {
    last = state;
    clock.set(state.view.timer);
    const d = boardData(state);
    const key = JSON.stringify([d.plan, d.choice, d.text, meIn(state)]);
    if (key === shown) return;
    shown = key;
    draw();
  };
};

// The challenges

const contestData = (s: PhoneState) => s.view.data as ContestPhone;

function wins(d: ContestPhone) {
  const { games } = formatOf(d.format);
  if (d.format === 'survive') return h('p', {}, d.me.out ? 'You are out, but play on' : 'You are still in');
  return h('p', {}, `${d.me.wins} of ${games} won`);
}

const contest: Screen = (root, first, ctx) => {
  const d = contestData(first);
  const format = formatOf(d.format);
  document.body.classList.add('full');
  const big = (cls: string, text: string, ...more: (Node | false)[]) => root.append(h('div', { class: `five-ready ${cls}` }, h('div.display', {}, text), ...more.filter(Boolean) as Node[]));
  if (d.stage === 'title') {
    const side = d.me.side && (d.format === 'one' ? (d.me.side === 'a' ? 'You are alone against everybody.' : 'You play against the leader.') : `You are in the ${d.me.side === 'a' ? 'red' : 'blue'} team.`);
    big('bd-format', format.name, h('p', {}, format.how), !!side && h('p.bd-side-note', {}, side));
  } else if (d.stage === 'bet') {
    const clock = timeBar(root);
    const body = h('div.bd-body');
    root.append(body);
    const refit = fitScreen(root, '.bd-body, .bd-bets');
    return (state) => {
      const now = contestData(state);
      clock.set(state.view.timer);
      if (now.me.bet !== undefined) replace(body, h('div.bd-wait', {}, say(now.me.bet ? `You bet ${now.me.bet} coins` : 'You bet nothing', 'Win 2 of the 3 challenges.')));
      else if (!body.childElementCount) replace(body, say('Bet on yourself', 'Win 2 of 3 to get your bet twice. Lose, and it is gone.'), h('div.bd-bets', {}, ...now.bets!.map((n) => h('button.bd-bet', { onclick: () => ctx.act('bet', n) }, n ? String(n) : 'Nothing', n > 0 && coinArt()))));
      refit();
    };
  } else if (d.stage === 'ready') big('', d.challenge!.text, wins(d));
  else if (d.stage === 'play') {
    if (d.me.result) root.append(h('div.five-text', {}, d.challenge!.text), h('div.five-arena', {}, h('p.lead', {}, 'Look at the TV')));
    else playChallenge(root, d.challenge!, d.ms, (result) => ctx.act('result', result));
  } else if (d.stage === 'result') big(d.me.result ?? '', d.me.result === 'win' ? 'Got it' : 'Missed it', wins(d));
  else {
    const gained = d.me.gained ?? 0;
    big('', gained > 0 ? `+${gained}` : String(gained), h('div.bd-earned', {}, coinArt()), h('p', {}, gained > 0 ? 'Coins for you' : gained < 0 ? 'The bet is gone' : 'No coins this time'));
  }
};

const race: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const { race: run, ms } = contestData(first);
  let { at } = run!;
  let won = contestData(first).me.wins;
  const next = () => {
    if (!root.isConnected) return;
    if (won >= run!.goal || at >= run!.list.length) {
      replace(root, h('div.five-ready', {}, h('div.display', {}, won >= run!.goal ? 'Finished!' : 'Out of challenges'), h('p', {}, 'Look at the TV')));
      return;
    }
    const field = h('div.bd-field');
    replace(root, h('div.bd-laps', {}, ...Array.from({ length: run!.goal }, (_, i) => h('i', { class: i < won ? 'won' : '' }))), field);
    playChallenge(field, run!.list[at], Math.round(ms * run!.list[at].pace), (result) => {
      ctx.act('result', { at, result });
      at++;
      if (result === 'win') won++;
      setTimeout(next, 450);
    });
  };
  next();
};

const awards: Screen = (root) => {
  const text = h('div.display');
  const small = h('p');
  document.body.classList.add('full');
  root.append(h('div.five-ready.bd-format', {}, h('div.bd-earned', {}, trophyArt()), text, small));
  return (state) => {
    const d = state.view.data as AwardsPhone;
    text.textContent = d.shown && d.mine ? 'It is you!' : AWARDS[d.award].name;
    small.textContent = !d.shown ? `Who ${AWARDS[d.award].for}?` : d.mine ? 'One more trophy for you' : 'It is somebody else';
  };
};

export const boardScreens: Record<string, Screen> = {
  'board:intro': introScreen,
  'board:play': play,
  'board:contest': contest,
  'board:race': race,
  'board:awards': awards,
  'board:final': podiumScreen('Norbert is almost proud of you'),
};
