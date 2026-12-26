import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { stalk, wander } from './brain.ts';
import { HALF_SIZE, halfOf, HUNTS, huntOf, LUGGAGE, PLACES, placeOf, SCENTS, START, TRICKS, trickOf, type HuntId, type PlaceId, type TrickId } from './content.ts';
import {
  DROOL_DAY, GOALS, HEARTS, HUNT_HAND, STINK, TRICK_HAND, type Award, type Beat, type SeatView, type Side, type SmellFinalPhone,
  type SmellFinalTv, type SmellPhase, type SmellPhone, type SmellShared, type SmellTv, type Trail, type WhoPhone, type WhoTv,
} from './view.ts';

const WHO_MS = 20_000;
const CHOOSE_MS = 45_000;
const TRAIL_MS = 20_000;
/** This close to the end of a track, everybody gets nervous. */
const CLOSE = 3;

/** This many passengers start with one more place each, or the creature would always find somebody. */
const CROWD = 3;

interface Seat {
  player: Player;
  scent: string;
  hearts: number;
  smell: number;
  known: PlaceId[];
  /** The oldest first. */
  used: PlaceId[];
  tricks: TrickId[];
  pick?: PlaceId;
  trick?: TrickId;
  detour?: PlaceId;
  spent: boolean;
  strong: boolean;
  strongTomorrow: boolean;
  ready: boolean;
  at?: PlaceId;
  fate?: 'caught' | 'saved';
  news?: string;
  mine?: string;
  caught: number;
  helped: number;
  stank: number;
}

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const steps = (n: number) => `${n} step${n === 1 ? '' : 's'}`;

/** The places of one game: those it needs, two in each half, and others from the pool. */
export function drawMap(): PlaceId[] {
  const pool = shuffle(PLACES.map((p) => p.id).filter((id) => !START.includes(id)));
  const found = pool.find((id) => LUGGAGE.includes(id))!;
  const extras = shuffle([found, ...pool.filter((id) => id !== found).slice(0, 2 * HALF_SIZE - START.length - 1)]);
  const needed = shuffle(START);
  const each = START.length / 2;
  const half = () => shuffle([...needed.splice(0, each), ...extras.splice(0, HALF_SIZE - each)]);
  return [...half(), ...half()];
}

class SmellGame extends TimedGame implements Game {
  private phase: 'intro' | 'who' | SmellPhase | 'final' = 'intro';
  private answers = new Map<Player, boolean>();
  private creature!: Player;
  private seats: Seat[] = [];
  private readonly map = drawMap();
  private goals: { rescue: number; dinner: number };
  private rescue = 0;
  private dinner = 0;
  private day = 0;
  private hunts: HuntId[] = [];
  private huntDeck: HuntId[] = [];
  private trickDeck: TrickId[] = [];
  private hunt?: HuntId;
  /** The hunt card already worked, during the sniff. */
  private played = false;
  private target?: PlaceId;
  private spill?: PlaceId;
  private hunting = false;
  private trails: Trail[] = [];
  private lastTrail?: string;
  private calm = false;
  private calmTomorrow = false;
  private toothache = false;
  private toothacheTomorrow = false;
  private title = '';
  private note = '';
  private beat?: Beat;
  private beats = 0;
  private shown = { target: false, drool: false };
  private todo: (() => void)[] = [];
  private winner?: Side;
  private warned = new Set<Side>();

  constructor(ctx: GameContext) {
    super(ctx);
    this.goals = GOALS[ctx.players.length];
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player);
  private handOf = (s: Seat) => s.known.filter((id) => !s.used.includes(id));
  private isPlace = (id: unknown): id is PlaceId => this.map.some((place) => place === id);
  private names = (seats: Seat[]) => (seats.length > 3 ? `${seats.length} passengers` : list(seats.map((s) => s.player.name)));

  start() {
    this.ctx.music('none');
    this.ctx.sfx('storm');
    this.ctx.say('smellIntro');
    this.step.hold(() => this.askWho());
  }

  private askWho() {
    this.phase = 'who';
    this.ctx.music('spooky');
    this.collect(WHO_MS + this.ctx.say('smellVolunteer'), () => {
      const eager = this.ctx.players.filter((p) => this.answers.get(p));
      this.begin(pick(eager.length ? eager : this.ctx.players));
    }, false);
  }

