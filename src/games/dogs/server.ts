import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { saveRecord } from '../../server/records.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { Herd, TICK_MS } from './herd.ts';
import { LEVELS, mirrored, MORE_SHEEP, needed, type Level } from './levels.ts';
import { advise, waysHome } from './shepherd.ts';
import { HEARTS, MEADOWS, PAWS, WOOL, type DogsEnd, type DogsPhone, type DogsTv, type Positions } from './view.ts';

const READY_MS = 2500;
const RESULT_MS = 5000;
/** The last sheep walks in before the result. */
const LAST_MS = 900;
const HURRY_AT = 15_000;
/** More time for each failure in the same meadow. */
const EXTRA_MS = 15_000;
const LEVELS_EACH = MEADOWS / 3;

class DogsGame extends TimedGame implements Game {
  private phase: 'intro' | 'meadow' | 'final' = 'intro';
  private stage: DogsTv['stage'] = 'ready';
  private number = 0;
  private tries = 0;
  private hearts = HEARTS;
  private herd!: Herd;
  private way!: ReturnType<typeof waysHome>;
  /** Who leads each dog. */
  private owners: Player[];
  private endsAt = 0;
  private total = 0;
  private hurried = false;
  private finishing = false;
  private met = false;
  private stars: number[] = [];
  private result?: number;
  private brought = new Map<Player, number>();
  private won = false;
  private records: string[] = [];
  private ticker?: number;

  constructor(ctx: GameContext, private levels: Level[]) {
    super(ctx);
    this.owners = ctx.players.length === 1 ? [ctx.players[0], ctx.players[0]] : ctx.players;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('dogsIntro');
    this.step.hold(() => this.nextMeadow());
  }

  private nextMeadow() {
    this.number++;
    this.tries = 0;
    this.open();
  }

  private open() {
    this.stop();
    this.phase = 'meadow';
    this.stage = 'ready';
    this.result = undefined;
    this.hurried = this.finishing = false;
    const level = this.levels[this.number - 1];
    markUsed('dogs-levels', [level]);
    const ground = mirrored(level, Math.random() < 0.5, Math.random() < 0.5);
    this.herd = new Herd(ground, this.owners.length, level.sheep + MORE_SHEEP * (this.owners.length - 2));
    this.way = waysHome(ground);
    this.ctx.music('farm');
    this.ctx.sfx('baa');
    const firstBad = level.bad > 0 && !this.met;
    this.met ||= firstBad;
    const spoken = this.ctx.say(this.tries ? 'dogsAgain' : firstBad ? 'dogsBad' : 'dogsMeadow');
    this.step.after(Math.max(READY_MS, spoken + 300), () => this.play());
    this.ctx.push();
  }

  private play() {
    this.stage = 'play';
    this.ctx.sfx('whistle');
    for (const p of this.ctx.players) this.ctx.buzz(p, 200);
    this.total = this.herd.level.seconds * 1000 + this.tries * EXTRA_MS;
    this.endsAt = this.ctx.clock.now() + this.total;
    this.collect(this.total, () => this.close(), false);
    this.ticker = this.ctx.clock.setInterval(() => this.tick(), TICK_MS);
  }

  protected stop() {
    super.stop();
    this.ctx.clock.clear(this.ticker);
    this.ticker = undefined;
  }

  private tick() {
    const { herd } = this;
    const arrived = herd.tick();
    this.ctx.stream(this.positions());
    if (!this.hurried && this.endsAt - this.ctx.clock.now() < HURRY_AT) {
      this.hurried = true;
      if (!this.ctx.talking() && !this.finishing) this.ctx.say('dogsHurry');
    }
    if (!arrived) return;
    this.ctx.sfx('good');
    if (herd.home === herd.sheep.length) {
      if (!this.finishing) {
        this.finishing = true;
        const left = this.endsAt - this.ctx.clock.now();
        this.step.after(LAST_MS, () => this.close(left));
      }
    } else if (herd.home >= needed(herd.sheep.length) && herd.home - arrived < needed(herd.sheep.length)) {
      this.ctx.sfx('levelup');
      if (!this.ctx.talking()) this.ctx.say('dogsEnough');
    }
    this.ctx.push();
  }

  /** `left` is the time that was left once all sheep were home. */
  private close(left = 0) {
    this.stop();
    const { herd } = this;
    const all = herd.home === herd.sheep.length;
    this.stage = 'result';
    this.result = herd.home < needed(herd.sheep.length) ? 0 : !all ? 1 : left < this.total / 3 ? 2 : 3;
    this.owners.forEach((p, i) => this.brought.set(p, (this.brought.get(p) ?? 0) + herd.dogs[i].brought));
    let spoken: number;
    if (this.result) {
      this.stars.push(this.result);
      this.ctx.sfx('applause');
      const best = [...herd.dogs].sort((a, b) => b.brought - a.brought)[0];
      const star = this.ctx.players.length > 1 && best.brought * this.owners.length > herd.home * 1.4;
      spoken = star ? this.ctx.say('dogsStar', nameOf(this.owners[herd.dogs.indexOf(best)])) : this.ctx.say(all ? 'dogsAll' : 'dogsSome');
    } else {
      this.hearts--;
      this.tries++;
      this.ctx.sfx('trombone');
      spoken = this.ctx.say('dogsFailed');
    }
    this.step.after(Math.max(RESULT_MS, spoken + 600), () => {
      if (!this.hearts) this.showFinal(false);
      else if (!this.result) this.open();
      else if (this.number >= MEADOWS) this.showFinal(true);
      else this.nextMeadow();
    });
    this.ctx.push();
  }

