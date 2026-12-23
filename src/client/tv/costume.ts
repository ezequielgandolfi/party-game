import { COSTUMES, type CostumeId } from '../../games/costume/costumes.ts';
import type { CostumeTv } from '../../games/costume/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { costumeSvg, dressedSvg } from '../lib/costumes.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './costume.css';

const data = (s: TvState) => s.view.data as CostumeTv;
const BALL = `<svg viewBox="0 0 120 130"><path d="M22 108h76l12 20H10z" fill="#c98a1b"/><circle cx="60" cy="60" r="54" fill="#8fd6ff" opacity=".85"/><path d="M26 74q20-26 40-6t30-14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/><path d="M28 40q8-18 26-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>`;

function headline(d: CostumeTv, name: string) {
  switch (d.stage) {
    case 'vision': return `${name} sees ${d.seenCount} of these costumes in the crystal ball`;
    case 'claim': return `${name} decides what to tell you`;
    case 'choose': return d.claims.length ? `${name} says: I saw these two! True, or a trick?` : `${name} says nothing. Pick a costume!`;
    case 'arrive': return 'The guests arrive!';
    case 'caught': return `The crystal ball had seen these ${d.seenCount}`;
  }
}

const round: Scene = (root, first) => {
  const d0 = data(first);
  const teller = byId(first, d0.teller);
  const title = h('div.costume-title');
  const cards = d0.board.map((c, i) => ({ id: c, el: h('div.costume-card', { style: `--i:${i}` }, h('i', { html: costumeSvg(c) }), h('b', {}, COSTUMES[c]), h('div.costume-stamp.display')) }));
  const face = avatar(teller);
  const tellerGain = h('div.costume-gain.display');
  const guests = d0.guests.map((g) => {
    const p = byId(first, g.id);
    const body = h('div.costume-body', {}, avatar(p));
    const note = h('div.costume-note');
    return { id: g.id, look: p.look, body, note, el: h('div.costume-guest', {}, body, h('div.nick', {}, p.nick), h('div.real', {}, p.name), note) };
  });
  root.append(h('div.round-tag', {}, `Party ${d0.number} of ${d0.of}`), title, h('div.costume-board', {}, ...cards.map((c) => c.el)),
    h('div.costume-teller', {}, h('i', { html: BALL }), face, h('div.nick', {}, teller.nick), h('div.real', {}, `${teller.name}, fortune teller`), tellerGain),
    h('div.costume-guests', { class: `costume-guests ${guests.length > 6 ? 'many' : ''}`, style: `--n:${guests.length}` }, ...guests.map((g) => g.el)));
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    for (const g of guests) g.el.classList.toggle('ready', d.stage === 'choose' && d.done.includes(g.id));
    const key = `${d.stage}`;
    if (key === shown) return;
    shown = key;
    root.dataset.stage = d.stage;
    title.textContent = headline(d, teller.name);
    const stamp = (id: CostumeId) => (d.seen ? (d.seen.includes(id) ? 'Seen' : '') : d.claims.includes(id) ? 'Seen?' : '');
    for (const { id, el } of cards) {
      const text = stamp(id);
      el.lastElementChild!.textContent = text;
      el.classList.toggle('claimed', !d.seen && !!text);
      el.classList.toggle('seen', !!d.seen && !!text);
      el.classList.toggle('unseen', !!d.seen && !text);
    }
    if (d.stage === 'arrive') {
      d.guests.forEach((g, i) => {
        const { body, el, look } = guests[i];
        el.style.setProperty('--i', String(i));
        el.classList.add('arriving');
        if (g.costume) replace(body, h('div.avatar', { 'data-mood': 'idle', html: dressedSvg(look, g.costume) }));
      });
    }
    if (d.stage !== 'caught') return;
    d.guests.forEach((g, i) => {
      const { body, el, note } = guests[i];
      const bad = !g.costume || g.caught;
      el.classList.add(g.caught ? 'caught' : 'safe');
      setMood(body.firstChild as HTMLElement, bad ? 'panic' : g.shared ? 'sad' : 'happy');
      note.textContent = !g.costume ? 'No costume' : g.caught ? 'Caught!' : `+${g.points}${g.shared ? ', twins' : ''}`;
    });
    setMood(face, d.tellerPoints ? 'happy' : 'sad');
    tellerGain.textContent = d.tellerPoints ? `+${d.tellerPoints}` : 'Nobody';
    if (!d.guests.some((g) => g.caught)) confetti(root, 40);
  };
};

export const costumeScenes: Record<string, Scene> = {
  'costume:intro': introScene('Costume Party', [
    ['See', 'The fortune teller sees some of the costumes, and may lie about them.'],
    ['Dress up', 'Pick a costume that the crystal ball did not show.'],
    ['Arrive', 'If it did, you are caught. If two of you match, you share the points.'],
  ]),
  'costume:round': round,
  'costume:scores': scoresScene('Best dressed'),
  'costume:final': finalScene,
};
