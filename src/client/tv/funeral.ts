import { MEMORY, PLAYS, READY, signed, type FamilyView, type FuneralTv, type FuneralView, type MemberView, type ShowView } from '../../games/funeral/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { COFFIN, coffinIcon, eventArt, moodName, portrait, TONES } from '../lib/funeral.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './funeral.css';

const CANDLES = `<svg viewBox="0 0 120 200" aria-hidden="true"><path d="M60 196v-70M18 126q0 34 42 34t42-34M40 196h40" fill="none" stroke="#d9a441" stroke-width="8" stroke-linecap="round"/>
  ${[18, 60, 102].map((x, i) => `<g transform="translate(${x} ${[126, 112, 126][i]})"><path d="M-8 0h16v-46q-4-6-8 0t-8 2z" fill="#efe6d2" stroke="#1d1a2f" stroke-width="3"/><path class="fun-flame" d="M0-82c13 16 9 30 0 30s-13-14 0-30z" fill="#ffc63a" stroke="#f08a2f" stroke-width="3"/></g>`).join('')}</svg>`;
const BIER = `<svg viewBox="0 0 640 230" aria-hidden="true"><path d="M60 96h520l-34 116H94z" fill="#3a1f3f"/><path d="M60 96q22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 44 0 22 34 40 0" fill="#5b3563" stroke="#d9a441" stroke-width="5"/>
  <path d="M40 60L96 14h448l56 46-40 40H80z" fill="#8a5a33" stroke="#1d1a2f" stroke-width="7" stroke-linejoin="round"/><path d="M40 60h560" stroke="#1d1a2f" stroke-width="5"/><path d="M120 76h80M280 76h80M440 76h80" stroke="#d9a441" stroke-width="9" stroke-linecap="round"/>
  ${[[250, 14, '#fff6e0'], [290, 4, '#c9b3e6'], [330, 10, '#fff6e0'], [370, 4, '#ff8fb8'], [404, 16, '#c9b3e6']].map(([x, y, fill]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-13" rx="9" ry="13" fill="${fill}" stroke="#1d1a2f" stroke-width="2.5" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#ffc63a" stroke="#1d1a2f" stroke-width="2.5"/></g>`).join('')}</svg>`;

const numbers = (values: number[]) => values.map((v) => h('i', { class: v < 0 ? 'bad' : 'good' }, signed(v)));
const everybody = (d: FuneralTv) => d.families.flatMap((f) => f.members);
const familyOf = (d: FuneralTv, member: string) => d.families.find((f) => f.members.some((m) => m.id === member))!;

/** One member of a family on the wall. */
function picture() {
  const frame = h('div.fun-frame');
  const mood = h('div.fun-mood.display');
  const marks = h('div.fun-marks');
  const name = h('div.fun-name');
  const el = h('div.fun-member', {}, frame, h('div.fun-state', {}, mood, marks), name);
  let shown = '';
  return {
    el,
    frame,
    update(m: MemberView) {
      const key = JSON.stringify(m);
      if (key === shown) return;
      const first = !shown;
      shown = key;
      const look = moodName(m.mood, m.gone);
      el.className = `fun-member ${look}`;
      replace(frame, portrait(m.id, look), look === 'sad' && coffinIcon());
      mood.textContent = signed(m.mood);
      replace(marks, ...numbers(m.events), ...Array.from({ length: m.gone ? 0 : MEMORY - m.events.length }, () => h('i.empty')));
      name.textContent = m.name;
      if (!first) replay(frame, 'hit');
    },
  };
}

function column(state: TvState, f: FamilyView) {
  const owner = byId(state, f.owner);
  const face = avatar(owner);
  const total = h('b.display');
  const pictures = f.members.map((m) => ({ id: m.id, ...picture() }));
  const el = h('div.fun-family', { style: `--dark:${TONES[f.family][0]};--light:${TONES[f.family][1]}` },
    h('div.fun-plate', {}, face, h('div', {}, h('div.fun-owner', {}, owner.name), h('div.fun-family-name', {}, f.name), h('div.fun-total', {}, 'Buried ', total))), ...pictures.map((p) => p.el));
  return {
    el,
    pictures,
    update(next: FamilyView, d: FuneralTv, connected: boolean) {
      el.classList.toggle('turn', d.turn === f.owner);
      el.classList.toggle('meet', d.meet === f.owner);
      el.classList.toggle('dim', !!d.meet && d.meet !== f.owner);
      el.classList.toggle('away', !connected);
      total.textContent = signed(next.total);
      next.members.forEach((m, i) => pictures[i].update(m));
    },
  };
}

const KINDS = { sad: 'Sad news', happy: 'Happy news', ending: '', twist: 'A trick', forget: 'A trick', will: 'A trick' };

/** The last card, on whom, and what it did. */
function news(state: TvState, d: FuneralTv, s: ShowView): Node[] {
  const by = byId(state, s.by).name;
  const m = everybody(d).find((x) => x.id === s.member);
  if (!s.card) return [h('div.fun-lone', {}, eventArt('letter')), h('div.fun-says', {}, `${by} threw a card into the fire`)];
  const { card } = s;
  const change = m && h('div.fun-change.display', {}, h('span', {}, signed(s.before!)), h('em', {}, ' → '), h('b', { class: s.after! < s.before! ? 'bad' : 'good' }, signed(s.after!)));
  const note = s.turned ? `${s.turned.title}: ${signed(s.turned.from)} is now ${signed(-s.turned.from)}` : s.forgot ? `Forgotten: ${s.forgot}` : '';
  return [
    h('div.fun-by', {}, `${KINDS[card.kind]} from ${by}`),
    h('div.fun-top', {}, m && h('div.fun-frame', {}, portrait(m.id, moodName(s.after!, false))), h('div', {}, m && h('div.fun-who', {}, m.name), change)),
    h('div.fun-card', { class: `fun-card ${card.kind}` }, eventArt(card.art), h('div', {}, h('div.fun-title', {}, card.title), h('div.fun-text', {}, card.text)), card.value ? h('div.fun-value.display', {}, signed(card.value)) : undefined),
    h('div.fun-note', {}, note),
  ];
}

function panel(state: TvState, d: FuneralTv): Node[] {
  if (d.meet) {
    const f = d.families.find((x) => x.owner === d.meet)!;
    const p = byId(state, f.owner);
    return [h('div.fun-meet', {}, h('div.fun-by', {}, 'Please meet'), h('div.fun-big.display', {}, `The ${f.name}s`), h('div.fun-group', {}, ...f.members.map((m) => h('div', {}, h('div.fun-frame', {}, portrait(m.id, 'idle')), m.short))),
      h('div.fun-guardian', {}, avatar(p, 'happy'), h('span', {}, `The family of ${p.name}`)))];
  }
  if (d.over) {
    return [h('div.fun-meet', {}, h('div.fun-lone', { html: COFFIN }), h('div.fun-big.display', {}, d.over === 'family' ? 'A whole family is gone' : 'The undertaker goes home'), h('div.fun-says', {}, 'Only the buried count. Who was the saddest?'))];
  }
  if (d.show) return news(state, d, d.show);
  return [h('div.fun-hints', {},
    h('div', {}, eventArt('weather'), h('span', {}, 'Sad news for your own family')),
    h('div', {}, eventArt('party'), h('span', {}, 'Happy news for the others')),
    h('div', {}, h('i.event-art', { html: COFFIN }), h('span', {}, `An ending for anybody at ${signed(READY)} or less`)),
    h('div', {}, eventArt('forget'), h('span', {}, `They only remember the last ${MEMORY} events`)))];
}

function service(state: TvState, d: FuneralTv, f: FuneralView): Node[] {
  const m = everybody(d).find((x) => x.id === f.member)!;
  const family = familyOf(d, m.id);
  const owner = byId(state, family.owner);
  const by = byId(state, f.by);
  const whose = owner.id === by.id ? `${by.name} says goodbye to a relative` : `${by.name} ends somebody of ${owner.name}'s family`;
  if (d.stage === 'ending') {
    return [h('div.fun-end', {}, h('div.fun-frame', {}, portrait(m.id, 'sad')),
      h('div.fun-end-text', {}, h('div.fun-by', {}, whose), h('div.fun-end-name.display', {}, m.name), h('div.fun-end-title', {}, f.title), h('div.fun-end-line', {}, f.text)))];
  }
  return [
    h('div.fun-light'), h('div.fun-candles.left', { html: CANDLES }), h('div.fun-candles.right', { html: CANDLES }),
    h('div.fun-frame.fun-last', {}, portrait(m.id, 'gone')), h('div.fun-bier', { html: BIER }),
    h('div.fun-stone', {}, h('div.fun-rip', {}, 'Here lies'), h('div.fun-stone-name.display', {}, m.name),
      ...f.events.map((e, i) => h('div.fun-line', { style: `--i:${i}` }, h('span', {}, e.title), h('b', {}, signed(e.value)))),
      h('div.fun-line.last', { style: '--i:3' }, h('span', {}, f.title)),
      h('div.fun-sum', {}, h('span', {}, 'Rests at'), h('b.display', {}, signed(m.mood)))),
    h('div.fun-mourner', {}, avatar(owner, owner.id === by.id ? 'happy' : 'sad'), h('span', {}, `${owner.name}: ${signed(family.total)} buried`)),
  ];
}

