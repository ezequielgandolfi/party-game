import { PARTIES, TAGS, type GameInfo, type Party, type Tag } from '../../shared/protocol.ts';

export interface Filter {
  text: string;
  tag?: Tag;
  party?: Party;
  /** Leaves only the games for this many players. */
  players?: number;
  /** Leaves only the games that usually take this long or less. */
  minutes?: number;
}

export const rangeOf = (g: GameInfo) => (g.min === g.max ? String(g.min) : `${g.min}-${g.max}`);
export const sizeOf = (g: GameInfo) => `${rangeOf(g)} ${g.max === 1 ? 'player' : 'players'}`;

/** Labels for the length and the style, the most important first. */
export const styleOf = (g: GameInfo) => [`${g.minutes} min`, ...g.tags.map((t) => TAGS[t])];

const plain = (text: string) =>
  text.normalize('NFD').toLowerCase().replace(/['\u2019\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Every word has to be in the name, the tagline, the game that inspired it or a tag, in any order. */
export function findGames(games: GameInfo[], { text, tag, party, players, minutes }: Filter) {
  const words = plain(text).split(' ');
  return games.filter((g) => {
    if (tag && !g.tags.includes(tag)) return false;
    if (party && g.party !== party) return false;
    if (players !== undefined && (players < g.min || players > g.max)) return false;
    if (minutes !== undefined && g.minutes > minutes) return false;
    const all = plain([g.name, g.tagline, g.inspiredBy, PARTIES[g.party], ...g.tags.map((t) => TAGS[t])].join(' '));
    return words.every((w) => all.includes(w));
  });
}
