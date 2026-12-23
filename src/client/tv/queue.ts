import { CARDS } from '../../games/queue/cards.ts';
import { GROUP_ORDER, GROUPS, NOBLES, signed, tally, type Head } from '../../games/queue/nobles.ts';
import { DAYS, type DayView, type QueueTv } from '../../games/queue/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { badge, BLADE, cardArt, GUILLOTINE, nobleFigure, nobleHead, PADLOCK, toneOf } from '../lib/queue.ts';
import { card } from '../lib/cards.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './queue.css';

const ROW = { left: 365, width: 1095, tops: [196, 540] };
const CARPET = `<svg viewBox="0 0 1500 700" aria-hidden="true"><g fill="none" stroke-linecap="butt"><path d="M330 205H1370q66 0 66 66V482q0 66-66 66H365" stroke="#e2a93b" stroke-width="112"/><path d="M330 205H1370q66 0 66 66V482q0 66-66 66H365" stroke="#a8323f" stroke-width="96"/></g></svg>`;

/** The queue turns around at the end of the first row. */
function spot(i: number, columns: number) {
  const row = Math.floor(i / columns);
  const column = row % 2 ? columns - 1 - (i % columns) : i % columns;
  return { x: ROW.left + (ROW.width / columns) * column, y: ROW.tops[Math.min(row, 1)] };
}

const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

function headline(state: TvState, d: QueueTv): [title: string, note: string] {
  const name = (id: string) => byId(state, id).name;
  const me = name(d.turn);
  const victim = d.victim && NOBLES[d.victim];
  switch (d.phase) {
    case 'arrive': return [d.day === DAYS ? 'The last day' : `Day ${d.day}`, 'Here comes the queue'];
    case 'card':
    case 'move': {
      const { card: id, nobles, player } = d.played!;
      const { text, ask, locks } = CARDS[id];
      const who = nobles.length && (ask.length || locks) ? `${[...new Set(nobles)].map((n) => NOBLES[n].name).join(' and ')}. ` : player ? `${me} and ${name(player)}. ` : '';
      return [`${me} plays a card`, who + text];
    }
    case 'walk': return [victim ? victim.name : '', 'Step forward, please'];
    case 'chop': return ['Chop!', victim ? victim.name : ''];
    case 'give': return [`Who gets ${victim ? victim.name : ''}?`, `${me} gives the clown to somebody else`];
    case 'taken': {
      const { by, worth } = d.taken!;
      if (!victim) return ['', ''];
      const together = worth > victim.points + 2 && victim.group !== 'royal' && victim.group !== 'office';
      return [`${signed(worth)} for ${name(by)}`, together ? `${victim.name}. ${GROUPS[victim.group].rule}` : victim.card ? `${victim.name} also brings a card` : `${victim.name} is in the basket`];
    }
    default: {
      const next = NOBLES[d.queue[0]];
      const rule = next.card ? 'Comes with an extra card.' : GROUPS[next.group].rule;
      return [`${possessive(me)} turn`, d.hushed ? 'No cards this time. Somebody asked for quiet.' : `Next is ${next.name}. ${rule}`];
    }
  }
}

/** The biggest heads that fit in a basket. */
function headSize(count: number, width: number, height: number) {
  for (let size = 92; size > 34; size -= 2) if (Math.floor(width / size) * Math.floor(height / size) >= count) return size;
  return 34;
}

const byGroup = (heads: Head[]) => [...heads].sort((a, b) => GROUP_ORDER.indexOf(NOBLES[a.id].group) - GROUP_ORDER.indexOf(NOBLES[b.id].group));

