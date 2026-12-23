import { CARDS, choices, PREVIEW, UNKNOWN, useful, type ActionCard } from '../../games/queue/cards.ts';
import { GROUPS, NOBLES, signed, tally, worth } from '../../games/queue/nobles.ts';
import { DAYS, type DayView, type QueuePhone } from '../../games/queue/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { badge, cardArt, nobleHead, toneOf } from '../lib/queue.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './queue.css';

const points = (n: number) => `${n} ${Math.abs(n) === 1 ? 'point' : 'points'}`;
const lead = (text: string) => h('p.lead', {}, text);

const table: Screen = (root, _first, ctx: PhoneContext) => {
  const clock = timeBar(root);
  const say = h('div.queue-say');
  const strip = h('div.queue-strip');
  const box = h('div.queue-box');
  root.append(h('div.queue-top', {}, say, strip), box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.queue-say, .queue-hand, .queue-hand button, .queue-chosen, .queue-act, .queue-gifts, .queue-box');

  let state: PhoneState;
  let d: QueuePhone;
  /** The place in the hand of the card that is being planned. */
  let at: number | undefined;
  let planned: string | undefined;
  let nobles: string[] = [];
  let looking: string | undefined;
  let shown = '';

  const nameOf = (id: string) => state.players.find((p) => p.id === id)!.name;
  const basketOf = (id: string) => d.baskets.find((b) => b.id === id)!;
  const drop = () => {
    at = planned = undefined;
    nobles = [];
  };

  function rivals(card: ActionCard) {
    return d.baskets.filter((b) => b.id !== state.me.id && (card.special === 'steal' ? b.cards : b.heads.length));
  }
  function works(card: ActionCard) {
    if (card.player && !rivals(card).length) return false;
    if (card.special === 'basket' && !basketOf(state.me.id).heads.length) return false;
    return useful(card, d.queue, d.locked);
  }

  function worthOf(id: string, card?: ActionCard) {
    if (NOBLES[id].group === 'fool') return 'to give away';
    const extra = card?.special === 'polish' ? 2 : 0;
    return `${signed(worth(basketOf(state.me.id).heads, { id, extra }))} for you`;
  }

  function button(label: string, help: string, disabled: boolean, onclick: () => void) {
    return h('button.queue-go', { disabled, onclick }, h('b', {}, label), help && h('span', {}, help));
  }

  /** What the chosen card does so far, or undefined while it still needs somebody. */
  function outcome(card: ActionCard) {
    if (nobles.length < card.ask.length) return undefined;
    return card.run ? card.run(d.queue, nobles, PREVIEW) : [...d.queue];
  }

  function ending(card: ActionCard | undefined, after: string[]) {
    if (card?.special === 'nobody') return 'and take nobody';
    if (after[0] === UNKNOWN) return 'and take a surprise';
    return after[0] ? `${card ? 'and take' : 'Take'} ${NOBLES[after[0]].name}, ${worthOf(after[0], card)}` : '';
  }

  function drawStrip(card: ActionCard | undefined, after: string[] | undefined) {
    const order = after ?? d.queue;
    const open = card && !after ? choices(card, d.queue, d.locked, nobles) : undefined;
    strip.dataset.many = String(order.length > 12);
    replace(strip, ...order.map((id, i) => {
      if (id === UNKNOWN) return h('div.queue-tile.unknown', {}, h('span', {}, String(i + 1)), h('em.display', {}, '?'));
      const moved = after && card?.run && d.queue[i] !== id;
      const cls = `queue-tile ${nobles.includes(id) ? 'picked' : ''} ${moved ? 'moved' : ''} ${looking === id && !card ? 'picked' : ''} ${open && !open.includes(id) && !nobles.includes(id) ? 'dim' : ''} ${d.locked.includes(id) ? 'safe' : ''}`;
      return h('button', { class: cls, style: `background:${toneOf(id)}`, 'aria-label': NOBLES[id].name, onclick: () => tap(id) }, h('span', {}, String(i + 1)), nobleHead(id), h('b', {}, badge(id)));
    }));
  }

  function tap(id: string) {
    const card = planned === undefined ? undefined : CARDS[planned];
    if (!card?.ask.length) looking = looking === id ? undefined : id;
    else if (nobles.includes(id)) nobles = nobles.filter((n) => n !== id);
    else {
      const so = nobles.length < card.ask.length ? nobles : nobles.slice(0, -1);
      if (choices(card, d.queue, d.locked, so).includes(id)) nobles = [...so, id];
    }
    draw();
  }

  function speech(card: ActionCard | undefined, after: string[] | undefined): [title: string, text: string] {
    if (card) {
      if (!after) return [card.ask[nobles.length], nobles.length ? `${NOBLES[nobles[0]].name} is chosen.` : 'The queue, from first to last:'];
      return card.run ? ['The queue after your card:', card.ask.length ? 'Tap somebody else to change it.' : ''] : [card.locks ? `${NOBLES[nobles[0]].name} is safe from cards.` : card.title, 'The queue does not move.'];
    }
    if (looking && d.queue.includes(looking)) {
      const { name, group, partner, card: extra } = NOBLES[looking];
      const safe = d.locked.includes(looking) ? ' No card can pick this one today.' : '';
      return [`${name}: ${worthOf(looking)}`, (partner ? `Worth ${signed(5)} more together with ${NOBLES[partner].name}.` : extra ? 'Comes with an extra card.' : GROUPS[group].rule) + safe];
    }
    if (d.canPlay) return [d.hushed ? 'Your turn, but no cards' : 'Your turn', d.hushed ? 'Somebody asked for quiet. Take the first head.' : 'Play a card first, or just take number 1.'];
    if (d.phase === 'arrive') return ['The queue is coming', 'Look at your cards and make a plan.'];
    if (d.phase === 'taken' && d.taken) return [`${signed(d.taken.worth)} for ${d.taken.by === state.me.id ? 'you' : nameOf(d.taken.by)}`, `${NOBLES[d.victim!].name}.`];
    if (d.turn === state.me.id) return ['Look at the TV', 'Your turn is happening.'];
    return [`${nameOf(d.turn)} is playing`, 'Plan ahead: try your cards, or tap a noble.'];
  }

  function handOf() {
    if (!d.hand.length) return h('div.queue-hand', {}, lead('No cards left. You get one after each turn.'));
    return h('div.queue-hand', { 'data-count': d.hand.length }, ...d.hand.map((id, i) => {
      const card = CARDS[id];
      return h('button', { class: `queue-action ${works(card) && !(d.canPlay && d.hushed) ? '' : 'off'} ${d.fresh === i ? 'fresh' : ''}`, onclick: () => {
        at = i;
        planned = id;
        nobles = [];
        looking = undefined;
        draw();
      } }, h('b', {}, card.title), h('span', {}, card.text));
    }));
  }

  function plan(card: ActionCard, after: string[] | undefined) {
    const can = works(card) && !(d.canPlay && d.hushed);
    const back = h('button.queue-back', { onclick: () => { drop(); draw(); } }, 'Back');
    const face = h('div.queue-chosen', {}, h('i', { html: cardArt(card.art) }), h('div', {}, h('b', {}, card.title), h('span', {}, card.text)));
    if (!can) return [face, h('p.queue-hint', {}, d.canPlay && d.hushed ? 'You cannot play cards this turn.' : 'This card would do nothing now.'), h('div.queue-act', {}, back)];
    if (card.player) {
      return [face, h('p.queue-hint', {}, d.canPlay ? card.player : 'Wait for your turn to play it.'), h('div.queue-gifts', {}, ...rivals(card).map((b) => {
        const last = b.heads[b.heads.length - 1];
        return h('button', { disabled: !d.canPlay, onclick: () => send({ card: card.id, player: b.id }) }, h('b', {}, nameOf(b.id)),
          h('small', {}, card.special === 'steal' ? `${b.cards} ${b.cards === 1 ? 'card' : 'cards'}` : `${NOBLES[last.id].name}, ${badge(last.id)}`));
      })), h('div.queue-act', {}, back)];
    }
    const label = !after ? 'Choose in the queue' : d.canPlay ? 'Play it' : 'Wait for your turn';
    return [face, h('div.queue-act', {}, back, button(label, after ? ending(card, after) : '', !after || !d.canPlay, () => send({ card: card.id, nobles })))];
  }

  function send(choice: object) {
    ctx.act('turn', choice);
    drop();
  }

  function draw() {
    const card = planned === undefined ? undefined : CARDS[planned];
    const after = card && works(card) ? outcome(card) : undefined;
    const usable = card && works(card);
    const [title, text] = d.canGive ? [`Who gets ${NOBLES[d.victim!].name}?`, 'It costs them points.'] : usable || !card ? speech(card, after) : ['The queue now', ''];
    replace(say, h('b', {}, title), h('span', {}, text));
    drawStrip(usable ? card : undefined, after);
    if (d.canGive) {
      replace(box, h('div.queue-gifts', {}, ...d.baskets.filter((b) => b.id !== state.me.id).map((b) =>
        h('button', { onclick: () => ctx.act('give', b.id) }, h('b', {}, nameOf(b.id)), h('small', {}, points(b.score))))));
    } else if (card) replace(box, ...plan(card, after));
    else {
      const mine = basketOf(state.me.id);
      replace(box, handOf(), d.canPlay && d.queue.length ? h('div.queue-act', {}, button('Just chop', ending(undefined, d.queue), false, () => send({})))
        : h('div.queue-mine', {}, h('span', {}, 'Your basket'), h('b', {}, points(mine.score))));
    }
    root.dataset.step = d.canGive ? 'give' : card ? 'plan' : 'hand';
    fit();
  }

  return (next) => {
    state = next;
    d = next.view.data as QueuePhone;
    clock.set(next.view.timer);
    root.classList.toggle('queue-idle', !next.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    if (at === undefined || d.hand[at] !== planned) drop();
    if (planned && CARDS[planned].ask.length) {
      const card = CARDS[planned];
      if (!nobles.every((id, i) => choices(card, d.queue, d.locked, nobles.slice(0, i)).includes(id))) nobles = [];
    }
    draw();
  };
};

const evening: Screen = (root, first) => {
  const { day, baskets } = first.view.data as DayView;
  const mine = baskets.find((b) => b.id === first.me.id)!;
  const place = baskets.filter((b) => b.score > mine.score).length + 1;
  root.append(h('div.queue-evening', {}, h('p', {}, day === DAYS ? 'Your final basket' : `Your basket after day ${day}`), h('div.display', {}, String(mine.score)),
    h('p', {}, `${['', '1st', '2nd', '3rd', '4th', '5th'][place]} of ${baskets.length}`),
    h('div.queue-tally', {}, ...tally(mine.heads).map((t) => h('span', { style: `background:${GROUPS[t.group].tone}` }, `${GROUPS[t.group].label} × ${t.count}`, h('b', {}, signed(t.points)))))));
};

export const queueScreens: Record<string, Screen> = {
  'queue:intro': introScreen,
  'queue:table': table,
  'queue:day': evening,
  'queue:final': finalScreen('Count your heads. You should have at least one.'),
};
