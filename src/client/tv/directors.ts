import {
  DEPTS, NOTES, type AuditTv, type BribeView, type DirectorsRoundTv, type MeetTv, type SeatView, type ShowView,
} from '../../games/directors/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { cash, COIN } from '../lib/cash.ts';
import { badge, DEPT_COLOR, ENVELOPE, picture, scribble } from '../lib/directors.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { INK, PAPER, SUN, TOMATO } from './palette.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './directors.css';

const GOLD = '#d9a441';

const founder = (x: number, y: number, scale: number, art: string) => `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-62" y="-76" width="124" height="152" rx="6" fill="${GOLD}" stroke="${INK}" stroke-width="4"/>
  <rect x="-48" y="-62" width="96" height="124" fill="#4a5a52" stroke="${INK}" stroke-width="3"/>${art}<rect x="-30" y="64" width="60" height="10" rx="2" fill="#8a6420"/></g>`;
const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff"/><circle cx="${x}" cy="${y + 1}" r="2.6" fill="${INK}"/>`;
const FOUNDERS = [
  `<path d="M-42 62q2-34 42-36 40 2 42 36z" fill="${INK}"/><path d="M-10 28l10 14 10-14z" fill="${PAPER}"/><ellipse cy="-6" rx="24" ry="28" fill="#f0b48a"/><path d="M-26-16q26-18 52 0l-4-22h-44z" fill="${INK}"/><path d="M-34-16h68" stroke="${INK}" stroke-width="6"/>${dot(-9, -8)}${dot(9, -8)}<path d="M-20 8q10-10 20 0 10-10 20 0-10 10-20 2-10 8-20-2z" fill="#e8e2d2"/><circle cx="9" cy="-8" r="10" fill="none" stroke="${GOLD}" stroke-width="3"/>`,
  `<path d="M-40 62q0-30 40-34 40 4 40 34z" fill="#7a2e4d"/><path d="M-16 34q16 14 32 0" stroke="${PAPER}" stroke-width="6" fill="none" stroke-dasharray="1 8" stroke-linecap="round"/><path d="M-32 0q-4-46 32-46t32 46-12 24h-40z" fill="#cfd4dc"/><ellipse cy="-4" rx="21" ry="25" fill="#f3c5a0"/>${dot(-8, -8)}${dot(8, -8)}<path d="M-8 10h16" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M-18-20l12 4M18-20l-12 4" stroke="${INK}" stroke-width="4"/>`,
  `<path d="M-42 62q2-32 42-34 40 2 42 34z" fill="#2f4a6b"/><path d="M0 28l-8 10 8 24 8-24z" fill="${TOMATO}"/><path d="M-20 28q-8-60 20-60t20 60z" fill="#d6a16f"/>${dot(-8, -10)}${dot(8, -10)}<path d="M-12 4h24v30q-12 12-24 0z" fill="#8a4a24"/><path d="M-7 10q7 6 14 0" stroke="${PAPER}" stroke-width="3" fill="none"/>`,
];

const ROOM = `<svg viewBox="0 0 1920 1080" aria-hidden="true">
  <path d="M0 0h1920v1080H0z" fill="#3d2434"/><path d="M0 300h1920v400H0z" fill="#4f2c33"/>
  ${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 150} 0h75v296h-75z" fill="#46293b"/><rect x="${i * 150 + 12}" y="336" width="126" height="260" rx="4" fill="#5d353a" stroke="#38202a" stroke-width="5"/>`).join('')}
  <path d="M0 296h1920v18H0z" fill="${GOLD}"/><path d="M0 314h1920v8H0z" fill="#2a1722"/>
  <ellipse cx="960" cy="1150" rx="1330" ry="560" fill="#1f111a" opacity=".5"/>
  <path d="M96 612h1728l190 470H-94z" fill="#8a4b2a"/><path d="M96 612h1728l14 36H82z" fill="#b26a3a"/><path d="M130 700h1660M60 880h1800M200 780h700M1100 820h560M300 960h1200" stroke="#75401f" stroke-width="6" stroke-linecap="round" opacity=".7"/>
  <path d="M640 612l-60 470h760l-60-470z" fill="#a85f34" opacity=".55"/>