const table: Scene = (root, first) => {
  const start = first.view.data as QueueTv;
  const clock = timerBadge(root);
  const title = h('div.queue-title.display');
  const note = h('div.queue-note');
  const line = h('div.queue-line');
  const blade = h('div.queue-blade', { html: BLADE });
  const body = h('div.queue-body');
  const loose = h('div.queue-loose');
  const moan = h('div.queue-moan');
  const shown = h('div.queue-card');
  const side = h('div.queue-side');
  root.append(h('div.queue-carpet', { html: CARPET }), h('div.queue-day', {}, `Day ${start.day} of ${DAYS}`), h('div.queue-top', {}, title, note),
    h('div.queue-machine', { html: GUILLOTINE }), body, line, blade, loose, moan, shown, side);

  const gap = 12;
  const tall = (780 - gap * (start.baskets.length - 1)) / start.baskets.length;
  const panels = start.baskets.map(({ id }) => {
    const p = byId(first, id);
    const face = avatar(p);
    const score = h('div.queue-score.display');
    const cards = h('div.queue-cards');
    const heads = h('div.queue-heads');
    const el = h('div.queue-panel', { style: `height:${tall}px` }, h('div.queue-who', {}, face, h('div', {}, h('b', {}, p.name), cards), score), heads);
    side.append(el);
    return { el, face, score, cards, heads, wanted: '' };
  });

  const people = new Map<string, HTMLElement>();
  const places = new Map<string, string>();
  let phase = '';
  let victim: string | undefined;

  function person(id: string, enter: boolean) {
    const el = h('div.queue-one', {}, h('div.queue-hop', {}, nobleFigure(id), h('b.queue-badge', { style: `background:${toneOf(id)}` }, badge(id)), h('i.queue-lock', { html: PADLOCK }), h('span.queue-number')),
      h('div.queue-name', { style: `background:${toneOf(id)}` }, NOBLES[id].name));
    people.set(id, el);
    if (enter) {
      el.style.transform = 'translate(1560px, 196px)';
      line.append(el);
      void el.offsetWidth;
    } else line.append(el);
    return el;
  }

  function arrange(d: QueueTv) {
    const columns = Math.max(5, Math.ceil(Math.max(d.size, d.queue.length) / 2));
    const aimed = d.phase === 'card' ? d.played!.nobles : [];
    line.style.setProperty('--cell', `${ROW.width / columns}px`);
    const here = [...d.queue, ...(d.phase === 'walk' && d.victim ? [d.victim] : [])];
    for (const [id, el] of people) if (!here.includes(id)) {
      people.delete(id);
      places.delete(id);
      if (d.victim === id) el.remove();
      else {
        el.classList.add('gone');
        setTimeout(() => el.remove(), 600);
      }
    }
    here.forEach((id, i) => {
      const el = people.get(id) ?? person(id, phase !== '' || d.phase === 'arrive');
      const atBlade = id === d.victim;
      const { x, y } = spot(i, columns);
      const place = atBlade ? `translate(${195 - ROW.width / columns / 2}px, 585px)` : `translate(${x}px, ${y}px)`;
      if (places.has(id) && places.get(id) !== place) replay(el.firstChild as HTMLElement, 'jump');
      places.set(id, place);
      el.style.transform = place;
      el.style.transitionDelay = d.phase === 'arrive' ? `${i * 0.09}s` : '';
      el.querySelector('.queue-number')!.textContent = atBlade ? '' : String(i + 1);
      el.classList.toggle('front', i === 0 && !atBlade);
      el.classList.toggle('doomed', atBlade);
      el.classList.toggle('aim', aimed.includes(id));
      el.classList.toggle('locked', d.locked.includes(id));
    });
  }

  function execute(d: QueueTv) {
    const off = d.phase === 'chop' || d.phase === 'give' || d.phase === 'taken';
    if (off && d.victim !== victim) {
      victim = d.victim;
      replace(body, nobleFigure(victim!, 'body'));
      replace(loose, nobleFigure(victim!, 'head'));
      moan.textContent = d.moan ?? '';
    }
    if (!off) victim = undefined;
    blade.classList.toggle('down', off);
    root.classList.toggle('beheaded', off);
    loose.classList.toggle('delivered', d.phase === 'taken');
    if (d.phase === 'chop' && phase !== 'chop') replay(root.querySelector('.queue-machine')!, 'shake');
  }

  return (state) => {
    const d = state.view.data as QueueTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const [big, small] = headline(state, d);
    if (title.textContent !== big) replay(title, 'pop');
    title.textContent = big;
    title.classList.toggle('long', big.length > 24);
    note.textContent = small;
    title.classList.toggle('bad', d.phase === 'taken' && d.taken!.worth < 0);
    arrange(d);

    const face = d.played && CARDS[d.played.card];
    if (shown.dataset.card !== (face?.id ?? '')) {
      shown.dataset.card = face?.id ?? '';
      replace(shown, face && card({ title: face.title, text: face.text, art: cardArt(face.art) }));
    }

    const landing = d.phase === 'taken' && phase !== 'taken' && phase !== '';
    d.baskets.forEach((b, i) => {
      const panel = panels[i];
      const mine = d.taken?.by === b.id;
      panel.el.className = `queue-panel ${d.turn === b.id ? 'turn' : ''} ${byId(state, b.id).connected ? '' : 'away'}`;
      setMood(panel.face, mine ? (d.taken!.worth < 0 ? 'sad' : 'happy') : 'idle');
      panel.score.textContent = String(b.score);
      panel.cards.textContent = b.cards === 1 ? '1 card' : `${b.cards} cards`;
      const wanted = b.heads.map((o) => o.id).join();
      if (wanted === panel.wanted) return;
      panel.wanted = wanted;
      const size = headSize(b.heads.length, 346, tall - 88);
      const newest = b.heads[b.heads.length - 1]?.id;
      const icons = byGroup(b.heads).map(({ id }) => {
        const head = nobleHead(id, true);
        head.style.background = toneOf(id);
        if (id === newest) head.classList.add('newest');
        if (landing && mine && id === newest) {
          head.style.visibility = 'hidden';
          setTimeout(() => void fly(root, h('div.queue-flying', {}, nobleHead(id, true)), loose, head, 900).then(() => { head.style.visibility = ''; }));
        }
        return head;
      });
      panel.heads.style.fontSize = `${size}px`;
      replace(panel.heads, ...icons);
    });
    execute(d);
    phase = d.phase;
  };
};

