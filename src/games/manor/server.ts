import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { ALIBIS, HEADLINES, LUCK, MOTIVES, PUSH, REMARKS, WEAPONS, type Weapon } from './content.ts';
import { afterCount, canSee, inReach, nextTo, ROOMS, ROUTE } from './house.ts';
import {
  ANGEL_GRUDGE, angelsFor, BONUS, clockAt, MOST_WEAPONS, START_LUCK,
  type CaseTv, type HousePhase, type HouseTv, type ManorPhone, type MotivesTv, type Outcome, type PaperTv, type PlotStage, type PlotTv,
  type StaffId, type StaffView, type Strength, type Trick, type WeaponKind,
} from './view.ts';

const MOVE_MS = 40_000;
const CHANCE_MS = 25_000;
const LUCK_MS = 25_000;
const TRICK_MS = 2600;
const WALK_MS = 2700;
const SEARCH_MS = 1900;
const STROLL_MS = 1700;
const RESULT_MS = 6500;
/** For strong plans, a card is worth more than 1. */
const MOST_FLIPS = 7;

/** The round that starts at midnight. From then on, every plan gets stronger with every round. */
const MIDNIGHT: Record<number, number> = { 3: 13, 4: 11, 5: 9, 6: 8, 7: 7, 8: 5 };
/** With more people there is more luck in the house, so weapons are stronger. */
const EXTRA: Record<number, number> = { 3: 0, 4: 0, 5: 0, 6: 1, 7: 2, 8: 3 };
const STAFF_OF: Record<number, StaffId[]> = { 3: ['butler', 'maid'], 4: ['butler'] };

const PLANS: Record<WeaponKind, LineKey> = {
  squash: 'manorSquash', boom: 'manorBoom', poison: 'manorPoison', zap: 'manorZap', fall: 'manorFall',
};
const TRICK_LINES: Record<Trick, LineKey> = { tea: 'manorTea', dark: 'manorDark', passage: 'manorPassage' };

interface Guest {
  player: Player;
  room: number;
  luck: number;
  weapons: Weapon[];
  tricks: Trick[];
  grudge: number;
  tries: number;
  /** The strongest plan so far, for ties. */
  best: number;
  given: number;
  goal?: number;
  trick?: Trick;
  spend?: number;
  found?: ManorPhone['found'];
}

interface Plot {
  by: Guest;
  weapon: Weapon;
  strength: Strength;
  stage: PlotStage;
  /** In the order in which they turn over. */
  cards: { by: Guest; luck: number }[];
  turned: number;
  /** The luck on the table. */
  shown: number;
  last?: PlotTv['last'];
  result?: Outcome;
  remark?: string;
}

type Phase = 'intro' | 'motives' | HousePhase | 'plot' | 'case' | 'paper' | 'final';