</svg>`;

const throne = `<svg viewBox="0 0 240 300" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M22 300V80q0-28 30-34 20-34 68-34t68 34q30 6 30 34v220z" fill="${GOLD}"/>
  <path d="M44 300V92q0-18 20-22 18-30 56-30t56 30q20 4 20 22v208z" fill="#a3283a"/><path d="M96 22l-6-22 18 12L120-6l12 18 18-12-6 22z" fill="${SUN}"/></g>
  <g fill="#7f1c2c">${[[80, 120], [120, 96], [160, 120], [80, 180], [160, 180], [120, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g></svg>`;
const chairBack = `<svg viewBox="0 0 240 300" aria-hidden="true"><path d="M42 300V120q0-40 78-40t78 40v180z" fill="#2c2740" stroke="${INK}" stroke-width="5"/><path d="M62 300V130q0-28 58-28t58 28v170z" fill="#3a3454"/></svg>`;
const tie = (color: string) => `<svg viewBox="0 0 120 80" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M10 0l50 26L110 0v26L78 44 60 26 42 44 10 26z" fill="${PAPER}"/><path d="M50 22h20l-4 14 8 34-14 10-14-10 8-34z" fill="${color}"/></g></svg>`;
const DUNCE = `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 4l34 108q-34 14-68 0z" fill="${PAPER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><text x="50" y="98" font-family="Chango" font-size="38" text-anchor="middle" fill="${TOMATO}">?</text></svg>`;
const SHREDDER = `<svg viewBox="0 0 220 220" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M56 6h108v84H56z" fill="${PAPER}"/><path d="M72 28h70M72 46h76M72 64h50" stroke-width="6" opacity=".35"/>
  <g class="dr-strips" fill="${PAPER}">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${56 + i * 18} 120l${(i % 3) * 5 - 5} ${74 + (i % 2) * 18}h14l${5 - (i % 3) * 5}-${74 + (i % 2) * 18}z"/>`).join('')}</g><rect x="28" y="84" width="164" height="48" rx="10" fill="#6b7387"/><circle cx="170" cy="108" r="8" fill="${TOMATO}"/><path d="M52 98h90" stroke-width="8"/></g></svg>`;
const FALL = `<svg viewBox="0 0 220 220" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M10 14h200v160H10z" fill="${PAPER}"/><path d="M10 54h200M10 94h200M10 134h200" stroke-width="3" opacity=".25"/>
  <path d="M28 44l40 20 26-14 34 56 24-10 30 82" fill="none" stroke="${TOMATO}" stroke-width="14" stroke-linecap="round"/><path d="M156 166l34 34 8-46z" fill="${TOMATO}"/></g></svg>`;

const tieOf = (seat: { dept: SeatView['dept'] }) => h('div.dr-tie', { html: tie(DEPT_COLOR[seat.dept]) });

const graph = (prices: number[]) => {
  const point = (price: number, i: number) => [16 + (i * 228) / Math.max(5, prices.length - 1), 176 - price * 1.45];
  const all = prices.map(point);
  const [x, y] = all[all.length - 1];
  return `<svg viewBox="0 0 270 210" aria-hidden="true"><rect x="3" y="3" width="264" height="204" rx="6" fill="${GOLD}" stroke="${INK}" stroke-width="5"/><rect x="14" y="14" width="242" height="182" fill="#22314a"/>
    <path d="M14 60h242M14 106h242M14 152h242" stroke="#3d5273" stroke-width="3"/><path d="M${all.map((p) => p.join(' ')).join('L')}" fill="none" stroke="${TOMATO}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x}" cy="${y}" r="10" fill="${SUN}"/><text x="244" y="46" font-family="Chango" font-size="26" text-anchor="end" fill="${PAPER}">${prices[prices.length - 1]}p</text></svg>`;
};

const roundData = (s: TvState) => s.view.data as DirectorsRoundTv;
const list = (names: string[], word: string) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`);

function needs(d: DirectorsRoundTv) {
  const names = d.seats.filter((s) => s.role === 'listed').map((s) => DEPTS[s.dept]);
  if (names.length === d.need) return `Needs ${list(names, 'and')}`;
  return `Needs ${d.need === 1 ? 'one' : d.need === 2 ? 'two' : 'three'} of: ${list(names, 'or')}`;
}

