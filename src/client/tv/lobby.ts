import { PARTIES, type Browse, type GameInfo, type TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { sizeOf, styleOf } from '../lib/find.ts';
import { HEART } from '../lib/heart.ts';
import { fitTitle } from './fit-title.ts';
import { poster } from './posters.ts';
import { crewMember, logo, type Scene } from './scenes.ts';
import { rulesWindow } from './rules-window.ts';
import './carousel.css';

function carousel(games: GameInfo[]) {
  const cards = games.map((g) => {
    const el = h('div.poster', { 'data-id': g.id }, h('div', { html: poster(g.id) }), h('div.poster-heart', { html: HEART }),
      fitTitle(h('div.poster-name.display', {}, g.name), 572), h('div.poster-line', {}, g.tagline), h('div.poster-origin', {}, `Inspired by ${g.inspiredBy}`),
      h('div.poster-tags', {}, h('b', {}, sizeOf(g)), h('em', {}, PARTIES[g.party]), ...styleOf(g).map((label) => h('span', {}, label))));
    return el;
  });
  const place = h('div.carousel-place');
  const nothing = h('div.carousel-nothing');
  return {
    el: h('div.carousel', {}, ...cards, place, nothing),
    update({ pick, shown, favorites, onlyFavorites, onlyPlayable }: Browse, players: number) {
      const at = shown.indexOf(pick);
      const crowd = `for ${players} ${players === 1 ? 'player' : 'players'}`;
      place.textContent = `${at + 1} of ${shown.length}${onlyFavorites ? ' favorites' : onlyPlayable ? ' games' : ''}${onlyPlayable ? ` ${crowd}` : ''}`;
      place.hidden = !shown.length;
      nothing.hidden = Boolean(shown.length);
      nothing.textContent = onlyFavorites && !favorites.length ? 'No favorites yet. Give a game a heart on the phone' : `No ${onlyFavorites ? 'favorites' : 'games'} ${crowd}`;
      cards.forEach((el, i) => {
        // The shortest way around, so the last game is next to the first one.
        const { length } = shown;
        const index = shown.indexOf(games[i].id);
        const away = ((index - at + length * 1.5) % length) - length / 2;
        if (index >= 0 && Math.abs(away) <= 2) el.dataset.at = String(away);
        else delete el.dataset.at;
        const { min, max } = games[i];
        el.classList.toggle('favorite', favorites.includes(games[i].id));
        el.classList.toggle('unfit', players < min || players > max);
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
    const key = state.players.map((p) => `${p.id}${p.connected}${p.look}${p.name}`).join();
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
    choice.update(state, state.players.filter((p) => p.connected).length);
    const vip = state.players.find((p) => p.vip);
    if (state.starting) replace(hint, `Norbert is rehearsing for ${state.starting}`);
    else if (vip) replace(hint, h('b', {}, vip.name), ' has the remote. Pick a game on the phone');
    else replace(hint, 'Waiting for the first player');
    rules.update(state);
  };
};