const evening: Scene = (root, first) => {
  const { day, baskets } = first.view.data as DayView;
  const tall = Math.min(210, 690 / baskets.length - 12);
  root.append(h('h2.scene-title.display', {}, day === DAYS ? 'The last basket is full' : `End of day ${day}`), h('div.queue-ledger', {}, ...baskets.map((b, i) => {
    const p = byId(first, b.id);
    const size = Math.min(tall - 62, 1080 / Math.max(1, b.heads.length), 110);
    return h('div.queue-row', { style: `height:${tall}px;--i:${baskets.length - i}` }, avatar(p, i ? 'idle' : 'happy'), h('div.queue-owner', {}, p.name),
      h('div.queue-haul', {}, h('div.queue-heads', { style: `font-size:${size}px` }, ...byGroup(b.heads).map(({ id }) => {
        const head = nobleHead(id, true);
        head.style.background = toneOf(id);
        return head;
      })), h('div.queue-tally', {}, ...tally(b.heads).map((t) => h('span', { style: `background:${GROUPS[t.group].tone}` }, `${GROUPS[t.group].label} ${signed(t.points)}`)))),
      h('div.queue-total.display', {}, String(b.score)));
  })));
};

export const queueScenes: Record<string, Scene> = {
  'queue:intro': introScene('Next, Please', [
    ['Push', 'In your turn, you may play one card to change the queue.'],
    ['Chop', 'Then you take the head of whoever is first. It goes in your basket.'],
    ['Count', `Some heads cost points, and some like company. ${DAYS} days, and the best basket wins.`],
  ]),
  'queue:table': table,
  'queue:day': evening,
  'queue:final': finalScene,
};