function headline(state: TvState, d: DirectorsRoundTv): string {
  const chair = byId(state, d.chair).name;
  switch (d.stage) {
    case 'chair': return `${chair} has the chair`;
    case 'deal': return `${chair} has a brilliant plan`;
    case 'bargain': return d.lastChance ? 'Last chance! Agree, or nobody gets anything' : `Talk! ${chair} decides who gets what`;
    case 'closing': return 'Everybody signed. Any objections?';
    case 'card': return `${byId(state, d.show!.by!).name} uses a card`;
    case 'drop': return 'The time is up';
    case 'signed': return 'The deal is signed!';
    case 'lost': return `${chair} looks very silly`;
  }
}

function showCard(state: TvState, show: ShowView) {
  const by = show.by && byId(state, show.by);
  const art = show.kind === 'drop' ? FALL : show.kind === 'lost' ? SHREDDER : picture(show.kind);
  const { envelope } = show;
  return h('div.dr-show', { 'data-kind': show.kind },
    h('div.dr-show-art', { html: art }),
    h('div.dr-show-text', {}, by && h('div.dr-show-by', {}, avatar(by, show.kind === 'lost' ? 'sad' : 'happy'), h('b', {}, by.name)),
      h('div.dr-show-title.display', {}, show.title), h('p', {}, show.text)),
    envelope && h('div.dr-show-envelope', { html: ENVELOPE }));
}

const round: Scene = (root, first) => {
  const d0 = roundData(first);
  const tag = h('div.dr-tag', {}, `Deal ${d0.number} of ${d0.of}`);
  const title = h('div.dr-deal.display', {}, 'Looking for the slides...');
  const value = h('b.display');
  const worth = h('div.dr-worth', {}, h('i', { html: COIN }), value, h('span', {}, 'million'));
  const need = h('div.dr-need');
  const screen = h('div.dr-screen', {}, tag, title, h('div.dr-line', {}, worth, need));
  const prices = h('div.dr-graph', { html: graph(d0.prices) });
  const says = h('div.dr-headline.display');
  const overlay = h('div.dr-overlay');
  const small = h('div.dr-small');
  const seats = d0.seats.map((s, i) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const paper = h('div.dr-paper');
    const cards = h('div.dr-cards');
    const el = h('div.dr-seat', { style: `--i:${i}` },
      h('div.dr-back', { html: s.role === 'chair' ? throne : chairBack }), h('div.dr-dunce', { html: DUNCE }), face, tieOf(s),
      h('div.dr-plate', { style: `--dept:${DEPT_COLOR[s.dept]}` }, h('i', { html: badge(s.dept) }), h('div', {}, h('b', {}, p.name), h('span', {}, DEPTS[s.dept]))), cards, paper);
    return { id: s.id, el, face, paper, cards, shown: '' };
  });
  root.append(h('div.dr-room', { html: ROOM }),
    h('div.dr-founders', { html: `<svg viewBox="0 0 1920 1080">${founder(1735, 235, 0.75, FOUNDERS[d0.number % 3])}</svg>` }),
    screen, prices, says, h('div.dr-seats', { style: `--n:${seats.length}` }, ...seats.map((s) => s.el)), small, overlay);
  const clock = timerBadge(root);
  let stage = '';
  let shownValue = 0;
  let shownShow = '';
  let shownPrices = d0.prices.length;

  function paperOf(s: SeatView, i: number, d: DirectorsRoundTv) {
    const over = d.stage === 'signed';
    if (d.stage === 'lost') return s.role === 'chair' ? [h('span', {}, 'gets'), cash(0)] : [];
    if (s.role === 'chair') return [h('span', {}, over ? 'got' : 'keeps'), cash(s.share ?? 0)];
    if (s.role === 'out') return [];
    if (s.share === undefined) return [h('span.dr-could', {}, over ? 'Not needed after all' : 'Could sign')];
    return [h('span', {}, over ? 'got' : 'gets'), cash(s.share),
      s.signed ? h('div.dr-signed', { html: scribble(i) }) : s.refused ? h('div.dr-no.display', {}, 'No!') : h('div.dr-dots', {}, 'sign here')];
  }

  return (state) => {
    const d = roundData(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.dataset.stage = d.stage;
    root.classList.toggle('dr-last', d.lastChance);
    says.textContent = headline(state, d);
    if (d.deal && title.textContent !== d.deal) {
      title.textContent = d.deal;
      title.dataset.size = d.deal.length > 42 ? 'small' : '';
    }
    screen.classList.toggle('empty', !d.deal);
    if (d.deal) need.textContent = needs(d);
    if (shownValue !== d.value) {
      value.textContent = String(d.value);
      if (shownValue) replay(worth, d.value > shownValue ? 'up' : 'down');
      shownValue = d.value;
    }
    if (shownPrices !== d.prices.length) {
      shownPrices = d.prices.length;
      prices.innerHTML = graph(d.prices);
      replay(prices, 'dr-shake');
    }
    d.seats.forEach((s, i) => {
      const seat = seats[i];
      seat.el.dataset.role = s.role;
      seat.el.classList.toggle('dr-in', s.share !== undefined);
      seat.el.classList.toggle('dunce', d.stage === 'lost' && s.role === 'chair');
      const mood: Mood = d.stage === 'signed' ? (s.share ? 'happy' : 'sad') : d.stage === 'lost' ? 'sad' : d.show?.by === s.id || s.signed ? 'happy'
        : s.refused ? 'sad' : d.lastChance && s.role !== 'out' ? 'panic' : 'idle';
      setMood(seat.face, mood);
      const cards = `${s.cards}${s.consoled}`;
      if (seat.cards.dataset.shown !== cards) {
        seat.cards.dataset.shown = cards;
        replace(seat.cards, ...Array.from({ length: s.cards }, (_, n) => h('i', { class: s.consoled && n === s.cards - 1 ? 'dr-new' : '' })));
      }
      const key = JSON.stringify([s.role, s.share, s.signed, s.refused, d.stage === 'signed', d.stage === 'lost']);
      if (seat.shown === key) return;
      seat.shown = key;
      const parts = paperOf(s, i, d);
      seat.paper.hidden = !parts.length || d.stage === 'chair';
      replace(seat.paper, ...parts);
    });
    const show = JSON.stringify(d.show ?? '');
    if (show !== shownShow) {
      shownShow = show;
      replace(overlay, d.show && showCard(state, d.show));
      const envelope = d.show?.envelope;
      if (envelope) setTimeout(() => {
        const at = (id: string) => seats.find((s) => s.id === id)!.face;
        if (root.isConnected) void fly(root, h('div.dr-flying', { html: ENVELOPE }), at(envelope.from), at(envelope.to), 1400);
      }, 700);
    }
    const count = d.envelopes;
    const text = count === undefined ? 'Rule one: promises and envelopes are never binding.'
      : count ? `Envelopes under the table in this deal: ${count}` : 'No envelopes under the table. Officially.';
    if (small.textContent !== text) replace(small, count ? h('i', { html: ENVELOPE }) : null, h('span', {}, text));
    if (d.stage === 'signed' && stage && stage !== 'signed') {
      confetti(root, 30);
      d.seats.forEach((s, i) => {
        if (s.share) setTimeout(() => void (root.isConnected && fly(root, h('div.dr-coin', { html: COIN }), worth, seats[i].paper, 900)), 900 + i * 180);
      });
    }
    stage = d.stage;
  };
};

