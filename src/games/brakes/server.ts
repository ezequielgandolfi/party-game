import type { GameContext, GameDefinition } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { ShortestGame } from '../common/shortest.ts';
import { newPuzzle, reaches, slide, solve, WAYS, type Move } from './ice.ts';
import { LEVELS, SLIDE_MS } from './view.ts';

const SOLVE_MS = 120_000;
const LONGEST = 60;

const PLACES = [
  'The dance hall', 'The museum', 'The waxed corridor', 'The hospital', 'The fish market', 'The embassy', 'The ballroom', 'The bank', 'The library', 'The school canteen',
  'The airport', 'The wedding', 'The shoe shop', 'The palace', 'The bowling alley', 'The china shop', 'The laundry', 'The swimming pool', 'The town hall', 'The butter factory',
  'The opera', 'The dentist', 'The submarine', 'The ice rink', 'The furniture shop', 'The lighthouse', 'The post office', 'The bakery', 'The court', 'The penguin house',
];

class BrakesGame extends ShortestGame<Move> {
  private places = shuffle(PLACES);
  private puzzle!: ReturnType<typeof newPuzzle>;

  constructor(ctx: GameContext) {
    super(ctx, 'brakes', LEVELS.length, SOLVE_MS);
  }

  protected newRound() {
    const { moves, goose = false } = LEVELS[this.round - 1];
    this.puzzle = newPuzzle(moves, goose);
    const isFirstGoose = goose && this.round === 1 + LEVELS.findIndex((l) => l.goose);
    return { shortest: this.puzzle.shortest, line: isFirstGoose ? 'brakesGoose' as const : 'brakesRound' as const };
  }

  protected read(value: unknown) {
    return isRoute(value, this.puzzle.start.length) && reaches(this.puzzle, value) ? value : undefined;
  }

  protected detour() {
    const { puzzle } = this;
    const detour: Move[] = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => [Math.floor(Math.random() * puzzle.start.length), pick(WAYS)]);
    const rest = solve(puzzle, detour.reduce((pieces, move) => slide(puzzle, pieces, move), puzzle.start));
    return rest && [...detour, ...rest];
  }

  protected replayMs() {
    return this.shortest.length * SLIDE_MS + 3200;
  }

  protected sceneOf(over: boolean) {
    return { tv: 'floor', phone: over ? 'replay' : 'floor' };
  }

  protected phoneData() {
    const { walls, jam, exit, start } = this.puzzle;
    return { puzzle: { walls, jam, exit, start } };
  }

  protected tvData() {
    return { place: this.places[this.round - 1], ...this.phoneData() };
  }
}

const isRoute = (value: unknown, pieces: number): value is Move[] =>
  Array.isArray(value) && value.length <= LONGEST && value.every((m) => Array.isArray(m) && Number.isInteger(m[0]) && m[0] >= 0 && m[0] < pieces && WAYS.includes(m[1]));

export const brakes: GameDefinition<undefined> = {
  id: 'brakes',
  name: 'No Brakes',
  tagline: 'Norbert slides until he hits something. Find the shortest way out.',
  inspiredBy: 'Ricochet Robots',
  min: 1,
  max: 8,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'quick'],
  intro: 'brakesIntro',
  create: (ctx) => new BrakesGame(ctx),
};
