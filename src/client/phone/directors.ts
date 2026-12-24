import { CARDS, DEPTS, NOTES, type Card, type DirectorsPhone, type Note } from '../../games/directors/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { cash } from '../lib/cash.ts';
import { badge, DEPT_COLOR, picture } from '../lib/directors.ts';
import { h, replace } from '../lib/dom.ts';
import { cashPicker } from './cash.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './directors.css';

type Tab = 'deal' | 'envelopes' | 'cards';
/** Nobody should sign by accident because the contract changed under the thumb. */
const READ_MS = 800;
const SEND_MS = 250;
/** Until the server has answered, its older contracts are ignored. */
const ECHO_MS = 600;

const data = (s: PhoneState) => s.view.data as DirectorsPhone;
const person = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!;
const nameOf = (s: PhoneState, id: string) => person(s, id).name;
const lead = (text: string) => h('p.lead', {}, text);
const role = (d: DirectorsPhone) => h('div.drp-dept', { style: `--dept:${DEPT_COLOR[d.dept]}` }, h('i', { html: badge(d.dept) }), h('b', {}, `Director of ${DEPTS[d.dept]}`));

const meet: Screen = (root, first) => {
  const d = data(first);
  root.append(h('div.drp-hello', {}, h('div.drp-badge', { html: badge(d.dept) }), h('p', {}, 'You are the director of'), h('h1.display', {}, DEPTS[d.dept]),
    h('p', {}, 'You have ', cash(d.money), ' million.'), h('p', {}, 'Get more. How you do it is your business.')));
};

const soon: Screen = (root, first) => {
  const d = data(first);
  root.append(role(d), lead(d.role === 'chair' ? 'You have the chair. Look at the TV: this is your deal.' : `${nameOf(first, d.chair)} has the chair. Look at the TV.`));
};