const meet: Scene = (root, first) => {
  const { directors, start } = first.view.data as MeetTv;
  root.append(h('div.dr-room', { html: ROOM }), h('h2.dr-meet-title.display', {}, 'Your new board'),
    h('div.dr-meet', {}, ...directors.map(({ id, dept }, i) => {
      const p = byId(first, id);
      return h('div.dr-person', { style: `--i:${i};--dept:${DEPT_COLOR[dept]}` }, avatar(p, 'happy'), h('div.dr-badge', { html: badge(dept) }),
        h('b', {}, p.name), h('span', {}, 'Director of'), h('div.dr-dept.display', {}, DEPTS[dept]));
    })),
    h('div.dr-small', {}, h('span', {}, `Everybody starts with ${start} million, and 2 cards that are a secret.`)));
};

const entry = (state: TvState, b: BribeView) => {
  const [from, to] = [byId(state, b.from), byId(state, b.to)];
  return h('div.dr-row', {}, h('small', {}, `Deal ${b.deal}`), avatar(from), h('b', {}, from.name), cash(b.amount), h('i', { html: ENVELOPE }), avatar(to), h('b', {}, to.name),
    h('span', {}, `"${NOTES[b.note]}"`), b.verdict && b.verdict !== 'void' && h('em', { class: `dr-${b.verdict}` }, b.verdict === 'kept' ? 'kept' : 'broken'));
};

