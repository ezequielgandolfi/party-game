import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import type { Screen } from './main.ts';

export const waiting: Screen = (root) => {
  root.append(h('p.lead', {}, 'A game is already running. You are in the next one!'));
};

export const lobby: Screen = (root, first, ctx) => {
  const hero = h('div.hero', {}, avatar(first.me, 'happy'), h('p', {}, 'Norbert calls you'), h('h1.display', {}, first.me.nick));
  const junior = h('input', { type: 'checkbox', onchange: () => ctx.act('room:junior', junior.checked) }) as HTMLInputElement;
  const games = h('div.games');
  const people = h('div.people');
  root.append(hero, h('label.junior', {}, junior, h('span', {}, h('b', {}, 'Junior mode'), h('small', {}, 'Easier questions, words and controls, and more time'))), games, people);

  let shown = '';
  return (state) => {
    junior.checked = state.me.junior;
    const online = state.players.filter((p) => p.connected).length;
    const key = JSON.stringify([state.me.vip, online, state.players, state.starting]);
    if (key === shown) return;
    shown = key;
    if (state.starting) {
      replace(games, h('p.lead', {}, `Norbert is rehearsing for ${state.starting}`));
      replace(people);
      return;
    }
    if (!state.me.vip) {
      replace(games, h('p.lead', {}, `${state.players.find((p) => p.vip)?.name ?? 'Someone'} is picking a game`));
      replace(people);
      return;
    }
    replace(games, h('h2', {}, 'Pick a game'),
      ...state.games.map((g) => {
        const fits = online >= g.min && online <= g.max;
        const size = online < g.min ? `Needs ${g.min - online} more` : online > g.max ? `${g.max} players at most` : `${g.min}-${g.max} players`;
        return h('button.game', { 'data-id': g.id, disabled: !fits, onclick: () => ctx.act('room:start', g.id) },
          h('b.display', {}, g.name), h('span', {}, g.tagline), h('small', {}, size));
      }));
    const others = state.players.filter((p) => p.id !== state.me.id);
    replace(people, others.length > 0 && h('h2', {}, 'Players'),
      ...others.map((p) => h('div.person', {}, avatar(p), h('span', {}, `${p.name}${p.connected ? '' : ' (away)'}`),
        h('button.chip', { onclick: () => ctx.act('room:kick', p.id) }, 'Remove'))),
      h('a.voice-link', { href: '/voice', target: '_blank' }, "Change Norbert's voice"));
  };
};