  private begin(creature: Player) {
    this.creature = creature;
    const others = this.ctx.players.filter((p) => p !== creature);
    this.seats = others.map((player, i) => ({
      player, scent: SCENTS[i], hearts: HEARTS, smell: 1, known: [...START], used: [], tricks: [],
      spent: false, strong: false, strongTomorrow: false, ready: false, caught: 0, helped: 0, stank: 0,
    }));
    for (const s of this.seats) {
      this.search(s, others.length === 2 ? 2 : 1);
      this.discover(s, others.length >= CROWD ? 2 : 1);
    }
    this.fillHunts();
    this.phase = 'creature';
    this.title = `${creature.name} is the creature!`;
    this.note = 'It is hungry, it has a very big nose, and you crashed into its garden.';
    this.ctx.music('none');
    this.ctx.sfx('roar');
    this.ctx.buzz(creature, 500);
    this.step.after(Math.max(8000, this.ctx.say('smellCreature', nameOf(creature)) + 2500), () => this.nextDay());
    this.ctx.push();
  }

  private search(s: Seat, count: number) {
    for (let i = 0; i < count && s.tricks.length < TRICK_HAND; i++) {
      const at = this.trickDeck.findIndex((id) => !s.tricks.includes(id));
      if (at >= 0) s.tricks.push(...this.trickDeck.splice(at, 1));
      else {
        this.trickDeck = shuffle(TRICKS.map((t) => t.id));
        i--;
      }
    }
  }

  private fillHunts() {
    const fits = (id: HuntId) => !this.hunts.includes(id) && (!huntOf(id).late || this.day + 1 >= DROOL_DAY);
    while (this.hunts.length < HUNT_HAND) {
      if (!this.huntDeck.some(fits)) this.huntDeck = shuffle(HUNTS.map((c) => c.id));
      const at = this.huntDeck.findIndex(fits);
      this.hunts.push(...this.huntDeck.splice(at, 1));
    }
  }

  private get drools() {
    return this.day >= DROOL_DAY;
  }

  private nextDay() {
    this.day++;
    for (const s of this.seats) {
      Object.assign(s, {
        pick: undefined, trick: undefined, detour: undefined, spent: false, ready: false, at: undefined,
        fate: undefined, news: s.strongTomorrow ? 'Strong today!' : undefined, mine: undefined, strong: s.strongTomorrow, strongTomorrow: false });
    }
    this.hunt = this.target = this.spill = this.beat = undefined;
    this.played = this.hunting = false;
    this.shown = { target: false, drool: false };
    this.trails = [];
    this.calm = this.calmTomorrow;
    this.calmTomorrow = false;
    this.toothache = this.toothacheTomorrow;
    this.toothacheTomorrow = false;
    this.phase = 'choose';
    const news = this.day === DROOL_DAY;
    this.title = news ? 'The creature starts to drool!' : 'Passengers, where do you hide?';
    this.note = news
      ? 'From now on it also leaves a puddle: no help there, and you smell more.'
      : 'Choose in secret. Crossed-out places are used, and the creature sees them too.';
    const tense = this.goals.rescue - this.rescue <= CLOSE || this.goals.dinner - this.dinner <= CLOSE;
    this.ctx.music(tense ? 'tense' : 'spooky');
    if (news) this.ctx.sfx('slime');
    this.chat(this.warning() ?? (news ? 'smellDrool' : 'smellChoose'));
    this.collect(CHOOSE_MS, () => this.sniff());
  }

  /** Once per side, when it is about to win. */
  private warning(): LineKey | undefined {
    const near = ([['creature', this.goals.dinner - this.dinner], ['passengers', this.goals.rescue - this.rescue]] as const)
      .find(([side, left]) => left <= CLOSE && !this.warned.has(side));
    if (!near) return undefined;
    this.warned.add(near[0]);
    return near[0] === 'creature' ? 'smellNearDinner' : 'smellNearRescue';
  }

  private chat(line: LineKey, ...who: Player[]) {
    if (!this.ctx.talking()) this.ctx.say(line, ...who.map(nameOf));
  }

  /** One of those who smell the most. */
  private smelliest(except: string[] = []) {
    const left = this.seats.filter((s) => s.smell > 0 && !except.includes(s.player.id));
    const most = Math.max(...left.map((s) => s.smell));
    const worst = left.filter((s) => s.smell === most);
    if (!worst.length) return undefined;
    const one = pick(worst);
    // A second chance for whoever left the last trail, so that it feels as random as it is.
    return one.player.id === this.lastTrail ? pick(worst) : one;
  }

  private follow() {
    const s = this.smelliest(this.trails.map((t) => t.who));
    if (s) {
      this.trails.push({ who: s.player.id, scent: s.scent, half: halfOf(this.map, s.pick!) });
      this.lastTrail = s.player.id;
    }
    return s && this.trails[this.trails.length - 1];
  }

