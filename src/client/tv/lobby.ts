import { h, replace } from '../lib/dom.ts';
import { crewMember, type Scene } from './scenes.ts';

export const lobby: Scene = (root, first) => {
  const crowd = h('div.crowd');
  const hint = h('div.lobby-hint');
  root.append(
    h('h1.logo.display', {}, h('span', {}, "Norbert's"), h('span', {}, 'Game Night')),
    h('div.join-card', {},
      h('div.qr', { html: first.qr }),
      h('div.join-how', {}, 'Scan to join, or open'),
      h('div.join-url', {}, first.joinUrl.replace(/^https?:\/\//, '')),
    ),
    crowd,
    hint,
  );
  let shown = '';
  return (state) => {
    const key = state.players.map((p) => `${p.id}${p.connected}`).join();
    if (key !== shown) {
      const known = new Set([...crowd.children].map((c) => (c as HTMLElement).dataset.id));
      replace(crowd, ...state.players.map((p) => {
        const el = crewMember(p);
        if (!known.has(p.id)) el.classList.add('arrive');
        el.classList.toggle('away', !p.connected);
        return el;
      }));
      crowd.dataset.size = state.players.length > 6 ? 'big' : state.players.length > 3 ? 'medium' : 'small';
      shown = key;
    }
    const vip = state.players.find((p) => p.vip);
    hint.textContent = vip ? `${vip.nick} (${vip.name}) picks the game on their phone` : 'Waiting for the first player';
  };
};
