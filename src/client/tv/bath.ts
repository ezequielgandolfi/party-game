import { nameOfSquare, TOYS, type HideView, type SeaView, type TubView } from '../../games/bath/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { cornerOf, FULL, marksOf, sunkArt, toySvg, tubArt } from '../lib/bath.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, statusRow, timerBadge, type Scene } from './scenes.ts';
import './bath.css';

const hide: Scene = (root, first) => {
  const clock = timerBadge(root);
  const status = statusRow(first);
  root.append(h('h2.scene-title.display', {}, 'Hide your toys'), h('p.bath-lead', {}, 'Drag them on your phone, and tap one to turn it.'),
    h('div.bath-toys', {}, ...TOYS.map((t, i) => h('div', {}, h('i', { html: toySvg(i), style: `width:${t.length * 78}px` }), h('b', {}, t.name)))), status.row);
  return (state) => {
    if (state.view.timer) clock.set(state.view.timer);
    status.update(state, (state.view.data as HideView).done);
  };
};

const SPLASH = '<svg viewBox="0 0 100 100"><path d="M50 4Q62 34 58 52 78 26 94 34 74 46 70 66 92 60 98 76 72 74 62 90H38Q28 74 2 76 8 60 30 66 26 46 6 34 22 26 42 52 38 34 50 4z" fill="#fff" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/></svg>';

const sea: Scene = (root, first) => {
  const d = first.view.data as SeaView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const note = h('div.bath-note');
  const tubs = d.tubs.map((t) => {
    const p = byId(first, t.id);
    const face = avatar(p);
    const parts = { sheet: h('div.bath-sheet'), left: h('div.bath-left'), score: h('b.display') };
    return { id: t.id, face, ...parts, shown: '', el: h('div.bath-tub', {}, h('div.bath-who', {}, face, h('div.nick', {}, p.nick), parts.left, parts.score), parts.sheet) };
  });
  root.append(note, h('div', { class: `bath-tubs bath-of-${tubs.length}` }, ...tubs.map((t) => t.el)));

  let shot = d.shot?.n ?? 0;
  function draw(tub: (typeof tubs)[number], now: TubView, squares: number[] = []) {
    const old = tub.shown;
    if (old !== now.squares) {
      tub.sheet.innerHTML = tubArt(sunkArt(now.sunk), marksOf(now));
      tub.shown = now.squares;
    }
    for (const square of squares) {
      const [x, y] = cornerOf(square);
      const el = h('div.bath-splash', { html: SPLASH, style: `left:${(100 * (x + 20)) / FULL}%;top:${(100 * (y + 20)) / FULL}%` });
      el.addEventListener('animationend', () => el.remove());
      tub.sheet.append(el);
    }
    const hit = squares.some((s) => now.squares[s] === 'x' && old[s] === '.');
    setMood(tub.face, now.sunk.length === TOYS.length ? 'sad' : hit ? 'panic' : 'idle');
    tub.el.classList.toggle('bath-empty', now.sunk.length === TOYS.length);
    replace(tub.left, ...TOYS.map((_, toy) => h('i', { class: now.sunk.some((s) => s.toy === toy) ? 'bath-gone' : '', html: toySvg(toy), style: `width:${TOYS[toy].length * 21}px` })));
    tub.score.textContent = String(now.score);
  }
  return (state: TvState) => {
    const now = state.view.data as SeaView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const fresh = now.shot && now.shot.n !== shot ? now.shot : undefined;
    if (fresh) shot = fresh.n;
    now.tubs.forEach((t, i) => {
      draw(tubs[i], t, fresh && fresh.by !== t.id ? fresh.squares : []);
      tubs[i].el.classList.toggle('bath-ready', now.stage === 'aim' && now.done.includes(t.id));
      tubs[i].el.classList.toggle('bath-shoots', now.stage === 'fire' && now.shot?.by === t.id);
      tubs[i].el.classList.toggle('away', !byId(state, t.id).connected);
    });
    if (now.stage === 'aim') replace(note, h('b', {}, `Round ${now.round}. `), 'Choose your squares');
    else if (now.shot) {
      const { by, big, squares } = now.shot;
      replace(note, h('b', {}, `${byId(state, by).nick}: `), big ? `the big splash on ${nameOfSquare(squares[0])}` : nameOfSquare(squares[0]));
    }
  };
};

export const bathScenes: Record<string, Scene> = {
  'bath:intro': introScene('War in the Bathtub', [
    ['Hide', 'Put a crocodile, a boat, a submarine and a duck in your tub.'],
    ['Fire', 'Everybody chooses squares at once. They hit all the other tubs.'],
    ['Sink', 'Find the toys, and sink them. The last tub with toys ends the war.'],
  ]),
  'bath:hide': hide,
  'bath:sea': sea,
  'bath:final': recordScene('The water is cold'),
};
