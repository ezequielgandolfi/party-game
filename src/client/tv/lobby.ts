import type { GameInfo, TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { poster } from './posters.ts';
import { crewMember, logo, type Scene } from './scenes.ts';
import { rulesWindow } from './rules-window.ts';
import './carousel.css';

function carousel(games: GameInfo[]) {
  const cards = games.map((g) => {
    const size = h('div.poster-size');
    const el = h('div.poster', { 'data-id': g.id }, h('div', { html: poster(g.id) }),
      h('div.poster-name.display', { 'data-size': g.name.length > 22 ? 'huge' : g.name.length > 18 ? 'long' : 'short' }, g.name), h('div.poster-line', {}, g.tagline), size);
    return { el, size };
  });
  const place = h('div.carousel-place');
  return {
    el: h('div.carousel', {}, ...cards.map((c) => c.el), place),
    update(pick: string, players: number) {
      const at = games.findIndex((g) => g.id === pick);
      place.textContent = `${at + 1} of ${games.length}`;
      cards.forEach(({ el, size }, i) => {
        // The shortest way around, so the last game is next to the first one.
        const away = ((i - at + games.length * 1.5) % games.length) - games.length / 2;
        if (Math.abs(away) <= 2) el.dataset.at = String(away);
        else delete el.dataset.at;
        const { min, max } = games[i];
        el.classList.toggle('unfit', players < min || players > max);
        size.textContent = players < min ? `Needs ${min - players} more` : players > max ? `${max} players at most` : `${min}-${max} players`;
      });
    },
  };
}

export const lobby: Scene = (root, first) => {
  const crowd = h('div.crowd');
  const hint = h('div.lobby-hint');
  const choice = carousel(first.games);
  const rules = rulesWindow();
  root.append(
    logo(),
    choice.el,
    h('div.join-card', {},
      h('div.qr', { html: first.qr }),
      h('div.join-how', {}, 'Scan to join, or open'),
      h('div.join-url', {}, first.joinUrl.replace(/^https?:\/\//, '')),
    ),
    crowd,
    hint,
    rules.el,
  );
  let shown = '';
  return (state: TvState) => {
    const key = state.players.map((p) => `${p.id}${p.connected}${p.look}`).join();
    if (key !== shown) {
      const known = new Set([...crowd.children].map((c) => (c as HTMLElement).dataset.id));
      replace(crowd, ...state.players.map((p) => {
        const el = crewMember(p);
        if (!known.has(p.id)) el.classList.add('arrive');
        el.classList.toggle('away', !p.connected);
        return el;
      }));
      shown = key;
    }
    root.classList.toggle('browsing', state.players.length > 0);
    choice.update(state.pick, state.players.filter((p) => p.connected).length);
    const vip = state.players.find((p) => p.vip);
    if (state.starting) replace(hint, `Norbert is rehearsing for ${state.starting}`);
    else if (vip) replace(hint, h('b', {}, vip.name), ' has the remote. Pick a game on the phone');
    else replace(hint, 'Waiting for the first player');
    rules.update(state);
  };
};
