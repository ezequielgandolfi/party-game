import { VALUES, type OfferSeat, type ShowView } from '../../games/offer/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { boxArt } from '../lib/offer.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './offer.css';

const show: Scene = (root, first) => {
  const d = first.view.data as ShowView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const note = h('div.offer-note');
  const ladder = VALUES.map((v) => ({ v, el: h('div', { class: v >= 500 ? 'offer-much' : '' }, String(v)) }));
  const boxes = d.boxes.map(() => h('div.offer-box'));
  const drawn = d.boxes.map(() => '');
  const card = h('div.offer-card');
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const el = { id: s.id, face: avatar(p), doing: h('div.offer-doing'), score: h('b.display') };
    return { ...el, el: h('div.offer-seat', {}, el.face, h('div.offer-who', {}, h('div.nick', {}, p.nick), el.doing), el.score) };
  });
  root.append(note, h('div.offer-ladder', {}, ...ladder.map((l) => l.el)), h('div.offer-boxes', {}, ...boxes), card, h('div.offer-seats', {}, ...seats.map((s) => s.el)));

  const doing = (now: ShowView, s: OfferSeat) => {
    if (s.won !== undefined && now.stage === 'end') return `${s.deal === undefined ? 'Box' : 'Sold for'} ${s.won}`;
    if (s.deal !== undefined) return `Sold for ${s.deal}`;
    if (s.box === undefined) return 'Chooses a box';
    return now.stage === 'offer' ? (s.done ? 'Has decided' : 'Is thinking') : `Keeps box ${s.box + 1}`;
  };
  let shown = '';
  return (state: TvState) => {
    const now = state.view.data as ShowView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const left = now.toOpen;
    replace(note, h('b', {}, `Show ${now.show} of ${now.shows}. `), ({
      choose: 'Choose the box that you keep', open: `Choose ${left} ${left === 1 ? 'box' : 'boxes'} to open`, reveal: 'What is inside?',
      offer: 'Your box, or the money?', answer: 'And the answers are', end: 'That was in the boxes',
    })[now.stage]);
    now.boxes.forEach((b, i) => {
      const key = `${b.value}${b.owner}`;
      if (key === drawn[i]) return;
      drawn[i] = key;
      const open = b.value !== undefined;
      boxes[i].className = `offer-box ${open ? `offer-open ${b.value! >= 500 ? 'offer-much' : ''}` : ''} ${b.owner ? 'offer-kept' : ''}`;
      replace(boxes[i], h('i', { html: boxArt(i, open) }), open && h('b.display', {}, String(b.value)), open && h('p', {}, b.thing), b.owner && avatar(byId(state, b.owner)));
    });
    const gone = now.boxes.map((b) => b.value).filter((v) => v !== undefined);
    ladder.forEach((l) => l.el.classList.toggle('offer-gone', gone.includes(l.v)));

    const key = `${now.stage}${now.now?.box}${now.offer}`;
    if (key !== shown) {
      shown = key;
      const open = now.now && now.boxes[now.now.box];
      card.className = `offer-card ${open || now.offer !== undefined ? 'offer-up' : ''} ${open ? 'offer-thing' : ''}`;
      if (open) {
        const who = open.owner ? `${byId(state, open.owner).nick} kept` : now.now!.by ? `${byId(state, now.now!.by).nick} opens` : 'Box';
        replace(card, h('p', {}, `${who} ${open.owner || now.now!.by ? 'box ' : ''}${now.now!.box + 1}`), h('div.offer-what', {}, open.thing), h('div.offer-sum.display', {}, String(open.value)));
      } else if (now.offer !== undefined) replace(card, h('p', {}, `Offer ${now.round} from Norbert`), h('div.offer-sum.display', {}, String(now.offer)), h('p', {}, 'for every box that somebody keeps'));
    }
    now.seats.forEach((s, i) => {
      const seat = seats[i];
      seat.score.textContent = String(s.score);
      seat.doing.textContent = doing(now, s);
      seat.el.classList.toggle('offer-sold', s.deal !== undefined);
      seat.el.classList.toggle('offer-done', s.done && s.deal === undefined);
      seat.el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(seat.face, s.won === undefined ? 'idle' : s.won >= 200 ? 'happy' : 'sad');
    });
  };
};

export const offerScenes: Record<string, Scene> = {
  'offer:intro': introScene('Norbert\'s Best Offer', [
    ['Keep one', 'Choose a box. Nobody knows what it is worth.'],
    ['Open', 'Open the other boxes together, and see what you have not got.'],
    ['Decide', 'Norbert wants to buy your box. Take the money, or keep the box.'],
  ]),
  'offer:show': show,
  'offer:final': recordScene('The bank is closed'),
};