  private sniff() {
    this.phase = 'trail';
    for (const s of this.seats) {
      s.pick ??= wander(this.seatView(s), this.shared());
      s.ready = false;
    }
    const trail = this.calm ? undefined : this.follow();
    this.ctx.sfx('sniff');
    if (trail) {
      this.title = `Something that smells of ${trail.scent} went ${trail.half}!`;
      this.ctx.say(trail.half === 'north' ? 'smellNorth' : 'smellSouth');
    } else {
      this.title = 'It smells nothing at all';
      this.ctx.say('smellNoTrail');
    }
    this.note = 'Creature, choose where to hunt. Passengers, this is the moment for a trick card.';
    this.ctx.buzz(this.creature, 200);
    this.collect(TRAIL_MS, () => this.reveal(), false);
  }

  private reveal() {
    this.phase = 'show';
    this.target ??= stalk(this.shared());
    if (this.spill === this.target) this.spill = undefined;
    for (const s of this.seats) {
      if (s.trick === 'thoughts' && !s.detour) s.trick = undefined;
      if (s.trick) s.tricks.splice(s.tricks.indexOf(s.trick), 1);
    }
    if (this.hunt) this.hunts = this.hunts.filter((id) => id !== this.hunt);
    this.ctx.music('tense');
    this.todo = [
      () => this.walkOut(),
      () => this.showHunt(),
      ...this.seats.map((s) => () => this.changeMind(s)),
      () => this.showDrool(),
      () => this.lurk(),
      () => this.pounce(),
      ...this.seats.map((s) => () => this.breakDown(s)),
      ...this.map.map((id) => () => this.help(id)),
      ...this.seats.map((s) => () => this.lateTrick(s)),
      () => this.night(),
    ];
    this.onward();
  }

  private onward() {
    if (this.dinner >= this.goals.dinner) this.end('creature');
    else if (this.rescue >= this.goals.rescue) this.end('passengers');
    else (this.todo.shift() ?? (() => this.nextDay()))();
  }

  private show(kind: Beat['kind'], ms: number, title: string, note: string, more: Omit<Beat, 'n' | 'kind' | 'who'> & { who?: Seat[]; sfx?: Sfx } = {}) {
    const { who = [], sfx, ...rest } = more;
    this.beat = { n: ++this.beats, kind, who: who.map((s) => s.player.id), ...rest };
    this.title = title;
    this.note = note;
    if (sfx) this.ctx.sfx(sfx);
    this.step.after(ms, () => this.onward());
    this.ctx.push();
  }

  /** The secret trick of this passenger, if nothing stops it. */
  private trickIs(s: Seat, id: TrickId) {
    return s.trick === id && !(this.hunt === 'chewing' && !this.taped);
  }

  private get taped() {
    return this.seats.some((s) => s.trick === 'tape');
  }

  private hunted(id: HuntId) {
    return this.hunt === id && !this.taped;
  }

  private walkOut() {
    for (const s of this.seats) {
      s.at = s.pick;
      s.used.push(s.pick!);
    }
    const places = new Set(this.seats.map((s) => s.at)).size;
    this.show('go', 2800, 'Everybody walks out',
      places === 1 ? 'All to the same place. How brave.' : `${this.seats.length} passengers, ${places} places, one creature`, { who: this.seats, sfx: 'creak' });
  }

  private showHunt() {
    if (!this.hunt || this.played) {
      this.onward();
      return;
    }
    const { id, name, does } = huntOf(this.hunt);
    const taper = this.seats.find((s) => s.trick === 'tape');
    if (!taper) this.chat('smellHunt');
    this.show('hunt', Math.max(3600, this.ctx.talking() + 300), `Hunt card: ${name}`, taper ? `${taper.player.name} has sticky tape, so it does nothing.` : does,
      { hunt: id, off: !!taper, who: taper && [taper], sfx: taper ? 'paper' : 'card' });
    if (this.hunted('burp')) for (const s of this.seats) this.stink(s, 1);
    if (this.hunted('howl')) for (const s of this.seats) if (s.hearts === HEARTS) s.hearts--;
    this.ctx.push();
  }

  private stink(s: Seat, change: number) {
    s.smell = Math.min(STINK, s.smell + change);
  }

  private changeMind(s: Seat) {
    if (!s.detour || !this.trickIs(s, 'thoughts')) {
      this.onward();
      return;
    }
    s.used = [...s.used.filter((id) => id !== s.at), s.detour];
    s.at = s.detour;
    this.chat('smellChanged', s.player);
    this.show('mind', Math.max(2600, this.ctx.talking() + 300), `${s.player.name} has second thoughts!`,
      `And runs to ${placeOf(s.at).name}`, { who: [s], trick: 'thoughts', place: s.at, sfx: 'whoosh' });
  }

