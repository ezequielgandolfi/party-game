import { LOSES, NAMES, type GiftsSeat, type GiftsTv } from '../../games/gifts/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { present, wrapped } from '../lib/gifts.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './gifts.css';

const say = (text: string) => h('div.gifts-say.display', {}, text);
const note = (text: string) => h('div.gifts-note', {}, text);

function person(state: TvState, id: string, mood: Mood, extra?: Node) {
  const p = byId(state, id);
  return h('div.gifts-person', {}, avatar(p, mood), h('div.nick', {}, p.name), extra);
}

const claimBubble = (state: TvState, d: GiftsTv) => h('div.gifts-claim', {}, present(d.claim!),
  h('div', {}, h('small', {}, `${byId(state, d.giver).name} says`), h('b', {}, `It is ${NAMES[d.claim!].one}.`)));

/** Who gives to whom, with the claim above. */
const handover = (state: TvState, d: GiftsTv, moods: [Mood, Mood], gift: Node, extra?: Node) => [
  claimBubble(state, d),
  h('div.gifts-row', {}, person(state, d.giver, moods[0]), h('div.gifts-path', {}, gift), person(state, d.receiver!, moods[1], extra)),
];

function show(state: TvState, d: GiftsTv): (Node | string)[] {
  const name = (id: string) => byId(state, id).name;
  const it = d.present && NAMES[d.present];
  switch (d.phase) {
    case 'turn': return [
      h('div.gifts-row', {}, person(state, d.giver, 'happy'), wrapped(d.number, 'packing')),
      say(`${name(d.giver)} is wrapping`), note('What is it, who gets it, and is that true?'),
    ];
    case 'judge': {
      const before = d.seen.filter((id) => id !== d.giver).map(name);
      return [
        ...handover(state, d, ['idle', 'panic'], wrapped(d.number, 'arrive')),
        say(`${name(d.receiver!)}: true or a lie?`),
        note(d.last ? 'Everybody else has seen it. No passing it on.' : 'Or look inside, and pass it on.'),
        ...(before.length ? [note(`Also seen by ${before.join(', ')}`)] : []),
      ];
    }
    case 'peek': return [
      h('div.gifts-row', {}, person(state, d.receiver!, 'panic'), wrapped(d.number, 'ajar')),
      say(`${name(d.receiver!)} looked inside`), note('Now somebody else gets it. With the same story, or a new one.'),
    ];
    case 'unwrap': return [
      ...handover(state, d, ['panic', 'idle'], wrapped(d.number, 'shaking'), h('div.gifts-verdict.display', { class: `gifts-verdict display ${d.verdict}` }, d.verdict === 'true' ? 'True!' : 'Lie!')),
      say(`${name(d.receiver!)} says ${d.verdict === 'true' ? 'it is true' : 'it is a lie'}`), note('Open it.'),
    ];
    case 'open':
    case 'reveal': {
      const told = d.phase === 'reveal';
      const honest = d.present === d.claim;
      return [
        h('div.gifts-burst', { class: `gifts-burst ${told ? 'told' : ''}` }, wrapped(d.number, 'burst'), present(d.present!, 'out'),
          told && h('div.gifts-stamp.display', { class: `gifts-stamp display ${honest ? 'true' : 'lie'}` }, honest ? 'True!' : 'A lie!')),
        say(`${it!.one[0].toUpperCase()}${it!.one.slice(1)}!`),
        told ? note(`${name(d.giver)} said it was ${NAMES[d.claim!].one}.`) : '',
        note(told ? `${name(d.receiver!)} was ${d.keeper === d.giver ? 'right' : 'wrong'}, so ${name(d.keeper!)} keeps it.` : ' '),
      ];
    }
    case 'keep': {
      const count = d.seats.find((s) => s.id === d.keeper)!.kept[d.present!]!;
      return [
        person(state, d.keeper!, 'sad'),
        say(count > 1 ? `${name(d.keeper!)} has ${count} ${it!.many}` : `${name(d.keeper!)} keeps ${it!.one}`),
        note(count >= LOSES ? 'Oh dear.' : count === LOSES - 1 ? 'One more of those, and the game is over.' : `And starts the next one.`),
      ];
    }
    case 'four': return [
      h('div.gifts-set', {}, ...Array.from({ length: LOSES }, (_, i) => h('span', { style: `--i:${i}` }, present(d.present!)))),
      person(state, d.keeper!, 'sad'),
      say(`${LOSES} ${it!.many}!`), note(`${name(d.keeper!)} loses, and the game is over.`),
    ];
    case 'empty': return [
      h('div.gifts-row', {}, person(state, d.keeper!, 'sad'), wrapped(d.number, 'nothing')),
      say('Nothing left to give'), note(`${name(d.keeper!)} has no cards, and loses the game.`),
    ];
  }
}