const audit: Scene = (root, first) => {
  const data = (s: TvState) => s.view.data as AuditTv;
  const main = h('div.dr-ledger');
  const count = h('div.dr-count');
  const d0 = data(first);
  const most = () => Math.max(30, ...money.map((m) => m.value));
  const money = d0.balances.map(({ id, money: amount }) => {
    const p = byId(first, id);
    const face = avatar(p);
    const total = h('strong.display', {}, String(amount));
    const change = h('em');
    const bar = h('i');
    return { id, face, total, change, bar, value: amount, el: h('div.dr-bar', {}, face, h('b', {}, p.name), h('div.dr-track', {}, bar), total, change) };
  });
  const draw = () => money.forEach((m) => (m.bar.style.transform = `scaleX(${Math.max(0.02, m.value / most())})`));
  draw();
  root.append(h('div.dr-room', { html: ROOM }), h('h2.dr-audit-title.display', {}, 'Who paid whom in secret'), count, main,
    h('div.dr-money', {}, h('h3', {}, 'What everybody has, in millions'), ...money.map((m) => m.el)));
  let shown = '';
  return (state) => {
    const d = data(state);
    count.textContent = d.number && d.stage !== 'titles' ? `Envelope ${d.number} of ${d.of}` : d.stage === 'titles' ? 'The auditors also have prizes' : `The auditors found ${d.of === 1 ? '1 envelope' : `${d.of} envelopes`}`;
    for (const m of money) {
      const now = d.balances.find((b) => b.id === m.id)!.money;
      const by = now - m.value;
      m.value = now;
      if (!by) continue;
      m.total.textContent = String(now);
      m.change.textContent = by > 0 ? `+${by}` : String(by);
      m.change.dataset.sign = by > 0 ? 'up' : 'down';
      replay(m.change, 'dr-changed');
    }
    draw();
    const [b] = d.bribes;
    const key = `${d.stage}${d.number}${d.titles.length}`;
    if (key === shown) return;
    shown = key;
    main.dataset.stage = d.stage;
    if (d.stage === 'open') replace(main, h('div.dr-suitcase', { html: ENVELOPE }), h('p', {}, 'First, the official salaries. Then, the envelopes.'));
    else if (d.stage === 'clean') replace(main, h('p', {}, 'Not one envelope, in the whole evening. The auditors do not believe it either.'));
    else if (d.stage === 'small') replace(main, ...d.bribes.map((row) => entry(state, row)));
    else if (d.stage === 'titles') {
      replace(main, ...d.titles.map((t, i) => {
        const p = byId(state, t.id);
        return h('div', { class: `dr-award ${i === d.titles.length - 1 ? 'dr-fresh' : ''}` }, avatar(p, 'happy'), h('div', {}, h('b.display', {}, t.title), h('span', {}, `${p.name} ${t.text}`)));
      }));
    } else {
      if (d.stage === 'paid' || !main.querySelector('.dr-bribe')) {
        const [from, to] = [byId(state, b.from), byId(state, b.to)];
        const who = (p: typeof from) => h('div.dr-who', {}, avatar(p), h('b', {}, p.name));
        replace(main, h('div.dr-bribe', {}, who(from), h('div.dr-envelope', {}, h('i', { html: ENVELOPE }), cash(b.amount)), who(to)),
          h('div.dr-note', {}, h('small', {}, `Deal ${b.deal}. The note said:`), h('b.display', {}, `"${NOTES[b.note]}"`)), h('div.dr-verdict'));
      }
      if (d.stage === 'verdict') {
        const faces = main.querySelectorAll<HTMLElement>('.dr-who .avatar');
        setMood(faces[0], b.verdict === 'broken' ? 'sad' : 'happy');
        setMood(faces[1], b.verdict === 'broken' ? 'happy' : 'idle');
        replace(main.querySelector('.dr-verdict')!, h('b.display', { class: `display dr-${b.verdict}` }, b.verdict === 'broken' ? 'Broken promise!' : b.verdict === 'kept' ? 'Kept' : 'Money for nothing'), h('span', {}, b.why));
      }
    }
  };
};

export const directorsScenes: Record<string, Scene> = {
  'directors:intro': introScene('The Board of Directors', [
    ['Deal', 'The chair has a silly plan, and needs signatures. Share the millions.'],
    ['Bribe', 'Send secret envelopes from phone to phone. Nobody has to keep a promise.'],
    ['Audit', 'Whoever has the most money wins. In the end, all envelopes are opened.'],
  ]),
  'directors:meet': meet,
  'directors:round': round,
  'directors:audit': audit,
  'directors:final': finalScene,
};
