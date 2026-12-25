import type { GameContext, GameDefinition } from '../../server/game.ts';
import { pick } from '../../server/random.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import { ShortestGame } from '../common/shortest.ts';
import { newPair, nextTo, reaches, solve } from './ladder.ts';
import { LEVELS, WORD_MS } from './view.ts';
import { THINGS } from './words.ts';

const SOLVE_MS = 150_000;
const LONGEST = 40;

class LettersGame extends ShortestGame<string> {
  private pair = { from: '', to: '' };

  constructor(ctx: GameContext) {
    super(ctx, 'letters', LEVELS.length, SOLVE_MS);
  }

  protected newRound() {
    const { letters, steps } = LEVELS[this.round - 1];
    const things = THINGS[letters].map((id) => ({ id }));
    this.pair = newPair(steps, pickUnused('letters', things, things.length).map((t) => t.id));
    markUsed('letters', [{ id: this.pair.from }, { id: this.pair.to }]);
    return { shortest: solve(this.pair.from, this.pair.to)!, line: 'lettersRound' as const };
  }

  protected read(value: unknown) {
    const { from, to } = this.pair;
    return Array.isArray(value) && value.length <= LONGEST && reaches(from, to, value) ? value : undefined;
  }

  protected detour() {
    const { from, to } = this.pair;
    const first = pick(nextTo(from));
    return first === to ? undefined : [first, ...solve(first, to)!];
  }

  protected replayMs() {
    return this.shortest.length * WORD_MS + 3600;
  }

  protected sceneOf(over: boolean) {
    return { tv: 'word', phone: over ? 'replay' : 'word' };
  }

  protected tvData() {
    return this.pair;
  }

  protected phoneData() {
    return this.pair;
  }
}

export const letters: GameDefinition<undefined> = {
  id: 'letters',
  name: 'One Letter Off',
  tagline: 'Turn a cat into a dog, one letter at a time.',
  inspiredBy: 'word ladders',
  min: 1,
  max: 10,
  minutes: 9,
  party: 'rivals',
  tags: ['words', 'quick'],
  intro: 'lettersIntro',
  create: (ctx) => new LettersGame(ctx),
};
