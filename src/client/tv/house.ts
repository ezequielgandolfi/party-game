import { totalOf } from '../../games/house/cards.ts';
import { CLAIMS, TOLD, type HouseSeat, type HouseView } from '../../games/house/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { PIECES } from '../lib/brakes.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { chipArt, fanArt, STAKE_COLORS } from '../lib/house.ts';
import { cardArt } from '../lib/peaks.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './house.css';

const SAYS: Record<HouseView['stage'], string> = {
  stake: 'How many chips do you risk?', play: 'Another card, or enough?', turn: 'Watch his hand', call: 'What did he do?', result: '',
};
const outcomeText = (s: HouseSeat) =>
  ({ caught: 'Caught him!', natural: '21 at once!', win: 'Beats Norbert', tie: 'A tie', lose: 'Norbert has more', bust: 'Too much' })[s.outcome!];

const HOME = { x: 420, y: 250 };
const DECK = { x: 1475, y: 150 };
const CARD_X = 640;
const CARD_STEP = 142;

const table: Scene = (root, first) => {
  const d = first.view.data as HouseView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const cards = h('div.house-cards');
  const claimed = h('div.house-claimed.display');
  const says = h('div.house-says');
  const deck = h('div.house-deck', {}, h('div', { html: cardArt(null) }), h('div', { html: cardArt(null) }), h('div.house-top', { html: cardArt(null) }));
  const arm = h('div.house-arm', { html: `<svg viewBox="0 0 1920 1080"><path fill="none" stroke="#1d1a2f" stroke-width="42" stroke-linecap="round"/><path fill="none" stroke="#a3b6c9" stroke-width="30" stroke-linecap="round"/>
    <g><circle r="34" fill="#6c8097" stroke="#1d1a2f" stroke-width="6"/><path d="M10-28Q58-34 62-4L40-10 30-14M10 28Q58 34 62 4L40 10 30 14" fill="#a3b6c9" stroke="#1d1a2f" stroke-width="6" stroke-linejoin="round"/></g>
    <g class="house-loot"></g></svg>` });
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const parts = { fan: h('div.house-fan'), total: h('b.house-total.display'), chips: h('b.display'), stake: h('div.house-stake'), out: h('div.house-out') };
    const el = h('div.house-seat', {}, h('div.house-hand', {}, parts.fan, parts.total), parts.stake,
      h('div.house-who', {}, face, h('div', {}, h('div.nick', {}, p.nick), h('div.house-chips', {}, h('i', { html: chipArt('#ffc63a') }), parts.chips))), parts.out);
    return { id: s.id, el, face, ...parts, shown: '' };
  });
  root.append(h('div.house-table'), h('div.house-dealer', { html: PIECES[0].art }), deck, cards, claimed, says,
    h('div.house-seats', { class: `house-seats ${d.seats.length > 5 ? 'house-many' : ''}` }, ...seats.map((s) => s.el)), arm,
    h('div.house-count', {}, `Hand ${d.hand + 1} of ${d.hands}`));

  const [outer, inner, claw, loot] = ['path', 'path + path', 'g', '.house-loot'].map((q) => arm.querySelector(q) as SVGElement);
  let armRun = 0;
  /** Reaches for a place and comes back. `there` runs when the hand is at its target. */
  function reach(x: number, y: number, { there, takes, rub }: { there?(): void; takes?: string; rub?: boolean } = {}) {
    const run = ++armRun;
    const begin = performance.now();
    let arrived = false;
    loot.innerHTML = '';
    arm.classList.add('house-out-now');
    const tick = () => {
      if (run !== armRun || !root.isConnected) return;
      const t = (performance.now() - begin) / (rub ? 1900 : 1500);
      const far = Math.max(0, t < 0.35 ? t / 0.35 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
      if (t >= 0.45 && !arrived) {
        arrived = true;
        there?.();
        if (takes) loot.innerHTML = takes;
      }
      const ease = far * far * (3 - 2 * far);
      const px = HOME.x + (x - HOME.x) * ease + (rub && far === 1 ? Math.sin(t * 60) * 34 : 0);
      const py = HOME.y + (y - HOME.y) * ease;
      const deg = (Math.atan2(y - HOME.y, x - HOME.x) * 180) / Math.PI;
      const path = `M${HOME.x} ${HOME.y}L${px} ${py}`;
      outer.setAttribute('d', path);
      inner.setAttribute('d', path);
      claw.setAttribute('transform', `translate(${px} ${py}) rotate(${deg})`);
      loot.setAttribute('transform', `translate(${px} ${py})`);
      if (t < 1) requestAnimationFrame(tick);
      else arm.classList.remove('house-out-now');
    };
    tick();
  }

  let shownCards: (number | null)[] = [];
  const cardAt = (i: number) => ({ x: CARD_X + 65 + i * CARD_STEP, y: 160 });
  function drawCards(now: (number | null)[], from: 'deck' | 'sleeve') {
    const old = shownCards;
    shownCards = now;
    if (now.length < old.length) {
      const gone = old.findIndex((c, i) => c !== now[i]);
      const el = cards.children[gone] as HTMLElement;
      el.animate([{ transform: 'none' }, { transform: 'translateY(60px) rotate(20deg)', offset: 0.3 }, { transform: 'translateY(1000px) rotate(160deg)' }], { duration: 900, easing: 'ease-in' });
      setTimeout(() => root.isConnected && build(shownCards), 850);
      return;
    }
    build(now);
    now.forEach((c, i) => {
      const el = cards.children[i] as HTMLElement;
      if (i >= old.length) {
        const start = from === 'sleeve' ? HOME : DECK;
        const to = cardAt(i);
        el.animate([{ transform: `translate(${start.x - to.x}px, ${start.y - to.y}px) rotate(${from === 'sleeve' ? -70 : 40}deg) scale(.7)` }, { transform: 'none' }], { duration: from === 'sleeve' ? 700 : 500, easing: 'ease-out' });
      } else if (old[i] === null && c !== null) el.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 300 });
    });
  }
  const build = (now: (number | null)[]) => replace(cards, ...now.map((c, i) => h('div', { style: `left:${i * CARD_STEP}px`, html: cardArt(c) })));

  let act = d.act.n;
  let last: HouseView | undefined;
  return (state) => {
    const now = state.view.data as HouseView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const kind = now.act.n !== act ? now.act.kind : undefined;
    act = now.act.n;
    const draw = () => drawCards(now.norbert, kind === 'sleeve' ? 'sleeve' : 'deck');
    if (kind === 'swap') reach(cardAt(0).x, cardAt(0).y, { there: draw });
    else if (now.norbert.join() !== shownCards.join() || now.norbert.length !== shownCards.length) draw();
    if (kind === 'peek') reach(DECK.x - 40, DECK.y, { there: () => replay(deck, 'house-peeked') });
    if (kind === 'tap') reach(DECK.x - 60, DECK.y + 60, { there: () => replay(deck, 'house-tapped') });
    if (kind === 'wipe') reach(1050, 330, { rub: true });
    if (kind === 'steal') {
      const victim = seats.find((s) => s.id === now.act.victim)!;
      let x = 80;
      let y = 90;
      for (let el: HTMLElement | null = victim.chips; el && el !== root; el = el.offsetParent as HTMLElement | null) {
        x += el.offsetLeft;
        y += el.offsetTop;
      }
      reach(x - 80, y - 70, { takes: chipArt('#ffc63a').replace('<svg ', '<svg x="-30" y="-10" width="60" height="60" ') });
    }

    claimed.textContent = now.claimed === undefined ? '' : `He says ${now.claimed}`;
    const { truth } = now;
    says.textContent = truth ? TOLD[truth] : SAYS[now.stage];
    says.className = `house-says ${truth ? (truth === 'nothing' ? 'house-fair' : 'house-foul') : ''}`;
    now.seats.forEach((s, i) => {
      const seat = seats[i];
      const total = totalOf(s.cards);
      if (s.cards.join() !== seat.shown) {
        seat.shown = s.cards.join();
        seat.fan.innerHTML = s.cards.length ? fanArt(s.cards) : '';
      }
      seat.total.textContent = s.cards.length ? String(total) : '';
      seat.total.classList.toggle('house-bust', total > 21);
      seat.chips.textContent = String(s.chips);
      if (s.stake !== last?.seats[i].stake || !last) replace(seat.stake, s.stake > 0 && h('i', { html: chipArt(STAKE_COLORS[s.stake]) }), s.stake > 0 && h('span', {}, String(s.stake)));
      seat.el.classList.toggle('house-done', s.done && now.stage !== 'turn' && now.stage !== 'result');
      seat.el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(seat.face, now.stage === 'result' ? ((s.gained ?? 0) > 0 ? 'happy' : 'sad') : 'idle');
      replace(seat.out, now.stage === 'result' && h('div', { class: `house-gain display ${s.gained! < 0 ? 'house-minus' : ''}` }, `${s.gained! < 0 ? '−' : '+'}${Math.abs(s.gained!)}`),
        now.stage === 'result' && h('p', {}, outcomeText(s)),
        now.stage === 'result' && s.claim && s.claim !== truth && h('p.house-wrong', {}, now.seats.length > 5 ? 'Wrong guess' : `Said: ${CLAIMS[s.claim].replace('. He was honest', '')}`));
    });
    last = now;
  };
};

export const houseScenes: Record<string, Scene> = {
  'house:intro': introScene('The House Always Wins', [
    ['Get to 21', 'Take cards until you are close to 21. More than that is too much.'],
    ['Beat him', 'Norbert goes last. Have more than he has, and you win his chips.'],
    ['Watch him', 'Some hands, he cheats. Say what he did, and you win anyway.'],
  ]),
  'house:table': table,
  'house:final': recordScene('The bank is closed'),
};
