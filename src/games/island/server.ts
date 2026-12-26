import type { LineKey } from '../../narration/lines.ts';
import { Accusation, NOBODY } from '../../server/accusation.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import {
  DEEDS, fish, FIRST_VOTE, HAND, ITEMS, LOGS, logs, MOST_LOGS, places, POINTS, SNAKES, WATER, WEATHER_NAMES,
  type Bag, type Deed, type Goal, type IslandPhone, type IslandTv, type IslandVotePhone, type IslandVoteTv, type ItemId, type Job,
  type JobView, type Kind, type Lack, type ShowView, type Spot, type Stage, type TruthView, type Weather,
} from './view.ts';

const CHOOSE_MS = 40_000;
const TALK_MS = 50_000;
/** Before anybody can be sent away there is less to discuss. */
const CALM_TALK_MS = 35_000;
const SHORT_MS = 30_000;
const VOTE_MS = 30_000;
const TIE_MS = 15_000;
const SAVE_MS = 20_000;
const SHOW_MS = 3800;
const MONKEY = 0.25;
/** Votes land one by one on the TV. It takes as long as `votesMs` in the TV's `accuse.ts`. */
const landing = (votes: number) => 500 + votes * 420;

/** By simulation, so that somebody is sent away in most games, and about two thirds escape. */
const stockFor = (players: number) => (players < 4 ? 10 : players * 2);
const stormDays = (players: number): [number, number] => (players > 6 ? [6, 7] : players > 4 ? [6, 8] : [7, 8]);
/** Chances of a fish catch from 1 to 4. */
const CATCHES = [1, 2, 2, 2, 3, 3, 4];

interface Seat {
  out: boolean;
  bag: Bag;
  /** Rations of their own on the table tonight. */
  own: Bag;
  items: ItemId[];
  gear: ItemId[];
  job?: JobView;
  resting: boolean;
  restsNext: boolean;
  ready: boolean;
  leave: boolean;
  muted: boolean;
  loud: boolean;
  hat: boolean;
  ring: boolean;
  knows: boolean;
  notes: string[];
  goal?: Goal;
  deed?: Deed;
  victim?: Player;
  seen?: { id: string; item: ItemId };
  messages: string[];
  brought: number;
  hid: number;
  saved: number;
  escaped: boolean;
  /** How suspicious this player looks to virtual players. */
  doubt: number;
}

interface Beat {
  kind: Kind;
  title: string;
  sub?: string;
  ms: number;
  sound?: Sfx;
  line?: LineKey;
  about?: Player;
  /** Said even if Norbert said something a moment ago. */
  always?: boolean;
  deed?: Deed;
  apply?(): void;
}

interface Vote {
  why: IslandVoteTv['why'];
  accusation: Accusation;
  shown: boolean;
  guilty: Player[];
  title: string;
  sub: string;
}

