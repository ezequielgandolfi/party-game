import { countOf, LOSES, NAMES, worstOf, type Gift, type GiftsPhone } from '../../games/gifts/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { captioned, present } from '../lib/gifts.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './gifts.css';

/** What this player has chosen so far of the present to give. */
interface Draft {
  gift?: Gift;
  to?: string;
}

const counted = (gift: Gift, count: number) => h('span.gifts-counted', { class: `gifts-counted ${count >= LOSES - 1 ? 'hot' : ''}` }, present(gift), h('b', {}, String(count)));
const title = (text: string) => h('h2', {}, text);

function body(state: PhoneState, d: GiftsPhone, draft: Draft, ctx: PhoneContext, redraw: () => void): (Node | false)[] {
  const me = state.me.id;
  const nameOf = (id: string) => state.players.find((p) => p.id === id)!.name;
  const seatOf = (id: string) => d.seats.find((s) => s.id === id)!;
  const back = (text: string, undo: () => void) => h('button.gifts-back', { onclick: () => { undo(); redraw(); } }, text);

  const chooseGift = () => [title('Your turn. Give something away.'), h('div.gifts-tiles', {}, ...d.kinds.filter((g) => d.hand[g]).map((g) =>
    h('button.gifts-tile', { onclick: () => { draft.gift = g; redraw(); } }, ...captioned(g), h('em', {}, `x${d.hand[g]}`))))];

  const chooseWho = (gift: Gift) => [
    title(d.phase === 'peek' ? `It is ${NAMES[gift].one}. Who gets it now?` : `Who gets ${NAMES[gift].one}?`),
    h('div.gifts-people', {}, ...d.targets.map((id) => {
      const { kept } = seatOf(id);
      const sets = d.kinds.filter((g) => kept[g]).sort((a, b) => kept[b]! - kept[a]!).slice(0, 3);
      return h('button.gifts-person', { onclick: () => { draft.to = id; redraw(); } }, h('b', {}, nameOf(id)),
        h('span.gifts-has', {}, ...(sets.length ? sets.map((g) => counted(g, kept[g]!)) : ['Nothing yet'])));
    })),
    d.phase === 'turn' && back('Another present', () => { draft.gift = undefined; }),
  ];

  const chooseClaim = (gift: Gift, to: string) => [
    title(`What do you tell ${nameOf(to)}?`),
    h('div.gifts-tiles', {}, ...d.kinds.map((g) => h('button.gifts-tile', {
      class: `gifts-tile ${g === gift ? 'truth' : ''}`,
      onclick: () => (d.phase === 'turn' ? ctx.act('give', { gift, to, claim: g }) : ctx.act('pass', { to, claim: g })),
    }, ...captioned(g), g === gift && h('em', {}, 'truth')))),
    (d.phase === 'turn' || d.targets.length > 1) && back('Somebody else', () => { draft.to = undefined; }),
  ];

  if (d.targets.length && (d.phase === 'turn' || d.phase === 'peek')) {
    const gift = d.phase === 'peek' ? d.secret : draft.gift;
    const to = d.phase === 'peek' && d.targets.length === 1 ? d.targets[0] : draft.to;
    if (!gift) return chooseGift();
    return to ? chooseClaim(gift, to) : chooseWho(gift);
  }
  if (d.phase === 'judge' && d.receiver === me && state.view.timer) {
    return [
      h('div.gifts-claimed', {}, present(d.claim!), h('div', {}, `${nameOf(d.giver)} says:`, h('b', {}, `It is ${NAMES[d.claim!].one}.`))),
      h('div.gifts-judge', {},
        h('button.yes', { onclick: () => ctx.act('judge', 'true') }, 'It is true'),
        h('button.no', { onclick: () => ctx.act('judge', 'lie') }, 'It is a lie'),
        d.targets.length > 0 && h('button.look', { onclick: () => ctx.act('peek') }, 'Look inside and pass it on')),
      h('p.gifts-hint', {}, d.last ? 'Everybody else has seen it. You must decide.' : 'If you are right, it goes back. If not, it is yours.'),
    ];
  }
  return [h('p.gifts-news', {}, news(d, me, nameOf)), ...waiting(d, me, nameOf)];
}

