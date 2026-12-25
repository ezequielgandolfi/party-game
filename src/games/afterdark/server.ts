import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { beside, distance, lightsAhead, litBy, newFloor, nextOf, sneak, walkOn, wayTo, type Floor, type Guard } from './museum.ts';
import {
  CARRY_POINTS, FLOORS, GADGETS, heartsFor, PAINTING_POINTS, ROUND_POINTS, RUN, STEP_MS, SWITCH_POINTS, WALK_MS, type Gadget, type MuseumPhone, type MuseumTv, type MuseumView, type ThiefView,
} from './view.ts';

const PLAN_MS = 60_000;
const SKATES = 3;

interface Thief {
  at: number;
  plan?: ThiefView['plan'];
  ready: boolean;
  gadgets: Gadget[];
  switches: number;
  seen: number;
}

export const guardsOn = (floor: number, thieves: number) => (floor === 1 ? (thieves > 2 ? 2 : 1) : floor);
/** Enough for the way that was found, and some mistakes. */
export const roundsFor = (solution: number[][]) => Math.ceil(solution[0].length * 1.35) + 1;

class MuseumGame extends TimedGame implements Game {
  private phase: 'intro' | 'floor' | 'final' = 'intro';
  private stage: MuseumView['stage'] = 'plan';
  private number = 0;
  private floor!: Floor;
  private guards: Guard[] = [];
  private off = new Set<number>();
  private painting: MuseumView['painting'] = { room: 0 };
  private alarm = false;
  private hearts: number;
  private roundsLeft = 0;
  private stolen = 0;
  private act?: MuseumTv['act'];
  private thieves = new Map<Player, Thief>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.hearts = heartsFor(ctx.players.length);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'afterdark');
    for (const p of ctx.players) this.thieves.set(p, { at: 0, ready: false, gadgets: [], switches: 0, seen: 0 });
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('afterdarkIntro');
    this.step.hold(() => this.nextFloor());
  }

  private nextFloor() {
    const { players } = this.ctx;
    this.phase = 'floor';
    this.number++;
    this.floor = newFloor(guardsOn(this.number, players.length), players.length + 1, players.length);
    this.guards = this.floor.guards;
    this.painting = { room: this.floor.painting };
    this.off.clear();
    this.alarm = false;
    this.roundsLeft = roundsFor(this.floor.solution);
    const gadgets = shuffle(Object.keys(GADGETS) as Gadget[]);
    players.forEach((p, i) => Object.assign(this.thieves.get(p)!, { at: this.floor.lift, gadgets: players.length === 1 ? gadgets.slice(0, 2) : [gadgets[i]] }));
    this.board.newRound();
    this.ctx.music('sneak');
    this.ctx.sfx('lift');
    this.ctx.say(this.number === FLOORS ? 'afterdarkLast' : 'afterdarkFloor');
    this.plan();
  }

  private plan() {
    this.stage = 'plan';
    this.act = undefined;
    for (const t of this.thieves.values()) Object.assign(t, { plan: undefined, ready: false });
    this.collectCalmly(PLAN_MS, () => {
      const [alone, ...others] = this.thieves.values();
      if (!others.length && !alone.ready) this.showFinal();
      else this.move();
    });
  }

  protected isDone(player: Player) {
    return this.thieves.get(player)!.ready;
  }

  private get speed() {
    return this.alarm ? 2 : 1;
  }

  private lit() {
    return litBy(this.floor.doors, this.floor.lift, this.guards);
  }

  /** Where a player can go with that gadget, or on foot. */
  private reach(from: number, gadget?: Gadget): number[] {
    const { doors } = this.floor;
    const rooms = doors.map((_, i) => i);
    if (gadget === 'box') return [];
    if (gadget === 'duck') return rooms.filter((r) => r !== from);
    if (gadget === 'drill') return [0, 1, 2, 3].flatMap((side) => (doors[from] & (1 << side) ? [] : beside(from, side) ?? []));
    return rooms.filter((r) => distance(doors, from, r) <= (gadget ? SKATES : RUN));
  }

  action(player: Player, action: string, value: unknown) {
    const thief = this.thieves.get(player);
    if (!thief || this.phase !== 'floor' || this.stage !== 'plan' || !this.collecting || thief.ready) return;
    if (action === 'go') this.choose(thief, value as { to: number; gadget?: Gadget });
    else if (action === 'ready') {
      thief.ready = true;
      this.submitted();
    }
  }

  private choose(thief: Thief, { to, gadget }: { to: number; gadget?: Gadget }) {
    if (gadget && !thief.gadgets.includes(gadget)) return;
    if (gadget !== 'box' && !this.reach(thief.at, gadget).includes(to)) return;
    const loud = gadget === 'duck' || (!gadget && distance(this.floor.doors, thief.at, to) > 1);
    thief.plan = { to: gadget === 'box' ? thief.at : to, gadget, loud };
    this.ctx.sfx('click');
    this.ctx.push();
  }

  /** The thieves walk first, then the guards. Whoever is in the light at any moment is seen. */
  private move() {
    this.stop();
    const { doors, lift } = this.floor;
    const lit = this.lit();
    const act: NonNullable<MuseumTv['act']> = { thieves: [], guards: [], lights: [[...lit]], seen: [], noises: [] };
    const hidden = new Set<Thief>();
    const caught = (player: Player, room: number, step: number) => {
      if (room !== lift && !act.seen.some((s) => s.id === player.id)) act.seen.push({ id: player.id, room, step });
    };
    for (const [player, thief] of this.thieves) {
      if (!player.connected && this.painting.by === player.id) this.painting = { room: thief.at };
      const { plan } = thief;
      const gadget = plan?.gadget;
      if (gadget) thief.gadgets = thief.gadgets.filter((g) => g !== gadget);
      if (gadget === 'box') hidden.add(thief);
      const path = !plan || gadget === 'box' || gadget === 'duck' ? [] : gadget === 'drill' ? [plan.to] : wayTo(doors, thief.at, plan.to, lit);
      const light = hidden.has(thief) ? -1 : (path.length ? path : [thief.at]).findIndex((r) => lit.has(r));
      if (light >= 0) {
        path.splice(light + 1);
        caught(player, path[light] ?? thief.at, 0);
      }
      if (plan?.loud) act.noises.push(gadget === 'duck' ? plan.to : path[path.length - 1]);
      act.thieves.push({ id: player.id, path: [thief.at, ...path] });
      thief.at = path[path.length - 1] ?? thief.at;
    }
    this.hear(act.noises);
    act.guards = this.guards.map((g) => [g.at]);
    for (let step = 1; step <= this.speed; step++) {
      this.guards = this.guards.map((g) => walkOn(doors, g));
      this.guards.forEach((g, i) => act.guards[i].push(g.at));
      const now = this.lit();
      act.lights.push([...now]);
      for (const [player, thief] of this.thieves) if (!hidden.has(thief) && now.has(thief.at)) caught(player, thief.at, step);
    }
    this.act = act;
    this.stage = 'act';
    this.ctx.sfx(act.noises.length ? 'creak' : 'whoosh');
    this.step.after(WALK_MS + this.speed * STEP_MS + (act.seen.length ? 1500 : 500), () => this.settle(act));
    this.ctx.push();
  }

  /** Each noise brings the nearest guard who isn't on his way to another one of this round. */
  private hear(noises: number[]) {
    const busy = new Set<Guard>();
    for (const room of noises) {
      const [nearest] = this.guards.filter((g) => !busy.has(g)).sort((a, b) => distance(this.floor.doors, a.at, room) - distance(this.floor.doors, b.at, room));
      if (!nearest) return;
      const alerted = { ...nearest, goal: room };
      busy.add(alerted);
      this.guards = this.guards.map((g) => (g === nearest ? alerted : g));
    }
  }

  private settle({ seen }: NonNullable<MuseumTv['act']>) {
    const { lift, switches } = this.floor;
    for (const [player, thief] of this.thieves) {
      if (seen.some((s) => s.id === player.id)) this.sendBack(player, thief);
      else if (switches.includes(thief.at) && !this.off.has(thief.at)) this.switchOff(player, thief);
    }
    this.roundsLeft--;
    this.takePainting();
    const { by } = this.painting;
    if (by && this.ctx.players.every((p) => this.thieves.get(p)!.at === lift || !p.connected)) return this.close('out');
    if (this.hearts <= 0) return this.close('caught');
    if (this.roundsLeft <= 0) return this.close('late');
    const [first] = seen;
    if (first) this.ctx.say('afterdarkSeen', nameOf(this.ctx.players.find((p) => p.id === first.id)!));
    this.plan();
  }

  private sendBack(player: Player, thief: Thief) {
    if (this.painting.by === player.id) this.painting = { room: thief.at };
    thief.at = this.floor.lift;
    thief.seen++;
    this.hearts--;
    this.ctx.sfx('damage');
    this.ctx.buzz(player, 400);
  }

  private switchOff(player: Player, thief: Thief) {
    this.off.add(thief.at);
    thief.switches++;
    this.board.award(player, SWITCH_POINTS);
    this.ctx.sfx('latch');
    if (this.off.size === this.floor.switches.length) this.ctx.say('afterdarkOff');
    else if (!this.ctx.talking()) this.ctx.say('afterdarkSwitch', nameOf(player));
  }

  private takePainting() {
    if (this.painting.by || this.off.size < this.floor.switches.length) return;
    const player = this.ctx.players.find((p) => this.thieves.get(p)!.at === this.painting.room);
    if (!player) return;
    this.painting = { room: this.painting.room, by: player.id };
    this.ctx.sfx('alarm');
    if (this.alarm) return;
    this.alarm = true;
    this.board.award(player, CARRY_POINTS);
    this.ctx.music('tense');
    this.ctx.say('afterdarkAlarm');
  }

  private close(stage: 'out' | 'late' | 'caught') {
    this.stop();
    this.stage = stage;
    this.act = undefined;
    this.ctx.music('none');
    if (stage === 'out') {
      this.stolen++;
      this.hearts = Math.min(heartsFor(this.ctx.players.length), this.hearts + 1);
      for (const p of this.ctx.players) this.board.award(p, PAINTING_POINTS + ROUND_POINTS * this.roundsLeft);
      this.ctx.sfx('levelup');
    } else {
      if (stage === 'late') this.hearts--;
      this.ctx.sfx('trombone');
    }
    const line: LineKey = stage === 'out' ? 'afterdarkOut' : stage === 'late' ? 'afterdarkLate' : 'afterdarkCaught';
    this.step.after(Math.max(4500, this.ctx.say(line) + 500), () => (this.hearts <= 0 || this.number >= FLOORS ? this.showFinal() : this.nextFloor()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'afterdarkWinner', loser: 'afterdarkLoser', record: 'afterdarkRecord', alone: 'afterdarkAloneEnd' }, (p) => {
      const { switches, seen } = this.thieves.get(p)!;
      return `helped to steal ${this.stolen} of ${FLOORS} paintings, turned off ${switches} ${switches === 1 ? 'switch' : 'switches'} and met ${seen || 'no'} ${seen === 1 ? 'guard' : 'guards'}`;
    });
  }

  autoplay(player: Player) {
    const thief = this.thieves.get(player)!;
    if (this.phase !== 'floor' || this.stage !== 'plan' || !this.collecting || thief.ready || Math.random() < 0.3) return;
    if (!thief.plan) {
      const to = this.advice(player, thief);
      if (to !== undefined && to !== thief.at) return this.action(player, 'go', { to });
    }
    this.action(player, 'ready', undefined);
  }

  /** The next room on a silent way to whatever this thief should do now. */
  private advice(player: Player, thief: Thief): number | undefined {
    const { doors, lift, switches } = this.floor;
    const lights = lightsAhead(doors, lift, this.guards, this.speed, 24);
    const left = switches.filter((s) => !this.off.has(s));
    const alone = this.ctx.players.length === 1;
    const goals = this.painting.by ? [lift] : left.length ? left : [this.painting.room];
    const wanted = goals.map((goal) => ({ goal, way: sneak(doors, thief.at, [goal], lights) ?? Array(30).fill(thief.at) }))
      .sort((a, b) => a.way.length - b.way.length);
    const mine = left.length && !alone ? wanted[this.ctx.players.indexOf(player) % wanted.length] : wanted[0];
    if (Math.random() < 0.03) return this.reach(thief.at)[0];
    return mine.way.length === 30 ? sneak(doors, thief.at, [], lights)?.[0] : mine.way[0];
  }

  devActions(): DevAction[] {
    if (this.phase !== 'floor' || this.stage !== 'plan') return [];
    return [
      { id: 'switches', label: 'Turn off the switches' }, { id: 'painting', label: 'Takes the painting', player: true }, { id: 'seen', label: 'Is seen', player: true },
      { id: 'out', label: 'Everybody gets out' }, { id: 'last', label: 'Last floor' }, { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'floor' || this.stage !== 'plan') return;
    const thief = player && this.thieves.get(player);
    if (action === 'last') {
      this.number = FLOORS - 1;
      return this.nextFloor();
    }
    if (action === 'out') return this.close('out');
    if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      return this.showFinal();
    }
    if (action === 'switches' || action === 'painting') this.floor.switches.forEach((s) => this.off.add(s));
    if (action === 'painting' && thief) {
      thief.at = this.painting.room;
      this.takePainting();
    } else if (action === 'seen' && thief) this.sendBack(player, thief);
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): MuseumView {
    const { doors, lift, switches } = this.floor;
    const thieves = this.ctx.players.map((p) => {
      const { at, plan, ready, gadgets } = this.thieves.get(p)!;
      return { id: p.id, at, plan, ready, gadgets, score: this.board.of(p) };
    });
    return {
      stage: this.stage, floor: this.number, doors, lift, switches: switches.map((room) => ({ room, off: this.off.has(room) })), painting: this.painting,
      guards: this.guards.map((g) => ({ at: g.at, next: nextOf(doors, g), route: g.route, goal: g.goal })),
      danger: [...lightsAhead(doors, lift, this.guards, this.speed, 1)[0]], thieves, hearts: this.hearts, roundsLeft: this.roundsLeft, alarm: this.alarm,
    };
  }

  tvView(): SceneView<MuseumTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: `floor-${this.number}`, timer: this.timer(), data: { ...this.view(), act: this.act } };
  }

  playerView(player: Player): SceneView<MuseumPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const { at, gadgets } = this.thieves.get(player)!;
    const planning = this.stage === 'plan';
    const reach = planning ? Object.fromEntries(this.reach(at).map((r) => [r, distance(this.floor.doors, at, r)])) : {};
    return {
      scene: `floor-${this.number}`, timer: this.timer(),
      data: { ...this.view(), me: player.id, reach, drill: gadgets.includes('drill') ? this.reach(at, 'drill') : [], skates: gadgets.includes('skates') ? this.reach(at, 'skates') : [] },
    };
  }
}

export const afterdark: GameDefinition<undefined> = {
  id: 'afterdark',
  name: 'Museum After Dark',
  tagline: 'The guards always walk the same way. You do not have to.',
  inspiredBy: 'Burgle Bros.',
  min: 1,
  max: 4,
  minutes: 18,
  party: 'together',
  tags: ['kids', 'hide', 'board'],
  intro: 'afterdarkIntro',
  create: (ctx) => new MuseumGame(ctx),
};
