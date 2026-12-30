import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { advise, Chase, TICK_MS, type Event } from './chase.ts';
import { indexOf, START } from './maze.ts';
import { LIVES, MOST_LIVES, NEW_LIFE, POINTS, ROOMS, type CrumbsPhone, type CrumbsTv, type FindId } from './view.ts';

const READY_MS = 1800;
const CAUGHT_MS = 2200;
const CLEAN_MS = 3000;
const ALMOST = 25;
const BREATH_MS = 400;

const some = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;

class CrumbsGame implements Game {
  private phase: 'intro' | 'room' | 'final' = 'intro';
  private stage: CrumbsTv['stage'] = 'ready';
  private number = 0;
  private lives = LIVES;
  private chase!: Chase;
  private found: FindId[] = [];
  private cats = 0;
  private cleaned = 0;
  private bites = 0;
  private hinted = false;
  private step: Step;
  private ticker?: number;
  private board: Scoreboard;
  private ending: Ending;

  constructor(private ctx: GameContext) {
    this.step = new Step(ctx.clock);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'crumbs');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('crumbsIntro');
    this.step.hold(() => this.nextRoom());
  }

  private nextRoom() {
    const score = this.chase?.score ?? 0;
    this.phase = 'room';
    this.number++;
    this.chase = new Chase(this.number);
    this.chase.score = score;
    this.hinted = false;
    this.ticker ??= this.ctx.clock.setInterval(() => this.tick(), TICK_MS);
    this.ctx.music('sneak');
    this.ready(this.ctx.say('crumbsRoom'));
  }

  private ready(spoken = 0) {
    this.stage = 'ready';
    this.ctx.sfx('meow');
    this.step.after(Math.max(READY_MS, spoken + BREATH_MS), () => this.play());
    this.ctx.push();
  }

  private play() {
    this.stage = 'play';
    this.ctx.buzz(this.ctx.players[0], 100);
    this.ctx.push();
  }

  private tick() {
    if (this.stage !== 'play') return;
    const { chase } = this;
    const before = { find: chase.find, score: chase.score };
    const events = chase.tick();
    this.ctx.stream(chase.frame());
    for (const event of events) this.react(event);
    if (Math.floor(chase.score / NEW_LIFE) > Math.floor(before.score / NEW_LIFE)) this.newLife();
    if (chase.find !== before.find && this.stage === 'play') this.ctx.push();
  }

  private remark(line: LineKey) {
    if (!this.ctx.talking()) this.ctx.say(line);
  }

  private react(event: Event) {
    const { ctx, chase } = this;
    if (event.type === 'crumb') {
      if (this.bites++ % 2 === 0) ctx.sfx('nibble');
      if (chase.crumbs.size === ALMOST && !this.hinted) {
        this.hinted = true;
        this.remark('crumbsAlmost');
      }
    } else if (event.type === 'battery') ctx.sfx('levelup');
    else if (event.type === 'appears') ctx.sfx('ding');
    else if (event.type === 'cat') {
      this.cats++;
      ctx.sfx('slurp');
      ctx.buzz(ctx.players[0], 80);
      if (event.count === 4) this.remark('crumbsFeast');
      else if (event.count === 1) this.remark('crumbsCat');
    } else if (event.type === 'find') {
      this.found.push(event.id);
      ctx.sfx('coin');
      this.remark('crumbsFind');
    } else if (event.type === 'caught') this.caught();
    else this.clean();
  }

  private newLife() {
    if (this.lives >= MOST_LIVES || this.stage === 'caught') return;
    this.lives++;
    this.ctx.sfx('truth');
    this.remark('crumbsLife');
    this.ctx.push();
  }

  private caught() {
    this.stage = 'caught';
    this.lives--;
    this.ctx.sfx('hiss');
    this.ctx.buzz(this.ctx.players[0], 400);
    const spoken = this.ctx.say(!this.lives ? 'crumbsOver' : this.lives === 1 ? 'crumbsLast' : 'crumbsCaught');
    this.step.after(Math.max(CAUGHT_MS, spoken + BREATH_MS), () => {
      if (!this.lives) this.showFinal();
      else {
        this.chase.place();
        this.ready();
      }
    });
    this.ctx.push();
  }

  private clean() {
    this.stage = 'clean';
    this.cleaned++;
    this.chase.score += POINTS.clean;
    this.ctx.sfx('applause');
    this.step.after(Math.max(CLEAN_MS, this.ctx.say('crumbsClean') + BREATH_MS), () => this.nextRoom());
    this.ctx.push();
  }

  private showFinal() {
    this.dispose();
    this.phase = 'final';
    this.board.award(this.ctx.players[0], this.chase.score);
    this.ending.start(this.step, { winner: 'crumbsRecord', loser: 'crumbsOver', record: 'crumbsRecord', alone: 'crumbsAloneEnd' }, () =>
      `cleaned ${some(this.cleaned, 'room')} and sucked up ${some(this.cats, 'cat')}`);
  }

  action(_player: Player, action: string, value: unknown) {
    if (action !== 'steer' || this.phase !== 'room' || (this.stage !== 'ready' && this.stage !== 'play')) return;
    if (value === 0 || value === 1 || value === 2 || value === 3) this.chase.steer(value);
  }

  presence() {}

  autoplay(player: Player) {
    if (this.phase === 'room' && this.stage === 'play') this.action(player, 'steer', advise(this.chase));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'room' || this.stage !== 'play') return [];
    return [
      { id: 'clean', label: 'Clean this room' },
      { id: 'almost', label: '3 crumbs left' },
      { id: 'battery', label: 'Battery' },
      { id: 'find', label: 'Lost thing' },
      { id: 'caught', label: 'Get caught' },
      { id: 'last', label: 'Last life' },
      { id: 'hard', label: 'Room 8' },
    ];
  }

  dev(action: string) {
    if (this.phase !== 'room' || this.stage !== 'play') return;
    const { chase } = this;
    if (action === 'clean') this.clean();
    else if (action === 'caught') this.caught();
    else if (action === 'battery') this.react(chase.charge());
    else if (action === 'find') chase.drop();
    else if (action === 'last') this.lives = 1;
    else if (action === 'almost') {
      const near = [...chase.crumbs].sort((a, b) => Math.abs(a - indexOf(START)) - Math.abs(b - indexOf(START)));
      near.slice(3).forEach((index) => chase.crumbs.delete(index));
      chase.batteries.clear();
    } else if (action === 'hard') {
      this.number = 7;
      this.nextRoom();
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'room' && this.stage === 'clean');
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.step.cancel();
    this.ctx.clock.clear(this.ticker);
  }

  private round(): CrumbsPhone {
    return { stage: this.stage, number: this.number, room: ROOMS[(this.number - 1) % ROOMS.length].name, lives: this.lives };
  }

  private scene(room: () => CrumbsTv | CrumbsPhone, final: () => FinalTv | FinalPhone): SceneView {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: final() };
    return { scene: `room-${this.number}`, data: room() };
  }

  tvView() {
    return this.scene(() => {
      const { maze, crumbs, batteries, find } = this.chase;
      return {
        ...this.round(), walls: maze.walls, tunnels: maze.tunnels, crumbs: [...crumbs], batteries: [...batteries],
        find, found: this.found, frame: this.chase.frame(),
      };
    }, () => this.ending.tv());
  }

  playerView(player: Player) {
    return this.scene(() => this.round(), () => this.ending.phone(player));
  }
}

export const crumbs: GameDefinition<undefined> = {
  id: 'crumbs',
  name: 'Crumbs!',
  tagline: 'You are a vacuum cleaner. The cats are awake.',
  inspiredBy: 'Pac-Man',
  min: 1,
  max: 1,
  minutes: 10,
  party: 'solo',
  tags: ['kids', 'quick'],
  intro: 'crumbsIntro',
  create: (ctx) => new CrumbsGame(ctx),
};