/** Where each shelf goes: both sides, and the top when the number is odd. */
function placesFor(count: number) {
  const side = Math.floor(count / 2);
  const roomy = side < 3;
  const column = (x: string) => Array.from({ length: side }, (_, i) =>
    ({ x, top: side === 1 ? 350 : roomy ? 200 + i * 336 : 200 + i * 222, big: roomy }));
  return [...column('left').reverse(), ...(count % 2 ? [{ x: 'top', top: 24, big: false }] : []), ...column('right')];
}

function shelf(first: TvState, seat: GiftsSeat, place: ReturnType<typeof placesFor>[number], kinds: GiftsTv['kinds']) {
  const p = byId(first, seat.id);
  const face = avatar(p);
  const info = h('div.gifts-hand');
  const slots = kinds.map((gift) => {
    const count = h('b');
    return { gift, count, el: h('div.gifts-slot', {}, present(gift), count) };
  });
  const el = h('div.gifts-shelf', { style: `top:${place.top}px` },
    h('div.gifts-who', {}, face, h('div', {}, h('div.nick', {}, p.name), info)), h('div.gifts-slots', {}, ...slots.map((s) => s.el)));
  return {
    id: seat.id, el, slots,
    update(state: TvState, s: GiftsSeat, d: GiftsTv) {
      const worst = Math.max(0, ...slots.map(({ gift }) => s.kept[gift] ?? 0));
      const danger = worst >= LOSES - 1;
      const waiting = (d.phase === 'judge' || d.phase === 'peek' ? d.receiver : d.phase === 'turn' ? d.giver : undefined) === s.id;
      el.className = `gifts-shelf ${place.x} ${place.big ? 'roomy' : 'compact'} ${waiting ? 'turn' : ''} ${danger ? 'danger' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      setMood(face, danger ? 'panic' : 'idle');
      info.textContent = danger ? 'Danger!' : `${s.hand} to give`;
      for (const { gift, el: slot, count } of slots) {
        const n = s.kept[gift] ?? 0;
        slot.dataset.count = String(n);
        count.textContent = n ? String(n) : '';
      }
    },
  };
}

const table: Scene = (root, first) => {
  const start = first.view.data as GiftsTv;
  const clock = timerBadge(root);
  const places = placesFor(start.seats.length);
  const stage = h('div.gifts-stage', { class: `gifts-stage ${start.seats.length % 2 ? 'under' : ''}` });
  const shelves = start.seats.map((s, i) => shelf(first, s, places[i], start.kinds));
  root.style.setProperty('--cols', String(Math.ceil(start.kinds.length / 2)));
  root.append(h('div.gifts-rule', {}, h('b.display', {}, String(LOSES)), 'of the same', h('br'), 'and you lose'), stage, ...shelves.map((s) => s.el));
  let shown = '';
  let landing: string | undefined;
  let latest = first;
  const refresh = () => {
    const d = latest.view.data as GiftsTv;
    shelves.forEach((s, i) => s.id !== landing && s.update(latest, d.seats[i], d));
  };
  return (state) => {
    latest = state;
    const d = state.view.data as GiftsTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = [d.phase, d.number, d.receiver, d.keeper].join();
    if (key !== shown) {
      const from = d.phase === 'keep' && stage.querySelector('.gift.out');
      const target = shelves.find((s) => s.id === d.keeper);
      if (from && target) {
        landing = target.id;
        const slot = target.slots.find((s) => s.gift === d.present)!.el;
        void fly(root, present(d.present!, 'flying'), from, slot, 800).then(() => {
          landing = undefined;
          refresh();
        });
      }
      shown = key;
      stage.dataset.phase = d.phase;
      replace(stage, ...show(state, d));
    }
    refresh();
  };
};

export const giftsScenes: Record<string, Scene> = {
  'gifts:intro': introScene('Regifting', [
    ['Give', 'Give somebody a horrible present, and say what it is. You may lie.'],
    ['Judge', 'True, or a lie? Or look inside, and pass it on to somebody else.'],
    ['Keep', `Whoever is wrong keeps it. If they are right, you do. ${LOSES} of the same, and you lose.`],
  ]),
  'gifts:table': table,
  'gifts:final': podiumScene,
};