  private showDrool() {
    if (!this.spill) {
      this.onward();
      return;
    }
    this.shown.drool = true;
    const wet = this.seats.filter((s) => s.at === this.spill);
    const catches = this.hunted('tongue');
    for (const s of wet) this.stink(s, 1);
    if (wet.length) this.chat('smellPuddle');
    const note = catches ? 'And its tongue is in there too!'
      : wet.length ? `${this.names(wet)}: no help there, and 1 more smell` : 'Nobody stands in it. Lovely.';
    this.show('drool', Math.max(2400, wet.length ? this.ctx.talking() + 300 : 0), `Drool in ${placeOf(this.spill).name}`,
      note, { who: wet, place: this.spill, sfx: 'slime' });
  }

  private lurk() {
    this.show('sniff', 2600, 'It is coming...', 'Nobody breathe. Especially not you.', { sfx: 'sniff' });
  }

  private pounce() {
    const { target } = this;
    this.shown.target = true;
    const reached = this.seats.filter((s) => s.at === target || (this.hunted('tongue') && s.at === this.spill));
    const brave = reached.filter((s) => this.trickIs(s, 'shield'));
    const caught: Seat[] = [];
    const lucky: string[] = [];
    for (const s of reached) {
      const shield = brave.find((b) => b !== s && b.at === s.at);
      const free = this.trickIs(s, 'sandwich') ? 'a ham sandwich' : shield && !brave.includes(s) ? `${shield.player.name}'s brave face` : undefined;
      s.fate = free ? 'saved' : 'caught';
      s.mine = free ? `Saved by ${free}!` : 'It caught you!';
      if (free) lucky.push(`${s.player.name} is saved by ${free}.`);
      else caught.push(s);
    }
    const where = placeOf(target!).name;
    const luck = () => (lucky.length > 1 ? 'Several passengers are luckier than they deserve.' : lucky[0]);
    if (!caught.length) {
      const sulk = this.hunted('sulk');
      if (sulk) for (const s of this.seats) this.stink(s, 2);
      if (lucky.length) this.ctx.say('smellSaved');
      else this.ctx.say('smellNobody');
      this.show('pounce', Math.max(3400, this.ctx.talking() + 300), lucky.length ? 'So close!' : `Nobody in ${where}!`,
        luck() ?? (sulk ? 'It is a bad loser: everybody smells 2 more.' : 'It goes home hungry.'), { place: target, sfx: lucky.length ? 'chomp' : 'boo' });
      return;
    }
    const loss = this.hunted('roar') ? 2 : 1;
    const extra = this.hunted('feast') ? 2 : 1;
    for (const s of caught) {
      s.caught++;
      const dead = this.trickIs(s, 'dead') ? 'plays dead' : s.strong ? 'is too strong' : undefined;
      if (dead) lucky.push(`${s.player.name} ${dead}, and keeps all hearts.`);
      else s.hearts = Math.max(0, s.hearts - loss);
      s.mine = dead ? `Caught, but you ${s.strong ? 'are strong' : 'played dead'}. No hearts lost.` : `It caught you! You lose ${loss} heart${loss > 1 ? 's' : ''}.`;
      if (this.hunted('mud')) s.smell = STINK;
      if (this.hunted('fingers')) s.used.push(...shuffle(this.handOf(s).filter((id) => id !== 'river')).slice(0, 2));
      this.ctx.buzz(s.player, 600);
    }
    this.dinner = Math.min(this.goals.dinner, this.dinner + extra);
    if (caught.length === 1) this.ctx.say('smellCaught', nameOf(caught[0].player));
    else this.ctx.say('smellCaughtMany');
    this.show('pounce', Math.max(4000, this.ctx.talking() + 300), `It catches ${this.names(caught)}!`,
      luck() ?? `${caught.length > 1 ? 'They each lose' : 'That costs'} ${loss} heart${loss > 1 ? 's' : ''}. Dinner is ${steps(extra)} closer.`,
      { who: caught, place: target, sfx: caught.length > 1 ? 'chomp' : 'scream' });
  }

  private breakDown(s: Seat) {
    if (s.hearts) {
      this.onward();
      return;
    }
    s.hearts = HEARTS;
    s.used = [];
    s.mine = 'You gave up for a moment. New hearts, and all your cards are back.';
    this.dinner = Math.min(this.goals.dinner, this.dinner + 1);
    this.ctx.say('smellBroken', nameOf(s.player));
    this.show('broken', Math.max(3400, this.ctx.talking() + 300), `${s.player.name} has had enough!`,
      'Dinner is 1 step closer. New hearts, and all cards back.', { who: [s], sfx: 'trombone' });
  }

