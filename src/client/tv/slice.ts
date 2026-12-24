import { centreOf, HEIGHT, WIDTH } from '../../games/slice/cut.ts';
import { GUESS_POINTS, TOPPINGS, VALUES, type GuessView, type SliceView } from '../../games/slice/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { apart, pieceArt, plateArt, toppingArt } from '../lib/slice.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './slice.css';

const signed = (n: number) => (n < 0 ? `−${-n}` : n ? `+${n}` : '0');

function clockIn(root: HTMLElement) {
  let clock: ReturnType<typeof timerBadge> | undefined;
  return ({ view }: TvState) => {
    if (view.timer) (clock ??= timerBadge(root)).set(view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
  };
}

const cake: Scene = (root, first) => {
  const d = first.view.data as SliceView;
  const tick = clockIn(root);
  const note = h('div.slice-note');
  const table = h('div.slice-table');
  const tags = h('div.slice-tags');
  const seats = [...d.seats].sort((a, b) => a.turn - b.turn).map((s) => {
    const p = byId(first, s.id);
    const el = { id: s.id, face: avatar(p), score: h('div.slice-score.display'), doing: h('div.slice-doing') };
    return { ...el, el: h('div.slice-seat', {}, el.face, h('div.slice-who', {}, h('div.nick', {}, p.nick), el.doing), el.score) };
  });
  root.append(h('div.slice-round', {}, `Cake ${d.round} of ${d.rounds}`), h('div.slice-name', {}, `“${d.cake.name}”`), note,
    h('div.slice-stand', {}, table, tags), h('div.slice-seats', {}, ...seats.map((s) => s.el)));
  let drawn = '';
  return (state) => {
    const now = state.view.data as SliceView;
    tick(state);
    const nick = (id: string) => byId(state, id).nick;
    const left = now.slices - now.pieces.length;
    note.textContent = now.stage === 'cut' ? `${nick(now.cutter)} is cutting. ${left ? `${left} more ${left === 1 ? 'cut' : 'cuts'}.` : 'Ready to serve.'}`
      : now.stage === 'eat' ? 'Good appetite.' : now.active ? `${nick(now.active)} chooses a piece.` : `${nick(now.cutter)} gets the last slice.`;
    const key = `${now.stage}${now.pieces.length}`;
    if (key !== drawn) {
      drawn = key;
      const by = now.stage === 'cut' ? 4 : 17;
      table.innerHTML = `<svg viewBox="-20 -20 ${WIDTH + 40} ${HEIGHT + 40}" aria-hidden="true">${plateArt}${now.pieces.map((p, i) => {
        const [x, y] = apart(now.cake, p, by);
        return `<g class="slice-piece" style="--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px">${pieceArt(now.cake, now.toppings, p, `slice-tv-${i}`)}</g>`;
      }).join('')}</svg>`;
    }
    const pieces = table.querySelectorAll('.slice-piece');
    replace(tags, ...now.pieces.map((p, i) => {
      pieces[i].classList.toggle('slice-gone', !!p.owner);
      if (!p.owner) return undefined;
      const [x, y] = centreOf(p.shape);
      const [dx, dy] = apart(now.cake, p, 17);
      const gained = now.seats.find((s) => s.id === p.owner)!.gained;
      const face = avatar(byId(state, p.owner));
      if (gained !== undefined) setMood(face, gained < 0 ? 'panic' : gained < 8 ? 'sad' : 'happy');
      return h('div.slice-tag', { style: `left:${(100 * (x + dx + 20)) / (WIDTH + 40)}%;top:${(100 * (y + dy + 20)) / (HEIGHT + 40)}%` }, face, gained !== undefined && h('b.display', {}, signed(gained)));
    }));
    for (const seat of seats) {
      const s = now.seats.find((o) => o.id === seat.id)!;
      const has = now.pieces.some((p) => p.owner === s.id);
      seat.score.textContent = String(s.score);
      seat.doing.textContent = s.gained !== undefined ? signed(s.gained) : has ? 'Has a piece' : s.id === now.cutter ? (now.stage === 'cut' ? 'Cuts' : 'Gets the last one') : `Chooses ${['1st', '2nd', '3rd'][s.turn - 1] ?? `${s.turn}th`}`;
      seat.el.classList.toggle('slice-active', now.active === s.id);
      seat.el.classList.toggle('away', !byId(state, s.id).connected);
    }
  };
};

const tastes = (known: boolean): Scene => (root, first) => {
  const d = first.view.data as GuessView;
  const tick = clockIn(root);
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const guesser = byId(first, s.guesser);
    const right = known && s.taste![s.guess ?? -1] === VALUES[0];
    const by = known ? (s.guess === undefined ? `${guesser.nick} did not guess` : `${guesser.nick} guessed ${TOPPINGS[d.toppings[s.guess]].name}${right ? ` +${GUESS_POINTS}` : ''}`) : `${guesser.nick} is guessing`;
    const ranked = d.toppings.map((id, i) => ({ id, value: s.taste?.[i] ?? 0 })).sort((a, b) => b.value - a.value);
    const status = h('div', { class: `slice-by ${right ? 'slice-right' : ''}` }, by);
    return { guesser: s.guesser, status, el: h('div.slice-taste', {}, avatar(p), h('div.slice-who', {}, h('div.nick', {}, p.nick), status), h('div.slice-likes', {}, ...ranked.map((t, i) => h('div', { class: `slice-like ${known && !i ? 'slice-love' : ''}` },
      h('i', { html: toppingArt(t.id) }), h('b', {}, known ? signed(t.value) : '?'))))) };
  });
  root.append(h('div.game-title.display.slice-title', {}, known ? 'Now you know' : 'Who likes what?'), h('div', { class: `slice-tastes ${seats.length > 4 ? 'slice-many' : ''}` }, ...seats.map((s) => s.el)));
  return (state) => {
    tick(state);
    if (known) return;
    for (const { id, done } of (state.view.data as GuessView).seats) {
      const seat = seats.find((s) => s.guesser === id)!;
      if (done) seat.status.textContent = `${byId(state, id).nick} has guessed`;
    }
  };
};

export const sliceScenes: Record<string, Scene> = {
  'slice:intro': introScene('The Last Slice', [
    ['Taste', 'Look at your phone. It says which toppings you like, and which ones you hate.'],
    ['Cut', 'One of you cuts the cake, with one piece for everybody.'],
    ['Choose', 'The others choose first. Whoever cut the cake gets the last slice.'],
  ]),
  'slice:cake': cake,
  'slice:guess': tastes(false),
  'slice:tastes': tastes(true),
  'slice:final': recordScene('Only crumbs are left'),
};
