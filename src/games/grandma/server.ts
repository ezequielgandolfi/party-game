import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import {
  BLOCK_TURNS, crosses, crumbs, escapes, GADGETS, isDistrict, isShown, lives, rides, runs, SETUPS, whereabouts,
  type Gadget, type Move, type Setup, type Ticket, type Trick,
} from './chase.ts';
import { flee, hunt, lead, sniff, startsFor } from './pilot.ts';
import { REASONS, type Reason } from './reasons.ts';
import { distance, HOME, hopsFrom, steps, type Hop } from './town.ts';
import {
  BISCUIT, CATCH, CATCHER, CLOSE, FREE,
  type Chase, type Flight, type GrandmaPhone, type GrandmaTv, type Leg, type MeetPhone, type MeetTv, type News, type RecapTv,
  type Thing, type TurnView, type VolunteerPhone, type VolunteerTv,
} from './view.ts';

const FIRST_MS = 90_000;
const CHOOSE_MS = 60_000;
const VOLUNTEER_MS = 20_000;
const LEG_MS = 1000;
/** With this many players or fewer, everybody is Grandma once. */
const EVERYBODY = 4;
const roundsFor = (players: number) => (players > EVERYBODY ? 3 : players);

type Scene = 'intro' | 'volunteer' | 'meet' | 'town' | 'recap' | 'scores' | 'final';
interface Beat { news: News; ms: number; sfx?: Sfx; run?(): void }
interface Person { at: number; gadgets: Gadget[] }

const SOUNDS: Record<Ticket, Sfx> = { foot: 'creak', bus: 'ding', tram: 'tram', black: 'whoosh' };
const TICKET_LINES: Record<Ticket, LineKey> = { foot: 'grandmaFoot', bus: 'grandmaBus', tram: 'grandmaTram', black: 'grandmaBlack' };

class GrandmaGame extends TimedGame implements Game {
  private scene: Scene = 'intro';
  private round = 0;
  private rounds: number;
  private setup: Setup;
  private scores: Scoreboard;
  private grandma!: Player;
  private been = new Set<Player>();
  private answers = new Map<Player, boolean>();
  private reason!: Reason;

  private turn = 0;
  private choosing = false;
  /** Her stop. Only her own phone gets it. */
  private at = HOME;
  private known: number[] = [];
  private people = new Map<Player, Person>();
  private dog?: number;
  private things: Thing[] = [];
  private strike = false;
  private nextStrike = false;
  private tricks!: Record<Trick, number>;
  private flight?: Flight;
  private chases = new Map<Player, Chase>();
  private log: TurnView[] = [];
  private legs: Leg[] = [];
  private eaten = 0;
  private queue: Beat[] = [];
  private news?: News & { n: number };
  private count = 0;
  private shown = 0;
  private caught?: { stop: number; by?: string; dog: boolean };
  private points: Record<string, number> = {};