class ManorGame extends TurnGame implements Game {
  private phase: Phase = 'intro';
  private round = 0;
  private guests: Guest[];
  private staff: StaffView[];
  private count = pick(ROUTE);
  /** How many rooms the count still visits in this round. */
  private left = 0;
  private angels: number;
  private dark = false;
  private tea = false;
  private played?: { by: Guest; trick: Trick };
  private alone?: Guest;
  private plot?: Plot;
  private plots = 0;
  private deck: Weapon[] = [];
  private reasons: typeof LUCK = [];
  private remarks: string[] = [];
  private motives = new Map<Player, string>();
  private alibis = new Map<Player, string>();
  private headline = pick(HEADLINES);
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    this.angels = angelsFor(ctx.players.length);
    const free = shuffle(ROOMS.map((_, room) => room).filter((room) => room !== this.count && room !== afterCount(this.count)));
    this.guests = ctx.players.map((player, i) => ({
      player, room: free[i], luck: START_LUCK, weapons: [this.draw()], tricks: [], grudge: 0, tries: 0, best: 0, given: 0,
    }));
    this.staff = (STAFF_OF[ctx.players.length] ?? []).map((id, i) => ({ id, room: free[free.length - 1 - i], next: 0 }));
    for (const s of this.staff) s.next = pick(nextTo(s.room));
    const deal = (name: string, texts: typeof MOTIVES, to: Map<Player, string>) => {
      const picked = pickUnused(name, texts, ctx.players.length);
      markUsed(name, picked);
      ctx.players.forEach((p, i) => to.set(p, picked[i].text));
    };
    deal('manor-motives', MOTIVES, this.motives);
    deal('manor-alibis', ALIBIS, this.alibis);
  }

  private draw(): Weapon {
    const held = this.guests?.flatMap((g) => g.weapons.map((w) => w.id)) ?? [];
    if (!this.deck.length) this.deck = shuffle(WEAPONS).filter((w) => !held.includes(w.id));
    const weapon = this.deck.pop()!;
    return { ...weapon, power: weapon.power + this.extra };
  }

  private get midnight() {
    return MIDNIGHT[this.ctx.players.length];
  }

  private get time() {
    return clockAt(this.round, this.midnight);
  }

  private get stops() {
    return this.ctx.players.length > 6 ? 4 : this.ctx.players.length > 3 ? 3 : 2;
  }

  private get extra() {
    return EXTRA[this.ctx.players.length];
  }

  private guestOf = (player: Player) => this.guests.find((g) => g.player === player)!;
  private get night() {
    return Math.max(0, this.round - this.midnight + 1);
  }
  /** The rooms where the count still goes in this round, or in the next one once he is done. */
  private get ahead(): number[] {
    if (this.tea) return this.phase === 'trick' ? [this.count] : [];
    const rooms: number[] = [];
    for (let i = 0; i < this.left; i++) rooms.push(afterCount(i ? rooms[i - 1] : this.count));
    return rooms;
  }

  private seenBy(g: Guest): string[] {
    return [...this.guests.filter((o) => o !== g).map((o) => ({ id: o.player.id, room: o.room })), ...this.staff]
      .filter((o) => canSee(o.room, g.room, this.dark)).map((o) => o.id);
  }

  private comment(chance: number, key: LineKey, ...about: Guest[]) {
    return !this.ctx.talking() && Math.random() < chance ? this.ctx.say(key, ...about.map((g) => nameOf(g.player))) : this.ctx.talking();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('storm');
    this.ctx.say('manorIntro');
    this.step.hold(() => this.showMotives());
  }

  private showMotives() {
    this.phase = 'motives';
    this.ctx.music('spooky');
    this.ctx.sfx('organ');
    this.step.after(Math.max(4000 + 1300 * this.guests.length, this.ctx.say('manorMotives') + 800), () => this.nextRound());
    this.ctx.push();
  }

  private nextRound() {
    this.stop();
    this.round++;
    this.phase = 'move';
    this.dark = this.tea = false;
    this.left = this.stops;
    this.alone = this.plot = this.played = undefined;
    for (const g of this.guests) g.goal = g.trick = undefined;
    this.ctx.music('sneak');
    if (this.round === this.midnight) {
      this.ctx.sfx('organ');
      this.ctx.say('manorMidnight');
    } else {
      this.ctx.sfx('card');
      this.comment(this.round === 1 ? 1 : 0.6, 'manorMove');
    }
    this.collect(MOVE_MS + this.ctx.talking(), () => this.playTricks(this.guests.filter((g) => g.trick)));
  }

  private playTricks([g, ...rest]: Guest[]) {
    this.stop();
    if (!g) {
      this.walk();
      return;
    }
    const trick = g.trick!;
    this.phase = 'trick';
    this.played = { by: g, trick };
    g.tricks.splice(g.tricks.indexOf(trick), 1);
    if (trick === 'dark') this.dark = true;
    if (trick === 'tea') this.tea = true;
    this.ctx.sfx(trick === 'dark' ? 'storm' : trick === 'tea' ? 'whistle' : 'creak');
    this.step.after(Math.max(TRICK_MS, this.comment(0.8, TRICK_LINES[trick]) + 200), () => this.playTricks(rest));
    this.ctx.push();
  }

  private walk() {
    this.phase = 'walk';
    this.played = undefined;
    for (const g of this.guests) {
      g.room = g.goal ?? pick(nextTo(g.room));
      g.found = undefined;
    }
    this.stroll();
    for (const s of this.staff) {
      const from = s.room;
      s.room = s.next;
      const ways = nextTo(s.room);
      s.next = pick(ways.length > 1 ? ways.filter((r) => r !== from) : ways);
    }
    this.ctx.sfx(pick(['creak', 'door']));
    this.step.after(WALK_MS, () => this.search());
    this.ctx.push();
  }

  private stroll() {
    if (!this.tea) this.count = afterCount(this.count);
    this.left--;
  }

  /** The count goes on to the next room, where somebody may be waiting. */
  private goOn() {
    this.stop();
    if (this.tea || !this.left) {
      this.nextRound();
      return;
    }
    this.phase = 'stroll';
    this.alone = this.plot = undefined;
    this.stroll();
    this.ctx.music('sneak');
    this.ctx.sfx('creak');
    this.step.after(STROLL_MS, () => this.meet());
    this.ctx.push();
  }

  /** Whoever is alone with the count now may try something. */
  private meet() {
    const near = this.guests.filter((g) => g.room === this.count);
    if (near.length === 1 && !this.seenBy(near[0]).length) {
      this.offer(near[0]);
      return;
    }
    if (near.length) this.comment(0.5, 'manorCrowd');
    this.step.after(near.length ? 1500 : 400, () => this.goOn());
  }

  private search() {
    this.phase = 'search';
    for (const g of this.guests) {
      const { find } = ROOMS[g.room];
      const many = this.seenBy(g).length ? 1 : 2;
      g.found = { find };
      if (find === 'luck') {
        g.luck += many + 1;
        g.found.luck = many + 1;
      } else if (find === 'trick') {
        g.found.tricks = Array.from({ length: many }, () => pick<Trick>(['passage', 'dark', 'tea']));
        g.tricks = [...g.tricks, ...g.found.tricks].slice(-3);
      } else {
        g.found.weapons = Array.from({ length: many }, () => {
          g.weapons.push(this.draw());
          return g.weapons[g.weapons.length - 1].name;
        });
        g.weapons = g.weapons.sort((a, b) => b.power - a.power).slice(0, MOST_WEAPONS);
      }
    }
    this.ctx.sfx('paper');
    this.step.after(SEARCH_MS, () => this.meet());
    this.ctx.push();
  }

  private offer(g: Guest) {
    this.phase = 'chance';
    this.alone = g;
    this.ctx.music('tense');
    this.ctx.sfx('creak');
    this.comment(1, 'manorChance', g);
    this.waitFor(g.player, CHANCE_MS, () => (g.player.connected ? this.attempt(g, this.bestPlan(g)) : this.decline()));
  }

  private decline() {
    this.stop();
    this.ctx.sfx('trombone');
    this.step.after(Math.max(1200, this.comment(1, 'manorNotNow') + 200), () => this.goOn());
    this.ctx.push();
  }

  private strengthOf(g: Guest, w: Weapon): Strength {
    const parts = { weapon: w.power, place: w.room === this.count ? BONUS : 0, grudge: g.grudge, night: this.night };
    return { ...parts, total: parts.weapon + parts.place + parts.grudge + parts.night };
  }

  private get push(): Weapon {
    return { ...PUSH, power: PUSH.power + this.extra };
  }

  private attempt(by: Guest, weapon: Weapon) {
    this.stop();
    by.weapons = by.weapons.filter((w) => w.id !== weapon.id);
    by.tries++;
    const strength = this.strengthOf(by, weapon);
    by.best = Math.max(by.best, strength.total);
    for (const g of this.guests) g.spend = undefined;
    this.plots++;
    this.phase = 'plot';
    this.plot = { by, weapon, strength, stage: 'plan', cards: [], turned: 0, shown: 0 };
    this.ctx.sfx('drumroll');
    const line = weapon.id === 'push' ? 'manorPush' : PLANS[weapon.kind];
    this.step.after(Math.max(4200, this.ctx.say(line) + 300), () => this.askLuck());
    this.ctx.push();
  }

  private askLuck() {
    this.plot!.stage = 'luck';
    this.ctx.sfx('card');
    for (const g of this.guests) if (g !== this.plot!.by && g.player.connected) this.ctx.buzz(g.player, 200);
    this.comment(0.7, 'manorLuck');
    this.collect(LUCK_MS + this.ctx.talking(), () => this.reveal());
  }

  private reveal() {
    this.stop();
    const plot = this.plot!;
    plot.stage = 'flip';
    const most = Math.ceil(plot.strength.total / MOST_FLIPS);
    for (const g of this.guests) {
      const spend = g === plot.by ? 0 : (g.spend ?? 0);
      g.luck -= spend;
      g.given += spend;
      for (let rest = spend; rest > 0; rest -= most) plot.cards.push({ by: g, luck: Math.min(rest, most) });
    }
    plot.cards = shuffle(plot.cards);
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(1600, () => this.flip());
    this.ctx.push();
  }

  /** The last cards that matter are the slowest. */
  private flip() {
    const plot = this.plot!;
    const { total } = plot.strength;
    if (plot.turned === plot.cards.length || plot.shown >= total) {
      this.settle();
      return;
    }
    if (!this.reasons.length) this.reasons = shuffle(LUCK);
    const [art, text] = this.reasons.pop()!;
    const { by, luck } = plot.cards[plot.turned++];
    plot.last = { n: plot.turned, art, text, luck, by: by.player.id };
    plot.shown += luck;
    this.ctx.sfx('card');
    const left = total - plot.shown;
    this.step.after(left <= 0 ? 1700 : left <= 2 ? 2100 : 1500, () => this.flip());
    this.ctx.push();
  }

  private settle() {
    const plot = this.plot!;
    const { by, strength } = plot;
    const given = plot.cards.reduce((sum, c) => sum + c.luck, 0);
    const saved = given >= strength.total;
    plot.stage = 'result';
    plot.last = undefined;
    plot.result = saved ? 'saved' : this.angels ? 'angel' : 'gone';
    let spoken: number;
    if (plot.result === 'gone') {
      this.ctx.sfx('scream');
      spoken = this.ctx.say('manorGone');
    } else {
      by.grudge += saved ? 1 : ANGEL_GRUDGE;
      if (!this.remarks.length) this.remarks = shuffle(REMARKS);
      plot.remark = this.remarks.pop();
      this.ctx.sfx(saved ? 'crash' : 'ghost');
      const lazy = this.guests.filter((g) => g !== by && g.luck + (g.spend ?? 0) > 1 && !g.spend);
      if (!saved) {
        this.angels--;
        spoken = this.ctx.say('manorAngel');
      } else if (given === strength.total) spoken = this.ctx.say('manorNear');
      else if (lazy.length === 1 && Math.random() < 0.6) spoken = this.ctx.say('manorLazy', nameOf(lazy[0].player));
      else spoken = this.ctx.say('manorSaved');
    }
    this.step.after(Math.max(RESULT_MS + (saved ? 0 : 1500), spoken + 900), () => (plot.result === 'gone' ? this.investigate() : this.goOn()));
    this.ctx.push();
  }

  private investigate() {
    this.phase = 'case';
    this.ctx.music('sneak');
    this.ctx.sfx('door');
    this.step.after(Math.max(4000 + 1500 * this.guests.length, this.ctx.say('manorCase') + 1000), () => this.print());
    this.ctx.push();
  }

  private print() {
    this.phase = 'paper';
    this.ctx.music('none');
    this.ctx.sfx('stamp');
    this.step.after(Math.max(10_000, this.ctx.say('manorPaper') + 1500), () => this.showFinal(this.plot!.by));
    this.ctx.push();
  }

  private showFinal(winner: Guest) {
    this.stop();
    this.phase = 'final';
    const rest = this.guests.filter((g) => g !== winner).sort((a, b) => b.grudge - a.grudge || b.best - a.best);
    const same = (a: Guest, b: Guest) => a.grudge === b.grudge && a.best === b.best;
    const places = rest.map((g) => ({ player: g.player, place: 2 + rest.findIndex((o) => same(o, g)), note: `grudge ${g.grudge}` }));
    this.podium = new Podium([{ player: winner.player, place: 1, note: 'inherits it all' }, ...places], 'The others are in the order of their grudge.');
    this.podium.start(this.ctx, this.step, 'manorWinner', 'manorLoser');
  }

  protected isDone(player: Player) {
    const g = this.guestOf(player);
    if (this.phase === 'move') return g.goal !== undefined;
    if (this.phase === 'plot') return g === this.plot!.by || g.spend !== undefined;
    return super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.timer()) return;
    const g = this.guestOf(player);
    if (action === 'go' && this.phase === 'move' && g.goal === undefined) {
      const { room, trick } = (value ?? {}) as { room?: number; trick?: Trick };
      if (!Number.isInteger(room) || !ROOMS[room!] || (trick && !g.tricks.includes(trick))) return;
      if (trick !== 'passage' && !inReach(g.room).includes(room!)) return;
      g.goal = room;
      g.trick = trick;
      this.submitted();
    }
    if (action === 'luck' && this.phase === 'plot' && this.plot!.stage === 'luck' && g !== this.plot!.by && g.spend === undefined) {
      if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > g.luck) return;
      g.spend = value as number;
      this.submitted();
    }
    if (this.phase === 'chance' && this.mayAct(player)) {
      if (action === 'leave') this.decline();
      const weapon = [...g.weapons, this.push].find((w) => w.id === value);
      if (action === 'attempt' && weapon) this.attempt(g, weapon);
    }
  }

  private bestPlan(g: Guest) {
    return [...g.weapons, this.push].reduce((a, b) => (this.strengthOf(g, b).total > this.strengthOf(g, a).total ? b : a));
  }

  /** How good a room looks to somebody who knows only what everybody can see. */
  private worth(g: Guest, room: number, count: number[], trick?: Trick) {
    const others = this.guests.filter((o) => o !== g);
    const might = others.filter((o) => inReach(o.room).some((r) => canSee(r, room, trick === 'dark'))).length;
    const watched = this.staff.some((s) => canSee(s.next, room, trick === 'dark'));
    const hidden = watched ? 0 : 0.75 ** might;
    const { find } = ROOMS[room];
    let sum = Math.random() * 1.6 + (1 + hidden) * (find === 'luck' ? 1.1 - g.luck * 0.06 : find === 'weapon' ? 1.2 - g.weapons.length * 0.3 : 0.6 - g.tricks.length * 0.2);
    if (count.includes(room)) {
      const strong = Math.max(...[...g.weapons, this.push].map((w) => w.power + (w.room === room ? BONUS : 0)));
      sum += hidden * strong * 0.6 + (watched ? 0 : 0.7);
    }
    return trick ? sum - 0.8 : sum;
  }

  private advice(g: Guest) {
    const options = [undefined, ...new Set(g.tricks)].flatMap((trick) =>
      (trick === 'passage' ? ROOMS.map((_, room) => room) : inReach(g.room))
        .map((room) => ({ room, trick, worth: this.worth(g, room, trick === 'tea' ? [this.count] : this.ahead, trick) })));
    const { room, trick } = options.reduce((a, b) => (b.worth > a.worth ? b : a));
    return { room, trick };
  }

  private helping(g: Guest) {
    const helpers = this.guests.length - 1;
    const share = this.plot!.strength.total / helpers;
    if (Math.random() < 0.12) return 0;
    return Math.max(0, Math.min(g.luck, Math.round(share * (0.9 + Math.random() * 0.8))));
  }

  autoplay(player: Player) {
    const g = this.guestOf(player);
    if (this.phase === 'move' && Math.random() < 0.15) this.action(player, 'go', this.advice(g));
    else if (this.phase === 'plot' && Math.random() < 0.18) this.action(player, 'luck', this.helping(g));
    else if (this.phase === 'chance' && this.mayAct(player) && Math.random() < 0.25) {
      if (Math.random() < 0.08) this.action(player, 'leave', undefined);
      else this.action(player, 'attempt', this.bestPlan(g).id);
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.round && this.phase !== 'case' && this.phase !== 'paper' ? [
        { id: 'alone', label: 'Is alone with the count', player: true },
        { id: 'pockets', label: 'Fills their pockets', player: true },
        { id: 'midnight', label: 'It is midnight' },
        { id: 'angel', label: 'The angels leave' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    const g = player && this.guestOf(player);
    if (action === 'game' && g) this.showFinal(g);
    if (action === 'alone' && g) {
      this.stop();
      const far = ROOMS.map((_, room) => room).filter((room) => !canSee(room, this.count));
      for (const o of this.guests) o.room = pick(far);
      for (const s of this.staff) s.room = pick(far);
      g.room = this.count;
      this.plot = undefined;
      this.offer(g);
    }
    if (action === 'pockets' && g) {
      g.luck += 3;
      g.tricks = ['passage', 'dark', 'tea'];
      while (g.weapons.length < MOST_WEAPONS) g.weapons.push(this.draw());
    }
    if (action === 'midnight') this.round = Math.max(this.round, this.midnight);
    if (action === 'angel') this.angels = 0;
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'motives';
  }

  private house(): HouseTv {
    return {
      phase: this.phase as HousePhase,
      time: this.time,
      count: this.count,
      next: this.ahead,
      angels: this.angels,
      night: this.night,
      dark: this.dark,
      tea: this.tea,
      guests: this.guests.map((g) => ({
        id: g.player.id,
        room: g.room,
        cards: g.luck + g.weapons.length + g.tricks.length,
        grudge: g.grudge,
        ready: this.phase === 'move' && g.goal !== undefined,
        seenBy: this.seenBy(g),
        found: this.phase === 'search' ? (g.found?.luck ?? g.found?.tricks?.length ?? g.found?.weapons?.length ?? 0) : 0,
      })),
      staff: this.staff,
      trick: this.played && { by: this.played.by.player.id, trick: this.played.trick },
      alone: this.alone?.player.id,
    };
  }

  private plotView(plot: Plot): PlotTv {
    const over = plot.stage === 'result';
    return {
      stage: plot.stage,
      by: plot.by.player.id,
      room: this.count,
      weapon: plot.weapon,
      strength: plot.strength,
      angels: this.angels,
      decided: plot.stage === 'luck' ? this.guests.filter((g) => g.spend !== undefined).map((g) => g.player.id) : [],
      total: plot.shown,
      last: plot.last,
      result: plot.result,
      remark: plot.remark,
      spent: over ? this.guests.filter((g) => g !== plot.by).map((g) => ({ id: g.player.id, luck: g.spend ?? 0 })) : undefined,
    };
  }

  private paper(): PaperTv {
    const { by, weapon } = this.plot!;
    const others = this.guests.filter((g) => g !== by).sort((a, b) => b.given - a.given);
    const luck = (g: Guest) => ({ id: g.player.id, luck: g.given });
    return {
      headline: this.headline,
      winner: by.player.id,
      weapon,
      room: this.count,
      attempts: this.plots,
      time: this.time,
      kindest: luck(others[0]),
      laziest: luck(others[others.length - 1]),
    };
  }

  tvView(): SceneView<HouseTv | PlotTv | MotivesTv | CaseTv | PaperTv | object> {
    const texts = (from: Map<Player, string>) => ({ guests: this.guests.map((g) => ({ id: g.player.id, text: from.get(g.player)! })) });
    switch (this.phase) {
      case 'intro': return { scene: 'intro', data: {} };
      case 'motives': return { scene: 'motives', data: texts(this.motives) };
      case 'case': return { scene: 'case', data: texts(this.alibis) };
      case 'paper': return { scene: 'paper', data: this.paper() };
      case 'final': return { scene: 'final', data: this.podium!.tv() };
      case 'plot': return { scene: `plot-${this.plots}`, timer: this.timer(), data: this.plotView(this.plot!) };
      default: return { scene: 'house', timer: this.timer(), data: this.house() };
    }
  }

  playerView(player: Player): SceneView {
    const g = this.guestOf(player);
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'motives') return { scene: 'motive', data: { text: this.motives.get(player) } };
    if (this.phase === 'case' || this.phase === 'paper') return { scene: 'alibi', data: { text: this.alibis.get(player) } };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const { plot } = this;
    const mine = this.phase === 'chance' && this.mayAct(player);
    const asked = plot?.stage === 'luck' && plot.by !== g;
    const scene = this.phase === 'move' ? `move-${this.round}` : mine ? `chance-${this.round}` : asked ? `luck-${this.plots}` : 'watch';
    return {
      scene,
      timer: scene === 'watch' ? undefined : this.timer(),
      data: {
        phase: plot ? plot.stage : (this.phase as HousePhase),
        time: this.time,
        room: g.room,
        count: this.count,
        next: this.ahead,
        angels: this.angels,
        night: this.night,
        dark: this.dark,
        guests: this.guests.map((o) => ({ id: o.player.id, room: o.room })),
        staff: this.staff,
        seenBy: this.seenBy(g),
        luck: g.luck,
        weapons: g.weapons,
        tricks: g.tricks,
        grudge: g.grudge,
        push: mine ? this.push : undefined,
        found: g.found,
        goal: g.goal,
        trick: g.trick,
        alone: this.alone?.player.id,
        plot: plot && {
          by: plot.by.player.id, weapon: plot.weapon.name, strength: plot.strength.total, result: plot.result,
          given: plot.by === g ? undefined : g.spend,
        },
      } satisfies ManorPhone,
    };
  }
}

export const manor: GameDefinition = {
  id: 'manor',
  name: 'Nobody Saw Anything',
  tagline: 'The count is very old. And very lucky.',
  inspiredBy: 'Kill Doctor Lucky',
  min: 3,
  max: 8,
  minutes: 15,
  party: 'rivals',
  tags: ['dark', 'board'],
  intro: 'manorIntro',
  create: (ctx) => new ManorGame(ctx),
};
