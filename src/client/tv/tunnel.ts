import type { TvState } from '../../shared/protocol.ts';
import { ROUNDS, type LastMove, type MineView, type RoleTv, type VerdictTv } from '../../games/tunnel/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { BRIBE_ART, BROKEN_ART, GOAL_NAMES, GOLD_ART, mineArt } from '../lib/tunnel.ts';
import { accuseBoard } from './accuse.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';
import './tunnel.css';

const role: Scene = (root, first) => {
  const { round, most } = first.view.data as RoleTv;
  const clock = timerBadge(root);
  const status = statusRow(first);
  root.append(h('div.round-tag', {}, `Round ${round} of ${ROUNDS}`), h('h2.scene-title.display', {}, 'Who pays you?'),
    h('div.tunnel-sides', {},
      h('div', {}, h('i', { html: GOLD_ART }), h('p', {}, 'Most of you dig for the gold.')),
      h('div', {}, h('i', { html: BRIBE_ART }), h('p', {}, most === 1 ? 'One of you may be paid by the competition. Or nobody.' : `Up to ${most} are paid by the competition.`))),
    status.row);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, (state.view.data as RoleTv).ready);
  };
};

function sentence(state: TvState, { by, what, target, cell }: LastMove) {
  const name = (id: string) => byId(state, id).name;
  switch (what) {
    case 'dig': return `${name(by)} dug on`;
    case 'break': return `${name(by)} broke the drill of ${name(target!)}`;
    case 'fix': return by === target ? `${name(by)} has a new drill` : `${name(by)} repaired the drill of ${name(target!)}`;
    case 'map': return `${name(by)} knows what is in the ${GOAL_NAMES[cell!]} box`;
    case 'rock': return `${name(by)} made the tunnel fall in`;
    default: return `${name(by)} threw a card away`;
  }
}

const dig: Scene = (root, first) => {
  const d = first.view.data as MineView;
  const clock = timerBadge(root);
  const map = h('div.tunnel-map');
  const news = h('div.tunnel-news');
  const deck = h('b.display');
  const rows = d.diggers.map(({ id }) => {
    const p = byId(first, id);
    const face = avatar(p);
    const cards = h('span');
    const drill = h('i', { html: BROKEN_ART });
    return { face, cards, drill, el: h('div.tunnel-row', {}, face, h('b', {}, p.name), drill, cards) };
  });
  root.append(map, h('div.tunnel-top', {}, h('div.round-tag', {}, `Round ${d.round} of ${ROUNDS}`), h('div', {}, deck, h('small', {}, 'cards left'))),
    h('div.tunnel-rows', { 'data-many': rows.length > 6 }, ...rows.map((r) => r.el)), news);
  let shown = 0;
  let partied = false;
  return (state) => {
    clock.set(state.view.timer);
    root.classList.toggle('tunnel-pause', !state.view.timer);
    const now = state.view.data as MineView;
    const { last } = now;
    deck.textContent = String(now.deck);
    if (last && last.n !== shown) {
      shown = last.n;
      news.textContent = now.over ? `${byId(state, last.by).name} dug to the gold!` : sentence(state, last);
      replay(news, 'tunnel-fresh');
    }
    map.innerHTML = mineArt(now.mine, { stones: now.stones, found: now.found, fresh: last?.what === 'discard' ? undefined : last?.cell });
    now.diggers.forEach((digger, i) => {
      const { face, cards, drill, el } = rows[i];
      cards.textContent = String(digger.cards);
      drill.style.visibility = digger.stuck ? 'visible' : 'hidden';
      el.classList.toggle('tunnel-active', digger.active);
      el.classList.toggle('away', !byId(state, digger.id).connected);
      setMood(face, now.over ? 'happy' : digger.stuck ? 'sad' : 'idle');
    });
    if (now.over && !partied) {
      partied = true;
      confetti(root, 40);
    }
  };
};

const accuse: Scene = (root, first) => {
  const board = accuseBoard(first.players, { nobody: 'All honest' });
  const { won } = first.view.data as VerdictTv;
  const title = h('h2.scene-title.display', {}, 'Who was paid?');
  const line = h('p.tunnel-line');
  const clock = timerBadge(root);
  root.append(title, line, h('div.tunnel-accuse', {}, board.el));
  return (state) => {
    const now = state.view.data as VerdictTv;
    if (state.view.timer) clock.set(state.view.timer);
    else root.querySelector('.timer')?.remove();
    const paid = now.paid && (now.paid.length ? now.paid : ['nobody']);
    replace(line, h('i', { html: won ? GOLD_ART : BRIBE_ART }), won ? 'You found the gold. Somebody may have tried to stop it.' : 'There is no gold, and the cards are gone.');
    if (now.paid) title.textContent = 'The votes';
    board.set(now.accusation, paid);
  };
};

export const tunnelScenes: Record<string, Scene> = {
  'tunnel:intro': introScene('The Wrong Tunnel', [
    ['Dig', 'Play cards to build a tunnel to three boxes. One has the gold.'],
    ['Doubt', 'Some of you are paid to make sure that nobody finds it.'],
    ['Accuse', 'In the end, say who it was. Being right gives a point.'],
  ]),
  'tunnel:role': role,
  'tunnel:dig': dig,
  'tunnel:accuse': accuse,
  'tunnel:scores': scoresScene('Nuggets'),
  'tunnel:final': finalScene,
};
