import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { lockName, newRoom, nextStep, type Room, type Spot } from './room.ts';
import {
  DOOR, FIND_POINTS, HINT_POINTS, ITEMS, LOCK_POINTS, MINUTE_POINTS, OUT_POINTS, RECIPES, ROOMS, TROUBLES, WRONG_POINTS, type ItemId, type LockedPhone, type LockedTv, type SpotPhone, type SpotTv,
} from './view.ts';

const ROOM_MS = 8 * 60_000;
const IDLE_MS = 15 * 60_000;
/** So that nobody tries all codes. */
const JAM_MS = 4000;

const PLACES = [
  ['The Spare Room', '#5b6f9a'], ['The Other Kitchen', '#a8653f'], ['The Room for Later', '#5f8a5a'], ['The Cupboard of Regret', '#8a4f7a'], ['The Waiting Room', '#4f8a90'], ['The Guest Prison', '#7a5a4a'], ['The Museum of Socks', '#96803a'], ['The Quiet Corner', '#5a5aa0'],
  ['The Lost Property Office', '#93505a'], ['The Wrong Bathroom', '#3f8a78'],
];

class LockedGame extends TimedGame implements Game {
  private phase: 'intro' | 'room' | 'final' = 'intro';
  private stage: LockedTv['stage'] = 'search';
  private round = 0;
  private places = shuffle(PLACES);
  private room!: Room;
  private opened = new Set<number>();
  private bag: ItemId[] = [];
  /** Who searches what, in the order of the players. */
  private dealt: Player[] = [];
  private jammed = new Map<Player, number>();
  private wrong = 0;
  private hints = 0;
  private hint?: { text: string; for: Player };
  private event?: LockedTv['event'];
  private escaped = 0;
  private points = 0;
  private locks = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'lockedin');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('lockedinIntro');
    this.step.hold(() => this.nextRoom());
  }

  private get alone() {
    return this.ctx.players.length === 1;
  }

  private nextRoom() {
    this.phase = 'room';
    this.stage = 'search';
    this.round++;
    const order = shuffle(this.ctx.players);
    this.room = newRoom(order.length);
    // The open places come first, so everybody has something to search at once.
    this.dealt = this.room.spots.map((_, i) => order[i % order.length]);
    this.opened.clear();
    this.bag = [];
    this.wrong = this.hints = this.points = 0;
    this.hint = this.event = undefined;
    this.board.newRound();
    this.ctx.music('spooky');
    this.ctx.sfx('lock');
    this.ctx.say(this.round === ROOMS ? 'lockedinLast' : 'lockedinRoom');
    this.wait();
  }

  private wait() {
    if (!this.alone) this.collect(ROOM_MS, () => this.close(false), false);
    else this.collect(IDLE_MS, () => this.showFinal(), false, true);
  }

  /** The room is finished by all of them together. */
  protected isDone() {
    return false;
  }

  private get playing() {
    return this.phase === 'room' && this.stage === 'search';
  }

  /** Whoever searches there, or the next one while that phone is gone. */
  private ownerOf(spot: number): Player {
    const { players } = this.ctx;
    const owner = this.dealt[spot];
    if (owner.connected) return owner;
    const at = players.indexOf(owner);
    return [...players.slice(at + 1), ...players.slice(0, at)].find((p) => p.connected) ?? owner;
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.playing) return;
    if (this.act(player, action, value) && this.playing) {
      if (this.alone) this.wait();
      else this.ctx.push();
    }
  }

  private act(player: Player, action: string, value: any): boolean {
    if (action === 'hint') return this.giveHint(player);
    if (action === 'combine') return this.combine(player, value);
    if (action === 'search') {
      const spot = this.closedSpot(player, value);
      if (!spot || spot.item || spot.code) return false;
      this.open(player, spot);
      return true;
    }
    if (action === 'use') {
      const spot = this.closedSpot(player, value?.spot);
      if (!spot?.item || !this.bag.includes(value.item)) return false;
      if (spot.item !== value.item) {
        this.tell(player, `${ITEMS[value.item as ItemId]}? The ${spot.name} does not care.`, spot.id, false);
        this.ctx.sfx('click');
        return true;
      }
      this.bag.splice(this.bag.indexOf(value.item), 1);
      this.unlock(player, spot);
      return true;
    }
    return action === 'code' && typeof value?.code === 'string' && this.enter(player, value);
  }

  private closedSpot(player: Player, id: unknown): Spot | undefined {
    const spot = this.room.spots[id as number];
    return spot && !this.opened.has(spot.id) && this.ownerOf(spot.id) === player ? spot : undefined;
  }

  private enter(player: Player, { spot: id, code }: { spot: number; code: string }) {
    const spot = id === DOOR ? undefined : this.closedSpot(player, id);
    const lock = id === DOOR ? this.room.door : spot?.code;
    if (!lock || code.length !== lock.code.length || (this.jammed.get(player) ?? 0) > this.ctx.clock.now()) return false;
    if (code === lock.code) {
      if (spot) this.unlock(player, spot);
      else {
        this.score(player);
        this.close(true);
      }
      return true;
    }
    this.wrong++;
    this.jammed.set(player, this.ctx.clock.now() + JAM_MS);
    this.ctx.reject(player, 'Wrong code. Wait a moment.');
    this.ctx.buzz(player, 300);
    this.ctx.sfx('damage');
    this.tell(player, `Wrong code for the ${lockName(this.room, id)}.`, id, false);
    if (!this.ctx.talking()) this.ctx.say('lockedinWrong');
    return true;
  }

  private score(player: Player) {
    this.board.award(player, LOCK_POINTS);
    this.locks.set(player, (this.locks.get(player) ?? 0) + 1);
  }

  private unlock(player: Player, spot: Spot) {
    this.score(player);
    this.open(player, spot);
    this.ctx.sfx('latch');
    if (!this.ctx.talking()) this.ctx.say('lockedinOpen', nameOf(player));
  }

  private open(player: Player, spot: Spot) {
    this.opened.add(spot.id);
    this.hint = undefined;
    this.bag.push(...spot.items);
    if (!spot.joke) this.board.award(player, FIND_POINTS);
    const found = [...spot.items.map((i) => ITEMS[i]), ...(spot.notes.length ? [spot.notes.length > 1 ? `${spot.notes.length} notes` : 'A note'] : [])].join(', ');
    this.tell(player, `The ${spot.name}: ${found || 'nothing useful'}.`, spot.id, !spot.joke);
    this.ctx.sfx(spot.joke ? 'creak' : 'ding');
  }

  private combine(player: Player, pair: unknown) {
    if (!Array.isArray(pair) || pair[0] === pair[1] || !pair.every((i) => this.bag.includes(i))) return false;
    const recipe = RECIPES.find(([a, b]) => pair.includes(a) && pair.includes(b));
    if (!recipe) {
      this.ctx.reject(player, 'These two do not fit together.');
      return false;
    }
    this.bag = [...this.bag.filter((i) => !pair.includes(i)), recipe[2]];
    this.hint = undefined;
    this.board.award(player, FIND_POINTS);
    this.tell(player, `${ITEMS[recipe[0]]} and ${ITEMS[recipe[1]].toLowerCase()}: ${ITEMS[recipe[2]].toLowerCase()}!`, undefined, true);
    this.ctx.sfx('build');
    if (!this.ctx.talking()) this.ctx.say('lockedinCombine');
    return true;
  }

  private giveHint(player: Player) {
    const step = nextStep(this.room, this.opened, this.bag);
    if (!step || this.hint) return false;
    this.hints++;
    const name = (id: number) => `the ${lockName(this.room, id)}`;
    const text = 'search' in step ? `Nobody has searched ${name(step.search)} yet.` : 'use' in step ? `Try this on ${name(step.spot)}: ${ITEMS[step.use].toLowerCase()}.`
      : 'combine' in step ? `Put these together: ${ITEMS[step.combine[0]].toLowerCase()} and ${ITEMS[step.combine[1]].toLowerCase()}.` : `You have all notes for ${name(step.code)}. Read them together.`;
    this.hint = { text, for: player };
    this.tell(player, text, undefined, true);
    this.ctx.sfx('pop');
    if (!this.ctx.talking()) this.ctx.say('lockedinHint');
    return true;
  }

  private tell(player: Player, text: string, spot: number | undefined, good: boolean) {
    this.event = { n: (this.event?.n ?? 0) + 1, id: player.id, text, spot, good };
  }

  private close(out: boolean) {
    const left = this.alone ? 0 : Math.floor(this.step.view().endsIn / 60_000);
    this.stop();
    this.stage = out ? 'out' : 'late';
    if (out) {
      this.escaped++;
      this.points = Math.max(0, OUT_POINTS + left * MINUTE_POINTS - this.wrong * WRONG_POINTS - this.hints * HINT_POINTS);
      for (const p of this.ctx.players) this.board.award(p, this.points);
    }
    this.ctx.music('none');
    this.ctx.sfx(out ? 'levelup' : 'trombone');
    this.step.after(Math.max(4500, this.ctx.say(out ? 'lockedinOut' : 'lockedinLate') + 500), () => (this.round >= ROOMS ? this.showFinal() : this.nextRoom()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'lockedinWinner', loser: 'lockedinLoser', record: 'lockedinRecord', alone: 'lockedinAloneEnd' }, (p) => {
      const locks = this.locks.get(p) ?? 0;
      return `escaped from ${this.escaped} of ${ROOMS} rooms and opened ${locks} ${locks === 1 ? 'lock' : 'locks'}`;
    });
  }

  autoplay(player: Player) {
    if (!this.playing || Math.random() < 0.6) return;
    const step = nextStep(this.room, this.opened, this.bag);
    if (!step) return;
    if ('combine' in step) return this.action(player, 'combine', step.combine);
    if ('code' in step) {
      const lock = step.code === DOOR ? this.room.door : this.room.spots[step.code].code!;
      const code = Math.random() < 0.15 ? String(Math.random()).slice(2, 2 + lock.code.length) : lock.code;
      return this.action(step.code === DOOR ? player : this.ownerOf(step.code), 'code', { spot: step.code, code });
    }
    const mine = this.room.spots.filter((s) => !s.item && !s.code && !this.opened.has(s.id) && this.ownerOf(s.id) === player);
    if ('use' in step) this.action(this.ownerOf(step.spot), 'use', { item: step.use, spot: step.spot });
    else if (mine.length) this.action(player, 'search', pick(mine).id);
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'step', label: 'Next step' }, { id: 'hint', label: 'Asks for a hint', player: true }, { id: 'wrong', label: 'Enters a wrong code', player: true },
      { id: 'out', label: 'Open the door' }, { id: 'late', label: 'Time is up' }, { id: 'last', label: 'Last room' }, { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.playing) return;
    const [first] = this.ctx.players;
    if (action === 'step') {
      const step = nextStep(this.room, this.opened, this.bag);
      if (!step) return;
      if ('combine' in step) this.action(first, 'combine', step.combine);
      else if ('search' in step) this.action(this.ownerOf(step.search), 'search', step.search);
      else if ('use' in step) this.action(this.ownerOf(step.spot), 'use', { item: step.use, spot: step.spot });
      else if (step.code === DOOR) this.action(first, 'code', { spot: DOOR, code: this.room.door.code });
      else this.action(this.ownerOf(step.code), 'code', { spot: step.code, code: this.room.spots[step.code].code!.code });
    } else if (action === 'hint' && player) this.action(player, 'hint', undefined);
    else if (action === 'wrong' && player) this.action(player, 'code', { spot: DOOR, code: '0'.repeat(this.room.door.code.length) });
    else if (action === 'out' || action === 'late') this.close(action === 'out');
    else if (action === 'last') {
      this.round = ROOMS - 1;
      this.nextRoom();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  presence(player: Player) {
    super.presence(player);
    if (this.playing) this.ctx.push();
  }

  private spotView = (spot: Spot): SpotTv => ({
    id: spot.id, kind: spot.kind, name: spot.name, color: spot.color, owner: this.ownerOf(spot.id).id, state: this.opened.has(spot.id) ? 'open' : spot.code ? 'code' : spot.item ? 'locked' : 'closed',
  });

  tvView(): SceneView<LockedTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const { clock, flags, shelf, spots } = this.room;
    const [name, wall] = this.places[this.round - 1];
    const scores = this.ctx.players.map((p) => ({ id: p.id, score: this.board.of(p) }));
    return {
      scene: `room-${this.round}`, timer: this.timer(),
      data: { stage: this.stage, round: this.round, bag: this.bag, clock, flags, shelf, name, wall, spots: spots.map(this.spotView), scores, event: this.event, points: this.points },
    };
  }

  playerView(player: Player): SceneView<LockedPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const mine = this.room.spots.filter((s) => this.ownerOf(s.id) === player);
    const spots = mine.map((s): SpotPhone => {
      const open = this.opened.has(s.id);
      return { ...this.spotView(s), trouble: s.item && !open ? TROUBLES[s.item] : undefined, found: open ? { items: s.items, notes: s.notes.map((n) => n.text), joke: s.joke } : undefined };
    });
    return {
      scene: `room-${this.round}`, timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, bag: this.bag, spots, digits: this.room.door.code.length, score: this.board.of(player), alone: this.alone,
        codes: Object.fromEntries(mine.flatMap((s) => (s.code ? [[s.id, s.code.code.length]] : []))), hint: this.hint?.for === player ? this.hint.text : undefined,
      },
    };
  }
}

export const lockedin: GameDefinition<undefined> = {
  id: 'lockedin',
  name: 'Locked In With Norbert',
  tagline: 'Three rooms, too many locks, and one robot who hid the keys.',
  inspiredBy: 'escape rooms',
  min: 1,
  max: 6,
  minutes: 20,
  party: 'together',
  tags: ['kids', 'talk'],
  intro: 'lockedinIntro',
  create: (ctx) => new LockedGame(ctx),
};
