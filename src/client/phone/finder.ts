import { PARTIES, TAGS, type Party, type PhoneState, type Tag } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { findGames, rangeOf, type Filter } from '../lib/find.ts';
import { heart, press } from './heart.ts';
import type { PhoneContext } from './main.ts';

/** Minutes. */
const SHORT = 10;

/** The games that the remote goes through as a list, with a search box and more filters, for the lead player. */
export function finder(ctx: PhoneContext, choose: (id: string) => void) {
  const filter: Filter = { text: '' };
  let onlyShort = false;
  let last: PhoneState;
  const search = h('input', {
    type: 'search', placeholder: 'Search games', 'aria-label': 'Search games', autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => { filter.text = search.value; draw(); },
    onkeydown: (e: KeyboardEvent) => e.key === 'Enter' && search.blur(),
  }) as HTMLInputElement;
  const short = h('button.filter', { onclick: () => { onlyShort = !onlyShort; draw(); } }, `${SHORT} min or less`);
  const tags = (Object.keys(TAGS) as Tag[]).map((tag) => ({
    tag,
    el: h('button.filter', { onclick: () => { filter.tag = filter.tag === tag ? undefined : tag; draw(); } }, TAGS[tag]),
  }));
  const parties = (Object.keys(PARTIES) as Party[]).map((party) => ({
    party,
    el: h('button.filter', { onclick: () => { filter.party = filter.party === party ? undefined : party; draw(); } }, PARTIES[party]),
  }));
  const list = h('div.found');

  function draw() {
    const { pick, shown, favorites } = last;
    const games = shown.map((id) => last.games.find((g) => g.id === id)!);
    const players = last.players.filter((p) => p.connected).length;
    filter.minutes = onlyShort ? SHORT : undefined;
    press(short, onlyShort);
    for (const { tag, el } of tags) {
      el.hidden = filter.tag !== tag && !games.some((g) => g.tags.includes(tag));
      press(el, filter.tag === tag);
    }
    for (const { party, el } of parties) {
      el.hidden = filter.party !== party && !games.some((g) => g.party === party);
      press(el, filter.party === party);
    }
    const found = findGames(games, filter);
    replace(list, ...found.map((g) => h('div.found-row', {}, h(`button.found-game${players < g.min || players > g.max ? '.unfit' : ''}`,
      { 'data-id': g.id, 'aria-current': g.id === pick && 'true', onclick: () => choose(g.id) },
      h('b', {}, g.name), h('span.found-size', {}, rangeOf(g)), h('small', {}, h('em', {}, PARTIES[g.party]), `${g.minutes} min. ${g.tagline}`), h('small.origin', {}, `Inspired by ${g.inspiredBy}`)),
      heart(ctx, g, favorites.includes(g.id)))),
      !found.length && h('p.lead', {}, 'No game like that. Norbert is relieved.'));
  }

  return {
    el: h('div.finder', {}, search, h('div.filters', {}, ...parties.map((p) => p.el)), h('div.filters', {}, short, ...tags.map((t) => t.el)), list),
    update(state: PhoneState) {
      last = state;
      draw();
    },
  };
}