function news(d: GiftsPhone, me: string, nameOf: (id: string) => string) {
  const who = (id: string) => (id === me ? 'You' : nameOf(id));
  switch (d.phase) {
    case 'turn': return `${nameOf(d.giver)} is wrapping something. It could be for you.`;
    case 'judge': return `${nameOf(d.receiver!)} has to believe it, or not: ${NAMES[d.claim!].one}?`;
    case 'peek': return `${nameOf(d.receiver!)} looked inside, and has to pass it on.`;
    case 'unwrap':
    case 'open': return 'Look at the TV!';
    case 'reveal': return `${NAMES[d.present!].label}. ${d.keeper === me ? 'You keep it. Lucky you.' : `${nameOf(d.keeper!)} keeps it.`}`;
    case 'keep': return `${who(d.keeper!)} ${d.keeper === me ? 'start' : 'starts'} the next one.`;
    case 'four': return `${LOSES} ${NAMES[d.present!].many}. ${who(d.keeper!)} ${d.keeper === me ? 'lose' : 'loses'}.`;
    case 'empty': return `${who(d.keeper!)} ${d.keeper === me ? 'have' : 'has'} nothing left to give, and ${d.keeper === me ? 'lose' : 'loses'}.`;
  }
}

/** For those who aren't deciding: what they know, who is in danger, and their hand. */
function waiting(d: GiftsPhone, me: string, nameOf: (id: string) => string): (Node | false)[] {
  const risky = d.seats.flatMap((s) => d.kinds.filter((g) => s.kept[g] === LOSES - 1).map((g) =>
    h('span', {}, present(g), `${s.id === me ? 'You' : nameOf(s.id)}: one more`)));
  const wrapped = d.phase === 'judge' || d.phase === 'peek' || d.phase === 'unwrap';
  return [
    wrapped && !!d.secret && h('p.gifts-secret', {}, present(d.secret), `You know: it is ${d.secret === d.claim ? 'true' : `${NAMES[d.secret].one}`}`),
    risky.length > 0 && h('div.gifts-risk', {}, h('b', {}, 'In danger'), ...risky.slice(0, 4)),
    h('div.gifts-cards', {}, h('b', {}, `Still to give away: ${countOf(d.hand)}`),
      h('div', {}, ...d.kinds.filter((g) => d.hand[g]).map((g) => counted(g, d.hand[g]!)))),
  ];
}

const table: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const kept = h('div.gifts-kept');
  const box = h('div.gifts-body');
  root.append(kept, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.gifts-body, .gifts-tiles, .gifts-tile, .gifts-people, .gifts-person, .gifts-judge, .gifts-cards');
  let shown = '';
  let draft: Draft = {};
  return (state) => {
    const d = state.view.data as GiftsPhone;
    clock.set(state.view.timer);
    root.classList.toggle('gifts-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    draft = {};
    const mine = d.seats.find((s) => s.id === state.me.id)!.kept;
    kept.classList.toggle('danger', worstOf(mine) >= LOSES - 1);
    replace(kept, h('b', {}, 'Yours:'), ...(countOf(mine) ? d.kinds.filter((g) => mine[g]).map((g) => counted(g, mine[g]!)) : ['nothing. Keep it like that.']));
    const draw = () => {
      replace(box, ...body(state, d, draft, ctx, draw));
      fit();
    };
    draw();
  };
};

export const giftsScreens: Record<string, Screen> = {
  'gifts:intro': introScreen,
  'gifts:table': table,
  'gifts:final': podiumScreen('Everybody else got the presents. Perfect.'),
};