  private showFinal(won: boolean) {
    this.stop();
    this.phase = 'final';
    this.won = won;
    this.records = this.ctx.players.filter((p) => !p.virtual && saveRecord('dogs', p.name, this.collected).beaten).map((p) => p.id);
    this.ctx.music('none');
    this.ctx.sfx(won ? 'fanfare' : 'boo');
    this.ctx.say(won ? 'dogsVictory' : 'dogsOver');
    this.ctx.push();
  }

  private get collected() {
    return this.stars.reduce((sum, s) => sum + s, 0);
  }

  protected isDone() {
    return false;
  }

  private positions(): Positions {
    const { sheep, dogs, now } = this.herd;
    return [
      ...sheep.flatMap((s) => [
        Math.round(s.x), Math.round(s.y),
        (s.scared ? WOOL.scared : 0) | (s.left ? WOOL.left : 0) | (Math.hypot(s.vx, s.vy) > 12 ? WOOL.walks : 0) | (s.home ? WOOL.home : 0) | (s.bad ? WOOL.bad : 0),
      ]),
      ...dogs.flatMap((d) => [
        Math.round(d.x), Math.round(d.y), (d.runs ? PAWS.runs : 0) | (d.left ? PAWS.left : 0) | (d.swims ? PAWS.swims : 0) | (now < d.barkUntil ? PAWS.barks : 0),
        Math.round(d.goal.x), Math.round(d.goal.y),
      ]),
    ];
  }

  private dogsOf = (player: Player) => this.owners.flatMap((p, i) => (p === player ? [i] : []));

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'final' && !this.won && action === 'retry') {
      this.hearts = HEARTS;
      this.open();
      return;
    }
    if (this.phase !== 'meadow' || this.stage !== 'play') return;
    if (action === 'bark') {
      if (this.dogsOf(player).filter((i) => this.herd.bark(i)).length) this.ctx.sfx('howl');
    } else if (action === 'run' && Array.isArray(value)) {
      const [dog, x, y] = value;
      if (this.dogsOf(player).includes(dog) && Number.isFinite(x) && Number.isFinite(y)) this.herd.send(dog, { x, y });
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'meadow' || this.stage !== 'play') return;
    for (const i of this.dogsOf(player)) this.herd.send(i, advise(this.herd, i, this.way));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      { id: 'home', label: 'All sheep go home' },
      { id: 'fail', label: 'Fail this meadow' },
      { id: 'last', label: 'Last meadow' },
      { id: 'win', label: 'Win the game' },
      { id: 'lose', label: 'Lose the game' },
    ];
  }

  dev(action: string) {
    if (this.phase !== 'meadow') {
      if (action === 'home' || action === 'fail' || this.phase === 'final') return;
      this.nextMeadow();
    }
    if (action === 'win' || action === 'lose') this.showFinal(action === 'win');
    else if (action === 'last') {
      this.number = MEADOWS - 1;
      this.nextMeadow();
    } else if (this.stage === 'play') {
      if (action === 'home') for (const s of this.herd.sheep) s.home = true;
      this.close(action === 'home' ? this.total : 0);
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'meadow' && this.stage === 'result');
  }

  private common() {
    const { id, name, pen, hedges, ponds } = this.herd.level;
    return { stage: this.stage, number: this.number, hearts: this.hearts, stars: this.result, ground: { id, name, pen, hedges, ponds } };
  }

  private get scene() {
    return `meadow-${this.number}-${this.tries - (this.result === 0 ? 1 : 0)}-${this.hearts + (this.result === 0 ? 1 : 0)}`;
  }

  private end(): DogsEnd {
    const team = this.ctx.players.map((p) => ({ id: p.id, brought: this.brought.get(p) ?? 0 })).sort((a, b) => b.brought - a.brought);
    return { won: this.won, number: this.number, stars: this.collected, team, records: this.records };
  }

  tvView(): SceneView<DogsTv | DogsEnd | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.end() };
    const { sheep, home } = this.herd;
    return {
      scene: this.scene, timer: this.finishing ? undefined : this.timer(),
      data: {
        ...this.common(), sheep: sheep.length, need: needed(sheep.length), home, dogs: this.owners.map((p) => p.id), at: this.positions(), collected: this.collected,
      },
    };
  }

  playerView(player: Player): SceneView<DogsPhone | DogsEnd | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.end() };
    const dogs = this.dogsOf(player).map((index) => ({ index, x: Math.round(this.herd.dogs[index].goal.x), y: Math.round(this.herd.dogs[index].goal.y) }));
    return {
      scene: this.scene, timer: this.finishing ? undefined : this.timer(),
      data: { ...this.common(), dogs, brought: dogs.reduce((sum, d) => sum + this.herd.dogs[d.index].brought, 0) },
    };
  }
}

/** Two easy ones, two with a bad sheep, and two that are hard. */
const newLevels = () => [1, 2, 3].flatMap((hard) => pickUnused(`dogs-levels`, shuffle(LEVELS.filter((l) => l.hard === hard)), LEVELS_EACH));

export const dogs: GameDefinition<Level[]> = {
  id: 'dogs',
  name: 'Good Dog, Bad Sheep',
  tagline: 'You are the dogs. The sheep have other plans.',
  inspiredBy: 'sheepdog trials',
  min: 1,
  max: 6,
  minutes: 8,
  party: 'together',
  tags: ['kids', 'quick'],
  intro: 'dogsIntro',
  prepare: () => ({ content: newLevels(), lines: [] }),
  create: (ctx, levels) => new DogsGame(ctx, levels),
};
