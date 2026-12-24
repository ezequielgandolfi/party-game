import { TAGS, type PhoneState, type Tag } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { findGames, type Filter } from '../lib/find.ts';

/** Minutes. */
const SHORT = 10;

/** All games as a list with a search box and filters, for the lead player. */
export function finder(choose: (id: string) => void) {
  const filter: Filter = { text: '' };
  let onlyFitting = false;
  let onlyShort = false;
  let last: PhoneState;
  const search = h('input', {
    type: 'search', placeholder: 'Search games', 'aria-label': 'Search games', autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => { filter.text = search.value; draw(); },
    onkeydown: (e: KeyboardEvent) => e.key === 'Enter' && search.blur(),
  }) as HTMLInputElement;
  const fitting = h('button.filter', { onclick: () => { onlyFitting = !onlyFitting; draw(); } });
  const short = h('button.filter', { onclick: () => { onlyShort = !onlyShort; draw(); } }, `${SHORT} min or less`);
  const tags = (Object.keys(TAGS) as Tag[]).map((tag) => ({
    tag,
    el: h('button.filter', { onclick: () => { filter.tag = filter.tag === tag ? undefined : tag; draw(); } }, TAGS[tag]),
  }));
  const list = h('div.found');

  const press = (el: HTMLElement, on: boolean) => {
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
  };

  function draw() {
    const { games, pick } = last;
    const players = last.players.filter((p) => p.connected).length;
    filter.players = onlyFitting ? players : undefined;
    fitting.textContent = `For ${players} ${players === 1 ? 'player' : 'players'}`;
    filter.minutes = onlyShort ? SHORT : undefined;
    press(fitting, onlyFitting);
    press(short, onlyShort);
    for (const { tag, el } of tags) {
      el.hidden = !games.some((g) => g.tags.includes(tag));
      press(el, filter.tag === tag);
    }
    const found = findGames(games, filter);
    replace(list, ...found.map((g) => h(`button.found-game${players < g.min || players > g.max ? '.unfit' : ''}`,
      { 'data-id': g.id, 'aria-current': g.id === pick && 'true', onclick: () => choose(g.id) },
      h('b', {}, g.name), h('span.found-size', {}, `${g.min}-${g.max}`), h('small', {}, `${g.minutes} min. ${g.tagline}`))),
      !found.length && h('p.lead', {}, 'No game like that. Norbert is relieved.'));
  }

  return {
    el: h('div.finder', {}, search, h('div.filters', {}, fitting, short, ...tags.map((t) => t.el)), list),
    update(state: PhoneState) {
      last = state;
      draw();
    },
  };
}