/** A button that repeats while it is held. */
function holdButton(text: string, label: string, act: () => void) {
  let timer = 0;
  let held = false;
  const stop = () => clearTimeout(timer);
  const again = (ms: number) => {
    timer = window.setTimeout(() => {
      held = true;
      act();
      if (el.isConnected && !(el as HTMLButtonElement).disabled) again(110);
    }, ms);
  };
  const el = h('button.drp-step', { 'aria-label': label, onclick: () => !held && act(), onpointerdown: () => { held = false; stop(); again(420); } }, text) as HTMLButtonElement;
  for (const end of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(end, stop);
  return el;
}

/** The chair chooses the partners and what each of them gets. */
function splitter(ctx: PhoneContext) {
  const el = h('div.drp-split');
  const mine = h('div.drp-mine');
  const rows = h('div.drp-rows');
  el.append(mine, rows);
  let draft: { id: string; share: number }[] = [];
  let latest: PhoneState;
  let sending = 0;
  let quiet = 0;
  let built = '';
  let lines: { id: string; name: HTMLElement; amount: HTMLElement; less: HTMLButtonElement; more: HTMLButtonElement; state: HTMLElement; el: HTMLElement }[] = [];

  const kept = () => data(latest).value - draft.reduce((sum, s) => sum + s.share, 0);
  function edit(change: () => void) {
    if (data(latest).stage !== 'bargain') return;
    change();
    draw();
    clearTimeout(sending);
    sending = window.setTimeout(() => {
      sending = 0;
      quiet = Date.now() + ECHO_MS;
      ctx.act('split', draft);
      setTimeout(adopt, ECHO_MS + 20);
    }, SEND_MS);
  }
  const step = (id: string, by: number) => edit(() => {
    const share = draft.find((s) => s.id === id);
    if (share) share.share = Math.max(0, Math.min(share.share + kept(), share.share + by));
  });
  const toggle = (id: string) => {
    const { need, people } = data(latest);
    if (people.filter((p) => p.role === 'listed').length === need) return;
    edit(() => {
      if (draft.some((s) => s.id === id)) draft = draft.filter((s) => s.id !== id);
      else {
        const rest = kept();
        const gone = draft.length >= need ? draft.pop()!.share : 0;
        draft.push({ id, share: Math.min(gone, rest + gone) });
      }
    });
  };
  function adopt() {
    if (sending || Date.now() < quiet || !latest) return;
    draft = data(latest).people.filter((p) => p.role === 'listed' && p.share !== undefined).map((p) => ({ id: p.id, share: p.share! }));
    draw();
  }
  function draw() {
    const d = data(latest);
    const listed = d.people.filter((p) => p.role === 'listed');
    const free = listed.length > d.need;
    const key = listed.map((p) => p.id).join();
    if (key !== built) {
      built = key;
      lines = listed.map((p) => {
        const name = h('button.drp-name', { onclick: () => toggle(p.id) }, avatar(person(latest, p.id)), h('span', {}, h('b', {}, nameOf(latest, p.id)), h('small', {}, DEPTS[p.dept])));
        const amount = h('b.drp-amount');
        const less = holdButton('-', `1 less for ${nameOf(latest, p.id)}`, () => step(p.id, -1));
        const more = holdButton('+', `1 more for ${nameOf(latest, p.id)}`, () => step(p.id, 1));
        const state = h('small.drp-state');
        return { id: p.id, name, amount, less, more, state, el: h('div.drp-row', {}, name, less, h('div.drp-middle', {}, amount, state), more) };
      });
      replace(rows, ...lines.map((l) => l.el));
    }
    for (const l of lines) {
      const share = draft.find((s) => s.id === l.id)?.share;
      const p = listed.find((q) => q.id === l.id)!;
      const same = share === p.share;
      l.el.classList.toggle('in', share !== undefined);
      l.amount.textContent = share === undefined ? '' : String(share);
      l.less.disabled = !share;
      l.more.disabled = share === undefined || kept() <= 0;
      l.state.textContent = share === undefined ? 'tap the name' : same && p.signed ? 'signed' : same && p.refused ? 'says no' : 'thinking';
      l.state.dataset.kind = same && p.signed ? 'yes' : same && p.refused ? 'no' : '';
    }
    replace(mine, h('span', {}, draft.length < d.need ? `Choose ${free ? d.need - draft.length : ''} to sign.` : 'You keep'), h('b', {}, cash(kept())), h('span', {}, `of ${d.value}`));
  }
  return {
    el,
    set(state: PhoneState) {
      latest = state;
      if (data(state).stage !== 'bargain') {
        clearTimeout(sending);
        sending = quiet = 0;
      }
      el.classList.toggle('drp-locked', data(state).stage !== 'bargain');
      if (sending || Date.now() < quiet) draw();
      else adopt();
    },
  };
}

function dealTab(ctx: PhoneContext) {
  const el = h('div.drp-tab');
  const title = h('div.drp-title');
  const box = h('div.drp-offer');
  const split = splitter(ctx);
  el.append(title, box);
  let shown = '';
  let version = -1;
  return {
    el,
    set(state: PhoneState) {
      const d = data(state);
      const me = d.people.find((p) => p.id === state.me.id)!;
      const chair = nameOf(state, d.chair);
      title.textContent = d.deal;
      box.classList.toggle('drp-chairs', d.role === 'chair');
      if (d.role === 'chair' && d.stage !== 'closing') {
        if (box.firstChild !== split.el) replace(box, split.el);
        shown = '';
        split.set(state);
        return;
      }
      const changed = version !== d.version;
      version = d.version;
      const key = JSON.stringify([d.stage, d.role, d.version, me.signed, me.refused, d.complete, d.value]);
      if (key === shown) return;
      shown = key;
      if (d.stage === 'closing') {
        replace(box, lead(d.role === 'chair' ? 'Everybody signed. Now hope that nobody has a nasty card.' : 'Everybody signed. If you object, use a card now.'));
        return;
      }
      if (me.share === undefined) {
        replace(box, lead(d.role === 'listed' ? `You could sign this. Make ${chair} choose you.` : 'This deal does not need you. Offer your help, or cause trouble: use envelopes and cards.'));
        return;
      }
      const sign = h('button.drp-sign', { onclick: () => ctx.act('sign', d.version) }, me.signed ? 'Signed' : 'Sign') as HTMLButtonElement;
      const no = h('button.drp-refuse', { onclick: () => ctx.act('refuse') }, me.signed ? 'Take it back' : me.refused ? 'You said no' : 'Refuse') as HTMLButtonElement;
      const ready = () => (sign.disabled = me.signed || !d.complete || d.stage !== 'bargain');
      no.disabled = me.refused || d.stage !== 'bargain';
      replace(box, h('div.drp-get', {}, h('span', {}, 'You get'), cash(me.share), h('span', {}, `of ${d.value}. ${chair} keeps ${d.people.find((p) => p.id === d.chair)!.share}.`)),
        !d.complete && h('p.drp-hint', {}, 'The deal still needs another partner.'), h('div.drp-pair', {}, sign, no));
      ready();
      if (changed && !sign.disabled) {
        sign.disabled = true;
        setTimeout(ready, READ_MS);
      }
    },
  };
}

function envelopesTab(ctx: PhoneContext) {
  const el = h('div.drp-tab.drp-envelopes');
  const people = h('div.drp-people');
  const notes = h('div.drp-notes');
  const news = h('p.drp-hint');
  const inbox = h('div.drp-inbox');
  let latest: PhoneState;
  let to = '';
  let note: Note | undefined;
  const picker = cashPicker({
    confirm: (n) => (!to ? 'Choose a person' : !note ? 'Choose a note' : n ? `Send ${n}` : 'How much?'),
    send: (amount) => {
      if (!to || !note || !amount) return;
      ctx.act('offer', { to, amount, note });
      picker.set({ max: data(latest).offers.free, amount: 0 });
    },
    onChange: () => undefined,
  });
  const back = h('button.drp-back', { onclick: () => ctx.act('withdraw', to) }, 'Take it back');
  const composer = h('div.drp-compose', {}, h('div.drp-to', {}, people, notes), h('div.drp-send', {}, news, picker.el, back));
  el.append(inbox, composer);

  function notesFor(id: string): Note[] {
    const d = data(latest);
    const other = d.people.find((p) => p.id === id);
    if (!other) return [];
    const free = d.people.filter((p) => p.role === 'listed').length > d.need;
    if (other.role === 'chair') return d.role === 'listed' && free ? ['choose', 'card', 'quiet', 'later'] : ['card', 'quiet', 'later'];
    return other.role === 'listed' ? ['sign', 'refuse', 'card', 'quiet', 'later'] : ['card', 'quiet', 'later'];
  }
  function draw() {
    const d = data(latest);
    const others = d.people.filter((p) => p.id !== latest.me.id);
    replace(people, ...others.map((p) => h('button', { class: `drp-chip ${p.id === to ? 'on' : ''}`, onclick: () => { to = p.id; note = undefined; draw(); } },
      avatar(person(latest, p.id)), h('span', {}, nameOf(latest, p.id)))));
    const allowed = notesFor(to);
    if (note && !allowed.includes(note)) note = undefined;
    replace(notes, ...(allowed.length ? allowed.map((n) => h('button', { class: `drp-chip ${n === note ? 'on' : ''}`, onclick: () => { note = n; draw(); } }, NOTES[n]))
      : [h('p.drp-hint', {}, 'An envelope is money now, for a promise that nobody has to keep.')]));
    const sent = d.offers.sent.filter((o) => o.who === to);
    const last = sent[sent.length - 1];
    const waiting = last?.state === 'open';
    const name = to && nameOf(latest, to);
    news.textContent = !last ? `You have ${d.offers.free} million.`
      : waiting ? `${name} has not opened your ${last.amount} yet.` : last.state === 'taken' ? `${name} took your ${last.amount}. You have ${d.offers.free}.` : `${name} sent your ${last.amount} back.`;
    back.hidden = !waiting;
    picker.el.hidden = waiting;
    picker.set({ max: d.offers.free });
    const open = d.offers.received.filter((o) => o.state === 'open');
    composer.hidden = !!open.length;
    inbox.hidden = !open.length;
    replace(inbox, h('h2', {}, 'For you. Nobody else can see this.'), ...open.map((o) => h('div.drp-letter', {}, avatar(person(latest, o.who)),
      h('span', {}, h('b', {}, nameOf(latest, o.who), ' ', cash(o.amount)), h('small', {}, `"${NOTES[o.note as Note]}"`)),
      h('button.drp-take', { onclick: () => ctx.act('answer', { id: o.id, yes: true }) }, 'Take'), h('button.drp-no', { onclick: () => ctx.act('answer', { id: o.id, yes: false }) }, 'No'))));
  }
  let shown = '';
  return {
    el,
    open: () => data(latest).offers.received.filter((o) => o.state === 'open').length,
    set(state: PhoneState) {
      latest = state;
      const d = data(state);
      const key = JSON.stringify([d.offers, d.people.map((p) => p.role)]);
      if (key === shown) return;
      shown = key;
      draw();
    },
  };
}

function cardsTab(ctx: PhoneContext) {
  const el = h('div.drp-tab.drp-cards');
  let chosen: Card | undefined;
  let latest: PhoneState;
  let shown = '';
  function draw() {
    const { hand } = data(latest);
    const card = hand.find((c) => c.card === chosen);
    if (!card) {
      replace(el, ...hand.map((c) => h('button.drp-card', { onclick: () => { chosen = c.card; draw(); } }, h('i', { html: picture(c.card) }),
        h('span', {}, h('b', {}, CARDS[c.card].name), h('small', {}, CARDS[c.card].text)))),
        !hand.length && lead('No cards left. You get one when a deal brings you no money.'));
      return;
    }
    const play = (choice?: string) => {
      ctx.act('card', { card: card.card, choice });
      chosen = undefined;
    };
    replace(el, h('div.drp-big', {}, h('i', { html: picture(card.card) }), h('span', {}, h('b', {}, CARDS[card.card].name), h('small', {}, CARDS[card.card].text)),
      h('button.drp-back', { onclick: () => { chosen = undefined; draw(); } }, 'Back')),
      h('div.drp-options', {}, ...(!card.playable ? [h('p.drp-hint', {}, 'It does nothing right now. Keep it for later.')]
        : card.options.length ? card.options.map((o) => h('button.drp-option', { onclick: () => play(o.value) }, o.label))
          : [h('button.drp-sign', { onclick: () => play() }, 'Use it now')])));
  }
  return {
    el,
    set(state: PhoneState) {
      latest = state;
      const key = JSON.stringify(data(state).hand);
      if (key === shown) return;
      shown = key;
      draw();
    },
  };
}

const talks: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const top = h('div.drp-top');
  const alarm = h('div.drp-alarm');
  const clock = timeBar(top);
  const money = h('div.drp-money');
  top.append(alarm, money);
  const parts = { deal: dealTab(ctx), envelopes: envelopesTab(ctx), cards: cardsTab(ctx) };
  const body = h('div.drp-body', {}, parts.deal.el, parts.envelopes.el, parts.cards.el);
  let tab: Tab = 'deal';
  const tabs = (['deal', 'envelopes', 'cards'] as Tab[]).map((id) => ({ id, el: h('button.drp-tab-button', { onclick: () => { tab = id; draw(); } }) }));
  root.append(top, body, h('div.drp-tabs', {}, ...tabs.map((t) => t.el)));
  let latest = first;
  function draw() {
    const d = data(latest);
    for (const id of Object.keys(parts) as Tab[]) parts[id].el.hidden = id !== tab;
    const open = parts.envelopes.open();
    for (const { id, el } of tabs) {
      el.classList.toggle('on', id === tab);
      el.classList.toggle('new', id === 'envelopes' && open > 0);
      el.textContent = id === 'deal' ? 'Deal' : id === 'cards' ? `Cards ${d.hand.length}` : open ? `${open} for you!` : 'Envelopes';
    }
  }
  const fit = fitScreen(root, '.drp-tab:not([hidden]), .drp-body');
  root.addEventListener('click', () => fit());
  let shape = '';
  return (state) => {
    latest = state;
    const d = data(state);
    clock.set(state.view.timer);
    replace(money, cash(d.offers.free));
    alarm.textContent = d.stage === 'closing' ? 'Any objections?' : d.stage === 'card' || d.stage === 'drop' ? 'Look at the TV!' : d.lastChance ? 'Last chance!' : '';
    for (const part of Object.values(parts)) part.set(state);
    draw();
    const next = JSON.stringify([d.stage, d.people.map((p) => [p.role, p.share === undefined]), d.offers.received.length, d.offers.sent.length, d.hand, d.complete]);
    if (next === shape) return;
    shape = next;
    fit();
  };
};

const result: Screen = (root, first) => {
  const d = data(first);
  const text = d.stage === 'lost' ? (d.role === 'chair' ? 'Your deal is gone. Smile anyway.' : 'No deal. Nobody gets anything.')
    : d.gained ? 'This deal paid you' : 'They got rich without you.';
  document.body.classList.add('full');
  const box = h('div.drp-result', {}, h('p', {}, text), d.gained ? h('div.display', {}, `+${d.gained}`) : null, h('p', {}, 'You have ', cash(d.money), ' million'),
    d.newCard && h('div.drp-big', {}, h('i', { html: picture(d.newCard) }), h('span', {}, h('b', {}, `New card: ${CARDS[d.newCard].name}`), h('small', {}, CARDS[d.newCard].text))));
  root.append(box);
  fitScreen(root, '.drp-result');
};

export const directorsScreens: Record<string, Screen> = {
  'directors:intro': introScreen,
  'directors:meet': meet,
  'directors:soon': soon,
  'directors:talks': talks,
  'directors:result': result,
  'directors:audit': (root) => void root.append(lead('Look at the TV. The auditors are opening your envelopes, in front of everybody.')),
  'directors:final': finalScreen('That is in millions. None of it is honest.'),
};
