import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Step } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { MONSTERS, type MonsterId, type RoomView, type RoomsPhase, type RoomsPhone, type RoomsTv } from './view.ts';

const HOUSES = 5;
const COPIES = 3;
const CHOOSE_MS = 25_000;
/** What each player gets from a room, roughly, if everybody is inside. */
const SHARES = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 12];
/** How long the door takes to open on the TV. */
const DOOR_MS = 900;

const HOUSE_NAMES = [
  'Grumble Manor', 'The Damp Palace', 'Creaky Cottage', 'Number 13', 'Cobweb Hall', 'The Moaning Mill', 'Mildew Lodge',
  'Shiver Towers', 'The Old Sock Factory', 'Gloom Grange', 'Soggy Bottom House', 'The Crooked Inn', 'Dustbin Castle',
  'Whisper Villa', 'The Forgotten Dentist', 'Rattle Court', 'Aunt Mabel\'s House', 'The Upside-Down Hotel', 'Fog End',
  'Coughing Abbey', 'The Empty Bakery', 'Splinter Hall', 'Bat View', 'The Leaning Library', 'Cold Soup Castle',
];

type Card = { value: number } | { monster: MonsterId };

class RoomsGame extends TimedGame implements Game {
  private phase: 'intro' | RoomsPhase | 'scores' | 'final' = 'intro';
  private scores: Scoreboard;
  private names = shuffle(HOUSE_NAMES);
  private house = 0;
  private copies = new Map<MonsterId, number>(MONSTERS.map((m) => [m, COPIES]));
  private deck: Card[] = [];
  private rooms: RoomView[] = [];
  private inside: Player[] = [];
  private carried = new Map<Player, number>();
  private saved = new Map<Player, number>();
  private lost = new Map<Player, number>();
  private choices = new Map<Player, 'leave' | 'stay'>();
  private leavers: Player[] = [];
  /** The sound of what is behind the door. */
  private cue = new Step(this.ctx.clock);

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('door');
    this.ctx.say('roomsIntro');
    this.step.hold(() => this.enterHouse());
  }

  private enterHouse() {
    this.house++;
    this.scores.newRound();
    const treasures = SHARES.map((share) => ({ value: Math.max(1, Math.round((share - Math.random()) * this.ctx.players.length)) }));
    const monsters = MONSTERS.flatMap((monster) => Array.from({ length: this.copies.get(monster)! }, () => ({ monster })));
    this.deck = shuffle<Card>([...treasures, ...monsters]);
    this.rooms = [];
    this.inside = [...this.ctx.players];
    for (const map of [this.carried, this.saved, this.lost]) map.clear();
    this.ctx.music('spooky');
    this.openRoom(this.ctx.say(this.house === HOUSES ? 'roomsLast' : 'roomsHouse'));
  }

  private openRoom(spoken = 0) {
    this.phase = 'open';
    this.choices.clear();
    this.leavers = [];
    const card = this.deck.pop()!;
    const again = 'monster' in card && this.rooms.some((r) => r.monster === card.monster);
    if ('monster' in card) this.rooms.push({ monster: card.monster, left: 0 });
    else {
      const share = Math.floor(card.value / this.inside.length);
      for (const p of this.inside) this.carried.set(p, this.bag(p) + share);
      this.rooms.push({ value: card.value, left: card.value % this.inside.length });
    }
    this.ctx.sfx('door');
    this.cue.after(DOOR_MS, () => this.ctx.sfx(again ? 'roar' : 'monster' in card ? 'ghost' : 'coin'));
    if (again) {
      this.step.after(DOOR_MS, () => this.flee(card.monster));
    } else {
      const quiet = !this.ctx.talking();
      if ('monster' in card) spoken = this.ctx.say('roomsMonster');
      else if (quiet && Math.random() < 0.4) spoken = this.ctx.say('roomsTreasure');
      this.step.after(Math.max(2600, spoken + 300), () => this.choose());
    }
    this.ctx.push();
  }

  private bag = (player: Player) => this.carried.get(player) ?? 0;

  private get floor() {
    return this.rooms.reduce((sum, r) => sum + r.left, 0);
  }

  private flee(monster: MonsterId) {
    this.phase = 'scared';
    this.copies.set(monster, this.copies.get(monster)! - 1);
    for (const p of this.inside) {
      this.lost.set(p, this.bag(p));
      this.carried.delete(p);
      this.ctx.buzz(p, 600);
    }
    this.ctx.music('none');
    this.step.after(Math.max(5000, this.ctx.say('roomsScared') + 1200), () => this.showScores());
    this.ctx.push();
  }

  private choose() {
    this.phase = 'choose';
    for (const p of this.inside) this.ctx.buzz(p, 100);
    this.collect(CHOOSE_MS, () => this.reveal());
  }

  protected isDone(player: Player) {
    return !this.inside.includes(player) || this.choices.has(player);
  }

  /** Whoever didn't choose in time goes home, so a lost phone never loses the treasure. */
  private reveal() {
    this.phase = 'leave';
    this.leavers = this.inside.filter((p) => this.choices.get(p) !== 'stay');
    this.inside = this.inside.filter((p) => !this.leavers.includes(p));
    if (this.leavers.length) {
      const { floor } = this;
      const share = Math.floor(floor / this.leavers.length);
      for (const r of this.rooms) r.left = 0;
      this.rooms[this.rooms.length - 1].left = floor % this.leavers.length;
      for (const p of this.leavers) {
        const total = this.bag(p) + share;
        this.saved.set(p, total);
        this.carried.delete(p);
        this.scores.award(p, total);
      }
      this.ctx.sfx('coin');
    } else this.ctx.sfx('whoosh');
    const spoken = this.comment();
    this.step.after(Math.max(2400, spoken + 400), () => (this.inside.length && this.deck.length ? this.openRoom() : this.showScores()));
    this.ctx.push();
  }

  private comment() {
    const { inside, leavers } = this;
    if (!inside.length) return this.ctx.say('roomsEmpty');
    if (leavers.length && inside.length === 1) return this.ctx.say('roomsAlone', nameOf(inside[0]));
    if (leavers.length === 1) return this.ctx.say('roomsLeft', nameOf(leavers[0]));
    if (leavers.length) return this.ctx.say('roomsLeftMany');
    // Someone who is alone has heard enough.
    return inside.length > 1 && !this.ctx.talking() ? this.ctx.say('roomsNobodyLeft') : this.ctx.talking();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    const last = this.house === HOUSES;
    const spoken = last ? 0 : this.ctx.say('roomsScores');
    this.step.after(Math.max(5000, spoken + 1500), () => (last ? this.showFinal() : this.enterHouse()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'roomsWinner', 'roomsLoser');
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'choose' || action !== 'choose' || this.isDone(player)) return;
    if (value !== 'leave' && value !== 'stay') return;
    this.choices.set(player, value);
    this.submitted();
  }

  /** The chance that the next door shows a monster for the second time. */
  private risk() {
    const met = this.rooms.flatMap((r) => r.monster ?? []);
    return this.deck.filter((c) => 'monster' in c && met.includes(c.monster)).length / Math.max(1, this.deck.length);
  }

  autoplay(player: Player) {
    if (this.phase !== 'choose' || this.isDone(player) || Math.random() > 0.4) return;
    this.action(player, 'choose', Math.random() < 0.08 + this.risk() * 1.2 ? 'leave' : 'stay');
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'choose' ? [{ id: 'monster', label: 'Same monster again' }] : []),
      ...(this.phase === 'choose' ? [{ id: 'tour', label: 'Everybody opens 10 rooms' }] : []),
      ...(this.phase === 'scores' || this.phase === 'intro' ? [] : [{ id: 'house', label: 'Wins the house', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    this.cue.cancel();
    if (action === 'monster') {
      const met = this.rooms.find((r) => r.monster)?.monster ?? pick(MONSTERS);
      if (!this.rooms.some((r) => r.monster)) this.rooms.push({ monster: met, left: 0 });
      this.deck.push({ monster: met });
      this.openRoom();
      return;
    }
    if (action === 'tour') {
      for (let i = 0; i < 9; i++) {
        const next = this.deck.findIndex((c) => 'value' in c);
        if (next < 0) break;
        const [card] = this.deck.splice(next, 1) as { value: number }[];
        this.rooms.push({ value: card.value, left: 1 });
        for (const p of this.inside) this.carried.set(p, this.bag(p) + Math.floor(card.value / this.inside.length));
      }
      this.openRoom();
      return;
    }
    if (!winner) return;
    if (this.phase !== 'scores') this.scores.fakeRound(winner, 30);
    if (action === 'house') {
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, 5);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  dispose() {
    super.dispose();
    this.cue.cancel();
  }

  private get exploring() {
    return this.phase !== 'intro' && this.phase !== 'scores' && this.phase !== 'final';
  }

  private scene() {
    return this.exploring ? `explore-${this.house}` : this.phase === 'scores' ? `scores-${this.house}` : this.phase;
  }

  private fate(player: Player) {
    const inside = this.inside.includes(player);
    if (this.phase === 'scared' && inside) return 'scared';
    if (this.phase !== 'leave') return undefined;
    return this.leavers.includes(player) ? 'leaves' : inside ? 'stays' : undefined;
  }

  tvView(): SceneView<RoomsTv | object> {
    if (!this.exploring) return { scene: this.scene(), data: this.phase === 'intro' ? {} : this.scores.tv() };
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        phase: this.phase as RoomsPhase,
        house: this.house,
        houses: HOUSES,
        name: this.names[this.house - 1],
        rooms: this.rooms,
        floor: this.floor,
        explorers: this.ctx.players.map((p) => ({
          id: p.id, inside: this.inside.includes(p), carried: this.bag(p), saved: this.saved.get(p), total: this.scores.of(p),
          fate: this.fate(p),
        })),
        done: this.phase === 'choose' ? [...this.choices.keys()].map((p) => p.id) : [],
      } satisfies RoomsTv,
    };
  }

  private danger(): RoomsPhone['danger'] {
    const risk = this.risk();
    return !risk ? 'none' : risk < 0.12 ? 'low' : risk < 0.24 ? 'medium' : 'high';
  }

  playerView(player: Player): SceneView<RoomsPhone | object> {
    if (!this.exploring) return { scene: this.scene(), data: this.phase === 'intro' ? {} : this.scores.phone(player) };
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        phase: this.phase as RoomsPhase,
        inside: this.inside.includes(player),
        carried: this.bag(player),
        floor: this.floor,
        saved: this.saved.get(player),
        lost: this.lost.get(player),
        choice: this.choices.get(player),
        met: [...new Set(this.rooms.flatMap((r) => r.monster ?? []))],
        danger: player.junior ? this.danger() : undefined,
      } satisfies RoomsPhone,
    };
  }
}

export const rooms: GameDefinition = {
  id: 'rooms',
  name: 'One More Room',
  tagline: 'Take the treasure and run, or open one more door.',
  inspiredBy: 'Incan Gold and Flip 7',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'cards', 'risk'],
  intro: 'roomsIntro',
  create: (ctx) => new RoomsGame(ctx),
};
