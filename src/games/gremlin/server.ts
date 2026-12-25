import { Accusation, NOBODY } from '../../server/accusation.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { GUESTS } from './guests.ts';
import { hearGuests, TEMPLATES, type Report, type Template } from './reports.ts';
import {
  HOURS, ROOM_IDS, ROOMS, WORST, type EndPhone, type EndTv, type NightPhone, type NightTv, type Outcome, type Pantry,
  type Pen, type RecapTv, type RevealTv, type RolesTv, type RoomId, type RoomView, type Stage, type Task, type VotePhone, type VoteTv,
} from './view.ts';

const ROLES_MS = 45_000;
const CHOOSE_MS = 30_000;
const TASK_MS = 14_000;
const JUNIOR_TASK_MS = 19_000;
/** To get to the room and to sign the slip. */
const SIGN_MS = 11_000;
const VOTE_MS = 25_000;
const LAST_MS = 75_000;
const talkMs = (players: number) => Math.min(75_000, 35_000 + players * 5000);
/** The same as on the TV, in `accuse.ts`. */
const votesMs = (votes: number) => 500 + votes * 420;

/** How often a good repair falls apart by itself. More without a gremlin, so that nobody can be sure. */
const BAD_LUCK = 0.07;
const WORSE_LUCK = 0.17;
/** The hotel by the number of players: cracks at the start, new ones every hour, and the damage it can take. */
export const HOTELS: Record<number, { start: number; hourly: number; health: number }> = {
  3: { start: 3, hourly: 1, health: 23 }, 4: { start: 4, hourly: 2, health: 37 }, 5: { start: 5, hourly: 2, health: 36 },
  6: { start: 6, hourly: 2, health: 28 }, 7: { start: 6, hourly: 3, health: 46 }, 8: { start: 7, hourly: 3, health: 40 },
  9: { start: 8, hourly: 4, health: 50 }, 10: { start: 9, hourly: 4, health: 44 },
};

/** How much there is to do in each task, for adults and for juniors. */
const AMOUNT: Record<RoomId | Pantry, [number, number]> = {
  roof: [5, 3], ballroom: [5, 3], lift: [6, 4], laundry: [12, 7], kitchen: [8, 5], lobby: [3, 2], boiler: [6, 4], pool: [20, 12],
  peel: [4, 3], listen: [3, 2],
};

type Phase = 'intro' | 'roles' | 'night' | 'vote' | 'last' | 'reveal' | 'recap' | 'final';

/** What somebody does in an hour. */
interface Shift {
  room?: RoomId;
  chore?: Pantry;
  task: Task;
  pens: [Pen, Pen];
  special: Pen;
  won?: boolean;
  signed: boolean;
  sabotage: boolean;
  works: boolean;
  unlucky: boolean;
  clue?: string;
}

interface Hour {
  shifts: Map<Player, Shift>;
  locked?: Player;
  reports: Report[];
  done: boolean;
}

function castGremlins(players: Player[]): Player[] {
  const count = players.length;
  const none = count === 3 ? 1 / 3 : count === 4 ? 1 / 6 : 1 / 12;
  if (Math.random() < none) return [];
  return shuffle(players).slice(0, count >= 7 ? 2 : 1);
}

class GremlinGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private stage: Stage = 'hour';
  private gremlins: Player[];
  private informed = new Set<Player>();
  private cracks = new Map<RoomId, number>(ROOM_IDS.map((id) => [id, 0]));
  private seen = new Map<RoomId, { people: number; failed?: number }>();
  private worse: RoomId[] = [];
  private focus: NightTv['focus'];
  private change?: number;
  private hotel: (typeof HOTELS)[number];
  private health: number;
  private hours: Hour[] = [];
  private locked?: Player;
  private ready = new Set<Player>();
  private accusation: Accusation;
  private voting: VoteTv['stage'] = 'vote';
  private guilty: string[] = [];
  private reveal: RevealTv['stage'] = 'doubt';
  private accused?: string;

  constructor(ctx: GameContext, private pool: Template[]) {
    super(ctx);
    this.gremlins = castGremlins(ctx.players);
    this.hotel = HOTELS[ctx.players.length];
    this.health = this.hotel.health;
    this.accusation = new Accusation([], []);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('gremlinIntro');
    this.step.hold(() => {
      this.phase = 'roles';
      this.ctx.music('sneak');
      this.collect(ROLES_MS + this.ctx.say('gremlinRoles'), () => this.nextHour());
    });
  }

  private get hour() {
    return this.hours[this.hours.length - 1];
  }

  private get isLastHour() {
    return this.hours.length === HOURS.length;
  }

  private broken = () => ROOM_IDS.filter((id) => this.cracks.get(id)!);

  /** Shows what happens one by one. Each part returns how long it takes. */
  private play(parts: (() => number)[], next: () => void) {
    const [part, ...rest] = parts;
    if (!part) {
      next();
      return;
    }
    const ms = part();
    this.step.after(ms, () => this.play(rest, next));
    this.ctx.push();
  }

  private nextHour() {
    this.stop();
    this.phase = 'night';
    this.stage = 'hour';
    this.hours.push({ shifts: new Map(), locked: this.locked, reports: [], done: false });
    this.seen.clear();
    this.ready.clear();
    this.focus = undefined;
    this.change = undefined;
    this.worse = [];
    this.ctx.music('sneak');
    this.ctx.sfx('organ');
    const { start, hourly } = this.hotel;
    const hits = this.newCracks(this.hours.length === 1 ? start : hourly);
    const spoken = this.ctx.say('gremlinHour');
    const each = Math.max(450, Math.min(1100, 5000 / hits.length));
    this.play([
      () => 1600,
      ...hits.map((room, i) => () => {
        this.cracks.set(room, this.cracks.get(room)! + 1);
        this.worse = [room];
        this.ctx.sfx(i % 3 === 0 ? 'leak' : i % 3 === 1 ? 'creak' : 'clang');
        return each;
      }),
      () => {
        this.worse = [];
        return Math.max(900, spoken - 1600 - each * hits.length + 300);
      },
    ], () => this.choose());
  }

  /** Spreads damage over the hotel, first where everything still works. */
  private newCracks(count: number): RoomId[] {
    const hits: RoomId[] = [];
    const after = (id: RoomId) => this.cracks.get(id)! + hits.filter((h) => h === id).length;
    for (let i = 0; i < count; i++) {
      const possible = ROOM_IDS.filter((id) => after(id) < WORST);
      if (!possible.length) break;
      const least = Math.min(...possible.map(after));
      hits.push(pick(possible.filter((id) => after(id) <= least + (Math.random() < 0.3 ? 1 : 0))));
    }
    return hits;
  }

  private choose() {
    this.stage = 'choose';
    this.collect(CHOOSE_MS + this.ctx.say('gremlinChoose'), () => this.work());
  }

  private addShift(player: Player, place: { room?: RoomId; chore?: Pantry }) {
    const kind = (place.room ?? place.chore)!;
    const pens = shuffle<Pen>(['red', 'blue']) as [Pen, Pen];
    this.hour.shifts.set(player, {
      ...place, pens, special: pick(pens), signed: false, sabotage: false, works: false, unlucky: false,
      task: { kind, seed: Math.random(), n: AMOUNT[kind][player.junior ? 1 : 0], ms: player.junior ? JUNIOR_TASK_MS : TASK_MS },
    });
  }

  private work() {
    this.stage = 'work';
    for (const p of this.ctx.players) {
      if (this.hour.shifts.has(p) || !p.connected) continue;
      this.addShift(p, p === this.locked ? { chore: 'peel' } : { room: pick(this.broken()) });
    }
    this.ctx.sfx('door');
    this.ctx.say('gremlinWork');
    for (const p of this.hour.shifts.keys()) this.ctx.buzz(p, 150);
    const longest = this.ctx.players.some((p) => p.junior) ? JUNIOR_TASK_MS : TASK_MS;
    this.collect(longest + SIGN_MS, () => this.results(), false);
  }

  private inRoom = (room: RoomId) => [...this.hour.shifts.values()].filter((s) => s.room === room);

  private settle() {
    const luck = this.gremlins.length ? BAD_LUCK : WORSE_LUCK;
    for (const s of this.hour.shifts.values()) {
      s.unlucky = Boolean(s.won) && !s.sabotage && Boolean(s.room) && Math.random() < luck;
      s.works = Boolean(s.won) && !s.sabotage && !s.unlucky;
    }
  }

  private setCracks(room: RoomId, change: number) {
    this.cracks.set(room, Math.max(0, Math.min(WORST, this.cracks.get(room)! + change)));
  }

  private results() {
    this.stage = 'results';
    this.settle();
    const broken = this.broken();
    const visited = broken.filter((room) => this.inRoom(room).length);
    const empty = broken.filter((room) => !visited.includes(room));
    const cook = this.locked && this.hour.shifts.get(this.locked);
    let reactions = 2;
    const react = (kind: 'gremlinFailed' | 'gremlinFixed') => {
      if (!reactions || this.ctx.talking()) return 0;
      reactions--;
      return this.ctx.say(kind);
    };
    const quick = visited.length > 5 ? 0.75 : 1;
    this.ctx.music('calm');
    this.play([
      () => this.ctx.say('gremlinResults') + 400,
      ...visited.flatMap((room) => {
        const people = this.inRoom(room);
        const failed = people.filter((s) => !s.works).length;
        return [
          () => {
            this.focus = room;
            this.worse = [];
            this.seen.set(room, { people: people.length });
            this.ctx.sfx('door');
            return 1500 * quick;
          },
          () => {
            this.seen.set(room, { people: people.length, failed });
            this.setCracks(room, failed - (people.length - failed));
            this.ctx.sfx(failed ? 'crash' : 'good');
            return Math.max(2000 * quick, react(failed ? 'gremlinFailed' : 'gremlinFixed') + 300);
          },
        ];
      }),
      ...(empty.length ? [() => {
        this.focus = 'empty' as const;
        this.worse = empty;
        for (const room of empty) this.setCracks(room, 1);
        this.ctx.sfx('leak');
        return 2800;
      }] : []),
      ...(cook ? [() => {
        this.focus = 'pantry' as const;
        this.worse = [];
        const soup = cook.chore === 'peel' && cook.works;
        this.change = soup ? Math.min(1, this.hotel.health - this.health) : undefined;
        if (soup) this.health = Math.min(this.hotel.health, this.health + 1);
        this.ctx.sfx(soup ? 'levelup' : 'lock');
        return 2600;
      }] : []),
      () => {
        const damage = this.broken().reduce((sum, room) => sum + this.cracks.get(room)!, 0);
        this.focus = undefined;
        this.worse = damage ? this.broken() : [];
        this.change = -damage;
        this.health = Math.max(0, this.health - damage);
        this.ctx.sfx(damage ? 'damage' : 'levelup');
        return Math.max(3000, this.ctx.say(damage ? 'gremlinDamage' : 'gremlinSafe') + 700);
      },
    ], () => {
      this.hour.done = true;
      this.worse = [];
      this.change = undefined;
      if (!this.health) this.collapse();
      else this.hear();
    });
  }

  private hear() {
    const places = [...this.hour.shifts].filter(([, s]) => s.room).map(([player, s]) => ({ player, room: s.room!, failed: !s.works }));
    const reports = hearGuests(places, this.pool, this.ctx.players.length > 5 ? 2 : 1);
    this.hour.reports = reports;
    markUsed('gremlin-reports', reports.map((r) => r.template));
    if (!reports.length) {
      this.talk();
      return;
    }
    this.stage = 'report';
    this.ctx.sfx('ding');
    this.step.after(Math.max(4500 + 2500 * reports.length, this.ctx.say('gremlinReport') + 3000), () => this.talk());
    this.ctx.push();
  }

  private talk() {
    if (this.isLastHour) {
      this.morning();
      return;
    }
    this.stage = 'talk';
    this.ctx.music('tense');
    this.collect(talkMs(this.ctx.players.length) + this.ctx.say('gremlinTalk'), () => this.vote());
  }

  /** Nobody can be locked up twice in a row. */
  private vote() {
    this.stop();
    this.phase = 'vote';
    this.openVote(this.ctx.players.filter((p) => p !== this.locked));
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('gremlinVote'), () => this.countVotes(() => {
      const [most] = this.guilty;
      this.locked = this.ctx.players.find((p) => p.id === most);
      this.ctx.sfx(this.locked ? 'lock' : 'trombone');
      const spoken = this.locked ? this.ctx.say('gremlinLocked', nameOf(this.locked)) : this.ctx.say('gremlinFree');
      this.step.after(Math.max(3200, spoken + 700), () => this.nextHour());
    }));
  }

  private openVote(suspects: Player[]) {
    this.voting = 'vote';
    this.guilty = [];
    this.accusation = new Accusation(suspects, this.ctx.players, { nobody: true });
  }

  private countVotes(next: () => void) {
    this.voting = 'count';
    const cast = this.accusation.tv(false).voted.length;
    this.step.after(votesMs(cast) + 900, () => {
      this.voting = 'verdict';
      const most = this.accusation.most();
      this.guilty = most.length === 1 ? most : [];
      next();
      this.ctx.push();
    });
    this.ctx.push();
  }

  private morning() {
    this.stage = 'morning';
    this.locked = undefined;
    this.ctx.music('calm');
    this.ctx.sfx('truth');
    this.step.after(Math.max(5500, this.ctx.say('gremlinMorning') + 1200), () => this.lastVote());
    this.ctx.push();
  }

  private collapse() {
    this.stage = 'collapse';
    this.locked = undefined;
    this.ctx.music('none');
    this.ctx.sfx('crash');
    this.step.after(Math.max(6000, this.ctx.say('gremlinCollapse') + 1200), () => this.lastVote());
    this.ctx.push();
  }

  private lastVote() {
    this.stop();
    this.phase = 'last';
    this.openVote(this.ctx.players);
    this.ctx.music('tense');
    this.collect(LAST_MS + this.ctx.say('gremlinLast'), () => this.countVotes(() => {
      [this.accused] = this.guilty;
      this.step.after(1800, () => this.doubt());
    }));
  }

  private get right() {
    return this.accused === NOBODY ? !this.gremlins.length : this.gremlins.some((g) => g.id === this.accused);
  }

  private get outcome(): Outcome {
    if (this.health) return this.right ? 'triumph' : 'stands';
    if (!this.gremlins.length) return 'ruin';
    return this.right ? 'draw' : 'gremlin';
  }

  private doubt() {
    this.phase = 'reveal';
    this.reveal = 'doubt';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(3200, this.ctx.say(this.accused ? 'gremlinDoubt' : 'gremlinTie') + 1000), () => this.truth());
    this.ctx.push();
  }

  private truth() {
    this.reveal = 'truth';
    const named = this.ctx.players.find((p) => p.id === this.accused);
    this.ctx.sfx(this.right ? 'fanfare' : 'trombone');
    const spoken = !this.gremlins.length ? this.ctx.say(this.right ? 'gremlinNone' : 'gremlinNoneWrong')
      : this.right ? this.ctx.say('gremlinCaught') : named ? this.ctx.say('gremlinInnocent', nameOf(named)) : this.ctx.say('gremlinWrong');
    const hidden = this.gremlins.some((g) => g.id !== this.accused);
    this.step.after(Math.max(3500, spoken + 900), () => (hidden ? this.culprit() : this.recap()));
    this.ctx.push();
  }

  private culprit() {
    this.reveal = 'culprit';
    this.ctx.sfx('scream');
    const hidden = this.gremlins.filter((g) => g.id !== this.accused);
    this.step.after(Math.max(4000, this.ctx.say('gremlinCulprit', ...hidden.map(nameOf)) + 1200), () => this.recap());
    this.ctx.push();
  }

  private recap() {
    this.phase = 'recap';
    this.ctx.music('calm');
    this.ctx.sfx('paper');
    this.step.after(Math.max(6000 + 1600 * this.hours.length, this.ctx.say('gremlinRecap') + 5000), () => this.ending());
    this.ctx.push();
  }

  private ending() {
    this.stop();
    this.phase = 'final';
    this.ctx.music('none');
    this.ctx.sfx(this.health ? 'applause' : 'boo');
    this.ctx.say(({ triumph: 'gremlinTriumph', stands: 'gremlinStands', draw: 'gremlinDraw', gremlin: 'gremlinWins', ruin: 'gremlinRuin' } as const)[this.outcome]);
    this.ctx.push();
  }

  protected isDone(player: Player) {
    if (this.phase === 'roles') return this.informed.has(player);
    if (this.phase === 'vote' || this.phase === 'last') return this.accusation.isDone(player);
    if (this.stage === 'choose') return this.hour.shifts.has(player);
    if (this.stage === 'work') return this.hour.shifts.get(player)?.signed ?? true;
    return this.ready.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.timer() || this.isDone(player)) return;
    if (this.phase === 'roles') {
      if (action !== 'ready') return;
      this.informed.add(player);
    } else if (this.phase === 'vote' || this.phase === 'last') {
      if (action !== 'accuse' || !this.accusation.vote(player, value)) return;
    } else if (this.stage === 'choose') {
      if (action !== 'go') return;
      if (player === this.locked) {
        if (value !== 'peel' && value !== 'listen') return;
        this.addShift(player, { chore: value });
      } else {
        const room = this.broken().find((id) => id === value);
        if (!room) return;
        this.addShift(player, { room });
      }
    } else if (this.stage === 'work') {
      if (!this.workOn(this.hour.shifts.get(player)!, player, action, value)) return;
    } else if (this.stage === 'talk') {
      if (action !== 'ready') return;
      this.ready.add(player);
    }
    this.submitted();
  }

  /** Returns whether the shift is over. */
  private workOn(shift: Shift, player: Player, action: string, value: unknown): boolean {
    if (action === 'task' && typeof value === 'boolean' && shift.won === undefined) {
      shift.won = value;
      if (shift.chore === 'listen' && value) shift.clue = this.overhear();
      this.ctx.push();
    }
    if (action !== 'sign' || shift.won === undefined || !shift.pens.includes(value as Pen)) return false;
    shift.signed = true;
    shift.sabotage = Boolean(shift.room) && value === shift.special && this.gremlins.includes(player);
    return true;
  }

  private overhear() {
    const others = [...this.hour.shifts].filter(([, s]) => s.room);
    if (!others.length) return 'You heard nothing at all.';
    const [who, { room }] = pick(others);
    return `${who.name} is ${ROOMS[room!].at}. You are sure.`;
  }

  /** What bots suspect, from the rooms where repairs failed. They cheat a little, as if everybody told them the truth. */
  private suspicion(suspect: Player) {
    return this.hours.filter((hour) => hour.done).reduce((sum, { shifts }) => {
      const room = shifts.get(suspect)?.room;
      const there = [...shifts.values()].filter((s) => room && s.room === room);
      return sum + (there.length ? there.filter((s) => !s.works).length / there.length : 0);
    }, Math.random() * 1.6);
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3 || !this.timer() || this.isDone(player)) return;
    if (this.phase === 'roles' || (this.phase === 'night' && this.stage === 'talk')) this.action(player, 'ready', undefined);
    else if (this.phase === 'vote' || this.phase === 'last') {
      const suspects = this.accusation.suspects.filter((s) => s !== player && !(this.gremlins.includes(player) && this.gremlins.includes(s)));
      const rated = suspects.map((s) => ({ id: s.id, how: this.suspicion(s) })).sort((a, b) => b.how - a.how);
      this.action(player, 'accuse', !rated.length || rated[0].how < 1.2 ? NOBODY : rated[0].id);
    } else if (this.stage === 'choose') {
      const rooms = this.broken().flatMap((id) => Array<RoomId>(this.cracks.get(id)!).fill(id));
      this.action(player, 'go', player === this.locked ? pick(['peel', 'listen']) : pick(rooms));
    } else if (this.stage === 'work') {
      const shift = this.hour.shifts.get(player)!;
      if (shift.won === undefined) {
        if (Math.random() < 0.4) this.action(player, 'task', Math.random() < 0.88);
        return;
      }
      const wicked = this.gremlins.includes(player) && Math.random() < 0.7;
      this.action(player, 'sign', wicked ? shift.special : shift.pens.find((p) => p !== shift.special));
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const night = this.phase === 'night' && this.hours.length > 0;
    return [
      ...(this.phase === 'roles' ? [{ id: 'hour', label: 'Start the night' }] : []),
      ...(night && this.stage === 'choose' ? [{ id: 'work', label: 'Everybody to a room' }] : []),
      ...(night && this.stage === 'work' ? [{ id: 'results', label: 'All repairs done' }, { id: 'sabotage', label: 'One repair fails' }] : []),
      ...(night && this.stage === 'talk' ? [{ id: 'vote', label: 'Vote now' }] : []),
      ...(this.phase === 'vote' ? [{ id: 'lock', label: 'Lock up', player: true }] : []),
      ...(night ? [{ id: 'morning', label: 'Morning comes' }, { id: 'collapse', label: 'The hotel collapses' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if ((action === 'game' || action === 'lock') && !player) return;
    this.stop();
    if (action === 'hour') this.nextHour();
    else if (action === 'work') this.work();
    else if (action === 'results' || action === 'sabotage') {
      [...this.hour.shifts.values()].forEach((s, i) => (s.won = action === 'results' || i > 0));
      this.results();
    } else if (action === 'vote') this.vote();
    else if (action === 'lock') {
      this.locked = player;
      this.nextHour();
    } else if (action === 'morning') this.morning();
    else if (action === 'collapse') {
      this.health = 0;
      this.collapse();
    } else if (action === 'game') {
      const wicked = this.gremlins.includes(player!);
      this.health = wicked ? 0 : Math.max(1, this.health);
      this.accused = wicked ? undefined : this.gremlins[0]?.id ?? NOBODY;
      this.ending();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'recap' || (this.phase === 'night' && this.stage === 'report');
  }

  private log() {
    return this.hours.filter((h) => h.done).map(({ shifts, locked }) => {
      const repairs = [...shifts.values()].filter((s) => s.room);
      const worked = repairs.filter((s) => s.works).length;
      return { worked, failed: repairs.length - worked, locked: locked?.id };
    });
  }

  private rooms(): RoomView[] {
    return ROOM_IDS.map((id) => ({ id, cracks: this.cracks.get(id)!, ...this.seen.get(id) }));
  }

  private deeds(): RecapTv['hours'] {
    return this.hours.filter((h) => h.done).map(({ shifts }) => ({
      deeds: this.gremlins.flatMap((g) => {
        const s = shifts.get(g);
        if (!s) return [];
        if (!s.room) return [{ by: g.id, what: 'Sat in the pantry', bad: false }];
        const { at } = ROOMS[s.room];
        return [{ by: g.id, bad: s.sabotage, what: s.sabotage ? `Sabotage ${at}` : s.works ? `A real repair ${at}` : `Really failed ${at}` }];
      }),
      luck: [...shifts].filter(([p, s]) => s.room && !s.works && !s.sabotage && !this.gremlins.includes(p))
        .map(([p, s]) => `${p.name}, ${ROOMS[s.room!].at}`),
    }));
  }

  private noteOf(player: Player) {
    const shifts = this.hours.filter((h) => h.done).flatMap((h) => h.shifts.get(player) ?? []).filter((s) => s.room);
    const count = this.gremlins.includes(player) ? shifts.filter((s) => s.sabotage).length : shifts.filter((s) => s.works).length;
    return this.gremlins.includes(player) ? `${count} sabotage${count === 1 ? '' : 's'}` : `${count} of ${shifts.length} fixed`;
  }

  tvView(): SceneView<NightTv | RolesTv | VoteTv | RevealTv | RecapTv | EndTv | object> {
    const timer = this.timer();
    const waitedFor = () => (timer ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : []);
    switch (this.phase) {
      case 'intro': return { scene: 'intro', data: {} };
      case 'roles': return { scene: 'roles', timer, data: { ready: waitedFor(), most: this.ctx.players.length >= 7 ? 2 : 1 } };
      case 'night': {
        const chore = this.locked && this.hour.shifts.get(this.locked);
        const known = this.stage === 'results' && this.focus === 'pantry' && chore?.chore;
        return {
          scene: `night-${this.hours.length}`, timer,
          data: {
            stage: this.stage, hour: this.hours.length - 1, rooms: this.rooms(), health: this.health, most: this.hotel.health, change: this.change, focus: this.focus,
            worse: this.worse, locked: this.locked?.id, pantry: known ? { chore: known, done: chore!.works } : undefined, ready: waitedFor(),
            reports: this.stage === 'report' || this.stage === 'talk' ? this.hour.reports.map(({ guest, text, fact }) => ({ guest, text, fact })) : [],
            log: this.log(),
          },
        };
      }
      case 'vote':
      case 'last': return {
        scene: `${this.phase}-${this.hours.length}`, timer,
        data: {
          stage: this.voting, hour: this.hours.length - 1, board: this.accusation.tv(this.voting !== 'vote'), guilty: this.guilty, log: this.log(),
          facts: this.hours.flatMap(({ reports }, hour) => (this.phase === 'last' || hour === this.hours.length - 1 ? reports : [])
            .map(({ fact, guest }) => ({ hour, text: fact, wrongIn: GUESTS[guest].wrongIn }))),
          stood: this.phase === 'last' ? this.health > 0 : undefined,
        },
      };
      case 'reveal': {
        const told = this.reveal !== 'doubt';
        const gremlins = this.reveal === 'culprit' || (told && this.right) ? this.gremlins.map((g) => g.id) : undefined;
        return { scene: 'reveal', data: {
          stage: this.reveal, accused: this.accused, right: told ? this.right : undefined,
          gremlins: this.reveal === 'truth' ? gremlins?.filter((id) => id === this.accused) : gremlins,
        } };
      }
      case 'recap': return { scene: 'recap', data: { hours: this.deeds(), gremlins: this.gremlins.map((g) => g.id) } };
      case 'final': return { scene: 'final', data: {
        outcome: this.outcome, stood: this.health > 0, right: this.right,
        places: this.ctx.players.map((p) => ({ id: p.id, gremlin: this.gremlins.includes(p), note: this.noteOf(p) })),
      } };
    }
  }

  private roleOf(player: Player) {
    const gremlin = this.gremlins.includes(player);
    return { gremlin, friends: gremlin ? this.gremlins.filter((g) => g !== player).map((g) => g.name) : [] };
  }

  /** What a player may remember: where they were, and what they heard. */
  private notesOf(player: Player) {
    return this.hours.flatMap(({ shifts, done }, hour) => {
      const s = shifts.get(player);
      if (!s || !done) return [];
      return [{ hour, text: s.clue ?? (s.room ? `${ROOMS[s.room].at[0].toUpperCase()}${ROOMS[s.room].at.slice(1)}` : s.chore === 'peel' ? 'Peeling potatoes' : 'At the door, but no luck') }];
    });
  }

  playerView(player: Player): SceneView<NightPhone | VotePhone | EndPhone | object> {
    const timer = this.timer();
    switch (this.phase) {
      case 'intro':
      case 'recap': return { scene: this.phase, data: {} };
      case 'roles': return { scene: 'roles', timer, data: { role: this.roleOf(player), ready: this.informed.has(player) } };
      case 'night': {
        const shift = this.hour.shifts.get(player);
        const working = this.stage === 'work';
        const screen = this.stage === 'choose' || working || this.stage === 'talk' ? this.stage : 'watch';
        return {
          scene: `${screen}-${this.hours.length}`, timer,
          data: {
            role: this.roleOf(player), hour: this.hours.length - 1, rooms: this.rooms(), locked: this.locked === player,
            chosen: shift?.room ?? shift?.chore, task: working ? shift?.task : undefined,
            step: !working || !shift ? undefined : shift.signed ? 'done' : shift.won === undefined ? 'task' : 'sign',
            won: working ? shift?.won : undefined, pens: shift?.pens ?? ['red', 'blue'], special: shift?.special ?? 'red', clue: shift?.clue,
            notes: this.stage === 'talk' ? this.notesOf(player) : [], ready: this.ready.has(player),
          },
        };
      }
      case 'vote':
      case 'last': return { scene: `${this.phase}-${this.hours.length}`, timer, data: { board: this.accusation.phone(player), hour: this.hours.length - 1 } };
      case 'reveal': return { scene: 'reveal', data: {} };
      case 'final': return { scene: 'final', data: { outcome: this.outcome, gremlin: this.gremlins.includes(player) } };
    }
  }
}

export const gremlin: GameDefinition<Template[]> = {
  id: 'gremlin',
  name: 'Gremlin on the Night Shift',
  tagline: 'The hotel is fine. Somebody is not.',
  inspiredBy: 'Among Us',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['roles', 'lies', 'quick', 'talk'],
  intro: 'gremlinIntro',
  prepare: () => ({ content: pickUnused('gremlin-reports', TEMPLATES, TEMPLATES.length), lines: [] }),
  create: (ctx, content) => new GremlinGame(ctx, [...content]),
};
