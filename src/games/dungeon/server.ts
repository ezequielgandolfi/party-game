import type { LineKey } from '../../narration/lines.ts';
import type { GameContext, GameDefinition, Game, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { HEROES, MONSTERS, itemOf, monsterOf, type Hero, type Item, type MonsterId } from './content.ts';
import { LIVES, TREASURES, type DungeonPhase, type DungeonPhone, type DungeonTv, type Result, type Seen } from './view.ts';

const DRAW_MS = 40_000;
const CHOOSE_MS = 45_000;
const NAME_MS = 30_000;
const USE_MS = 20_000;
/** Health that makes everybody nervous. */
const LOW = 4;

const MEET: Record<MonsterId, { line: LineKey; sound: Sfx }> = {
  sock: { line: 'dungeonSock', sound: 'pop' },
  bones: { line: 'dungeonBones', sound: 'rattle' },
  troll: { line: 'dungeonTroll', sound: 'roar' },
  count: { line: 'dungeonCount', sound: 'organ' },
  brick: { line: 'dungeonBrick', sound: 'boom' },
  aunt: { line: 'dungeonAunt', sound: 'ghost' },
  boss: { line: 'dungeonBoss', sound: 'alarm' },
  dragon: { line: 'dungeonDragon', sound: 'roar' },
};

const HERO_LINES: Record<string, LineKey> = {
  knight: 'dungeonKnight', barbarian: 'dungeonBarbarian', wizard: 'dungeonWizard', thief: 'dungeonThief', chef: 'dungeonChef',
};

interface Card {
  monster: MonsterId;
  by: Player;
  met: boolean;
}

interface Seat {
  lives: number;
  treasures: number;
  passed: boolean;
  /** Monsters that this player kept out this round. */
  kept: MonsterId[];
}

interface Fight {
  who: Player;
  health: number;
  full: number;
  queue: Card[];
  met: MonsterId[];
  monster?: MonsterId;
  used: string[];
  named?: MonsterId;
  item?: string;
  change?: number;
  result?: Result;
  /** The small print also beats the next monster. */
  bonus?: string;
}

class DungeonGame extends TurnGame implements Game {
  private phase: 'intro' | DungeonPhase | 'final' = 'intro';
  private seats = new Map<Player, Seat>();
  /** The first one out goes first. */
  private out: Player[] = [];
  private round = 0;
  private heroes: Hero[] = pickUnused('dungeon-heroes', HEROES, HEROES.length);
  private hero = this.heroes[0];
  private items: Item[] = [];
  private deck: MonsterId[] = [];
  private pile: Card[] = [];
  private drawn?: MonsterId;
  private event?: DungeonTv['event'];
  private fight?: Fight;
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    for (const p of ctx.players) this.seats.set(p, { lives: LIVES, treasures: 0, passed: false, kept: [] });
  }

  private seat = (player: Player) => this.seats.get(player)!;
  private isIn = (player: Player) => !this.out.includes(player) && !this.seat(player).passed;

  private get playing() {
    return this.ctx.players.filter((p) => !this.out.includes(p));
  }

  private get remaining() {
    return this.ctx.players.filter(this.isIn);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('dungeonIntro');
    this.step.hold(() => this.nextRound(pick(this.ctx.players)));
  }

  private nextRound(starter: Player) {
    this.hero = this.heroes[this.round % this.heroes.length];
    this.round++;
    markUsed('dungeon-heroes', [this.hero]);
    this.items = [...this.hero.items];
    this.deck = shuffle(MONSTERS.flatMap((m) => Array.from({ length: m.copies }, () => m.id)));
    this.pile = [];
    this.drawn = undefined;
    this.event = undefined;
    this.fight = undefined;
    for (const seat of this.seats.values()) Object.assign(seat, { passed: false, kept: [] });
    this.phase = 'hero';
    this.ctx.music('spooky');
    this.ctx.sfx('door');
    this.step.after(Math.max(6000, this.ctx.say(HERO_LINES[this.hero.id]) + 500), () => this.startTurn(starter));
    this.ctx.push();
  }

  private startTurn(player: Player) {
    this.phase = 'draw';
    this.waitFor(player, DRAW_MS, () => (this.canPass ? this.pass(player) : this.draw(player)));
  }

  private get canPass() {
    return this.pile.length > 0;
  }

  private draw(player: Player) {
    this.stop();
    this.drawn = this.deck.pop();
    this.phase = 'choose';
    this.ctx.sfx('card');
    this.waitFor(player, CHOOSE_MS, () => this.putIn(player));
  }

  private pass(player: Player) {
    this.stop();
    this.seat(player).passed = true;
    this.ctx.sfx('whoosh');
    this.ctx.say('dungeonPass', nameOf(player));
    this.show(player, 'pass');
  }

  private putIn(player: Player) {
    this.stop();
    this.pile.push({ monster: this.drawn!, by: player, met: false });
    this.ctx.sfx('card');
    this.chat(this.pile.length === 6 ? 'dungeonFull' : 'dungeonIn');
    this.show(player, 'in');
  }

  private keepOut(player: Player, item: Item) {
    this.stop();
    this.seat(player).kept.push(this.drawn!);
    this.items = this.items.filter((i) => i !== item);
    this.ctx.sfx('clang');
    this.chat(this.items.length ? 'dungeonOut' : 'dungeonNaked');
    this.show(player, 'out', item.id);
  }

  private chat(line: LineKey) {
    if (!this.ctx.talking()) this.ctx.say(line);
  }

  private show(by: Player, kind: 'in' | 'out' | 'pass', item?: string) {
    this.phase = 'done';
    this.drawn = undefined;
    this.event = { n: (this.event?.n ?? 0) + 1, kind, by: by.id, item };
    this.step.after(kind === 'pass' ? 1800 : 1500, () => {
      const [last, ...others] = this.remaining;
      if (!others.length) this.enter(last);
      else if (this.deck.length) this.startTurn(this.after(by, this.isIn)!);
      else {
        this.ctx.say('dungeonDeck');
        this.enter(by);
      }
    });
    this.ctx.push();
  }

  private enter(who: Player) {
    const health = this.hero.hp + this.items.reduce((sum, item) => sum + (item.hp ?? 0), 0);
    this.fight = { who, health, full: health, queue: shuffle(this.pile), met: [], used: [] };
    this.phase = 'enter';
    this.ctx.music('none');
    this.ctx.sfx('door');
    this.ctx.buzz(who, 500);
    this.step.after(Math.max(3500, this.ctx.say('dungeonEnter', nameOf(who)) + 700), () => {
      if (!this.has('name')) {
        this.begin();
        return;
      }
      this.phase = 'name';
      this.ctx.say('dungeonName');
      this.waitFor(who, NAME_MS, () => this.name(this.bestName(who)));
    });
    this.ctx.push();
  }

  private has(power: Item['power']) {
    return this.items.find((item) => item.power === power && !this.fight?.used.includes(item.id));
  }

  private name(monster: MonsterId) {
    this.stop();
    this.fight!.named = monster;
    this.ctx.sfx('stamp');
    this.begin();
  }

  private begin() {
    this.ctx.music('tense');
    this.nextMonster();
  }

  private nextMonster() {
    const fight = this.fight!;
    Object.assign(fight, { monster: undefined, item: undefined, change: undefined, result: undefined });
    if (!fight.queue.length) {
      this.survive();
      return;
    }
    this.phase = 'door';
    const low = fight.health <= LOW;
    if (low) this.chat('dungeonLow');
    this.ctx.sfx(low ? 'drumroll' : 'door');
    this.step.after(low ? Math.max(2600, this.ctx.talking() + 300) : 1400, () => {
      const card = fight.queue.shift()!;
      card.met = true;
      this.meet(card.monster);
    });
    this.ctx.push();
  }

  private meet(monster: MonsterId) {
    const fight = this.fight!;
    Object.assign(fight, { monster, item: undefined, change: undefined, result: undefined });
    fight.met.push(monster);
    this.phase = 'meet';
    const { line, sound } = MEET[monster];
    this.ctx.sfx(sound);
    this.step.after(Math.max(2200, this.ctx.say(line) + 300), () => this.resolve());
    this.ctx.push();
  }

  /** The equipment that beats this monster without any decision. */
  private shield(monster: MonsterId) {
    const fight = this.fight!;
    const { bonus } = fight;
    fight.bonus = undefined;
    if (bonus) return itemOf(bonus);
    const always = this.items.filter((item) => item.beats?.includes(monster));
    return always.find((item) => item.power) ?? always[0]
      ?? (fight.named === monster ? this.has('name') : undefined)
      ?? (this.pile.length - fight.queue.length <= 2 ? this.has('sleep') : undefined);
  }

  private get uses() {
    return [this.has('once'), this.deck.length ? this.has('swap') : undefined].filter((item) => !!item);
  }

  private resolve() {
    const fight = this.fight!;
    const { strength } = monsterOf(fight.monster!);
    const item = this.shield(fight.monster!);
    if (item) {
      if (item.power === 'next' && item.beats!.includes(fight.monster!)) fight.bonus = item.id;
      if (item.power === 'feed') fight.health += strength;
      this.beat(item, item.power === 'feed' ? strength : undefined);
    } else if (this.uses.length) {
      this.phase = 'use';
      this.chat('dungeonUse');
      this.waitFor(fight.who, USE_MS, () => (strength >= fight.health ? this.use(this.uses[0]) : this.hurt()));
    } else this.hurt();
  }

  private use(item: Item) {
    this.stop();
    const fight = this.fight!;
    fight.used.push(item.id);
    if (item.power === 'once') {
      this.beat(item);
      return;
    }
    this.ctx.sfx('warp');
    this.hit('swapped', { item: item.id }, 1800, () => this.meet(this.deck.pop()!));
  }

  private beat(item: Item, change?: number) {
    this.ctx.sfx(change ? 'chomp' : 'clang');
    if (this.fight!.met.length % 2 || item.power) this.ctx.say('dungeonBeaten');
    this.hit('beaten', { item: item.id, change }, 2400, () => this.nextMonster());
  }

  private hurt() {
    this.stop();
    const fight = this.fight!;
    const { strength } = monsterOf(fight.monster!);
    fight.health = Math.max(0, fight.health - strength);
    this.ctx.sfx('damage');
    this.ctx.buzz(fight.who, 300);
    if (fight.health) this.ctx.say('dungeonHurt');
    this.hit('hurt', { change: -strength }, 2400, () => {
      const soup = this.has('revive');
      if (fight.health) this.nextMonster();
      else if (soup) this.revive(soup);
      else this.die();
    });
  }

  private revive(item: Item) {
    const fight = this.fight!;
    fight.used.push(item.id);
    fight.health = this.hero.hp;
    this.ctx.sfx('levelup');
    this.ctx.say('dungeonRevived');
    this.hit('revived', { item: item.id, change: this.hero.hp }, 3000, () => this.nextMonster());
  }

  private hit(result: Result, what: Pick<Fight, 'item' | 'change'>, ms: number, next: () => void) {
    this.phase = 'hit';
    Object.assign(this.fight!, { result, item: undefined, change: undefined }, what);
    this.step.after(Math.max(ms, this.ctx.talking() + 300), next);
    this.ctx.push();
  }

  private survive() {
    const { who } = this.fight!;
    this.phase = 'alive';
    this.seat(who).treasures++;
    this.ctx.music('none');
    this.ctx.sfx('fanfare');
    this.ctx.say('dungeonAlive', nameOf(who));
    this.settle(who);
  }

  private die() {
    const { who } = this.fight!;
    const seat = this.seat(who);
    this.phase = 'dead';
    seat.lives--;
    this.ctx.music('none');
    this.ctx.sfx('trombone');
    this.ctx.buzz(who, 800);
    if (seat.lives) this.ctx.say('dungeonDead', nameOf(who));
    else {
      this.out.push(who);
      this.ctx.say('dungeonGone', nameOf(who));
    }
    this.settle(who);
  }

  private settle(who: Player) {
    this.step.after(Math.max(8000, this.ctx.talking() + 2500), () => {
      if (this.seat(who).treasures >= TREASURES) this.showFinal(who);
      else if (this.playing.length === 1) this.showFinal(this.playing[0]);
      else this.nextRound(this.out.includes(who) ? this.after(who, (p) => !this.out.includes(p))! : who);
    });
    this.ctx.push();
  }

  private showFinal(winner: Player) {
    this.stop();
    this.phase = 'final';
    const worth = (p: Player) => this.seat(p).treasures * 10 + this.seat(p).lives;
    const others = this.playing.filter((p) => p !== winner).sort((a, b) => worth(b) - worth(a));
    const order = [winner, ...others, ...[...this.out].reverse().filter((p) => p !== winner)];
    const note = (p: Player) => {
      const { treasures, lives } = this.seat(p);
      return treasures ? `${treasures} treasure${treasures > 1 ? 's' : ''}` : lives ? 'No treasure' : 'Eaten twice';
    };
    this.podium = new Podium(order.map((player, i) => ({ player, place: i + 1, note: note(player) })));
    this.podium.start(this.ctx, this.step, 'dungeonWinner', 'dungeonLoser');
  }

  private saw(player: Player): Seen[] {
    const own = this.pile.filter((card) => card.by === player);
    return [
      ...own.map(({ monster, met }) => ({ monster, met, where: 'in' as const })),
      ...this.seat(player).kept.map((monster) => ({ monster, met: false, where: 'out' as const })),
    ];
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.mayAct(player)) return;
    if (this.phase === 'draw') {
      if (action === 'draw') this.draw(player);
      if (action === 'pass' && this.canPass) this.pass(player);
    } else if (this.phase === 'choose') {
      if (action === 'in') this.putIn(player);
      const item = this.items.find((i) => i.id === value);
      if (action === 'out' && item) this.keepOut(player, item);
    } else if (this.phase === 'name') {
      const monster = MONSTERS.find((m) => m.id === value);
      if (action === 'name' && monster) this.name(monster.id);
    } else if (this.phase === 'use') {
      if (action === 'take') this.hurt();
      const item = this.uses.find((i) => i.id === value);
      if (action === 'use' && item) this.use(item);
    }
  }

  /** What this monster would cost with the equipment that is left. */
  private harm(monster: MonsterId) {
    return this.items.some((item) => item.beats?.includes(monster)) ? 0 : monsterOf(monster).strength;
  }

  private bestName(player: Player) {
    const own = this.saw(player);
    const left = MONSTERS.filter((m) => own.filter((s) => s.monster === m.id && s.where === 'out').length < m.copies);
    const sure = left.filter((m) => own.some((s) => s.monster === m.id && s.where === 'in'));
    const worst = (list: typeof left) => [...list].sort((a, b) => this.harm(b.id) - this.harm(a.id))[0];
    return (this.harm(worst(sure)?.id ?? 'sock') > 1 ? worst(sure) : worst(left)).id;
  }

  /** The damage that this player expects from the dungeon, compared with the health: more than 1 is bad news. */
  private risk(player: Player) {
    const saw = this.saw(player);
    const known = saw.filter((s) => s.where === 'in').reduce((sum, s) => sum + this.harm(s.monster), 0);
    const unseen = MONSTERS.flatMap((m) =>
      Array.from({ length: m.copies - saw.filter((s) => s.monster === m.id).length }, () => this.harm(m.id)));
    const average = unseen.reduce((sum, harm) => sum + harm, 0) / Math.max(1, unseen.length);
    const strange = this.pile.filter((card) => card.by !== player).length;
    const health = this.hero.hp + this.items.reduce((sum, i) => sum + (i.hp ?? (i.power && !i.beats ? 4 : 0)), 0);
    return (known + strange * average) / health;
  }

  autoplay(player: Player) {
    if (!this.mayAct(player) || Math.random() > 0.4) return;
    if (this.phase === 'draw') this.action(player, this.canPass && this.risk(player) > 0.6 + Math.random() * 0.5 ? 'pass' : 'draw', undefined);
    else if (this.phase === 'choose') {
      const keep = this.items.length && Math.random() < (this.harm(this.drawn!) > 4 ? 0.6 : 0.3);
      this.action(player, keep ? 'out' : 'in', keep ? pick(this.items).id : undefined);
    } else if (this.phase === 'name') this.action(player, 'name', this.bestName(player));
    else if (this.phase === 'use') {
      const { strength } = monsterOf(this.fight!.monster!);
      const wise = strength >= this.fight!.health || strength > 4;
      this.action(player, wise ? 'use' : 'take', pick(this.uses).id);
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const before = ['hero', 'draw', 'choose', 'done'].includes(this.phase);
    const inside = ['enter', 'name', 'door', 'meet', 'use', 'hit'].includes(this.phase);
    return [
      ...(before && this.deck.length > 1 ? [{ id: 'fill', label: 'Four more monsters' }] : []),
      ...(before ? [{ id: 'enter', label: 'Goes in', player: true }] : []),
      ...(inside ? [{ id: 'alive', label: 'Survives' }, { id: 'dead', label: 'Fails' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.devActions().some((a) => a.id === action)) return;
    if (action === 'alive' || action === 'dead') {
      this.stop();
      if (action === 'alive') this.survive();
      else this.die();
    } else if (action === 'fill') {
      const turn = this.active ?? this.remaining[0];
      this.stop();
      if (this.drawn) this.deck.push(this.drawn);
      this.drawn = undefined;
      for (const monster of this.deck.splice(1, 4)) this.pile.push({ monster, by: pick(this.playing), met: false });
      this.startTurn(turn);
    } else if (player && action === 'game') {
      this.out = this.out.filter((p) => p !== player);
      this.seat(player).treasures = TREASURES;
      this.showFinal(player);
    } else if (player && !this.out.includes(player)) {
      this.stop();
      this.drawn = undefined;
      for (const p of this.playing) this.seat(p).passed = p !== player;
      this.enter(player);
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private scene() {
    return `${this.fight ? 'cave' : 'table'}-${this.round}`;
  }

  private shared() {
    const { fight } = this;
    return {
      phase: this.phase as DungeonPhase,
      round: this.round,
      hero: this.hero.id,
      items: this.items.map((item) => item.id),
      pile: this.pile.length,
      deck: this.deck.length,
      turn: this.timer() && this.active?.id,
      result: fight?.result,
      fight: fight && {
        who: fight.who.id, health: fight.health, full: fight.full, left: fight.queue.length, monster: fight.monster, met: fight.met,
        used: fight.used, named: fight.named, item: fight.item, change: fight.change,
      },
    };
  }

  tvView(): SceneView<DungeonTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    const over = this.phase === 'alive' || this.phase === 'dead';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.shared(),
        seats: this.ctx.players.map((p) => {
          const { lives, treasures, passed } = this.seat(p);
          return { id: p.id, lives, treasures, passed, out: this.out.includes(p) };
        }),
        event: this.event,
        inside: over ? this.pile.map(({ monster, by, met }) => ({ monster, by: by.id, met })) : undefined,
      } satisfies DungeonTv,
    };
  }

  playerView(player: Player): SceneView<DungeonPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const { lives, treasures, passed } = this.seat(player);
    const mine = this.mayAct(player);
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.shared(),
        lives, treasures, passed,
        out: this.out.includes(player),
        canPass: this.canPass,
        drawn: mine ? this.drawn : undefined,
        saw: this.saw(player),
        uses: mine && this.phase === 'use' ? this.uses.map((item) => item.id) : [],
      } satisfies DungeonPhone,
    };
  }
}

export const dungeon: GameDefinition = {
  id: 'dungeon',
  name: 'After You',
  tagline: 'You go first. I insist.',
  inspiredBy: 'Welcome to the Dungeon',
  min: 2,
  max: 4,
  minutes: 15,
  party: 'rivals',
  tags: ['cards', 'risk', 'lies'],
  intro: 'dungeonIntro',
  create: (ctx) => new DungeonGame(ctx),
};