  private help(id: PlaceId) {
    const here = this.seats.filter((s) => s.at === id && s.fate !== 'caught' && id !== (this.shown.drool ? this.spill : undefined));
    if (!here.length || this.hunted('fog')) {
      for (const s of here) s.mine ??= 'Bad breath everywhere. No help today.';
      this.onward();
      return;
    }
    const twice = here.some((s) => this.trickIs(s, 'radio'));
    const notes: string[] = [];
    let sfx: Sfx = 'good';
    for (const s of here) {
      s.helped++;
      const times = this.trickIs(s, 'radio') ? 2 : 1;
      this.helpOne(s, id, times);
      this.stink(s, placeOf(id).smell);
    }
    if (id === 'wreck') {
      this.rescue = Math.min(this.goals.rescue, this.rescue + (twice ? 2 : 1));
      notes.push(`The rescue ship is ${steps(twice ? 2 : 1)} closer.`);
      this.chat('smellWreck');
      sfx = 'beep';
    } else if (id === 'nest') {
      this.dinner = Math.max(0, this.dinner - (twice ? 2 : 1));
      notes.push(`Its spoons are gone. Dinner goes back ${steps(twice ? 2 : 1)}.`);
      sfx = 'rattle';
    } else if (id === 'shop') {
      for (let i = 0; i < (twice ? 2 : 1); i++) {
        for (const s of this.seats) s.used = s.used.filter((used) => used !== s.used.find((x) => x !== s.at));
      }
      notes.push('Everybody gets their oldest used card back.');
      sfx = 'coin';
    } else if (id === 'geyser') {
      for (const s of this.seats) s.smell = Math.max(0, s.smell - (twice ? 2 : 1));
      notes.push(`Everybody smells ${twice ? 2 : 1} less.`);
      sfx = 'splash';
    } else if (id === 'canteen') {
      for (const s of this.seats) s.hearts = Math.min(HEARTS, s.hearts + (twice ? 2 : 1));
      notes.push('Soup for everybody, and hearts back.');
      sfx = 'levelup';
    } else if (id === 'cliff') {
      const loud = here.length > 1;
      if (loud) this.rescue = Math.min(this.goals.rescue, this.rescue + (twice ? 2 : 1));
      notes.push(loud ? `The rescue ship is ${steps(twice ? 2 : 1)} closer.` : 'One voice is not enough. Only the echo answers.');
      sfx = loud ? 'beep' : 'whoosh';
    } else if (id === 'dentist') {
      this.toothacheTomorrow = true;
      notes.push('Tomorrow, the creature plays no hunt card.');
      sfx = 'levelup';
    } else if (id === 'meadow') {
      this.calmTomorrow = true;
      notes.push('Tomorrow, nobody leaves a trail.');
      sfx = 'levelup';
    } else {
      const text: Record<string, [string, Sfx]> = {
        jungle: ['A new place to hide.', 'door'], cave: ['A good nap, and a heart back.', 'levelup'], lab: ['New trick cards, from a drawer.', 'paper'],
        beach: ['A trick card from a lost suitcase.', 'paper'], river: ['Clean again. Almost.', 'splash'], swamp: ['All the used cards are back.', 'slime'],
        post: ['The others get a trick card each.', 'paper'], lost: ['Used cards are back, with an umbrella.', 'coin'], gym: ['Tomorrow, a catch costs no hearts.', 'good'],
      };
      notes.push(text[id][0]);
      sfx = text[id][1];
    }
    const { smell, name } = placeOf(id);
    if (smell) notes.push(`+${smell} smell.`);
    if (twice) notes.push('It works twice!');
    this.show('help', id === 'wreck' ? Math.max(2300, this.ctx.talking() + 200) : 2300, `${name}: ${this.names(here)}`,
      notes.join(' '), { who: here, place: id, trick: twice ? 'radio' : undefined, sfx });
  }

  private helpOne(s: Seat, id: PlaceId, times: number) {
    s.mine ??= `${placeOf(id).name} helped you: ${placeOf(id).short.toLowerCase()}.`;
    if (id === 'jungle') this.discover(s, times);
    if (id === 'post') for (const other of this.seats) if (other !== s) this.search(other, times);
    if (id === 'cave') s.hearts = Math.min(HEARTS, s.hearts + times);
    if (id === 'lab') this.search(s, 2 * times);
    if (id === 'beach') this.search(s, times);
    if (id === 'river') {
      s.smell = 0;
      s.used = s.used.filter((used) => used !== 'river');
    }
    if (id === 'swamp') s.used = ['swamp'];
    if (id === 'lost') {
      const back = s.used.filter((used) => used !== s.at).slice(0, 2 * times);
      s.used = s.used.filter((used) => !back.includes(used));
    }
    if (id === 'gym') s.strongTomorrow = true;
  }

