import { ARTISTS } from '../../games/fake/paintings.ts';
import type { BidderView, CountTv, FakeTv, HungView, SeasonTv } from '../../games/fake/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { cash } from '../lib/cash.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { bare, framed, KIND_TEXT, kindIcon, mark } from '../lib/fake.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import '../lib/cash.css';
import './fake.css';

const INK = '#1d1a2f';
const E = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

const HALL = `<svg viewBox="0 0 1920 1080"><path d="M0 0h1920v1080H0z" fill="#6d2a3f"/>
  <g fill="#7c334a">${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 120} 0h56v800h-56z"/>`).join('')}</g>
  <g fill="#8c3f57" opacity=".8">${Array.from({ length: 48 }, (_, i) => `<path d="M${(i % 16) * 120 + 88} ${120 + Math.floor(i / 16) * 230 + (i % 2) * 110}q-18 20 0 44 18-24 0-44zM${(i % 16) * 120 + 88} ${168 + Math.floor(i / 16) * 230 + (i % 2) * 110}q-22-10-30 8 22 8 30-8zm0 0q22-10 30 8-22 8-30-8z"/>`).join('')}</g>
  <path d="M0 800h1920v110H0z" fill="#4a1f2c"/><path d="M0 790h1920v16H0zM0 896h1920v16H0z" fill="#c4841c"/>
  ${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 200 + 24} 822h152v60H${i * 200 + 24}z" fill="none" stroke="#6b3142" stroke-width="7"/>`).join('')}
  <path d="M0 912h1920v168H0z" fill="#8a5230"/><path d="M0 950h1920M0 1000h1920M0 1050h1920" stroke="#74421f" stroke-width="5"/>
  <path d="M700 0h460l210 940H490z" fill="#ffe9a8" opacity=".12"/><ellipse cx="930" cy="950" rx="430" ry="46" fill="#ffe9a8" opacity=".18"/></svg>`;

const EASEL = `<svg viewBox="0 0 700 760"><g ${E}><path d="M334 0h32v640h-32z" fill="#7a4a28"/><path d="M250 40h34L150 750h-36z" fill="#a8683a"/><path d="M416 40h34l136 710h-36z" fill="#a8683a"/><path d="M110 566h480v34H110z" fill="#c98a4b"/><path d="M150 600h400v14H150z" fill="#7a4a28"/><path d="M300 8q50-34 100 0v26H300z" fill="#c98a4b"/></g></svg>`;

const CLOTH = `<svg viewBox="0 0 460 360"><path d="M8 20Q230-16 452 20q10 150 4 316-30 24-54 2-30 26-60 0-32 24-62 0-30 26-60 0-32 24-62 0-30 24-58 0-34 22-62 0-26 18-50-2Q2 160 8 20z" fill="#9c3b63" ${E}/><path d="M60 30q-14 150-2 296M150 16q10 160-8 310M260 14q-12 150 10 312M360 20q14 150-6 306" fill="none" stroke="#7a2549" stroke-width="7"/><path d="M8 20Q230-16 452 20l1 24Q230 8 7 44z" fill="#ffc63a" ${E}/>
  <text x="230" y="232" text-anchor="middle" font-family="Chango" font-size="150" fill="#fff6e0">?</text></svg>`;

const GAVEL = `<svg viewBox="0 0 260 190"><ellipse cx="96" cy="168" rx="84" ry="16" fill="#7a4a28" ${E}/><path d="M12 152h168v16H12z" fill="#a8683a" ${E}/><g class="fake-gavel-arm"><path d="M110 78l126 46-8 20-126-46z" fill="#c98a4b" ${E}/><path d="M66 34l64 22-26 88-66-22z" fill="#8a4f2c" ${E}/><path d="M58 50l76 24M44 98l76 26" stroke="#ffc63a" stroke-width="10"/></g></svg>`;

/** Professor Mole, who has seen better paintings. */
const EXPERT = `<svg viewBox="0 0 360 460"><path d="M60 460q-14-210 120-214t120 214z" fill="#3d4a6b" ${E}/><path d="M140 262l40 60 40-60 20 24-56 100h-8l-56-100z" fill="#fff6e0" ${E}/><path d="M160 318l20-12 20 12-8 16 14 60-26 24-26-24 14-60z" fill="#f2553d" ${E}/>
  <path d="M76 150Q80 40 180 40t104 110q2 60-30 96-74 36-148 0-32-36-30-96z" fill="#5b5068" ${E}/><path d="M120 180q60-34 120 0 8 50-60 54-68-4-60-54z" fill="#d9b9c4" ${E}/><ellipse cx="180" cy="176" rx="26" ry="19" fill="#ff8fb8" ${E}/>
  <path d="M112 128q16-14 32 0" fill="none" ${E}/><path d="M160 214q20 12 40 0" fill="none" ${E}/><path d="M98 194l-46-10M98 210l-46 6M262 194l46-10M262 210l46 6" stroke="${INK}" stroke-width="4"/>
  <circle cx="236" cy="126" r="32" fill="#e8f6ff" stroke="#ffc63a" stroke-width="9"/><circle cx="234" cy="128" r="10" fill="${INK}"/><path d="M264 144q24 60 10 120" fill="none" stroke="#ffc63a" stroke-width="5"/>
  <path d="M96 62q84-60 168 0l-10-46Q180-20 106 16z" fill="#2a2440" ${E}/><path d="M82 66q98-52 196 0l-4 16q-94-44-188 0z" fill="#2a2440" ${E}/><path d="M104 44q76-44 152 0l2 12q-78-44-156 0z" fill="#f2553d"/></svg>`;
const GLASS = `<svg viewBox="0 0 220 260"><path d="M136 160l22-12 54 90q-10 18-28 14z" fill="#8a4f2c" ${E}/><circle cx="94" cy="94" r="80" fill="#dff3ff" fill-opacity=".35" stroke="${INK}" stroke-width="22"/><circle cx="94" cy="94" r="80" fill="none" stroke="#ffc63a" stroke-width="11"/><path d="M48 76q12-34 48-38" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>`;

const PADDLE = `<svg viewBox="0 0 130 170"><path d="M54 110h22v56H54z" fill="#8a4f2c" ${E}/><circle cx="65" cy="62" r="57" fill="#fff6e0" ${E}/><circle cx="65" cy="62" r="47" fill="none" stroke="#c4841c" stroke-width="4"/></svg>`;

const data = (s: TvState) => s.view.data as FakeTv;
const amount = (n: number) => `${n} coin${n === 1 ? '' : 's'}`;

function headline(state: TvState, d: FakeTv): [string, string] {
  const name = (id: string) => byId(state, id).name;
  const seller = name(d.seller);
  const { sale, painting } = d;
  const buyer = sale ? name(sale.buyer) : '';
  const kind = painting && KIND_TEXT[painting.kind];
  switch (d.phase) {
    case 'choose': return [`${seller} sells next`, 'Which awful painting will it be?'];
    case 'pitch': return [`${kind!.name}`, `${kind!.how} But first, ${seller} praises it.`];
    case 'bid': return [`${kind!.name}`, painting!.kind === 'fixed' ? `${seller} wants ${amount(d.price!)}. Yes or no?` : kind!.how];
    case 'show': return painting!.kind === 'fixed' ? ['Who wants it?', `The first yes after ${seller} buys it.`] : ['Here are the secret bids', 'The highest one buys it.'];
    case 'sold':
      if (!sale!.price) return ['Nobody wants it', `${seller} takes it home for free.`];
      return sale!.own ? [`${seller} keeps it`, `And pays ${amount(sale!.price)} to the bank.`] : [`Sold to ${buyer}!`, `${buyer} pays ${amount(sale!.price)} to ${seller}.`];
    case 'doubt': return d.stake ? [`Does ${buyer} trust ${seller}?`, `If it is forged: money back, and ${d.stake} more. If it is real: ${buyer} pays ${d.stake} more.`]
      : [`Sold to ${buyer}!`, 'No money is left for an expert.'];
    case 'expert': return [`${buyer} calls the expert!`, `Professor Mole looks for mistakes. ${amount(d.stake!)} at stake.`];
    case 'verdict': return d.verdict === 'forged' ? ['It is a forgery!', `${seller} pays back ${sale!.price}, and ${d.stake} more. It does not count as sold.`]
      : ['It is real!', `${buyer} pays ${seller} ${d.stake} more for the insult.`];
  }
}

function artistBoard() {
  const rows = ARTISTS.map((a, i) => {
    const pips = h('div.fake-pips');
    const pays = h('div.fake-pays');
    return { pips, pays, el: h('div.fake-artist', { style: `--artist:${a.color}` }, mark(i, a.color), h('div.fake-artist-text', {}, h('b', {}, a.name), pips), pays) };
  });
  const el = h('div.fake-board', {}, h('div.fake-board-head', {}, h('b', {}, 'Sold this season'), h('span', {}, 'Pays now')), ...rows.map((r) => r.el));
  return {
    el,
    update(d: FakeTv) {
      d.artists.forEach((a, i) => {
        const { el, pips, pays } = rows[i];
        const key = `${a.sold} ${a.pays}`;
        if (el.dataset.shown === key) return;
        if (el.dataset.shown) replay(el, 'fake-news');
        el.dataset.shown = key;
        el.classList.toggle('fake-hot', a.pays > 0);
        replace(pips, ...(a.sold ? Array.from({ length: a.sold }, () => h('i')) : [a.before ? `${a.before} from before` : 'Nothing yet']));
        replace(pays, a.pays ? cash(a.pays) : h('span.fake-zero', {}, '0'));
      });
    },
  };
}

function bidderRow(state: TvState, id: string) {
  const p = byId(state, id);
  const face = avatar(p);
  const bubble = h('div.fake-bubble.display');
  const wall = h('div.fake-wall');
  const note = h('span.fake-note');
  const moved = h('div.fake-moved.display');
  const el = h('div.fake-bidder', {}, h('div.fake-paddle', { html: PADDLE }), bubble,
    h('div.fake-name', {}, h('b', {}, p.name), note, wall), moved);
  el.querySelector('.fake-paddle')!.append(face);
  let hanging = '';
  return {
    id, el, face,
    update(d: FakeTv, b: BidderView) {
      const high = d.phase === 'bid' && b.bid !== undefined && b.bid === d.price;
      const winner = d.sale?.buyer === id;
      const showing = d.phase === 'show';
      const said = b.bid !== undefined ? String(b.bid) : b.yes !== undefined ? (b.yes ? 'Yes' : 'No') : '';
      const up = high || (b.ready && d.phase === 'bid') || (showing && (!!b.bid || !!b.yes)) || (winner && !!d.sale?.price);
      if (bubble.textContent !== said) {
        bubble.textContent = said;
        if (said) replay(bubble, 'fake-pop');
      }
      bubble.classList.toggle('fake-low', !(high || (showing && (!!b.bid || !!b.yes))));
      el.classList.toggle('fake-up', up);
      el.classList.toggle('fake-out', b.out);
      el.classList.toggle('fake-seller', d.seller === id);
      note.textContent = d.seller === id ? 'Seller' : b.out ? 'Is out' : b.ready ? 'Has decided' : '';
      moved.textContent = b.moved ? `${b.moved > 0 ? '+' : '-'}${Math.abs(b.moved)}` : '';
      moved.classList.toggle('fake-plus', (b.moved ?? 0) > 0);
      setMood(face, d.phase === 'verdict' && b.moved ? (b.moved > 0 ? 'happy' : 'sad') : d.phase === 'expert' && d.seller === id ? 'panic' : winner && d.phase === 'sold' ? 'happy' : 'idle');
      const key = b.bought.map((x) => x.id).join();
      if (key !== hanging) {
        hanging = key;
        replace(wall, ...b.bought.map((x) => bare(x)));
      }
    },
  };
}

const floor: Scene = (root, first) => {
  const d0 = data(first);
  const title = h('div.fake-title.display');
  const sub = h('div.fake-sub');
  const tag = h('div.fake-tag');
  const board = artistBoard();
  const rows = d0.bidders.map((b) => bidderRow(first, b.id));
  const spot = h('div.fake-spot');
  const plate = h('div.fake-plate');
  const strip = h('div.fake-strip');
  const stamp = h('div.fake-stamp.display');
  const gavel = h('div.fake-gavel', { html: GAVEL });
  const expert = h('div.fake-expert', {}, h('div.fake-mole', { html: EXPERT }), h('div.fake-glass', { html: GLASS }));
  root.append(h('div.fake-hall', { html: HALL }), tag, title, sub, board.el, h('div.fake-easel', { html: EASEL }), spot, plate, strip, gavel, expert, stamp,
    h('div.fake-bidders', { 'data-n': rows.length }, ...rows.map((r) => r.el)));
  const clock = timerBadge(root);
  let shown: string | undefined;
  let stripped = '';
  let phase = '';

  function stripOf(state: TvState, d: FakeTv): (Node | string | false)[] {
    const name = (id: string) => byId(state, id).name;
    const kind = d.painting?.kind;
    if (d.phase === 'pitch') return [h('span', {}, 'Tell them why it is a masterpiece!')];
    if (d.phase === 'bid' && kind === 'open') {
      const high = d.bidders.find((b) => b.bid !== undefined && b.bid === d.price);
      return high ? [cash(d.price!, 'fake-price'), h('span', {}, name(high.id))] : [h('span', {}, 'Who starts?')];
    }
    if (d.phase === 'bid' && kind === 'sealed') return [h('span', {}, `${d.bidders.filter((b) => b.ready).length} of ${d.bidders.length} have sent a bid`)];
    if ((d.phase === 'bid' || d.phase === 'show') && d.price !== undefined) return [cash(d.price, 'fake-price')];
    if (d.sale && d.phase !== 'show') return d.sale.price ? [cash(d.sale.price, 'fake-price'), h('span', {}, name(d.sale.buyer))] : [h('span', {}, 'Free')];
    return [];
  }

  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('fake-timed', !!state.view.timer);
    root.dataset.phase = d.phase;
    const [main, more] = headline(state, d);
    if (title.dataset.text !== main) {
      title.dataset.text = main;
      replace(title, (d.phase === 'pitch' || d.phase === 'bid') && kindIcon(d.painting!.kind), main);
      title.classList.toggle('fake-longer', main.length > 26);
    }
    sub.textContent = more;
    sub.classList.toggle('fake-longer', more.length > 74);
    tag.textContent = `Season ${d.season} of ${d.seasons}. Painting ${d.lot} of ${d.lots}`;
    board.update(d);

    const id = d.painting?.id ?? '';
    if (id !== shown) {
      const fresh = shown !== undefined;
      shown = id;
      replace(spot, d.painting ? framed(d.painting) : h('div.fake-cloth', { html: CLOTH }));
      if (fresh) replay(spot, 'fake-arrive');
      replace(plate, ...(d.painting ? [h('b', {}, d.painting.title), h('span', {}, ARTISTS[d.painting.artist].name)] : []));
      plate.classList.toggle('fake-longer', (d.painting?.title.length ?? 0) > 27);
    }
    const parts = stripOf(state, d);
    const key = parts.map((p) => (p as HTMLElement).textContent).join('|');
    if (key !== stripped) {
      stripped = key;
      replace(strip, ...parts);
      if (parts.length) replay(strip, 'fake-pop');
    }
    const text = d.phase === 'sold' ? 'Sold!' : d.phase === 'verdict' ? (d.verdict === 'forged' ? 'Forged!' : 'Real!') : '';
    if (stamp.textContent !== text) {
      stamp.textContent = text;
      stamp.classList.toggle('fake-bad', d.verdict === 'forged');
      if (text) replay(stamp, 'fake-slam');
    }
    const was = phase;
    phase = d.phase;
    if (phase === 'sold' && was !== 'sold') {
      replay(gavel, 'fake-hit');
      const to = rows.find((r) => r.id === d.sale!.buyer);
      if (was && to) void fly(root, bare(d.painting!, 'fake-flying'), spot, to.el, 1100);
    }
    if (phase === 'verdict' && was !== 'verdict' && d.verdict === 'real') confetti(root, 30);
    if (phase !== 'verdict') root.querySelector('.confetti')?.remove();
    for (const row of rows) row.update(d, d.bidders.find((b) => b.id === row.id)!);
  };
};

const PLACES = ['1st', '2nd', '3rd'];
const seasonData = (s: TvState) => s.view.data as SeasonTv;

function seasonHeadline(state: TvState, d: SeasonTv): [string, string] {
  const top = d.artists.findIndex((a) => a.place === 0);
  const found = d.hung.find((x) => x.painting.id === d.found);
  const name = (id: string) => byId(state, id).name;
  if (d.step === 'hang') return [`Season ${d.season} is over`, 'What is in fashion? The artists who sold most.'];
  if (d.step === 'fashion') return top < 0 ? ['In fashion this season', 'In a tie, the artist who sold last wins.'] : [`Everybody loves ${ARTISTS[top].name}`, 'The other artists pay nothing. Until next season, perhaps.'];
  if (found) return ['A forgery!', `${name(found.owner)} bought it ${found.owner === found.seller ? 'back' : `from ${name(found.seller)}`} for ${amount(found.price)}. It pays nothing.`];
  if (d.step === 'forged') return ['Professor Mole checks the wall', 'Is anything here forged?'];
  return ['The bank pays', d.season < d.seasons ? 'The paintings leave. The artists keep their value.' : 'That was the last season.'];
}

const season: Scene = (root, first) => {
  const d0 = seasonData(first);
  const title = h('div.fake-title.display');
  const sub = h('div.fake-sub');
  const items = d0.hung.map((x: HungView, i) => {
    const pays = h('span.fake-pay');
    const mole = h('div.fake-forged.display', {}, 'Forged');
    const frame = framed(x.painting);
    frame.append(mole);
    return { id: x.painting.id, artist: x.painting.artist, pays, el: h('div.fake-hung', { style: `--i:${i}` }, frame, h('div.fake-owner', {}, avatar(byId(first, x.owner)), pays)) };
  });
  const columns = ARTISTS.map((a, i) => {
    const place = h('div.fake-place');
    const mine = items.filter((x) => x.artist === i);
    return { place, el: h('div.fake-column', { style: `--artist:${a.color}` }, h('div.fake-column-head', {}, mark(i, a.color), h('b', {}, a.name)), place,
      h('div.fake-hangs', { 'data-size': mine.length > 4 ? 'small' : mine.length < 3 ? 'big' : 'middle' }, ...mine.map((x) => x.el))) };
  });
  const gains = h('div.fake-gains');
  root.append(h('div.fake-hall.fake-dim', { html: HALL }), title, sub, h('div.fake-columns', {}, ...columns.map((c) => c.el)), gains);
  let paid = false;
  return (state) => {
    const d = seasonData(state);
    const [main, more] = seasonHeadline(state, d);
    title.textContent = main;
    sub.textContent = more;
    const settled = d.step === 'forged' || d.step === 'pay' || d.artists.some((a) => a.place === 0);
    d.artists.forEach((a, i) => {
      const { place, el } = columns[i];
      const key = a.place === undefined ? (settled ? 'out' : a.sold ? `${a.sold} sold` : 'Not sold') : String(a.place);
      if (place.dataset.shown === key) return;
      place.dataset.shown = key;
      el.classList.toggle('fake-first', a.place === 0);
      el.classList.toggle('fake-known', a.place !== undefined);
      el.classList.toggle('fake-forgotten', key === 'out');
      replace(place, ...(a.place !== undefined ? [h('span', {}, PLACES[a.place]), cash(a.pays!), h('span', {}, a.before ? `${a.before} + ${a.pays! - a.before}` : 'each')]
        : [h('span', {}, key === 'out' ? 'Pays nothing' : key)]));
      if (a.place !== undefined) replay(place, 'fake-pop');
    });
    d.hung.forEach((x, i) => {
      items[i].el.classList.toggle('fake-exposed', !!x.forged);
      items[i].el.classList.toggle('fake-found', d.found === x.painting.id);
      if (x.pays !== undefined && !items[i].pays.textContent) items[i].pays.append(x.pays ? `+${x.pays}` : '0');
    });
    if (d.gains && !paid) {
      paid = true;
      const best = Math.max(...d.gains.map((g) => g.amount));
      replace(gains, ...d.gains.map((g, i) => h('div.fake-gain', { style: `--i:${i}` }, avatar(byId(state, g.id), g.amount && g.amount === best ? 'happy' : g.amount ? 'idle' : 'sad'),
        h('span', {}, byId(state, g.id).name), h('b.display', {}, g.amount ? `+${g.amount}` : '0'))));
    }
  };
};

const SAFE = `<svg viewBox="0 0 300 300"><path d="M30 270h50v26H30zM220 270h50v26h-50z" fill="#3a4056" ${E}/><rect x="10" y="10" width="280" height="266" rx="22" fill="#5b6277" ${E}/><rect x="32" y="32" width="236" height="222" rx="12" fill="#241b2e" ${E}/><path d="M36 214q20-34 50-20 22-30 56-14 34-26 60 6 40-10 62 28v36H36z" fill="#ffc63a" ${E}/><g fill="#ffe08a" stroke="#a86b0a" stroke-width="4"><ellipse cx="86" cy="220" rx="20" ry="8"/><ellipse cx="146" cy="206" rx="20" ry="8"/><ellipse cx="206" cy="222" rx="20" ry="8"/></g></svg>`;
const DOOR = `<svg viewBox="0 0 236 222"><rect x="3" y="3" width="230" height="216" rx="12" fill="#8d95a8" ${E}/><rect x="22" y="22" width="192" height="178" rx="8" fill="#a8b0c2" stroke="#5b6277" stroke-width="5"/><circle cx="118" cy="111" r="50" fill="#5b6277" ${E}/><path d="M118 56v110M63 111h110M80 73l76 76M156 73l-76 76" stroke="#dfe4ee" stroke-width="10" stroke-linecap="round"/><circle cx="118" cy="111" r="16" fill="#ffc63a" ${E}/></svg>`;

const count: Scene = (root, first) => {
  const { safes } = first.view.data as CountTv;
  const boxes = safes.map(({ id }) => {
    const p = byId(first, id);
    const face = avatar(p);
    const money = h('div.fake-total.display');
    return { id, face, money, el: h('div.fake-safe', {}, face, h('div.fake-box', { html: SAFE }, h('div.fake-door', { html: DOOR }), money), h('b', {}, p.name)) };
  });
  root.append(h('div.fake-hall.fake-dim', { html: HALL }), h('div.fake-title.display', {}, 'Who is the richest?'), h('div.fake-sub', {}, 'Every safe opens. The poorest one goes first.'),
    h('div.fake-safes', {}, ...boxes.map((b) => b.el)));
  return (state) => {
    const d = state.view.data as CountTv;
    d.safes.forEach((s, i) => {
      const { el, face, money } = boxes[i];
      const open = s.money !== undefined;
      el.classList.toggle('fake-opened', open);
      el.classList.toggle('fake-now', d.open === s.id);
      money.textContent = open ? String(s.money) : '';
      setMood(face, open ? (d.open === s.id ? 'happy' : 'idle') : 'panic');
    });
  };
};

export const fakeScenes: Record<string, Scene> = {
  'fake:intro': introScene('Fake Masterpiece', [
    ['Sell', 'Put your awful paintings up for auction, and praise them. Some are forged. Only you know which.'],
    ['Buy', 'Paintings of the 3 artists who sell most pay 30, 20 and 10 after each season.'],
    ['Doubt', 'Do you smell a forgery? Call the expert. But if you are wrong, you pay.'],
  ]),
  'fake:floor': floor,
  'fake:season': season,
  'fake:count': count,
  'fake:final': finalScene,
};