const house: Scene = (root, first) => {
  const start = first.view.data as FuneralTv;
  const wall = h('div.fun-wall', { 'data-count': start.families.length });
  const columns = start.families.map((f) => column(first, f));
  wall.append(...columns.map((c) => c.el));
  const head = h('div.fun-head');
  const box = h('div.fun-news');
  const foot = h('div.fun-foot');
  const overlay = h('div.fun-service', { hidden: true });
  root.append(h('div.fun-room'), wall, h('div.fun-panel', {}, head, box, foot));
  const clock = timerBadge(root);
  root.append(overlay);
  let headKey = '';
  let boxKey = '';
  let overlayKey = '';
  let seen = start.show?.n ?? 0;

  return (state) => {
    const d = state.view.data as FuneralTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    d.families.forEach((f, i) => columns[i].update(f, d, byId(state, f.owner).connected));

    const nextHead = JSON.stringify([d.turn, d.left, d.round, !!d.meet]);
    if (nextHead !== headKey) {
      headKey = nextHead;
      const p = d.turn && byId(state, d.turn);
      replace(head, p && avatar(p), p && h('div', {}, h('div.fun-turn', {}, p.name), h('div.fun-task', {}, d.left === PLAYS ? 'plays the first card' : 'plays one more, or stops')));
      replace(foot, h('b', {}, d.round === d.rounds ? 'Last round' : `Round ${d.round} of ${d.rounds}`), h('span', {}, coffinIcon(), `${signed(READY)} or less: ready to go`));
    }
    const nextBox = JSON.stringify([d.meet, d.show?.n, d.over, d.phase === 'meet']);
    if (nextBox !== boxKey) {
      boxKey = nextBox;
      replace(box, ...panel(state, d));
      replay(box, 'fresh');
    }
    if (d.show && d.show.n !== seen) {
      seen = d.show.n;
      const target = columns.flatMap((c) => c.pictures).find((p) => p.id === d.show!.member);
      const source = box.querySelector('.fun-card');
      if (target && source && d.show.card) void fly(root, h('div.fun-token', {}, eventArt(d.show.card.art)), source, target.frame, 900);
    }
    const nextOverlay = JSON.stringify(d.funeral ? [d.funeral.member, d.stage] : '');
    if (nextOverlay !== overlayKey) {
      overlayKey = nextOverlay;
      overlay.hidden = !d.funeral;
      root.classList.toggle('in-service', !!d.funeral);
      overlay.dataset.stage = d.stage ?? '';
      replace(overlay, ...(d.funeral ? service(state, d, d.funeral) : []));
    }
  };
};

export const funeralScenes: Record<string, Scene> = {
  'funeral:intro': introScene('A Lovely Funeral', [
    ['Suffer', 'Sad cards go to your own family. The lower their mood, the better.'],
    ['Smile', 'Happy cards go to the other families. Ruin their misery.'],
    ['Goodbye', `At ${signed(READY)} or less, anybody can get an ending. Only the buried count.`],
  ]),
  'funeral:house': house,
  'funeral:final': podiumScene,
};