  private discover(s: Seat, times: number) {
    const found = shuffle(this.map.filter((id) => !s.known.includes(id))).slice(0, times);
    s.known.push(...found);
    if (found.length) s.mine = `You discovered ${list(found.map((id) => placeOf(id).name))}!`;
  }

  private lateTrick(s: Seat) {
    const id = (['flare', 'map'] as const).find((trick) => this.trickIs(s, trick));
    if (!id) {
      this.onward();
      return;
    }
    if (id === 'flare') this.rescue = Math.min(this.goals.rescue, this.rescue + 1);
    else this.discover(s, 1);
    s.helped++;
    this.chat('smellTrick');
    this.show('trick', Math.max(2500, this.ctx.talking() + 200), `${s.player.name}: ${trickOf(id).name}`,
      id === 'flare' ? 'The rescue ship is 1 step closer.' : 'A new place to hide.', { who: [s], trick: id, sfx: id === 'flare' ? 'boom' : 'paper' });
  }

  private night() {
    const cut = this.hunted('cable');
    if (!cut) this.rescue = Math.min(this.goals.rescue, this.rescue + 1);
    for (const s of this.seats) {
      // The river card always comes back, even if the river did not help.
      s.used = s.used.filter((id) => id !== 'river');
      s.stank += s.smell;
    }
    this.fillHunts();
    const left = this.goals.rescue - this.rescue;
    this.show('night', 2600, 'Night falls', cut ? 'Somebody chewed the cable, so the rescue ship stays where it is.'
      : left ? `The rescue ship is 1 step closer. ${steps(left)} to go.` : 'And there is a light in the sky...', { sfx: cut ? 'chomp' : 'ding' });
  }

  private end(side: Side) {
    this.stop();
    this.todo = [];
    this.winner = side;
    this.phase = 'final';
    this.ctx.music('none');
    this.ctx.sfx(side === 'creature' ? 'roar' : 'fanfare');
    this.ctx.say(side === 'creature' ? 'smellEaten' : 'smellRescued');
    this.awards().forEach(({ id, title }) => {
      const line = ({ Snack: 'smellAwardSnack', Smelliest: 'smellAwardSmell' } as Record<string, LineKey>)[title.split(' ').pop()!];
      if (line) this.ctx.say(line, nameOf(this.ctx.players.find((p) => p.id === id)!));
    });
    this.ctx.push();
  }

  private awards(): Award[] {
    const most = (score: (s: Seat) => number) => [...this.seats].sort((a, b) => score(b) - score(a))[0];
    const meals = this.seats.reduce((sum, s) => sum + s.caught, 0);
    const snack = most((s) => s.caught * 100 + s.stank);
    const smelly = most((s) => s.stank);
    const useful = most((s) => s.helped * 100 - s.caught);
    return [
      { id: this.creature.id, title: 'Best Nose', note: `${meals} catch${meals === 1 ? '' : 'es'} in ${this.day} days` },
      ...(snack.caught ? [{ id: snack.player.id, title: 'Favourite Snack', note: `Caught ${snack.caught} time${snack.caught === 1 ? '' : 's'}` }] : []),
      { id: smelly.player.id, title: 'The Smelliest', note: `Of ${smelly.scent}, mostly` },
      { id: useful.player.id, title: 'Busy Bee', note: `${useful.helped} good deeds` },
    ];
  }

  protected isDone(player: Player) {
    if (this.phase === 'who') return this.answers.has(player);
    if (player === this.creature) return this.phase === 'choose' || this.hunting;
    const s = this.seatOf(player);
    if (!s) return true;
    return s.ready || (this.phase === 'trail' && (s.trick === 'thoughts' ? !!s.detour : s.spent || !!s.trick || !this.usable(s).length));
  }