  constructor(ctx: GameContext, private reasons: Reason[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.rounds = roundsFor(ctx.players.length);
    this.setup = SETUPS[ctx.players.length];
  }

  private get family() {
    return this.ctx.players.filter((p) => p !== this.grandma);
  }

  private get streets() {
    const at = (kind: Thing['kind']) => this.things.filter((t) => t.kind === kind).map((t) => t.stop);
    return { blocked: at('block'), biscuits: at('biscuits'), strike: this.strike };
  }

  /** The family leads the dog in turns. */
  private get leader() {
    const here = this.family.filter((p) => p.connected);
    return this.dog && here.length ? here[(this.turn + this.round) % here.length] : undefined;
  }

  private get isShown() {
    return isShown(this.turn, this.setup.turns);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('grandmaIntro');
    this.step.hold(() => this.nextRound());
  }

  private nextRound() {
    this.stop();
    if (this.round >= this.rounds) {
      this.showFinal();
      return;
    }
    this.round++;
    this.scores.newRound();
    this.ctx.music('calm');
    const free = this.candidates();
    if (this.ctx.players.length <= EVERYBODY || free.filter((p) => p.connected).length < 2) {
      this.meet(pick(free));
      return;
    }
    this.scene = 'volunteer';
    this.answers.clear();
    this.ctx.say('grandmaVolunteer');
    this.collect(VOLUNTEER_MS + this.ctx.talking(), () => {
      const keen = this.candidates().filter((p) => this.answers.get(p));
      this.meet(pick(keen.length ? keen : this.candidates()));
    }, false);
  }

  private candidates() {
    const free = this.ctx.players.filter((p) => !this.been.has(p));
    const here = free.filter((p) => p.connected);
    return here.length ? here : free;
  }

  private meet(grandma: Player) {
    this.stop();
    this.scene = 'meet';
    this.grandma = grandma;
    this.been.add(grandma);
    this.reason = this.reasons[(this.round - 1) % this.reasons.length];
    markUsed('grandma', [this.reason]);
    this.reset();
    this.ctx.sfx('door');
    this.ctx.say('grandmaIs', nameOf(grandma));
    const said = this.ctx.say({ text: this.reason.line });
    this.step.after(Math.max(9000, said + 2500), () => this.nextTurn());
    this.ctx.push();
  }

  private reset() {
    const { family, setup } = this;
    this.turn = 0;
    this.at = HOME;
    this.known = [HOME];
    this.things = [];
    this.strike = this.nextStrike = false;
    this.tricks = { ...setup.tricks };
    this.log = [];
    this.legs = [];
    this.news = undefined;
    this.caught = undefined;
    this.eaten = 0;
    this.shown = 0;
    const starts = startsFor(HOME, family.length + (setup.dog ? 1 : 0));
    this.dog = setup.dog ? starts.pop() : undefined;
    const bag = [...shuffle(GADGETS), ...shuffle(GADGETS)];
    this.people = new Map(family.map((p, i) => {
      const mine = Array.from({ length: setup.gadgets }, (_, k) => bag[i + k * family.length]);
      // The second bag can bring the same gadget again.
      if (mine[0] === mine[1]) mine[1] = GADGETS.find((g) => g !== mine[0])!;
      return [p, { at: starts[i], gadgets: mine }];
    }));
  }

  private nextTurn() {
    this.stop();
    if (this.turn >= this.setup.turns) {
      this.escape();
      return;
    }
    this.scene = 'town';
    this.turn++;
    this.choosing = true;
    this.strike = this.nextStrike;
    this.nextStrike = false;
    this.things = this.things.flatMap((t) => (t.kind === 'biscuits' ? [t] : t.left! > 1 ? [{ ...t, left: t.left! - 1 }] : []));
    this.flight = undefined;
    this.chases.clear();
    this.news = undefined;
    this.ctx.music(this.turn > this.setup.turns - 2 ? 'race' : 'sneak');
    if (this.turn === this.setup.turns) this.ctx.say('grandmaLast');
    else if (!this.ctx.talking() && (this.turn === 1 || Math.random() < 0.6)) this.ctx.say(this.isShown ? 'grandmaSoon' : 'grandmaTurn');
    this.collect((this.turn === 1 ? FIRST_MS : CHOOSE_MS) + this.ctx.talking(), () => this.resolve());
  }

  private flightInfo() {
    return {
      at: this.at, known: this.known, streets: this.streets, tricks: this.tricks, shown: this.isShown,
      family: [...[...this.people.values()].map((p) => p.at), ...(this.dog ? [this.dog] : [])], left: this.setup.turns - this.turn + 1,
    };
  }

  private resolve() {
    this.stop();
    this.choosing = false;
    const { path, trick } = this.flight ?? flee(this.flightInfo());
    const from = this.at;
    const route = [from, ...path.map((hop) => hop.to)];
    const tickets = path.map((hop): Ticket => (trick === 'black' ? 'black' : hop.mode));
    const streets = this.streets;
    const before = this.known;
    if (trick) this.tricks[trick]--;
    this.at = route[route.length - 1];

    const moves = [...this.people].map(([p, { at }]) => {
      const { to, by } = this.chases.get(p) ?? { to: at, by: 'wait' as const };
      return { id: p.id, from: at, to, by, via: by === 'bike' ? this.via(at, to) : undefined };
    });
    const met = path.length === 1 ? moves.find((m) => crosses([m], from, path[0])) : undefined;
    const there = moves.filter((m) => m.to === this.at);
    const { leader, dog } = this;
    const run = dog ? this.dogWay(dog, (leader && this.chases.get(leader)?.dog) ?? sniff(dog, from)) : undefined;
    const bitten = run?.[run.length - 1] === this.at;
    const catcher = there.length ? pick(there).id : met?.id ?? (bitten ? leader?.id : undefined);
    const over = there.length > 0 || !!met || bitten;
    this.remember(route, path, tickets, moves);

    this.queue = [{
      news: { kind: 'ticket', tickets }, ms: tickets.length > 1 ? 3000 : 2300, sfx: SOUNDS[tickets[0]],
      run: () => {
        this.known = whereabouts(before, { tickets, streets });
        this.log.push({ tickets });
        if (trick === 'double') this.ctx.say('grandmaDouble');
        else if (!this.ctx.talking() && (trick || Math.random() < 0.55)) this.ctx.say(TICKET_LINES[tickets[0]]);
      },
    }];
    const eaten = crumbs(route, streets);
    const put = this.putThings();
    this.queue.push({
      news: { kind: 'go', moves, put, dog: run }, ms: 2000, sfx: moves.some((m) => m.by === 'tram') ? 'tram' : moves.some((m) => m.by === 'bus') ? 'ding' : 'pop',
      run: () => {
        for (const m of moves) this.people.get(this.ctx.players.find((p) => p.id === m.id)!)!.at = m.to;
        this.things.push(...put.map(({ thing, stop }): Thing => ({ kind: thing, stop, left: thing === 'block' ? BLOCK_TURNS + 1 : undefined })));
        if (run) this.dog = run[run.length - 1];
        if (!over) this.known = this.withoutDog(whereabouts(before, { tickets, streets, moves, eaten: eaten.length ? undefined : [] }));
      },
    });
    if (over) this.catchHer(this.at, catcher, !there.length && !met, !there.length && !!met);
    else {
      this.clues(before, { tickets, streets, moves, eaten });
      if (run) this.listen(run[run.length - 1]);
      this.reveal(trick === 'disguise');
    }
    this.nextBeat();
  }

  private withoutDog(known: number[]) {
    return known.filter((n) => n !== this.dog);
  }

  private dogWay(from: number, to: number) {
    return steps(from, to) < 2 ? [from, to] : [from, this.via(from, to)!, to];
  }

  private via(from: number, to: number) {
    const near = (n: number) => hopsFrom(n).filter((hop) => hop.mode === 'foot').map((hop) => hop.to);
    return near(from).find((n) => near(to).includes(n));
  }

  private remember(route: number[], path: Hop[], tickets: Ticket[], moves: (Move & { id: string })[]) {
    path.forEach((hop, i) => {
      const ends = i === path.length - 1;
      const near = ends ? moves.filter((m) => distance(m.to, hop.to) === 1).map((m) => m.id) : [];
      const left = moves.find((m) => m.from === hop.to && m.to !== hop.to)?.id;
      this.legs.push({ ...hop, from: route[i], turn: this.turn, ticket: tickets[i], near, left });
    });
  }

  private putThings() {
    return [...this.chases].flatMap(([p, { gadget }]) => {
      const person = this.people.get(p)!;
      if (!gadget) return [];
      person.gadgets = person.gadgets.filter((g) => g !== gadget);
      return gadget === 'block' || gadget === 'biscuits' ? [{ id: p.id, thing: gadget, stop: person.at }] : [];
    });
  }

  private catchHer(stop: number, by: string | undefined, dog: boolean, met: boolean) {
    this.queue.push({ news: { kind: 'hush', caught: true }, ms: 1700, sfx: 'drumroll' }, {
      news: { kind: 'caught', stop, by, dog, met }, ms: 0, sfx: 'whistle',
      run: () => {
        this.caught = { stop, by, dog };
        this.known = [stop];
        const player = this.ctx.players.find((p) => p.id === by);
        this.ctx.music('none');
        if (dog || !player) this.ctx.say('grandmaDogCaught');
        else this.ctx.say(met ? 'grandmaMet' : 'grandmaCaught', nameOf(player));
      },
    });
  }

  private clues(before: number[], found: { tickets: Ticket[]; streets: GrandmaGame['streets']; moves: Move[]; eaten: number[] }) {
    if (found.eaten.length) this.queue.push({
      news: { kind: 'crumbs', stops: found.eaten }, ms: 3000, sfx: 'chomp',
      run: () => {
        this.eaten += found.eaten.length;
        this.things = this.things.filter((t) => t.kind !== 'biscuits' || !found.eaten.includes(t.stop));
        this.known = this.withoutDog(whereabouts(before, found));
        this.ctx.say('grandmaCrumbs');
      },
    });
    for (const [p, { gadget, district }] of this.chases) {
      if (gadget === 'neighbour' && district) {
        const yes = lives(this.at, district);
        this.queue.push({
          news: { kind: 'neighbour', id: p.id, district, yes }, ms: 3200, sfx: yes ? 'good' : 'beep',
          run: () => {
            this.known = this.known.filter((n) => lives(n, district) === yes);
            if (!this.ctx.talking()) this.ctx.say(yes ? 'grandmaYes' : 'grandmaNo');
          },
        });
      }
      if (gadget === 'strike') this.queue.push({
        news: { kind: 'strike', id: p.id }, ms: 2600, sfx: 'clang',
        run: () => {
          this.nextStrike = true;
          this.ctx.say('grandmaStrike');
        },
      });
    }
  }

  /** The dog barks when she is one stop away from him on foot. */
  private listen(dog: number) {
    const near = (n: number) => steps(dog, n) === 1;
    const barks = near(this.at);
    this.queue.push({
      news: { kind: 'dog', barks }, ms: barks ? 2400 : 1500, sfx: barks ? 'stomp' : 'sniff',
      run: () => {
        this.known = this.known.filter((n) => near(n) === barks);
        if (barks) this.ctx.say('grandmaBark');
        else if (!this.ctx.talking() && Math.random() < 0.3) this.ctx.say('grandmaDog');
      },
    });
  }

  private reveal(disguised: boolean) {
    if (!this.isShown) return;
    this.queue.push({ news: { kind: 'hush', caught: false }, ms: 1500, sfx: 'drumroll' });
    const [near] = this.legs[this.legs.length - 1].near;
    const news: News & { kind: 'seen' } = { kind: 'seen', stops: [this.at], near: disguised ? undefined : near };
    this.queue.push({
      news, ms: 4200, sfx: 'truth',
      run: () => {
        if (disguised) news.stops = [this.at, ...shuffle(this.known.filter((n) => n !== this.at)).slice(0, 2)];
        news.stops.sort((a, b) => a - b);
        this.known = news.stops;
        this.log[this.log.length - 1].seen = this.known;
        const player = this.ctx.players.find((p) => p.id === news.near);
        if (disguised) this.ctx.say('grandmaDisguise');
        else if (player) this.ctx.say('grandmaClose', nameOf(player));
        else this.ctx.say('grandmaSeen');
      },
    });
  }

  private nextBeat() {
    const beat = this.queue.shift();
    if (!beat) {
      if (this.caught) this.step.after(this.ctx.talking() + 2800, () => this.recap());
      else if (this.ctx.talking()) this.step.after(this.ctx.talking() + 200, () => this.nextTurn());
      else this.nextTurn();
      return;
    }
    beat.run?.();
    this.news = { ...beat.news, n: ++this.count };
    if (beat.sfx) this.ctx.sfx(beat.sfx);
    this.step.after(beat.ms, () => this.nextBeat());
    this.ctx.push();
  }

  private escape() {
    this.news = { kind: 'free', n: ++this.count };
    this.choosing = false;
    this.ctx.music('none');
    this.ctx.sfx('applause');
    this.step.after(this.ctx.say('grandmaFree') + 2500, () => this.recap());
    this.ctx.push();
  }

  /** Her whole way, one part after the other. */
  private recap() {
    this.stop();
    this.scene = 'recap';
    this.shown = 0;
    this.award();
    this.ctx.music('sneak');
    this.ctx.say('grandmaRecap');
    this.step.after(2500, () => this.nextLeg());
    this.ctx.push();
  }

  private nextLeg() {
    if (this.shown >= this.legs.length) {
      this.shown = this.legs.length + 1;
      this.ctx.sfx(this.caught ? 'whistle' : 'fanfare');
      this.step.after(7000 + this.ctx.talking(), () => this.showScores());
      this.ctx.push();
      return;
    }
    const leg = this.legs[this.shown++];
    this.ctx.sfx(leg.near.length || leg.left ? 'pop' : SOUNDS[leg.mode]);
    this.step.after(LEG_MS + (leg.near.length || leg.left ? 900 : 0), () => this.nextLeg());
    this.ctx.push();
  }

  private award() {
    const { grandma, family, caught, setup } = this;
    this.points = {};
    const give = (p: Player, points: number) => {
      this.points[p.id] = points;
      this.scores.award(p, points);
    };
    give(grandma, (caught ? this.turn - 1 : setup.turns + FREE) + this.eaten * BISCUIT);
    const close = (p: Player) => CLOSE * this.legs.filter((leg) => leg.near.includes(p.id)).length;
    for (const p of family) give(p, close(p) + (caught ? CATCH + setup.turns - this.turn + (caught.by === p.id ? CATCHER : 0) : 0));
  }

  private showScores() {
    this.stop();
    if (this.round >= this.rounds) {
      this.showFinal();
      return;
    }
    this.scene = 'scores';
    this.ctx.music('calm');
    this.ctx.sfx('good');
    this.step.after(7000, () => this.nextRound());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.scene = 'final';
    this.scores.finale(this.ctx, this.step, 'grandmaWinner', 'grandmaLoser');
  }

  protected isDone(player: Player) {
    if (this.scene === 'volunteer') return !this.candidates().includes(player) || this.answers.has(player);
    if (!this.choosing) return true;
    return player === this.grandma ? !!this.flight : this.chases.has(player);
  }

  private readFlight(value: any): Flight | undefined {
    const { path, trick } = value ?? {};
    if (trick !== undefined && (typeof trick !== 'string' || !((this.tricks as Record<string, number>)[trick] > 0))) return;
    if (trick === 'disguise' && !this.isShown) return;
    if (!Array.isArray(path) || path.length !== (trick === 'double' ? 2 : 1)) return;
    const real: Hop[] = [];
    let at = this.at;
    for (const wanted of path) {
      const hop = escapes(at, this.streets).find((o) => o.to === wanted?.to && o.mode === wanted?.mode);
      if (!hop) return;
      real.push(hop);
      at = hop.to;
    }
    return { path: real, trick };
  }

  private readChase(player: Player, value: any): Chase | undefined {
    const { to, by, gadget, district, dog } = value ?? {};
    const { at, gadgets } = this.people.get(player)!;
    if (gadget !== undefined && !gadgets.includes(gadget)) return;
    if ((by === 'bike') !== (gadget === 'bike') || (gadget === 'neighbour') !== isDistrict(district)) return;
    if (dog !== undefined && (player !== this.leader || !runs(this.dog!).includes(dog))) return;
    const fine = by === 'wait' ? to === at : by === 'bike' ? rides(at).includes(to) : hopsFrom(at).some((hop) => hop.to === to && hop.mode === by);
    return fine ? { to, by, gadget, district, dog } : undefined;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.scene === 'volunteer' && action === 'answer' && typeof value === 'boolean') {
      if (this.isDone(player)) return;
      this.answers.set(player, value);
      this.submitted();
      return;
    }
    if (this.scene !== 'town' || !this.choosing || !this.timer()) return;
    if (action === 'undo') {
      if (player === this.grandma) this.flight = undefined;
      else this.chases.delete(player);
      this.ctx.push();
      return;
    }
    if (action !== 'go' || this.isDone(player)) return;
    if (player === this.grandma) {
      this.flight = this.readFlight(value);
      // Without a sound, so that nobody hears how fast she was.
      if (this.flight) {
        this.ctx.push();
        this.advance();
      }
      return;
    }
    const chase = this.readChase(player, value);
    if (!chase) return;
    this.chases.set(player, chase);
    this.submitted();
  }

