import { TAGS, type GameInfo, type Tag } from '../../shared/protocol.ts';

export interface Filter {
  text: string;
  tag?: Tag;
  /** Leaves only the games for this many players. */
  players?: number;
}

const plain = (text: string) =>
  text.normalize('NFD').toLowerCase().replace(/['\u2019\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Every word has to be in the name, the tagline or a tag, in any order. */
export function findGames(games: GameInfo[], { text, tag, players }: Filter) {
  const words = plain(text).split(' ');
  return games.filter((g) => {
    if (tag && !g.tags.includes(tag)) return false;
    if (players !== undefined && (players < g.min || players > g.max)) return false;
    const all = plain([g.name, g.tagline, ...g.tags.map((t) => TAGS[t])].join(' '));
    return words.every((w) => all.includes(w));
  });
}