  /** Tricks that this passenger could play now. */
  private usable(s: Seat): TrickId[] {
    if (s.spent) return [];
    const before = this.phase === 'choose';
    return s.tricks.filter((id) => {
      if (id === 'fan') return before && !this.calm;
      if (id === 'thoughts') return this.phase === 'trail' && this.handOf(s).length > 1;
      if (id === 'soap') return s.smell > 0;
      if (id === 'bar') return s.hearts < HEARTS;
      if (id === 'pack') return s.used.length > 0;
      if (id === 'map') return s.known.length < this.map.length;
      return true;
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.timer()) return;
    if (this.phase === 'who') {
      if (action !== 'volunteer' || this.answers.has(player)) return;
      this.answers.set(player, value === true);
      this.submitted();
      return;
    }
    if (this.phase !== 'choose' && this.phase !== 'trail') return;
    const s = this.seatOf(player);
    if (s) this.passengerActs(s, action, value);
    else if (player === this.creature) this.creatureActs(action, value);
  }

  private passengerActs(s: Seat, action: string, value: unknown) {
    const before = this.phase === 'choose';
    if (action === 'go' && before && this.isPlace(value) && this.handOf(s).includes(value)) {
      s.pick = value;
      s.ready = true;
      this.submitted();
    } else if (action === 'rest' && before && !s.ready && s.hearts > 1 && s.used.length) {
      s.hearts--;
      s.used = [];
      this.ctx.sfx('card');
      this.tell(s, 'All cards back, for 1 heart');
      this.chat('smellRest', s.player);
    } else if (action === 'trick') this.playTrick(s, value);
    else if (action === 'detour' && !before && s.trick === 'thoughts' && this.isPlace(value) && this.handOf(s).includes(value) && value !== s.pick) {
      s.detour = value;
      s.ready = true;
      this.quietly();
    } else if (action === 'ready' && !before) {
      s.ready = true;
      this.quietly();
    }
  }

  private playTrick(s: Seat, value: unknown) {
    if (value === null && !s.spent) {
      s.trick = s.detour = undefined;
      this.ctx.push();
      return;
    }
    const id = this.usable(s).find((trick) => trick === value);
    if (!id) return;
    if (!trickOf(id).now) {
      s.trick = id;
      s.detour = undefined;
      if (id !== 'thoughts') this.quietly();
      else {
        s.ready = false;
        this.ctx.push();
      }
      return;
    }
    s.spent = true;
    s.trick = undefined;
    s.tricks.splice(s.tricks.indexOf(id), 1);
    if (id === 'soap') s.smell = 0;
    if (id === 'bar') s.hearts++;
    if (id === 'pack') s.used = [];
    if (id === 'fan') this.calm = true;
    this.ctx.sfx(({ soap: 'splash', bar: 'chomp', pack: 'card', fan: 'whoosh' } as Record<string, Sfx>)[id]);
    this.tell(s, trickOf(id).name);
  }

  private tell(s: Seat, news: string) {
    s.news = news;
    this.ctx.push();
    this.advance();
  }

  /** Without the usual sound, which would tell the room that somebody did something secret. */
  private quietly() {
    this.ctx.push();
    this.advance();
  }

  private creatureActs(action: string, value: unknown) {
    if (action === 'hunt' && this.isPlace(value)) {
      this.target = value;
      if (this.spill === value) this.spill = undefined;
      this.ctx.push();
    } else if (action === 'drool' && this.drools && (value === null || (this.isPlace(value) && value !== this.target))) {
      this.spill = this.isPlace(value) ? value : undefined;
      this.ctx.push();
    } else if (action === 'card' && !this.played && !this.toothache) {
      if (value === null) this.hunt = undefined;
      const id = this.hunts.find((h) => h === value);
      if (id === 'nose') {
        if (this.phase !== 'trail' || this.calm) return;
        this.secondTrail();
      } else if (id) this.hunt = id;
      this.ctx.push();
    } else if (action === 'ready' && this.phase === 'trail' && this.target) {
      this.hunting = true;
      this.quietly();
    }
  }

  private secondTrail() {
    const trail = this.follow();
    if (!trail) return;
    this.hunt = 'nose';
    this.played = true;
    this.title = `The second nostril: ${trail.scent} went ${trail.half}!`;
    this.ctx.sfx('sniff');
  }

  private think = (p: number) => Math.random() < p;

  autoplay(player: Player) {
    if (!this.timer() || this.think(0.6)) return;
    if (this.phase === 'who') {
      if (!this.answers.has(player)) this.action(player, 'volunteer', this.think(0.3));
      return;
    }
    const s = this.seatOf(player);
    if (!s) this.playCreature(player);
    else if (!this.isDone(player)) this.playPassenger(s);
  }

  private playPassenger(s: Seat) {
    const act = (action: string, value?: unknown) => this.action(s.player, action, value);
    const usable = this.usable(s);
    const wise = usable.filter((id) => (id === 'soap' ? s.smell > 2 : id === 'pack' ? s.used.length > 2 : id !== 'fan' || s.smell > 1));
    if (this.phase === 'choose') {
      if (this.handOf(s).length <= 2 && s.hearts > 1 && s.used.length > 2 && this.think(0.5)) act('rest');
      const now = wise.find((id) => trickOf(id).now);
      if (now && this.think(0.4)) act('trick', now);
      act('go', wander(this.seatView(s), this.shared()));
    } else if (s.trick !== 'thoughts' && wise.length && this.think(0.45)) act('trick', pick(wise));
    else if (s.trick !== 'thoughts') act('ready');
    if (s.trick === 'thoughts') act('detour', wander(this.seatView(s), this.shared(), s.pick));
  }

  private playCreature(player: Player) {
    if (this.phase === 'trail' && this.hunting) return;
    const act = (action: string, value?: unknown) => this.action(player, action, value);
    if (this.phase === 'choose') {
      if (!this.target) act('hunt', stalk(this.shared()));
      return;
    }
    if (!this.hunt) act('card', pick(this.hunts));
    act('hunt', stalk(this.shared()));
    if (this.drools) act('drool', stalk(this.shared(), this.target));
    act('ready');
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'intro' || this.phase === 'who' ? [{ id: 'creature', label: 'Is the creature', player: true }] : []),
      ...(this.phase === 'choose' ? [{ id: 'catch', label: 'Gets caught', player: true }, { id: 'explore', label: 'All places and tricks' }] : []),
      ...(this.phase === 'choose' || this.phase === 'trail' ? [{ id: 'closer', label: 'Near the end' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.devActions().some((a) => a.id === action)) return;
    if (action === 'closer') {
      this.rescue = this.goals.rescue - 2;
      this.dinner = this.goals.dinner - 2;
      this.ctx.push();
    } else if (action === 'explore') {
      for (const s of this.seats) {
        s.known = [...this.map];
        this.search(s, TRICK_HAND);
      }
      this.ctx.push();
    } else if (player && action === 'creature') {
      this.stop();
      this.begin(player);
    } else if (player && action === 'catch') {
      const s = this.seatOf(player);
      if (!s) return;
      s.pick ??= wander(this.seatView(s), this.shared());
      this.stop();
      this.sniff();
      this.target = s.pick;
      this.stop();
      this.reveal();
    } else if (player && action === 'game') {
      if (!this.seats.length) this.begin(this.ctx.players.find((p) => p !== player)!);
      this.end(player === this.creature ? 'creature' : 'passengers');
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'creature';
  }

  private seatView = (s: Seat): SeatView => ({
    id: s.player.id, scent: s.scent, hearts: s.hearts, smell: s.smell, hand: this.handOf(s), used: [...s.used], tricks: s.tricks.length,
    ready: this.phase === 'choose' && s.ready, at: s.at, fate: s.fate, strong: s.strong, news: s.news,
  });

  private shared(): SmellShared {
    return {
      phase: this.phase as SmellPhase,
      day: this.day,
      map: this.map,
      creature: this.creature.id,
      goals: this.goals,
      rescue: this.rescue,
      dinner: this.dinner,
      seats: this.seats.map(this.seatView),
      trails: this.trails,
      calm: this.calm,
      toothache: this.toothache,
      drools: this.drools,
      title: this.title,
      note: this.note,
      beat: this.beat,
      target: this.shown.target ? this.target : undefined,
      drool: this.shown.drool ? this.spill : undefined,
    };
  }

  private final(): SmellFinalTv {
    return { side: this.winner!, creature: this.creature.id, passengers: this.seats.map((s) => s.player.id), days: this.day, awards: this.awards() };
  }

  tvView(): SceneView<SmellTv | SmellFinalTv | WhoTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'who') {
      return { scene: 'who', timer: this.timer(), data: { answers: this.ctx.players.map((p) => ({ id: p.id, yes: this.answers.get(p) })) } };
    }
    if (this.phase === 'final') return { scene: 'final', data: this.final() };
    return { scene: 'planet', timer: this.timer(), data: this.shared() };
  }

  playerView(player: Player): SceneView<SmellPhone | SmellFinalPhone | WhoPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'who') return { scene: 'who', timer: this.timer(), data: { yes: this.answers.get(player) } };
    const creature = player === this.creature;
    if (this.phase === 'final') {
      const { side, awards } = this.final();
      const award = awards.find((a) => a.id === player.id)?.title;
      return { scene: 'final', data: { won: (side === 'creature') === creature, side, creature, award } };
    }
    const s = this.seatOf(player);
    return {
      scene: 'planet',
      timer: this.timer(),
      data: {
        ...this.shared(),
        pick: s ? s.pick : this.target,
        spill: s ? undefined : this.spill,
        tricks: s ? [...s.tricks] : [],
        usable: s && this.timer() ? this.usable(s) : [],
        trick: s?.trick,
        spent: !!s?.spent,
        detour: s?.detour,
        hunts: s ? [] : [...this.hunts],
        hunt: s ? undefined : this.hunt,
        played: !s && this.played,
        done: this.isDone(player),
        mine: s?.mine,
      },
    };
  }
}

export const smell: GameDefinition = {
  id: 'smell',
  name: 'It Can Smell You',
  tagline: 'Hide. Wash first.',
  inspiredBy: 'Not Alone',
  min: 3,
  max: 7,
  minutes: 15,
  party: 'one',
  tags: ['dark', 'hide'],
  intro: 'smellIntro',
  create: (ctx) => new SmellGame(ctx),
};
