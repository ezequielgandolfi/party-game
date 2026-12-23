import { SNAILS, TRACK, type Piece } from './view.ts';

/** The snails on each space, from the bottom of the stack to the top. The last space is behind the finish line. */
export type Track = number[][];

export const emptyTrack = (): Track => Array.from({ length: TRACK + 2 }, () => []);

export const spaceOf = (track: Track, snail: number) => track.findIndex((stack) => stack.includes(snail));

/** From the first to the last. In a stack, the highest is ahead. */
export const ranking = (track: Track) => track.flat().reverse();

export const isOver = (track: Track) => track[TRACK + 1].length > 0;

/** Moves a snail with everybody on its back, and puts them on top of whoever is there. */
export function carry(track: Track, snail: number, steps: number) {
  const from = spaceOf(track, snail);
  const riders = track[from].splice(track[from].indexOf(snail));
  const to = Math.min(TRACK + 1, from + steps);
  track[to].push(...riders);
  return { riders: riders.slice(1), to };
}

export const push = (piece: Piece) => (piece.kind === 'lettuce' ? 1 : -1);

export const roll = () => 1 + Math.floor(Math.random() * 3);

/** How often each snail ends this leg as first and as second, by playing the rest of it many times. */
export function chances(track: Track, waiting: number[], pieces: Piece[], tries = 60) {
  const first = SNAILS.map(() => 0);
  const second = SNAILS.map(() => 0);
  for (let i = 0; i < tries; i++) {
    const copy = track.map((stack) => [...stack]);
    const left = [...waiting];
    while (left.length && !isOver(copy)) {
      const [snail] = left.splice(Math.floor(Math.random() * left.length), 1);
      const { to } = carry(copy, snail, roll());
      const piece = pieces.find((p) => p.space === to);
      if (piece) carry(copy, snail, push(piece));
    }
    const order = ranking(copy);
    first[order[0]] += 1 / tries;
    second[order[1]] += 1 / tries;
  }
  return { first, second };
}