  autoplay(player: Player) {
    if (this.isDone(player) || Math.random() > 0.2) return;
    if (this.scene === 'volunteer') {
      this.action(player, 'answer', Math.random() < 0.5);
      return;
    }
    if (this.scene !== 'town') return;
    if (player === this.grandma) {
      this.action(player, 'go', flee(this.flightInfo()));
      return;
    }
    const { at, gadgets } = this.people.get(player)!;
    const taken = [...this.chases.values()].flatMap((c) => [c.to, ...(c.dog ? [c.dog] : [])]);
    const plan = { at, gadgets, known: this.known, streets: this.streets, taken, left: this.setup.turns - this.turn + 1 };
    const { move, gadget, district } = hunt(plan);
    const dog = player === this.leader ? lead(this.dog!, { ...plan, taken: [...taken, move.to] }) : undefined;
    this.action(player, 'go', { to: move.to, by: move.by, gadget, district, dog });
  }

  devActions(): DevAction[] {
    if (this.scene === 'final') return [];
    return [
      ...(this.scene === 'town' && this.choosing ? [
        { id: 'catch', label: 'Catches Grandma', player: true },
        { id: 'reveal', label: 'Jump to the next reveal' },
        { id: 'free', label: 'Grandma escapes' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.scene === 'final') return;
    if (action === 'game' && player) {
      this.scores.putFirst(player, 1);
      this.showFinal();
      return;
    }
    if (this.scene !== 'town' || !this.choosing) return;
    if (action === 'free') this.escape();
    if (action === 'reveal') {
      do this.turn++; while (!this.isShown && this.turn < this.setup.turns);
      this.resolve();
    }
    if (action === 'catch' && player && player !== this.grandma) {
      this.stop();
      this.choosing = false;
      this.people.get(player)!.at = this.at;
      this.catchHer(this.at, player.id, false, false);
      this.nextBeat();
    }
  }

  canSkip() {
    return this.scene === 'intro' || this.scene === 'meet' || this.scene === 'recap';
  }

  skip() {
    if (this.scene === 'recap') this.showScores();
    else super.skip();
  }

  private relatives() {
    return [...this.people].map(([p, { at, gadgets }]) => ({ id: p.id, at, gadgets, ready: this.chases.has(p) }));
  }

  private town() {
    const { turn, setup, grandma, known, dog, things, strike } = this;
    return { turn, turns: setup.turns, grandma: grandma.id, known, dog, leader: this.leader?.id, things, strike, phase: this.choosing ? 'choose' as const : 'move' as const };
  }

  tvView(): SceneView {
    const { round, rounds } = this;
    switch (this.scene) {
      case 'intro': return { scene: 'intro', data: {} };
      case 'final': return { scene: 'final', data: this.scores.tv() };
      case 'scores': return { scene: `scores-${round}`, data: this.scores.tv() };
      case 'volunteer': return {
        scene: `volunteer-${round}`, timer: this.timer(),
        data: { round, rounds, candidates: this.candidates().map((p) => p.id), answered: [...this.answers.keys()].map((p) => p.id) } satisfies VolunteerTv,
      };
      case 'meet': return {
        scene: `meet-${round}`,
        data: { round, rounds, grandma: this.grandma.id, reason: this.reason.id, family: this.relatives(), setup: this.setup } satisfies MeetTv,
      };
      case 'recap': return {
        scene: `recap-${round}`,
        data: {
          grandma: this.grandma.id, reason: this.reason.id, legs: this.legs, shown: Math.min(this.shown, this.legs.length),
          done: this.shown > this.legs.length, caught: this.caught, family: this.relatives().map(({ id, at }) => ({ id, at })), dog: this.dog, points: this.points,
        } satisfies RecapTv,
      };
      default: return {
        scene: `town-${round}`, timer: this.timer(),
        data: {
          ...this.town(), round, rounds, reason: this.reason.id, family: this.relatives(), log: this.log, tricks: this.tricks, news: this.news,
        } satisfies GrandmaTv,
      };
    }
  }

  playerView(player: Player): SceneView {
    const { round } = this;
    const mine = player === this.grandma;
    switch (this.scene) {
      case 'intro': return { scene: 'intro', data: {} };
      case 'final': return { scene: 'final', data: this.scores.phone(player) };
      case 'scores': return { scene: `scores-${round}`, data: this.scores.phone(player) };
      case 'recap': return { scene: `recap-${round}`, data: { points: this.points[player.id] ?? 0 } };
      case 'volunteer': return {
        scene: `volunteer-${round}`, timer: this.timer(),
        data: { candidate: this.candidates().includes(player), answer: this.answers.get(player) } satisfies VolunteerPhone,
      };
      case 'meet': return {
        scene: `meet-${round}`,
        data: { role: mine ? 'grandma' : 'family', name: this.grandma.name, gadgets: this.people.get(player)?.gadgets } satisfies MeetPhone,
      };
      default: return {
        scene: `town-${round}`, timer: this.timer(),
        data: {
          ...this.town(), role: mine ? 'grandma' : 'family', shows: this.isShown, family: this.relatives().map(({ id, at }) => ({ id, at })),
          at: mine ? this.at : this.people.get(player)!.at,
          ...(mine ? { tricks: this.tricks, flight: this.flight } : {
            gadgets: this.people.get(player)!.gadgets, chase: this.chases.get(player),
            plans: [...this.chases].filter(([p]) => p !== player).map(([p, { to, dog }]) => ({ id: p.id, to, dog })),
          }),
          news: this.news?.kind,
        } satisfies GrandmaPhone,
      };
    }
  }
}

export const grandma: GameDefinition<Reason[]> = {
  id: 'grandma',
  name: 'Where Is Grandma?',
  tagline: 'She has a bus pass and no regrets.',
  inspiredBy: 'Scotland Yard',
  min: 3,
  max: 6,
  minutes: 15,
  party: 'one',
  tags: ['kids', 'hide', 'board'],
  intro: 'grandmaIntro',
  lines: REASONS.map((r) => r.line),
  prepare: () => {
    const content = pickUnused('grandma', REASONS, EVERYBODY);
    return { content, lines: content.map((r) => r.line) };
  },
  create: (ctx, reasons) => new GrandmaGame(ctx, reasons),
};