class IslandGame extends TimedGame implements Game {
  private phase: 'intro' | 'beach' | 'vote' | 'exile' | 'sail' | 'truth' | 'final' = 'intro';
  private stage: Stage = 'morning';
  private seats = new Map<Player, Seat>();
  private day = 0;
  private window: [number, number];
  private stormDay: number;
  private weather: Weather[] = [];
  private guesses: Weather[] = [];
  private sureUntil = 0;
  private food: number;
  private water: number;
  private logs = 0;
  private places = 0;
  private deck: ItemId[] = [];
  private monkeyLoves = false;
  private monkeyTook = 0;
  private title = '';
  private sub = '';
  private beat?: Beat;
  private shows: (() => ShowView | undefined)[] = [];
  private show?: ShowView;
  private showing = new Step(this.ctx.clock);
  private after?: () => void;
  private keys = 0;
  private raft = false;
  private sentToday = 0;
  private vote?: Vote;
  private votes = 0;
  private exiled?: { players: Player[]; bag: Bag; items: ItemId[] };
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    const count = ctx.players.length;
    for (const p of ctx.players) {
      this.seats.set(p, {
        out: false, bag: { food: 0, water: 0 }, own: { food: 0, water: 0 }, items: [], gear: [], resting: false, restsNext: false, ready: false, leave: false,
        muted: false, loud: false, hat: false, ring: false, knows: false, notes: [], messages: [], brought: 0, hid: 0, saved: 0, escaped: false, doubt: 0,
      });
    }
    this.food = this.water = stockFor(count);
    this.window = stormDays(count);
    this.stormDay = this.window[0] + Math.floor(Math.random() * (this.window[1] - this.window[0] + 1));
    const some = () => pick<Weather>(['sun', 'cloud', 'cloud', 'rain']);
    this.weather = Array.from({ length: 12 }, some);
    this.guesses = this.weather.map((w) => (Math.random() < 0.65 ? w : some()));
    this.deck = shuffle((Object.keys(ITEMS) as ItemId[]).flatMap((id) => Array<ItemId>(ITEMS[id].copies).fill(id)));
    for (const seat of this.seats.values()) seat.items.push(this.draw()!);
  }

  private seat = (player: Player) => this.seats.get(player)!;
  private get inside() { return this.ctx.players.filter((p) => !this.seat(p).out); }
  private get outcasts() { return this.ctx.players.filter((p) => this.seat(p).out); }
  private get lastDay() { return this.day >= this.stormDay; }
  private get canLeave() { return this.day >= FIRST_VOTE && !this.lastDay && Math.min(this.places, this.food, this.water) > 0; }
  private byId = (id: unknown) => this.ctx.players.find((p) => p.id === id);

  private draw() {
    if (!this.deck.length) {
      const held = [...this.seats.values()].flatMap((s) => [...s.items, ...s.gear]);
      const again = (Object.keys(ITEMS) as ItemId[]).filter((id) => ITEMS[id].copies > 1 && !held.includes(id));
      this.deck = shuffle(again);
    }
    return this.deck.pop();
  }

  private names(players: Player[]) {
    if (players.length > 3) return `${players.length} people`;
    const all = players.map((p) => p.name);
    return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all[0];
  }

  private head(title: string, sub = '') {
    this.title = title;
    this.sub = sub;
  }

  /** Goes on after `ms`, but not in the middle of a sentence. */
  private wait(ms: number, next: () => void) {
    this.step.after(Math.max(ms, this.ctx.talking() + 300), next);
    this.ctx.push();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('storm');
    this.ctx.say('islandIntro');
    this.step.hold(() => this.morning());
  }

  private morning() {
    this.stop();
    this.day++;
    this.phase = 'beach';
    this.stage = 'morning';
    this.beat = undefined;
    this.sentToday = 0;
    for (const s of this.seats.values()) {
      Object.assign(s, { resting: s.restsNext && !s.out, restsNext: false, ready: false, leave: false, muted: false, loud: false, hat: false });
      Object.assign(s, { job: undefined, deed: undefined, victim: undefined, own: { food: 0, water: 0 }, notes: [] });
    }
    const w = this.weather[this.day];
    const each = `Everybody who fetches water brings ${WATER[w]}.`;
    this.ctx.music(this.lastDay ? 'spooky' : 'island');
    if (this.lastDay) {
      this.head('The storm is here. This is the last day.', `The raft leaves tonight. ${each}`);
      this.ctx.sfx('storm');
      this.ctx.say('islandStormDay');
    } else {
      this.head(`Day ${this.day}. ${WEATHER_NAMES[w]}.`, each);
      this.ctx.sfx(w === 'rain' ? 'splash' : 'whoosh');
      this.ctx.say(({ sun: 'islandSun', cloud: 'islandCloud', rain: 'islandRain' } as const)[w]);
      if (this.day === this.window[0] - 1) this.ctx.say('islandStormNear');
    }
    this.wait(4000, () => this.choose());
  }

  private choose() {
    this.stage = 'choose';
    this.head('Everybody, choose your work in secret', this.outcasts.length ? 'The outcasts are choosing something too.' : 'Fish, water, wood, or a look into the wreck.');
    for (const o of this.outcasts) this.peek(o);
    this.collect(CHOOSE_MS, () => this.work());
  }

  /** Outcasts watch from the bushes. */
  private peek(outcast: Player) {
    const all = this.inside.flatMap((p) => this.seat(p).items.map((item) => ({ id: p.id, item })));
    this.seat(outcast).seen = all.length ? pick(all) : undefined;
  }

  private extra = (player: Player) => {
    const { gear } = this.seat(player);
    return { fish: Number(gear.includes('rod')), water: Number(gear.includes('umbrella')), wood: Number(gear.includes('axe')) };
  };

  private begin(player: Player, job: Job) {
    const seat = this.seat(player);
    const mine: JobView = { job, got: 0, bitten: false, kept: false, done: false };
    if (job === 'wreck') {
      if (seat.items.length >= HAND) {
        this.ctx.reject(player, 'Your bag is full. Play an item first.');
        return;
      }
      mine.item = this.draw();
      if (mine.item) seat.items.push(mine.item);
      mine.done = true;
    } else {
      mine.got = (job === 'fish' ? pick(CATCHES) : job === 'water' ? WATER[this.weather[this.day]] : 1) + this.extra(player)[job];
    }
    seat.job = mine;
    this.changed(mine.done);
  }

  private changed(done: boolean) {
    if (done) this.submitted();
    else this.ctx.push();
  }

  private chop(player: Player) {
    const { gear } = this.seat(player);
    const job = this.seat(player).job!;
    const bonus = this.extra(player).wood;
    const step = job.got - bonus - 1;
    if (Math.random() < SNAKES[step] && !gear.includes('boots')) {
      Object.assign(job, { bitten: true, got: 1 + bonus, done: true });
      this.ctx.buzz(player, 400);
    } else {
      job.got++;
      if (job.got - bonus >= MOST_LOGS) job.done = true;
    }
    this.changed(job.done);
  }

  /** What happened during the day, one thing after the other. */
  private work() {
    const beats: Beat[] = [];
    for (const p of this.inside) {
      const s = this.seat(p);
      if (!s.job && !s.resting) s.job = { job: 'fish', got: pick(CATCHES) + this.extra(p).fish, bitten: false, kept: false, done: true };
      if (s.job) s.job.done = true;
    }
    const at = (job: Job) => this.inside.filter((p) => this.seat(p).job?.job === job);
    const got = (people: Player[]) => people.reduce((sum, p) => sum + this.seat(p).job!.got, 0);
    const kept = (people: Player[]) => people.filter((p) => this.seat(p).job!.kept);

    beats.push({ kind: 'go', title: 'Off to work', ms: 1900, sound: 'whoosh', line: Math.random() < 0.5 ? 'islandGo' : undefined });
    for (const deed of Object.keys(DEEDS) as Deed[]) {
      const by = this.outcasts.filter((p) => this.seat(p).deed === deed);
      if (by.length) beats.push(this.deedBeat(deed, by));
    }

    const supply = { fish: 'food', water: 'water' } as const;
    const arriving = { fish: got(at('fish')) - kept(at('fish')).length, water: got(at('water')) - kept(at('water')).length };
    const stealable = (['fish', 'water'] as const).filter((job) => arriving[job] > 0);
    const stolen = !this.monkeyLoves && stealable.length && Math.random() < MONKEY ? pick(stealable) : undefined;
    if (stolen) this.monkeyTook++;
    for (const job of ['fish', 'water'] as const) {
      const people = at(job);
      if (!people.length) continue;
      const total = got(people);
      const hiders = kept(people);
      const arrived = arriving[job] - (stolen === job ? 1 : 0);
      const lost = total - arrived;
      const what = job === 'fish' ? fish(total) : `${total} water`;
      beats.push({
        kind: job, title: `${this.names(people)}: ${what}`, sub: job === 'fish' ? 'That is what came out of the sea.' : 'That is what came out of the pond.', ms: 2400,
        sound: 'splash', line: Math.random() < 0.5 ? (job === 'fish' ? 'islandFish' : 'islandWater') : undefined,
      });
      beats.push({
        kind: job === 'fish' ? 'fishIn' : 'waterIn',
        title: !arrived ? 'Nothing arrived at the camp' : lost ? `Only ${arrived} arrived at the camp` : 'All of it arrived at the camp',
        sub: lost ? `${lost} disappeared on the way. A person, or the monkey?` : 'Honest people. Or careful ones.', ms: lost ? 3200 : 2200,
        sound: lost ? 'boo' : 'coin', line: lost ? 'islandLost' : 'islandArrived', always: lost > 0,
        apply: () => {
          this[supply[job]] += arrived;
          for (const p of people) {
            const s = this.seat(p);
            const mine = hiders.includes(p) ? 1 : 0;
            s.brought += s.job!.got - mine;
            s.bag[supply[job]] += mine;
            s.hid += mine;
            s.doubt += lost / people.length;
          }
        },
      });
    }

    const choppers = at('wood');
    if (choppers.length) {
      const total = got(choppers);
      beats.push({
        kind: 'wood', title: `${this.names(choppers)}: ${logs(total)}`, sub: `A place on the raft costs ${LOGS} logs.`, ms: 2800, sound: 'chop', line: 'islandWood',
        apply: () => {
          this.logs += total;
          for (const p of choppers) this.seat(p).brought += this.seat(p).job!.got;
        },
      });
      for (const p of choppers.filter((q) => this.seat(q).job!.bitten)) {
        beats.push({
          kind: 'snake', title: `A snake has bitten ${p.name}`, sub: this.lastDay ? 'Most of the logs fell. Today, of all days.' : 'Most of the logs fell. And tomorrow is a day in bed.', ms: 2800, sound: 'scream', line: 'islandSnake', about: p, always: true,
          apply: () => { this.seat(p).restsNext = true; },
        });
      }
    }
    const divers = at('wreck');
    if (divers.length) {
      beats.push({
        kind: 'wreck', title: `${this.names(divers)} searched the wreck`, sub: 'And found something. Ask what it is.', ms: 2600, sound: 'creak', line: 'islandWreck',
        apply: () => divers.forEach((p) => { this.seat(p).doubt += 0.25; }),
      });
    }
    for (const p of this.inside.filter((q) => this.seat(q).resting)) {
      this.seat(p).notes.push(stolen ? `From your bed you saw the monkey steal 1 ${stolen === 'fish' ? 'fish' : 'water'}.` : 'From your bed you watched the monkey all day. It stole nothing.');
    }
    this.stage = 'day';
    this.play(beats, () => this.talk());
  }

  private deedBeat(deed: Deed, by: Player[]): Beat {
    const n = by.length;
    const from = 'It comes from the other side of the island.';
    const victims = by.map((p) => this.seat(p).victim!).filter((v) => v && !this.seat(v).out);
    const { kind } = DEEDS[deed];
    const base = { kind: 'deed' as const, deed, ms: 2900, line: kind ? 'islandHelp' as const : 'islandHaunt' as const };
    switch (deed) {
      case 'basket': return { ...base, title: `A fruit basket: +${n} food, +${n} water`, sub: from, sound: 'good', apply: () => { this.food += n; this.water += n; } };
      case 'drift': return { ...base, title: `Driftwood arrives: +${logs(2 * n)}`, sub: from, sound: 'splash', apply: () => { this.logs += 2 * n; } };
      case 'crab': return {
        ...base, title: `A greedy crab: -${n} food, -${n} water`, sub: from, sound: 'chomp',
        apply: () => { this.food = Math.max(0, this.food - n); this.water = Math.max(0, this.water - n); },
      };
      case 'squall': return { ...base, title: `A tiny storm: -${logs(3 * n)}`, sub: 'It only rained on the wood. How personal.', sound: 'storm', apply: () => { this.logs = Math.max(0, this.logs - 3 * n); } };
      default: return {
        ...base, title: `A coconut falls on ${this.names([...new Set(victims)]) ?? 'nobody'}`, sub: 'With that headache, no voting tonight.', sound: 'punch',
        apply: () => victims.forEach((v) => { this.seat(v).muted = true; }),
      };
    }
  }

  private play(beats: Beat[], next: () => void) {
    const [beat, ...rest] = beats;
    this.beat = beat;
    if (!beat) {
      next();
      return;
    }
    this.head(beat.title, beat.sub);
    beat.apply?.();
    if (beat.sound) this.ctx.sfx(beat.sound);
    if (beat.line && (beat.always || !this.ctx.talking())) this.ctx.say(beat.line, ...(beat.about ? [nameOf(beat.about)] : []));
    this.wait(beat.ms, () => (this.build() ? this.play([this.placeBeat(), ...rest], next) : this.play(rest, next)));
  }

  /** Turns logs into places on the raft. */
  private build() {
    const more = Math.floor(this.logs / LOGS);
    this.logs -= more * LOGS;
    this.places += more;
    return more;
  }

  private placeBeat = (): Beat => ({
    kind: 'place', title: `The raft has ${places(this.places)}`, sub: `For ${this.inside.length} people.`, ms: 2200, sound: 'stamp', line: 'islandPlace',
  });

  private talk() {
    this.stage = 'talk';
    this.beat = undefined;
    for (const p of this.ctx.players) this.seat(p).ready = false;
    for (const o of this.outcasts) this.seat(o).messages = this.bottles();
    this.ctx.music(this.lastDay ? 'spooky' : 'calm');
    this.head('Talk about it', this.lastDay ? 'The raft leaves after this. Play your items now.'
      : this.canLeave ? 'Play items, accuse people, or decide to leave tonight.' : 'Play items, make plans, and look honest.');
    this.ctx.say(this.canLeave && this.places >= this.inside.length ? 'islandCouldLeave' : 'islandTalk');
    this.collect((this.day < FIRST_VOTE ? CALM_TALK_MS : TALK_MS) + this.ctx.talking(), () => this.settle(() => this.evening()));
  }

  private bottles() {
    const [a, b = a] = shuffle(this.inside).map((p) => p.name);
    return shuffle([
      `Do not trust ${a}.`, `${b} is honest. Annoyingly honest.`, `Ask ${a} what is in the bag.`, 'Please save me a place on the raft.', 'The coconuts are lovely. Join us.',
      'I can see everything from here.', `I have forgiven everybody, except ${b}.`,
    ]).slice(0, 3);
  }

  private evening() {
    const wish = this.inside.filter((p) => this.seat(p).leave).length;
    if (this.lastDay || (this.canLeave && wish * 2 > this.inside.length)) this.depart();
    else this.dinner();
  }

  private lack(): Lack {
    const without = (has: (s: Seat) => unknown) => this.inside.filter((p) => !has(this.seat(p))).length;
    return {
      food: Math.max(0, without((s) => s.own.food) - this.food),
      water: Math.max(0, without((s) => s.own.water) - this.water),
      place: this.raft ? Math.max(0, without((s) => s.ring) - this.places) : 0,
    };
  }

  private gap() {
    const { food, water, place } = this.lack();
    return Math.max(food, water, place);
  }

  /** Has everything that is missing tonight, so nobody can take it away. */
  private isSafe(player: Player, lack = this.lack()) {
    const { own, ring } = this.seat(player);
    return Boolean((lack.food || lack.water || lack.place) && (!lack.food || own.food) && (!lack.water || own.water) && (!lack.place || ring));
  }

  private missing({ food, water, place }: Lack) {
    const parts = [food && `${food} food`, water && `${water} water`, place && places(place)].filter(Boolean) as string[];
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  }

  private dinner() {
    if (this.gap()) this.short();
    else this.eat();
  }

  private eat(crumbs = false) {
    this.stop();
    this.phase = 'beach';
    this.stage = 'dinner';
    const people = this.inside.length;
    const take = (what: keyof Bag) => {
      this[what] = Math.max(0, this[what] - this.inside.filter((p) => !this.seat(p).own[what]).length);
    };
    take('food');
    take('water');
    if (crumbs) {
      this.head('The others share the crumbs', 'Nobody else is sent away tonight. There is nothing left.');
      this.ctx.say('islandCrumbs');
    } else {
      this.head('Dinner time', `${people} food and ${people} water, one of each per person.`);
      this.ctx.say('islandDinner');
    }
    this.ctx.sfx('chomp');
    this.wait(3000, () => this.morning());
  }

  private short() {
    this.stop();
    this.phase = 'beach';
    this.stage = 'short';
    for (const p of this.ctx.players) this.seat(p).ready = false;
    this.head(`Missing: ${this.missing(this.lack())}`, 'Can your bag help? If not, somebody has to go.');
    this.ctx.music('tense');
    this.ctx.sfx('alarm');
    this.ctx.say(this.raft ? 'islandRaftShort' : 'islandShort');
    this.collect(SHORT_MS + this.ctx.talking(), () => this.settle(() => this.judge()));
  }

  /** Waits until the last card has been shown. */
  private settle(next: () => void) {
    if (this.show || this.shows.length) this.after = next;
    else next();
    this.ctx.push();
  }

  private judge() {
    const gap = this.gap();
    if (!gap) {
      if (this.raft) this.board();
      else this.eat();
      return;
    }
    const people = this.inside;
    if (this.raft && gap >= people.length) {
      this.sail();
      return;
    }
    const most = people.length + this.sentToday > 5 ? 2 : 1;
    if (!this.raft && (people.length < 2 || this.sentToday >= most)) {
      this.eat(true);
      return;
    }
    this.callVote(this.raft && gap > 2 ? Math.ceil(gap / 2) : 1);
  }

  private callVote(take: number) {
    const lack = this.lack();
    const able = this.inside.filter((p) => !this.isSafe(p, lack));
    const open = able.filter((p) => !this.seat(p).hat);
    const suspects = open.length >= take ? open : able;
    const voters = this.inside.filter((p) => !this.seat(p).muted);
    const title = this.raft ? (take > 1 ? `${take} people stay here. Who?` : 'Who stays on the island?') : 'Who gets nothing tonight?';
    this.vote = {
      why: this.raft ? 'raft' : 'food', accusation: new Accusation(suspects, voters), shown: false, guilty: [], title,
      sub: `Missing: ${this.missing(lack)}. ${take > 1 ? `The ${take} with the most votes have to go.` : 'The one with the most votes has to go.'}`,
    };
    this.votes++;
    this.phase = 'vote';
    this.ctx.music('tense');
    this.ctx.say(this.raft ? 'islandLastVote' : 'islandVote');
    this.collect(VOTE_MS + this.ctx.talking(), () => this.count(take));
  }

  private weightOf = (voter: Player) => (this.vote?.why !== 'tie' && this.seat(voter).loud ? 2 : 1);

  private count(take: number, before: Player[] = []) {
    const vote = this.vote!;
    const votesFor = (p: Player) => vote.accusation.against(p.id).reduce((sum, v) => sum + this.weightOf(v), 0);
    const order = [...vote.accusation.suspects].sort((a, b) => votesFor(b) - votesFor(a));
    const wanted = take - before.length;
    const limit = votesFor(order[wanted - 1]);
    const sure = order.filter((p) => votesFor(p) > limit);
    const tied = order.filter((p) => votesFor(p) === limit);
    const free = wanted - sure.length;
    vote.shown = true;
    this.ctx.sfx('drumroll');
    const total = order.reduce((sum, p) => sum + votesFor(p), 0);
    const guilty = [...before, ...sure];
    const quiet = Math.max(landing(total) + 1200, this.ctx.talking() + 300);
    if (tied.length === free) {
      vote.guilty = [...sure, ...tied];
      const all = [...guilty, ...tied];
      vote.title = `${this.names(all)} ${all.length > 1 ? 'have' : 'has'} to go`;
      this.step.after(quiet + 700, () => this.exile(all));
    } else {
      vote.title = 'It is a tie';
      const jury = this.outcasts;
      vote.sub = jury.length && vote.why !== 'tie' && free === 1 ? 'The outcasts decide. They have waited for this.' : 'A coconut decides. It has no opinions.';
      this.step.after(quiet, () => {
        if (jury.length && vote.why !== 'tie' && free === 1) this.tie(tied, take, guilty);
        else this.nutDecides(tied, free, guilty);
      });
    }
    this.ctx.push();
  }

  private tie(tied: Player[], take: number, guilty: Player[]) {
    this.votes++;
    this.vote = {
      why: 'tie', accusation: new Accusation(tied, this.outcasts), shown: false, guilty: [], title: 'The outcasts break the tie', sub: 'Who joins them on the other side?',
    };
    this.ctx.say('islandTie');
    this.collect(TIE_MS + this.ctx.talking(), () => this.count(take, guilty));
  }

  private nutDecides(tied: Player[], free: number, guilty: Player[]) {
    const vote = this.vote!;
    const chosen = shuffle(tied).slice(0, free);
    vote.guilty = [...guilty, ...chosen];
    vote.title = `The coconut has chosen ${this.names(chosen)}`;
    this.ctx.sfx('punch');
    this.ctx.say('islandNut');
    this.wait(2600, () => this.exile(vote.guilty));
  }

  private exile(players: Player[]) {
    this.stop();
    const bag = { food: 0, water: 0 };
    const items: ItemId[] = [];
    for (const p of players) {
      const s = this.seat(p);
      bag.food += s.bag.food;
      bag.water += s.bag.water;
      items.push(...s.items);
      Object.assign(s, { out: true, bag: { food: 0, water: 0 }, items: [], own: { food: 0, water: 0 }, restsNext: false, resting: false, job: undefined, ready: false });
      this.peek(p);
      this.ctx.buzz(p, 500);
    }
    this.food += bag.food;
    this.water += bag.water;
    this.sentToday += players.length;
    this.exiled = { players, bag, items };
    this.vote = undefined;
    this.phase = 'exile';
    this.stage = 'exile';
    const loot = [bag.food && `${bag.food} hidden food`, bag.water && `${bag.water} hidden water`].filter(Boolean).join(' and ');
    this.head(`Goodbye, ${this.names(players)}`, loot ? `In the bag: ${loot}. It goes back to the camp.` : 'In the bag: nothing hidden. How awkward.');
    this.ctx.sfx('trombone');
    if (players.length === 1) this.ctx.say('islandOut', nameOf(players[0]));
    else this.ctx.say('islandOutMany');
    this.ctx.say(loot ? 'islandGuilty' : 'islandInnocent');
    this.wait(5500, () => this.judge());
  }

  private depart() {
    this.raft = true;
    this.phase = 'beach';
    this.stage = 'short';
    this.beat = undefined;
    this.ctx.music('spooky');
    if (this.gap() && this.gap() < this.inside.length) this.short();
    else this.judge();
  }

  /** Free places are for the outcasts that the travellers choose. */
  private board() {
    const free = this.places - this.inside.filter((p) => !this.seat(p).ring).length;
    const waiting = this.outcasts.filter((p) => !this.seat(p).ring);
    if (free <= 0 || !waiting.length || !this.inside.length) {
      this.sail();
      return;
    }
    this.votes++;
    this.phase = 'vote';
    this.vote = {
      why: 'save', accusation: new Accusation(waiting, this.inside, { nobody: true }), shown: false, guilty: [],
      title: free > 1 ? `${free} free places. Who do you save?` : 'One free place. Who do you save?', sub: 'An outcast needs at least 1 vote, and not fewer than Nobody.',
    };
    this.ctx.music('calm');
    this.ctx.say('islandSave');
    this.collect(SAVE_MS + this.ctx.talking(), () => this.rescue(free));
  }

  private rescue(free: number) {
    const vote = this.vote!;
    const count = (id: string) => vote.accusation.against(id).length;
    const saved = shuffle(vote.accusation.suspects).filter((p) => count(p.id) > 0 && count(p.id) >= count(NOBODY)).sort((a, b) => count(b.id) - count(a.id)).slice(0, free);
    for (const p of saved) {
      this.seat(p).escaped = true;
      for (const v of vote.accusation.against(p.id)) this.seat(v).saved++;
    }
    vote.shown = true;
    vote.guilty = saved;
    vote.title = saved.length ? `${this.names(saved)} can come` : 'Nobody is saved';
    vote.sub = saved.length ? 'Swim faster.' : 'The travellers look the other way.';
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(landing(this.inside.length) + 1000, this.ctx.talking() + 300), () => {
      this.ctx.sfx(saved.length ? 'applause' : 'boo');
      if (saved.length === 1) this.ctx.say('islandSaved', nameOf(saved[0]));
      this.wait(1800, () => this.sail());
    });
    this.ctx.push();
  }

  private sail() {
    this.stop();
    this.vote = undefined;
    for (const p of this.ctx.players) {
      const s = this.seat(p);
      if ((!s.out && !this.gap()) || s.ring) s.escaped = true;
    }
    const all = this.ctx.players;
    const gone = all.filter((p) => this.seat(p).escaped);
    this.phase = 'sail';
    this.stage = 'sail';
    this.ctx.music('spooky');
    this.ctx.sfx(gone.length ? 'splash' : 'storm');
    this.head(gone.length === all.length ? 'Everybody got off the island' : gone.length ? `${gone.length} of ${all.length} got off the island` : 'Nobody gets off this island',
      gone.length === all.length ? 'Nobody expected this. Least of all you.' : gone.length ? 'The others wave, with one hand. The other one holds a coconut.' : 'The raft has other plans.');
    this.ctx.say(gone.length === all.length ? 'islandAllSaved' : gone.length ? 'islandSail' : 'islandNone');
    this.wait(6500, () => this.confess());
  }

  private get cultWins() {
    return [...this.seats.values()].filter((s) => s.escaped).length * 2 <= this.ctx.players.length;
  }

  private confess() {
    this.phase = 'truth';
    this.stage = 'truth';
    this.ctx.music('sneak');
    this.ctx.sfx('paper');
    const { hid } = this.truth();
    this.head('And now, the truth', hid.length ? 'Who hid what, all this time.' : 'Nobody hid anything. Norbert does not believe it either.');
    this.ctx.say(hid.length ? 'islandTruth' : 'islandHonest');
    this.wait(8000, () => this.showFinal());
  }

  private truth(): TruthView {
    const all = this.ctx.players;
    return {
      hid: all.filter((p) => this.seat(p).hid).map((p) => ({ id: p.id, count: this.seat(p).hid })).sort((a, b) => b.count - a.count),
      monkey: this.monkeyTook,
      cult: all.filter((p) => this.seat(p).out && this.seat(p).goal === 'cult').map((p) => ({ id: p.id, won: this.cultWins })),
    };
  }

  private pointsOf(player: Player) {
    const s = this.seat(player);
    return s.brought * POINTS.brought + s.saved * POINTS.saviour + (s.escaped ? POINTS.escape + (s.bag.food + s.bag.water) * POINTS.hidden : 0)
      + (s.out && s.goal === 'cult' && this.cultWins ? POINTS.cult : 0);
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const all = this.ctx.players;
    const order = [...all].sort((a, b) => this.pointsOf(b) - this.pointsOf(a));
    const note = (p: Player) => `${this.seat(p).escaped ? 'Escaped' : this.seat(p).goal === 'cult' ? 'Coconut cult' : 'Still there'}, ${this.pointsOf(p)} points`;
    const gone = all.filter((p) => this.seat(p).escaped).length;
    this.podium = new Podium(order.map((player) => ({
      player, place: 1 + order.filter((p) => this.pointsOf(p) > this.pointsOf(player)).length, note: note(player),
    })), gone ? `${gone} of ${all.length} got off the island` : 'Nobody got off the island');
    this.podium.start(this.ctx, this.step, 'islandWinner', 'islandLoser');
  }

  private get busy() { return Boolean(this.show || this.shows.length); }

  protected advance() {
    if (!this.busy) super.advance();
  }

  /** Shows one card after the other, and what each does happens when it is shown. */
  private reveal(make: () => ShowView | undefined) {
    this.shows.push(make);
    if (!this.show) this.nextShow();
  }

  private nextShow() {
    this.show = undefined;
    const make = this.shows.shift();
    if (make) {
      this.show = make();
      if (!this.show) {
        this.nextShow();
        return;
      }
      this.showing.after(SHOW_MS, () => this.nextShow());
    } else if (this.after) {
      const next = this.after;
      this.after = undefined;
      next();
      return;
    } else if (!this.enoughNow()) this.advance();
    this.ctx.push();
  }

  /** Ends the search for help as soon as nothing is missing. */
  private enoughNow() {
    if (this.stage !== 'short' || this.phase !== 'beach' || !this.timer() || this.gap()) return false;
    this.stop();
    this.judge();
    return true;
  }

  private canPlay(player: Player, id: ItemId, value: { me?: boolean; target?: string }) {
    const { items } = this.seat(player);
    if (!items.includes(id)) return false;
    const { aim, food, water } = ITEMS[id];
    const target = this.byId(value.target);
    if (aim === 'player') return Boolean(target && target !== player && !this.seat(target).out);
    if (!value.me) return true;
    const lack = this.lack();
    return aim === 'share' && this.stage === 'short' && Boolean((food && lack.food) || (water && lack.water));
  }

  private use(player: Player, id: ItemId, me: boolean, target?: Player): ShowView {
    const s = this.seat(player);
    const { name, food = 0, water = 0, useless } = ITEMS[id];
    s.items.splice(s.items.indexOf(id), 1);
    let text = '';
    let sound: Sfx = 'pop';
    const { name: who } = player;
    if (me) {
      s.own.food += food;
      s.own.water += water;
      text = `${who} has dinner alone. ${who} looks at nobody.`;
      sound = 'chomp';
    } else if (food || water) {
      this.food += food;
      this.water += water;
      s.brought += food + water;
      text = `For everybody: ${[food && `+${food} food`, water && `+${water} water`].filter(Boolean).join(', ')}.`;
      sound = 'coin';
    } else {
      switch (id) {
        case 'door': this.logs += 3; s.brought += 3; this.build(); text = `+3 logs. The raft has ${places(this.places)}.`; sound = 'chop'; break;
        case 'mattress': this.places++; text = `1 more place. The raft has ${places(this.places)}.`; sound = 'good'; break;
        case 'axe': case 'rod': case 'umbrella': case 'boots': {
          s.gear.push(id);
          text = { axe: `${who} now chops 1 extra log every time.`, rod: `${who} now catches 1 extra fish every time.`, umbrella: `${who} now brings 1 extra water every time.`, boots: `Snakes give up on ${who}.` }[id];
          sound = 'levelup';
          break;
        }
        case 'torch': {
          const { bag, items } = this.seat(target!);
          const hidden = [bag.food && `${bag.food} food`, bag.water && `${bag.water} water`].filter(Boolean).join(' and ');
          s.notes.push(`In the bag of ${target!.name}: ${hidden ? `${hidden}, hidden` : 'no hidden rations'}. Items: ${items.map((i) => ITEMS[i].name).join(', ') || 'none'}.`);
          text = `${who} looks into the bag of ${target!.name}. Ask what is in it.`;
          sound = 'shutter';
          break;
        }
        case 'map': {
          const found = [this.draw(), this.draw()].filter((i): i is ItemId => Boolean(i));
          s.items.push(...found);
          text = `${who} finds 2 new items, and tells nobody.`;
          sound = 'paper';
          break;
        }
        case 'barometer': s.knows = true; text = `Only ${who} knows the day of the storm now.`; sound = 'ding'; break;
        case 'radio': this.sureUntil = this.day + 2; text = 'Now everybody knows the weather of the next 2 days.'; sound = 'beep'; break;
        case 'megaphone': s.loud = true; text = `The vote of ${who} counts double tonight.`; sound = 'alarm'; break;
        case 'whistle': this.seat(target!).muted = true; text = `${target!.name} is sent off, and cannot vote tonight.`; sound = 'whistle'; break;
        case 'pan': this.seat(target!).restsNext = true; text = `Bonk. ${target!.name} has a headache and rests tomorrow.`; sound = 'clang'; break;
        case 'hat': s.hat = true; text = `Nobody can vote against ${who} tonight.`; sound = 'fanfare'; break;
        case 'ring': s.ring = true; text = `${who} needs no place on the raft any more.`; sound = 'pop'; break;
        case 'banana': this.monkeyLoves = true; text = 'The monkey never steals again. From now on, it was one of you.'; sound = 'good'; break;
        case 'parrot': {
          const hidden = this.inside.reduce((sum, p) => sum + this.seat(p).bag.food + this.seat(p).bag.water, 0);
          text = hidden ? `It counts ${hidden} hidden ${hidden > 1 ? 'rations' : 'ration'} in your bags. It names no names.` : 'It finds nothing hidden in any bag. How disappointing.';
          sound = 'ghost';
          break;
        }
        case 'ukulele': text = `${who} plays a song. Nothing else happens.`; sound = 'applause'; break;
        default: text = `${who} looks for a socket. There is no socket.`; sound = 'boo';
      }
    }
    this.ctx.sfx(sound);
    if (!this.ctx.talking()) this.ctx.say(useless ? 'islandUseless' : me ? 'islandAlone' : 'islandItem');
    return { key: ++this.keys, by: player.id, item: id, target: target?.id, title: name, text };
  }

  private fromBag(player: Player, what: keyof Bag): ShowView | undefined {
    const s = this.seat(player);
    if (!s.bag[what] || s.own[what] || !this.lack()[what]) return undefined;
    s.bag[what]--;
    s.own[what]++;
    this.ctx.sfx('boo');
    if (!this.ctx.talking()) this.ctx.say('islandAlone');
    const thing = what === 'food' ? 'fish' : 'water';
    return { key: ++this.keys, by: player.id, title: `Hidden ${thing}`, text: `${player.name} had ${what === 'food' ? 'a fish' : 'some water'} in the bag all this time. Interesting.` };
  }

  private giveBack(player: Player, what: keyof Bag) {
    const s = this.seat(player);
    if (!s.bag[what]) return undefined;
    s.bag[what]--;
    s.brought++;
    this[what]++;
    this.ctx.sfx('coin');
    if (!this.ctx.talking()) this.ctx.say('islandBack');
    return { key: ++this.keys, title: what === 'food' ? 'A fish is back' : 'Some water is back', text: `Somebody has put 1 ${what} back. Nobody saw who.` };
  }

  protected isDone(player: Player) {
    const s = this.seat(player);
    if (this.phase === 'vote') return this.vote!.accusation.isDone(player);
    if (this.stage === 'choose') return s.out ? Boolean(s.deed) : s.resting || Boolean(s.job?.done);
    return s.out || s.ready;
  }

  action(player: Player, action: string, value?: unknown) {
    const s = this.seat(player);
    if (action === 'goal' && s.out && !s.goal && !this.raft && ['beach', 'vote', 'exile'].includes(this.phase) && (value === 'home' || value === 'cult')) {
      s.goal = value;
      this.ctx.push();
      return;
    }
    if (!this.timer()) return;
    if (this.phase === 'vote') {
      if (action === 'accuse' && !this.vote!.shown && this.vote!.accusation.vote(player, value)) this.submitted();
      return;
    }
    if (this.phase !== 'beach') return;
    if (this.stage === 'choose') this.workAction(player, s, action, value);
    else if (s.out) {
      if (action !== 'bottle' || !s.messages.includes(value as string)) return;
      s.messages = [];
      this.reveal(() => {
        this.ctx.sfx('splash');
        return { key: ++this.keys, title: 'A message in a bottle', text: `"${value}"` };
      });
    } else this.eveningAction(player, s, action, value);
  }

  private workAction(player: Player, s: Seat, action: string, value: unknown) {
    if (s.out) {
      if (action !== 'deed' || s.deed) return;
      const { deed, target } = (value ?? {}) as { deed?: Deed; target?: string };
      if (!deed || !Object.keys(DEEDS).includes(deed)) return;
      const victim = this.byId(target);
      if (deed === 'nut' && (!victim || this.seat(victim).out)) return;
      Object.assign(s, { deed, victim });
      this.submitted();
      return;
    }
    if (s.resting || s.job?.done) return;
    if (!s.job) {
      if (action === 'job' && ['fish', 'water', 'wood', 'wreck'].includes(value as string)) this.begin(player, value as Job);
      return;
    }
    const { job } = s;
    if (job.job === 'wood') {
      if (action === 'more') this.chop(player);
      if (action === 'enough') { job.done = true; this.submitted(); }
    } else if (action === 'bring') {
      job.kept = value === true;
      job.done = true;
      this.submitted();
    }
  }

  private eveningAction(player: Player, s: Seat, action: string, value: unknown) {
    if (action === 'play') {
      const v = (value ?? {}) as { item?: ItemId; me?: boolean; target?: string };
      if (!v.item || !this.canPlay(player, v.item, v)) return;
      this.reveal(() => (this.canPlay(player, v.item!, v) ? this.use(player, v.item!, v.me === true, this.byId(v.target)) : undefined));
    } else if ((action === 'eat' && this.stage === 'short') || action === 'back') {
      if (value !== 'food' && value !== 'water') return;
      this.reveal(() => (action === 'eat' ? this.fromBag(player, value) : this.giveBack(player, value)));
    } else if (action === 'ready' || (action === 'leave' && this.stage === 'talk' && this.canLeave)) {
      s.ready = true;
      s.leave = action === 'leave';
      this.submitted();
    }
  }

  dispose() {
    super.dispose();
    this.showing.cancel();
  }

  /** From 0, a saint, to 1. */
  private greed = (player: Player) => ((this.ctx.players.indexOf(player) * 7 + 3) % 10) / 10;

  autoplay(player: Player) {
    const s = this.seat(player);
    if (s.out && !s.goal && Math.random() < 0.2) this.action(player, 'goal', Math.random() < 0.6 ? 'home' : 'cult');
    if (!this.timer() || (this.isDone(player) && !(s.out && s.messages.length))) return;
    if (this.phase === 'vote') this.autoVote(player);
    else if (this.stage === 'choose') this.autoWork(player, s);
    else if (this.stage === 'talk' || this.stage === 'short') this.autoEvening(player, s);
  }

  private autoVote(player: Player) {
    if (Math.random() > 0.1) return;
    const { suspects } = this.vote!.accusation;
    const others = suspects.filter((p) => p !== player);
    if (this.vote!.why === 'save' && Math.random() < 0.3) this.action(player, 'accuse', NOBODY);
    else if (others.length) this.action(player, 'accuse', [...others].sort((a, b) => this.seat(b).doubt - this.seat(a).doubt + (Math.random() - 0.5) * 2.5)[0].id);
  }

  private autoWork(player: Player, s: Seat) {
    if (Math.random() > 0.25) return;
    if (s.out) {
      const deed = s.goal === 'home' ? pick<Deed>(['basket', 'drift', 'drift']) : pick<Deed>(['crab', 'squall', 'nut', 'basket']);
      this.action(player, 'deed', { deed, target: pick(this.inside).id });
    } else if (!s.job) this.action(player, 'job', this.advice(s));
    else if (s.job.job === 'wood') this.action(player, s.job.got < 2 + this.greed(player) * 3 ? 'more' : 'enough');
    else this.action(player, 'bring', Math.random() < this.greed(player) * 0.6);
  }

  private advice(s: Seat): Job {
    const n = this.inside.length;
    const yields = WATER[this.weather[this.day]];
    const goal = this.lastDay ? 1.1 : 1.9;
    const weights: Record<Job, number> = {
      fish: Math.max(0.05, goal - this.food / n),
      water: Math.max(0.05, goal - this.water / n) * [0, 0.6, 1, 1.4][yields],
      wood: this.places < n ? (this.lastDay ? 1.6 : 0.75) : 0.1,
      wreck: s.items.length >= HAND || this.lastDay ? 0 : 0.25,
    };
    let at = Math.random() * Object.values(weights).reduce((sum, w) => sum + w, 0);
    return (Object.keys(weights) as Job[]).find((job) => (at -= weights[job]) < 0) ?? 'fish';
  }

  private autoEvening(player: Player, s: Seat) {
    if (s.out) {
      if (Math.random() < 0.03) this.action(player, 'bottle', pick(s.messages));
      return;
    }
    const lack = this.lack();
    const target = pick(this.inside.filter((p) => p !== player))?.id;
    const short = this.stage === 'short';
    if (short) {
      for (const what of ['food', 'water'] as const) {
        const own = s.items.find((i) => ITEMS[i].aim === 'share' && ITEMS[i][what]);
        if (!lack[what] || s.own[what] || Math.random() > 0.15) continue;
        if (own) this.action(player, 'play', { item: own, me: Math.random() < this.greed(player) });
        else if (s.bag[what]) this.action(player, Math.random() < 0.5 ? 'eat' : 'back', what);
        return;
      }
    }
    if (s.items.length && Math.random() < 0.025) this.action(player, 'play', { item: pick(s.items), target });
    if (Math.random() < 0.05) {
      const enough = this.places >= this.inside.length && this.food >= this.inside.length && this.water >= this.inside.length;
      this.action(player, this.canLeave && !short && (enough || (s.ring && Math.random() < 0.2)) ? 'leave' : 'ready');
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'intro' || this.phase === 'final') return [{ id: 'game', label: 'Wins the game', player: true }].slice(this.phase === 'final' ? 1 : 0);
    const early = this.phase === 'beach' && ['choose', 'talk'].includes(this.stage);
    return [
      ...(early ? [
        { id: 'empty', label: 'Nothing left for tonight' },
        { id: 'raft', label: 'The raft is finished' },
        { id: 'storm', label: 'The storm comes today' },
        { id: 'away', label: 'Is sent away', player: true },
        { id: 'items', label: 'Gets 3 items', player: true },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'game' && player) {
      for (const p of this.ctx.players) if (p !== player) this.seat(p).escaped = false;
      Object.assign(this.seat(player), { escaped: true, brought: Math.max(...[...this.seats.values()].map((s) => s.brought)) + 1 });
      this.showing.cancel();
      this.showFinal();
      return;
    }
    if (this.phase !== 'beach' || !['choose', 'talk'].includes(this.stage)) return;
    if (action === 'empty') this.food = this.water = Math.max(0, this.inside.length - 2);
    if (action === 'raft') this.places = Math.max(this.places, this.inside.length);
    if (action === 'storm') this.stormDay = this.day;
    if (action === 'items' && player) this.seat(player).items.push(...[1, 2, 3].map(() => this.draw()).filter((i): i is ItemId => Boolean(i)));
    if (action === 'away' && player && !this.seat(player).out && this.inside.length > 1) {
      this.showing.cancel();
      this.show = undefined;
      this.shows = [];
      this.exile([player]);
      return;
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private spotOf(player: Player): Spot {
    const s = this.seat(player);
    if (s.out) return 'away';
    if (s.resting && this.stage !== 'talk') return 'bed';
    return this.stage === 'day' && s.job ? s.job.job : 'camp';
  }

  private island(): IslandTv {
    const beat = this.stage === 'day' ? this.beat : undefined;
    const tomorrow = this.day + 1;
    const picking = this.timer() && this.phase === 'beach';
    return {
      stage: this.stage,
      kind: beat?.kind,
      deed: beat?.deed,
      title: this.stage !== 'short' ? this.title : this.gap() ? `Missing: ${this.missing(this.lack())}` : 'Nothing is missing now',
      sub: this.sub,
      day: this.day,
      storm: this.lastDay ? [this.day, this.day] : [Math.max(this.window[0], this.day + 1), this.window[1]],
      weather: this.weather[this.day],
      forecast: this.lastDay ? undefined : { weather: (this.sureUntil >= tomorrow ? this.weather : this.guesses)[tomorrow], sure: this.sureUntil >= tomorrow },
      food: this.food,
      water: this.water,
      logs: this.logs,
      places: this.places,
      people: this.ctx.players.map((p) => {
        const s = this.seat(p);
        const chopped = beat?.kind === 'wood' && s.job?.job === 'wood';
        return {
          id: p.id, out: s.out, spot: this.spotOf(p), ready: Boolean(picking) && this.isDone(p) && (this.stage === 'choose' || !s.out), logs: chopped ? s.job!.got : undefined,
          bitten: s.restsNext, hat: s.hat, loud: s.loud, muted: s.muted, ring: s.ring, gear: s.gear,
        };
      }),
      lack: this.stage === 'short' ? this.lack() : undefined,
      leave: this.stage === 'talk' && this.canLeave ? { yes: this.inside.filter((p) => this.seat(p).leave).length, needed: Math.floor(this.inside.length / 2) + 1 } : undefined,
      show: this.show,
      exiled: this.exiled && this.phase === 'exile' ? { ids: this.exiled.players.map((p) => p.id), bag: this.exiled.bag, items: this.exiled.items } : undefined,
      escaped: this.phase === 'sail' || this.phase === 'truth' ? this.ctx.players.filter((p) => this.seat(p).escaped).map((p) => p.id) : undefined,
      truth: this.phase === 'truth' ? this.truth() : undefined,
    };
  }

  tvView(): SceneView<IslandTv | IslandVoteTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    if (this.phase === 'vote') {
      const { why, title, sub, accusation, shown, guilty } = this.vote!;
      const board = accusation.tv(shown);
      for (const seat of board.suspects) seat.by = seat.by.flatMap((id) => Array<string>(this.weightOf(this.byId(id)!)).fill(id));
      return {
        scene: `vote-${this.votes}`, timer: this.timer(),
        data: { why, title, sub, board, guilty: guilty.map((p) => p.id), lack: why === 'food' || why === 'raft' ? this.lack() : undefined },
      };
    }
    return { scene: this.phase === 'exile' ? `exile-${this.exiled!.players[0].id}` : this.phase, timer: this.timer(), data: this.island() };
  }

  playerView(player: Player): SceneView<IslandPhone | IslandVotePhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    if (this.phase === 'vote' && !this.vote!.shown) {
      return { scene: `vote-${this.votes}`, timer: this.timer(), data: { why: this.vote!.why, vote: this.vote!.accusation.phone(player) } };
    }
    const s = this.seat(player);
    const lack = this.stage === 'short' && this.phase === 'beach' ? this.lack() : undefined;
    return {
      scene: 'beach',
      timer: this.timer(),
      data: {
        stage: this.phase === 'vote' ? 'dinner' : this.stage,
        day: this.day,
        weather: this.weather[this.day],
        food: this.food,
        water: this.water,
        places: this.places,
        people: this.inside.map((p) => p.id),
        out: s.out,
        bag: s.bag,
        items: s.items,
        notes: [...(s.knows && !this.lastDay ? [`The barometer says: the storm comes on day ${this.stormDay}.`] : []), ...(['talk', 'short', 'dinner'].includes(this.stage) ? s.notes : [])],
        resting: s.resting,
        job: s.job,
        extra: this.extra(player),
        boots: s.gear.includes('boots'),
        ready: s.ready,
        wantsLeave: s.leave,
        canLeave: this.canLeave && this.stage === 'talk',
        lastDay: this.lastDay,
        lack,
        own: s.own,
        safe: Boolean(lack && this.isSafe(player, lack)),
        outcast: s.out ? { goal: s.goal, open: !s.goal && !this.raft, deed: s.deed, seen: s.seen, messages: ['talk', 'short'].includes(this.stage) && this.phase === 'beach' ? s.messages : [] } : undefined,
        escaped: this.phase === 'sail' || this.phase === 'truth' ? s.escaped : undefined,
      } satisfies IslandPhone,
    };
  }
}

export const island: GameDefinition = {
  id: 'island',
  name: 'Nobody Gets Off This Island',
  tagline: 'Not enough water. Too many friends.',
  inspiredBy: 'Hellapagos',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['talk', 'people', 'dark'],
  intro: 'islandIntro',
  create: (ctx) => new IslandGame(ctx),
};
