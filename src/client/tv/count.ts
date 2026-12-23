import './count.css';
import type { CountTv } from '../../games/count/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene } from './common.ts';
import { byId, confetti, crewMember, statusRow, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as CountTv;

const HEART = '<svg viewBox="0 0 60 54" aria-hidden="true"><path d="M30 52C8 36 2 26 4 15 7 1 24 0 30 13 36 0 53 1 56 15c2 11-4 21-26 37z" fill="#f2553d"/></svg>';
const EYE = '<svg viewBox="0 0 70 54" aria-hidden="true"><path d="M3 27C18 3 52 3 67 27 52 51 18 51 3 27z" fill="#fff6e0"/><circle cx="35" cy="27" r="15" fill="#5cb8ff"/><circle cx="35" cy="27" r="7" fill="#1d1a2f"/></svg>';
const HAND = '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M12 38V16a5 5 0 0110 0v14V8a5 5 0 0110 0v22V11a5 5 0 0110 0v22V20a5 5 0 0110 0v26c0 14-8 22-20 22-11 0-15-6-20-15L3 42c-2-6 5-9 9-4z" fill="#ffc63a" stroke="#1d1a2f" stroke-width="3"/></svg>';

function supplies() {
  const lives = h('div.count-tokens');
  const focus = h('div.count-tokens');
  const el = h('div.count-supplies', {}, h('div', {}, h('span', {}, 'Lives'), lives), h('div', {}, h('span', {}, 'Focus'), focus));
  let shown = '';
  return {
    el,
    update(d: CountTv) {
      const key = `${d.lives}/${d.focus}`;
      if (key === shown) return;
      shown = key;
      replace(lives, ...Array.from({ length: d.lives }, () => h('i', { html: HEART })), !d.lives && 'None');
      replace(focus, ...Array.from({ length: d.focus }, () => h('i', { html: EYE })), !d.focus && 'None');
    },
  };
}

function handSize(d: CountTv) {
  const sizes = d.hands.map((hand) => hand.cards).filter(Boolean);
  const most = Math.max(...sizes);
  return `${Math.min(...sizes) < most ? 'Up to ' : ''}${most} ${most === 1 ? 'card' : 'cards'} each`;
}

const ready: Scene = (root, first) => {
  const d = data(first);
  const tokens = supplies();
  tokens.update(d);
  const status = statusRow(first);
  root.append(tokens.el,
    h('h2.count-level.display', {}, `Level ${d.level}`),
    h('div.count-note', {}, `${handSize(d)}. ${d.level === d.levels ? 'This is the last level.' : `${d.levels} levels in total.`}`),
    h('div.count-note.count-hint', {}, 'Press the button on your phone. Then, not a word.'), status.row);
  return (state) => status.update(state, data(state).ready);
};

const WORDS: Record<CountTv['stage'], string> = {
  play: '',
  oops: 'Somebody had a lower card!',
  focus: 'Focus! Everybody drops the lowest card.',
  paused: '',
};

const play: Scene = (root, first) => {
  const tokens = supplies();
  const pile = h('div.count-pile');
  const words = h('div.count-words');
  const players = first.players.map((p) => {
    const hand = h('div.count-hand');
    const mark = h('div.count-mark');
    const face = avatar(p, 'idle');
    return { id: p.id, hand, mark, face, el: h('div.count-player', {}, mark, face, h('div.nick', {}, p.nick), hand) };
  });
  root.append(h('div.round-tag', {}, `Level ${data(first).level} of ${data(first).levels}`), tokens.el, pile, words,
    h('div.count-players', { style: `--n:${Math.max(2, players.length)}` }, ...players.map((p) => p.el)));

  let top: string | undefined;
  return (state) => {
    const d = data(state);
    tokens.update(d);
    const key = `${d.top?.card}`;
    if (key !== top) {
      top = key;
      const by = d.top?.by && byId(state, d.top.by);
      replace(pile, d.top
        ? h('div.count-card.display', { style: `--turn:${(d.top.card * 37) % 9 - 4}deg` }, String(d.top.card))
        : h('div.count-card.count-empty', {}, 'Lowest card first'));
      if (by) pile.append(h('div.count-by', {}, by.nick));
    }
    words.textContent = d.stage === 'oops' && !d.top?.by ? 'Nobody played. The lowest card is gone.'
      : d.stage === 'paused' ? `Waiting for ${d.away.join(' and ')} to come back` : WORDS[d.stage];
    root.dataset.stage = d.stage;
    for (const p of players) {
      const cards = d.hands.find((hand) => hand.id === p.id)!.cards;
      if (p.hand.children.length !== cards) replace(p.hand, ...Array.from({ length: cards }, () => h('i')));
      p.el.classList.toggle('away', !byId(state, p.id).connected);
      const gone = d.gone.filter((g) => g.id === p.id).map((g) => g.card).join(' ');
      const raised = d.raised.includes(p.id);
      const mark = gone || (raised ? 'hand' : '');
      if (p.mark.dataset.mark !== mark) {
        p.mark.dataset.mark = mark;
        replace(p.mark, gone ? h('b.display', {}, gone) : raised && h('i', { html: HAND }));
      }
      p.face.dataset.mood = d.stage === 'oops' ? (d.top?.by === p.id ? 'panic' : 'sad') : d.stage === 'focus' ? 'happy' : 'idle';
    }
  };
};

const crew = (state: TvState, happy: boolean) =>
  h('div.count-crew', {}, ...state.players.map((p) => crewMember(p, happy ? 'happy' : 'sad')));

const REWARDS = { life: ['One more life', HEART], focus: ['One more focus', EYE] };

const clear: Scene = (root, first) => {
  const d = data(first);
  const tokens = supplies();
  tokens.update(d);
  root.append(tokens.el, h('h2.count-level.display', {}, `Level ${d.level} done!`));
  if (d.reward) {
    const [text, icon] = REWARDS[d.reward];
    root.append(h('div.count-reward', {}, h('i', { html: icon }), text));
  }
  root.append(crew(first, true));
};

const final: Scene = (root, first) => {
  const d = data(first);
  root.append(h('h2.count-level.display', {}, d.won ? 'One mind!' : 'Out of lives'),
    h('div.count-note', {}, d.won ? `You finished all ${d.levels} levels.` : `You reached level ${d.level} of ${d.levels}. Try again from there with your phone.`),
    crew(first, d.won));
  if (d.won) confetti(root);
};

export const countScenes: Record<string, Scene> = {
  'count:intro': introScene('Quiet Countdown', [
    ['Look', 'You get secret numbers from 1 to 100.'],
    ['Wait', 'Play them all together, from low to high. No talking!'],
    ['Focus', 'If everybody agrees, you all drop your lowest card.'],
  ]),
  'count:ready': ready,
  'count:play': play,
  'count:clear': clear,
  'count:final': final,
};
