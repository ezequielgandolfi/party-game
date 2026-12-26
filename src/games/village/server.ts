import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { LAWS } from './laws.ts';
import { doubts, type Doubts } from './mind.ts';
import {
  claimsFor, clashes, DANGER, friendsFor, ganderKnows, MAX_FAILS, powersFor, TO_WIN,
  type EndTv, type Haunt, type HauntTv, type Law, type Mark, type Phase, type Power, type Prize, type Role, type Round, type Side,
  type Stage, type VillagePhone, type VillageTv,
} from './view.ts';

const VILLAGE_LAWS = 6;
/** Even groups have an extra villager, and nine players an extra friend of the goose, so the pile makes up for it. */
const GOOSE_LAWS: Record<number, number> = { 5: 12, 6: 14, 7: 11, 8: 13, 9: 9, 10: 12 };
const MOST_GOOSE = Math.max(...Object.values(GOOSE_LAWS));
const ROLES_MS = 40_000;
const PICK_MS = 45_000;
const VOTE_MS = 25_000;
const CARDS_MS = 35_000;
const VETO_MS = 20_000;
const POWER_MS = 40_000;
/** To say something about what a power has shown. */
const TELL_MS = 25_000;
/** There is more to argue about after a goose law. */
const TALK_MS: Record<Side, number> = { goose: 45_000, village: 30_000 };
const HOOD_MS = 1500;
const HAUNT_MS = 6000;
const HAUNTS: Record<Haunt, Sfx> = { candle: 'clang', creak: 'creak', wind: 'ghost', boo: 'whistle' };

const NEEDS_TARGET: Power[] = ['inspect', 'hat', 'banish'];
const ANNOUNCE: Record<Power, LineKey> = {
  inspect: 'villageInspect', peek: 'villagePeek', hat: 'villageHat', banish: 'villageBanish',
};

const spoken = (text: string) => ({ text: `${text}.` });

class VillageGame extends TurnGame implements Game {
  private phase: Phase = 'intro';
  private stage?: Stage;
  private roles = new Map<Player, Role>();
  private order: Player[];
  private banished: Player[] = [];
  private pile: Law[];
  private discards: Law[] = [];
  private passed: Record<Side, string[]> = { village: [], goose: [] };
  private fails = 0;
  private rounds: Round[] = [];
  /** The mayor whose turn it was. A mayor chosen with a power does not change it. */
  private seat: Player;
  private mayor?: Player;
  private clerk?: Player;
  /** They governed last, so they cannot be the clerk now. */
  private resting: { mayor?: Player; clerk?: Player } = {};
  private votes = new Map<Player, boolean>();
  private ready = new Set<Player>();
  private hand: Law[] = [];
  /** How many goose laws the mayor and the clerk of this round really had. */
  private truth = { mayorClaim: 0, clerkClaim: 0 };
  /** The mayor has refused to burn these laws. */
  private refused = false;
  private law?: Law & { lucky: boolean };
  private kind?: Power;
  private target?: Player;
  private coming?: Power;
  private cleared = new Set<Player>();
  private marks = new Map<Player, Map<string, Mark>>();
  private haunted = new Map<Player, number>();
  private lies = new Map<Player, number>();
  private yeses = new Map<Player, number>();
  private winner?: Side;
  private how = '';
  private unmasking: Player[] = [];
  private shown = 0;
  private prizes: Prize[] = [];
  private thoughts = new Map<Player | undefined, { key: string; doubts: Doubts }>();
  private moods = new Map<string, number>();

  constructor(ctx: GameContext, laws: Law[]) {
    super(ctx);
    this.pile = shuffle(laws);
    this.order = ctx.players;
    this.seat = pick(this.order);
    const [gander, ...rest] = shuffle(this.order);
    const friends = friendsFor(this.order.length);
    this.roles.set(gander, 'gander');
    rest.forEach((p, i) => this.roles.set(p, i < friends ? 'friend' : 'villager'));
    for (const p of this.order) this.marks.set(p, new Map());
  }

  private get table() {
    return this.order.filter((p) => !this.banished.includes(p));
  }

  private get round() {
    return this.rounds[this.rounds.length - 1];
  }

  private get danger() {
    return this.passed.goose.length >= DANGER;
  }

  private get gooseInHand() {
    return this.hand.filter((l) => l.side === 'goose').length;
  }

  private sideOf = (player: Player): Side => (this.roles.get(player) === 'villager' ? 'village' : 'goose');
  private byId = (id: unknown) => this.order.find((p) => p.id === id);

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('villageIntro');
    this.step.hold(() => this.showRoles());
  }

  private showRoles() {
    this.phase = 'roles';
    this.ready.clear();
    this.ctx.music('lounge');
    this.ctx.sfx('church');
    this.collect(ROLES_MS + this.ctx.say('villageRoles'), () => this.startPick(this.seat));
  }

  private startPick(mayor: Player) {
    this.phase = 'pick';
    this.stage = this.law = this.kind = this.target = this.coming = this.clerk = undefined;
    this.refused = false;
    this.hand = [];
    this.votes.clear();
    this.mayor = mayor;
    this.ctx.music(this.danger ? 'spooky' : this.passed.goose.length ? 'sneak' : 'lounge');
    this.ctx.sfx('hammer');
    this.ctx.say('villageMayor', nameOf(mayor));
    this.waitFor(mayor, PICK_MS, () => {
      this.late();
      this.propose(pick(this.choices().filter((c) => !c.why)).player);
    });
  }

  private nextMayor() {
    this.seat = this.after(this.seat, (p) => this.table.includes(p))!;
    this.startPick(this.seat);
  }

  /** Whom the mayor can choose now. */
  private choices(): { player: Player; why?: string }[] {
    const { table, phase } = this;
    return table.filter((p) => p !== this.mayor).map((player) => {
      let why: string | undefined;
      if (phase === 'pick' && player === this.resting.clerk) why = 'Was the last clerk';
      else if (phase === 'pick' && table.length > 5 && player === this.resting.mayor) why = 'Was the last mayor';
      else if (this.kind === 'inspect' && this.rounds.some((r) => r.power?.kind === 'inspect' && r.power.target === player.id)) why = 'Checked before';
      return { player, why };
    });
  }

  private late() {
    if (this.ctx.talking() < 1000) this.ctx.say('villageLate');
  }

  private propose(clerk: Player) {
    this.stop();
    this.phase = 'vote';
    this.clerk = clerk;
    this.ready.clear();
    this.votes.clear();
    this.ctx.sfx('door');
    this.collect(VOTE_MS + this.ctx.say('villageNominee', nameOf(clerk)), () => this.countVotes());
  }

  private countVotes() {
    this.stop();
    this.phase = 'votes';
    const side = (yes: boolean) => this.table.filter((p) => this.votes.get(p) === yes).map((p) => p.id);
    const yes = side(true);
    const no = side(false);
    const passed = yes.length > no.length;
    this.rounds.push({ n: this.rounds.length + 1, mayor: this.mayor!.id, clerk: this.clerk!.id, yes, no, passed });
    this.yeses.set(this.clerk!, (this.yeses.get(this.clerk!) ?? 0) + yes.length);
    this.ctx.sfx(passed ? 'stamp' : 'boo');
    const speech = this.ctx.say(passed ? 'villagePassed' : 'villageFailed');
    this.ctx.push();
    this.step.after(Math.max(4500, speech + 1200), () => (passed ? this.elected() : this.failed()));
  }

  private elected() {
    this.fails = 0;
    this.resting = { mayor: this.mayor, clerk: this.clerk };
    if (this.danger) this.checkClerk();
    else this.dealLaws();
  }

  /** From the third goose law, everybody has to learn whether the clerk is the Grand Gander. */
  private checkClerk() {
    this.phase = 'check';
    this.stage = 'suspense';
    this.ctx.music('none');
    this.ctx.sfx('heartbeat');
    const speech = this.ctx.say('villageSuspense', nameOf(this.clerk!));
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 600), () => {
      if (this.roles.get(this.clerk!) === 'gander') {
        this.endGame('goose', 'The Grand Gander became the clerk');
        return;
      }
      this.stage = 'clear';
      this.cleared.add(this.clerk!);
      this.ctx.sfx('good');
      const wait = this.ctx.say('villageClear');
      this.ctx.push();
      this.step.after(Math.max(2500, wait + 600), () => this.dealLaws());
    });
  }

  /** Mixes the thrown away laws into the pile when it gets too small. */
  private refill() {
    if (this.pile.length >= 3) return;
    this.pile = shuffle([...this.pile, ...this.discards]);
    this.discards = [];
  }

  private failed() {
    this.fails++;
    if (this.fails < MAX_FAILS) {
      this.nextMayor();
      return;
    }
    this.fails = 0;
    this.resting = {};
    const law = this.pile.shift()!;
    this.refill();
    markUsed('village', [law]);
    this.round.lucky = true;
    this.enact(law, true);
  }

  private dealLaws() {
    this.phase = 'draw';
    this.stage = undefined;
    this.hand = this.pile.splice(0, 3);
    this.truth.mayorClaim = this.gooseInHand;
    markUsed('village', this.hand);
    this.ctx.music('tense');
    this.ctx.sfx('card');
    if (this.ctx.talking() < 1000) this.ctx.say('villageDraw');
    this.waitFor(this.mayor!, CARDS_MS, () => {
      this.late();
      this.discard(Math.floor(Math.random() * 3));
    });
  }

  private discard(index: number) {
    this.stop();
    this.discards.push(...this.hand.splice(index, 1));
    this.truth.clerkClaim = this.gooseInHand;
    this.phase = 'pass';
    this.ctx.sfx('card');
    if (!this.ctx.talking()) this.ctx.say('villageClerk');
    this.askClerk();
  }

  private askClerk() {
    this.waitFor(this.clerk!, CARDS_MS, () => {
      this.late();
      this.passLaw(Math.floor(Math.random() * 2));
    });
  }

  private passLaw(index: number) {
    this.stop();
    const [law] = this.hand.splice(index, 1);
    this.discards.push(...this.hand.splice(0));
    this.refill();
    this.enact(law, false);
  }

  private get mayBurn() {
    return this.passed.goose.length === TO_WIN.goose - 1 && !this.refused;
  }

  private askToBurn() {
    this.stop();
    this.phase = 'veto';
    this.stage = 'asked';
    this.ctx.sfx('alarm');
    this.ctx.say('villageVeto');
    this.waitFor(this.mayor!, VETO_MS, () => this.answerVeto(false));
  }

  private answerVeto(agreed: boolean) {
    this.stop();
    this.stage = agreed ? 'burnt' : 'refused';
    this.ctx.sfx(agreed ? 'boom' : 'trombone');
    const speech = this.ctx.say(agreed ? 'villageBurnt' : 'villageRefused');
    if (agreed) {
      this.round.burnt = true;
      this.discards.push(...this.hand.splice(0));
      this.refill();
    } else this.refused = true;
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 700), () => {
      if (agreed) {
        this.failed();
        return;
      }
      this.phase = 'pass';
      this.stage = undefined;
      this.askClerk();
    });
  }

  private enact(law: Law, lucky: boolean) {
    this.phase = 'law';
    this.stage = 'sealed';
    this.law = { ...law, lucky };
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    const speech = this.ctx.say(lucky ? 'villageLucky' : 'villageDecree');
    this.ctx.push();
    this.step.after(Math.max(2600, speech + 200), () => this.openLaw(law));
  }

  private openLaw(law: Law) {
    const { side, text } = law;
    this.stage = 'open';
    this.passed[side].push(text);
    this.round.law = side;
    this.ctx.sfx(side === 'goose' ? 'organ' : 'hammer');
    this.ctx.say(spoken(text));
    const count = this.passed[side].length;
    const over = count >= TO_WIN[side];
    const alarming = side === 'goose' && count === DANGER;
    const speech = over ? this.ctx.talking() : this.ctx.say(alarming ? 'villageDanger' : side === 'goose' ? 'villageGoose' : 'villageDull');
    if (side === 'goose' && !this.law!.lucky && !over) this.coming = powersFor(this.order.length)[count - 1];
    this.ctx.push();
    this.step.after(Math.max(4500, speech + 900), () => {
      if (over) this.endGame(side, side === 'goose' ? `${TO_WIN.goose} goose laws have passed` : `${TO_WIN.village} village laws have passed`);
      else this.startTalk(side);
    });
  }

  private startTalk(side: Side) {
    this.phase = 'talk';
    this.stage = undefined;
    this.ready.clear();
    this.ctx.music(this.danger ? 'spooky' : 'sneak');
    this.ctx.sfx('ding');
    this.collect(TALK_MS[side] + this.ctx.say('villageTalk'), () => this.afterTalk());
  }

  private afterTalk() {
    if (this.coming) this.startPower(this.coming);
    else this.nextMayor();
  }

  private startPower(kind: Power) {
    this.phase = 'power';
    this.kind = kind;
    this.coming = undefined;
    this.target = undefined;
    this.round.power = { kind };
    this.ctx.music('tense');
    this.ctx.sfx(kind === 'banish' ? 'church' : 'creak');
    this.ctx.say(ANNOUNCE[kind]);
    if (NEEDS_TARGET.includes(kind)) {
      this.stage = 'choosing';
      this.waitFor(this.mayor!, POWER_MS, () => {
        const open = this.choices().filter((c) => !c.why);
        this.late();
        this.usePower(pick(open).player);
      });
      return;
    }
    this.hand = this.pile.slice(0, 3);
    this.look();
  }

  private usePower(target: Player) {
    this.stop();
    this.target = target;
    this.round.power!.target = target.id;
    if (this.kind === 'inspect') this.look();
    else if (this.kind === 'hat') this.passHat(target);
    else this.banish(target);
  }

  /** The mayor sees a secret, and may say something about it. */
  private look() {
    this.stage = 'looking';
    this.ctx.sfx('sniff');
    this.waitFor(this.mayor!, TELL_MS, () => this.tell(undefined));
  }

  private tell(said: Side | number | undefined) {
    this.stop();
    this.stage = 'told';
    this.round.power!.said = said;
    const truth = this.kind === 'peek' ? this.gooseInHand : this.sideOf(this.target!);
    if (said !== undefined && said !== truth) this.lied(this.mayor!);
    this.hand = [];
    this.ctx.sfx(said === undefined ? 'whoosh' : 'pop');
    const speech = this.ctx.say(said === undefined ? 'villageSilent' : 'villageTold');
    this.ctx.push();
    this.step.after(Math.max(3500, speech + 1000), () => this.nextMayor());
  }

  private passHat(target: Player) {
    this.stage = 'done';
    this.ctx.sfx('whoosh');
    const speech = this.ctx.say('villageHatOn', nameOf(target));
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 700), () => this.startPick(target));
  }

  private banish(target: Player) {
    this.stage = 'walk';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    const speech = this.ctx.say('villageWalk', nameOf(target));
    this.ctx.push();
    this.step.after(Math.max(4000, speech + 900), () => {
      this.banished.push(target);
      if (this.roles.get(target) === 'gander') {
        this.endGame('village', 'The Grand Gander was sent away');
        return;
      }
      this.stage = 'gone';
      this.cleared.add(target);
      this.ctx.sfx('door');
      const wait = this.ctx.say('villageNotGander');
      this.ctx.push();
      this.step.after(Math.max(4000, wait + 1000), () => this.nextMayor());
    });
  }

  private lied(player: Player) {
    this.lies.set(player, (this.lies.get(player) ?? 0) + 1);
  }

  private endGame(winner: Side, how: string) {
    this.stop();
    this.phase = 'reveal';
    this.stage = undefined;
    this.winner = winner;
    this.how = how;
    this.shown = 0;
    const gander = this.order.find((p) => this.roles.get(p) === 'gander')!;
    this.unmasking = [...shuffle(this.order.filter((p) => p !== gander)), gander];
    this.prizes = this.awards();
    this.ctx.music('none');
    this.ctx.sfx(winner === 'goose' ? 'organ' : 'applause');
    const speech = this.ctx.say(winner === 'goose' ? 'villageCultWins' : 'villageVillageWins', 'villageReveal');
    this.ctx.push();
    this.step.after(Math.max(3500, speech + 300), () => this.unmask());
  }

  private unmask() {
    this.shown++;
    const last = this.shown === this.unmasking.length;
    this.ctx.sfx(last ? 'overload' : this.sideOf(this.unmasking[this.shown - 1]) === 'goose' ? 'slime' : 'pop');
    const speech = last ? this.ctx.say('villageGander', nameOf(this.unmasking[this.shown - 1])) : 0;
    this.ctx.push();
    if (last) this.step.after(Math.max(4000, speech + 1200), () => this.showFinal());
    else if (this.shown === this.unmasking.length - 1) {
      this.step.after(HOOD_MS, () => {
        this.ctx.sfx('drumroll');
        this.step.after(2200, () => this.unmask());
      });
    } else this.step.after(HOOD_MS, () => this.unmask());
  }

  private showFinal() {
    this.phase = 'final';
    this.ctx.sfx('fanfare');
    const [first] = this.prizes;
    if (first) this.ctx.say('villagePrize', nameOf(this.byId(first.id)!));
    this.ctx.push();
  }

  /** At most one prize per person, for the winners and for the losers. */
  private awards(): Prize[] {
    const prizes: Prize[] = [];
    const give = (title: string, among: Player[], score: (p: Player) => number, text: (n: number) => string) => {
      const free = among.filter((p) => !prizes.some((prize) => prize.id === p.id));
      const best = Math.max(0, ...free.map(score));
      const who = free.find((p) => score(p) === best);
      if (best && who) prizes.push({ id: who.id, title, text: text(best) });
    };
    const geese = this.order.filter((p) => this.sideOf(p) === 'goose');
    const villagers = this.order.filter((p) => this.sideOf(p) === 'village');
    const marked = (mark: Mark, by: Player[]) => (p: Player) => by.filter((o) => this.marks.get(o)!.get(p.id) === mark).length;
    const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
    give('The best liar', this.order, (p) => this.lies.get(p) ?? 0, (n) => `Lied to the whole village ${times(n)}`);
    give('The nicest traitor', geese, marked('trust', villagers), (n) => `Trusted by ${n} ${n === 1 ? 'villager' : 'villagers'}`);
    give('The best nose', villagers, (p) => geese.filter((g) => this.marks.get(p)!.get(g.id) === 'doubt').length, (n) => `Suspected ${n} real ${n === 1 ? 'goose friend' : 'goose friends'}`);
    give('Poor innocent soul', villagers, marked('doubt', villagers), (n) => `Suspected by ${n} other ${n === 1 ? 'villager' : 'villagers'}`);
    give('The popular choice', this.order, (p) => this.yeses.get(p) ?? 0, (n) => `Got ${n} votes as the clerk`);
    return prizes.slice(0, 3);
  }

  protected isDone(player: Player) {
    if (this.phase === 'roles') return this.ready.has(player);
    if (this.phase === 'talk') return this.ready.has(player) || this.banished.includes(player);
    if (this.phase === 'vote') return this.votes.has(player) || this.banished.includes(player);
    return super.isDone(player);
  }

  /** The card that the player chose, from its place in the hand. */
  private isCard = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < this.hand.length;

  action(player: Player, action: string, value: unknown) {
    const { phase, stage } = this;
    const ghost = this.banished.includes(player);
    if (action === 'haunt' && ghost) this.haunt(player, value);
    else if (ghost) return;
    else if (action === 'mark') this.mark(player, value);
    else if (action === 'ready' && (phase === 'roles' || phase === 'talk') && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (action === 'vote' && phase === 'vote' && this.timer() && typeof value === 'boolean') {
      const again = this.votes.has(player);
      this.votes.set(player, value);
      if (!again) this.submitted();
    } else if (action === 'claim' && phase === 'talk') this.claim(player, value);
    else if (!this.mayAct(player)) return;
    else if (action === 'choose' && (phase === 'pick' || (phase === 'power' && stage === 'choosing'))) {
      const choice = this.choices().find((c) => c.player.id === value);
      if (!choice || choice.why) return;
      if (phase === 'pick') this.propose(choice.player);
      else this.usePower(choice.player);
    } else if (action === 'card' && phase === 'draw' && this.isCard(value)) this.discard(value);
    else if (action === 'card' && phase === 'pass' && this.isCard(value)) this.passLaw(value);
    else if (action === 'burn' && phase === 'pass' && this.mayBurn) this.askToBurn();
    else if (action === 'agree' && phase === 'veto' && typeof value === 'boolean') this.answerVeto(value);
    else if (action === 'tell' && phase === 'power' && stage === 'looking') {
      if (value === null) this.tell(undefined);
      else if (this.kind === 'inspect' && (value === 'village' || value === 'goose')) this.tell(value);
      else if (this.kind === 'peek' && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 3) this.tell(value as number);
    }
  }

  private claimOf(player: Player): { key: 'mayorClaim' | 'clerkClaim'; of: number } | undefined {
    const { round } = this;
    if (this.phase !== 'talk' || !round?.law || round.lucky) return undefined;
    if (round.mayor === player.id) return { key: 'mayorClaim', of: 3 };
    return round.clerk === player.id ? { key: 'clerkClaim', of: 2 } : undefined;
  }

  private claim(player: Player, goose: unknown) {
    const place = this.claimOf(player);
    const { round } = this;
    if (!place || !claimsFor(round.law!, place.of).includes(goose as number)) return;
    const before = round[place.key];
    if (before?.goose === goose) return;
    const clashed = clashes(round.mayorClaim, round.clerkClaim);
    round[place.key] = { goose: goose as number, changed: Boolean(before) };
    if (!before && goose !== this.truth[place.key]) this.lied(player);
    this.ctx.sfx('pop');
    const left = this.timer()?.endsIn ?? 0;
    if (!clashed && clashes(round.mayorClaim, round.clerkClaim) && !this.ctx.talking() && left > 14_000) {
      this.ctx.sfx('alarm');
      this.ctx.say('villageClash');
    }
    this.ctx.push();
  }

  private mark(player: Player, value: unknown) {
    const { id, as } = (value ?? {}) as { id?: unknown; as?: unknown };
    const other = this.byId(id);
    if (!other || other === player) return;
    const mine = this.marks.get(player)!;
    if (as === 'trust' || as === 'doubt') mine.set(other.id, as);
    else mine.delete(other.id);
  }

  private haunt(ghost: Player, value: unknown) {
    const { what, at } = (value ?? {}) as { what?: Haunt; at?: unknown };
    const now = this.ctx.clock.now();
    if (!what || !Object.keys(HAUNTS).includes(what) || !this.timer() || now - (this.haunted.get(ghost) ?? -HAUNT_MS) < HAUNT_MS) return;
    const target = this.byId(at);
    if (what === 'boo' && (!target || this.banished.includes(target))) return;
    this.haunted.set(ghost, now);
    this.ctx.sfx(HAUNTS[what]);
    this.ctx.stream({ ghost: ghost.id, what, at: what === 'boo' ? target!.id : undefined } satisfies HauntTv);
    if (!this.ctx.talking() && Math.random() < 0.25 && this.timer()!.endsIn > 14_000) this.ctx.say('villageHaunt');
  }

  /* Virtual players */

  private doubtsOf(player?: Player): Doubts {
    const me = player && this.sideOf(player) === 'village' ? player : undefined;
    const last = this.round;
    const key = [this.rounds.length, last?.law, last?.mayorClaim?.goose, last?.clerkClaim?.goose, last?.power?.said, this.cleared.size].join();
    const old = this.thoughts.get(me);
    if (old?.key === key) return old.doubts;
    const known = {
      players: this.order.map((p) => p.id), geese: friendsFor(this.order.length) + 1, rounds: this.rounds,
      cleared: [...this.cleared].map((p) => p.id),
    };
    const fresh = doubts(known, me?.id);
    this.thoughts.set(me, { key, doubts: fresh });
    return fresh;
  }

  /** Nobody is completely reasonable about anybody. */
  private feeling(player: Player, other: Player) {
    const key = `${player.id}${other.id}`;
    if (!this.moods.has(key)) this.moods.set(key, 0.75 + Math.random() * 0.5);
    return this.moods.get(key)!;
  }

  private fear(player: Player, other: Player) {
    const { goose, gander } = this.doubtsOf(player).get(other.id)!;
    return (goose + (this.danger ? gander * 1.5 : 0)) * this.feeling(player, other);
  }

  private knowsGeese(player: Player) {
    const role = this.roles.get(player);
    return role === 'friend' || (role === 'gander' && ganderKnows(this.order.length));
  }

  private sorted = (player: Player, others: Player[]) => [...others].sort((a, b) => this.fear(player, a) - this.fear(player, b));

  private autoClerk(player: Player): Player {
    const open = this.sorted(player, this.choices().filter((c) => !c.why).map((c) => c.player));
    if (this.knowsGeese(player)) {
      const gander = open.find((p) => this.roles.get(p) === 'gander');
      if (this.danger && gander && Math.random() < 0.8) return gander;
      const friend = open.find((p) => this.sideOf(p) === 'goose');
      if (friend && Math.random() < 0.5) return friend;
    }
    return Math.random() < 0.8 ? open[0] : pick(open.slice(0, 3));
  }

  private autoVote(player: Player) {
    const pair = [this.mayor!, this.clerk!];
    if (this.knowsGeese(player) && pair.some((p) => p !== player && this.sideOf(p) === 'goose')) return Math.random() < 0.85;
    if (this.clerk === player || this.mayor === player) return Math.random() < 0.95;
    const usual = (friendsFor(this.order.length) + 1) / (this.order.length - 1);
    const { gander } = this.doubtsOf(player).get(this.clerk!.id)!;
    if (this.danger && gander * this.feeling(player, this.clerk!) > 0.3 && Math.random() < 0.8) return false;
    const worst = Math.max(...pair.map((p) => this.doubtsOf(player).get(p.id)!.goose * this.feeling(player, p)));
    return worst < usual * (this.fails === 2 ? 1.7 : this.fails ? 1.45 : 1.25) || Math.random() < 0.12;
  }

  /** Friends of the goose sometimes play a village law, to be trusted. */
  private autoSide(player: Player): Side {
    if (this.sideOf(player) === 'village') return 'village';
    const nearly = this.passed.goose.length >= TO_WIN.goose - 1 || this.passed.village.length >= TO_WIN.village - 1;
    const bold = nearly ? 1 : this.roles.get(player) === 'gander' ? 0.55 : 0.8;
    return Math.random() < bold ? 'goose' : 'village';
  }

  private autoCard(player: Player) {
    const side = this.autoSide(player);
    const has = this.hand.findIndex((l) => l.side === side);
    if (this.phase === 'pass') {
      if (this.mayBurn && side === 'village' && has < 0) this.action(player, 'burn', undefined);
      else this.action(player, 'card', Math.max(0, has));
      return;
    }
    const other = this.hand.findIndex((l) => l.side !== side);
    this.action(player, 'card', Math.max(0, other));
  }

  private autoTarget(player: Player): Player {
    const open = this.sorted(player, this.choices().filter((c) => !c.why).map((c) => c.player));
    const goose = this.sideOf(player) === 'goose';
    if (this.kind === 'hat') return (goose && this.knowsGeese(player) && open.find((p) => this.sideOf(p) === 'goose')) || open[0];
    const targets = this.knowsGeese(player) ? open.filter((p) => this.sideOf(p) === 'village') : open;
    return targets[targets.length - 1] ?? open[0];
  }

  private autoTell(player: Player): Side | number | null {
    const honest = this.sideOf(player) === 'village';
    if (this.kind === 'peek') {
      const real = this.gooseInHand;
      return honest || Math.random() < 0.5 ? real : Math.max(0, real - 1);
    }
    const real = this.sideOf(this.target!);
    if (honest) return real;
    return real === 'goose' || Math.random() < 0.5 ? 'village' : 'goose';
  }

  private autoTalk(player: Player) {
    const place = this.claimOf(player);
    if (place && !this.round[place.key] && Math.random() < 0.12) {
      const options = claimsFor(this.round.law!, place.of);
      const honest = this.sideOf(player) === 'village';
      const best = this.round.law === 'goose' ? place.of : this.truth[place.key];
      this.claim(player, honest ? this.truth[place.key] : options.includes(best) ? best : pick(options));
    }
    if (Math.random() < 0.05) {
      const others = this.table.filter((p) => p !== player);
      const sorted = this.sorted(player, others);
      this.action(player, 'mark', { id: sorted[0].id, as: 'trust' });
      this.action(player, 'mark', { id: sorted[sorted.length - 1].id, as: 'doubt' });
    }
    if (!this.ready.has(player) && Math.random() < 0.03) this.action(player, 'ready', undefined);
  }

  autoplay(player: Player) {
    const { phase, stage } = this;
    if (!this.timer()) return;
    if (this.banished.includes(player)) {
      if (Math.random() < 0.08) this.action(player, 'haunt', { what: pick(Object.keys(HAUNTS)), at: pick(this.table).id });
    } else if (phase === 'roles') {
      if (Math.random() < 0.12) this.action(player, 'ready', undefined);
    } else if (phase === 'vote') {
      if (!this.votes.has(player) && Math.random() < 0.18) this.action(player, 'vote', this.autoVote(player));
    } else if (phase === 'talk') this.autoTalk(player);
    else if (!this.mayAct(player) || Math.random() > (phase === 'pick' || phase === 'power' ? 0.07 : 0.1)) return;
    else if (phase === 'pick') this.action(player, 'choose', this.autoClerk(player).id);
    else if (phase === 'draw' || phase === 'pass') this.autoCard(player);
    else if (phase === 'veto') this.action(player, 'agree', this.sideOf(player) === 'village');
    else if (stage === 'choosing') this.action(player, 'choose', this.autoTarget(player).id);
    else this.action(player, 'tell', this.autoTell(player));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final' || this.phase === 'reveal') return [];
    return [
      ...(this.phase === 'intro' ? [] : [{ id: 'law-village', label: 'Pass a village law' }, { id: 'law-goose', label: 'Pass a goose law' }]),
      { id: 'village', label: 'The village wins' },
      { id: 'goose', label: 'The geese win' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final' || this.phase === 'reveal') return;
    if (action === 'law-village' || action === 'law-goose') this.devLaw(action === 'law-goose' ? 'goose' : 'village');
    else if (action === 'village' || action === 'goose') this.endGame(action, 'Norbert said so');
    else if (action === 'game' && player) this.endGame(this.sideOf(player), 'Norbert said so');
  }

  private devLaw(side: Side) {
    this.stop();
    this.mayor ??= this.seat;
    if (this.banished.includes(this.mayor)) this.mayor = this.table[0];
    this.clerk = pick(this.table.filter((p) => p !== this.mayor));
    const yes = this.table.map((p) => p.id);
    this.rounds.push({ n: this.rounds.length + 1, mayor: this.mayor.id, clerk: this.clerk.id, yes, no: [], passed: true });
    this.coming = undefined;
    const goose = side === 'goose' ? 1 : 0;
    this.truth = { mayorClaim: 1 + goose, clerkClaim: 1 };
    this.enact(pick(LAWS[side]), false);
  }

  canSkip() {
    return this.phase === 'intro';
  }

  tvView(): SceneView<VillageTv | EndTv | object> {
    const { phase, stage } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'reveal' || phase === 'final') {
      const open = this.unmasking.slice(0, this.shown);
      return {
        scene: phase,
        data: {
          winner: this.winner!,
          how: this.how,
          people: this.unmasking.map((p) => ({ id: p.id, role: open.includes(p) ? this.roles.get(p) : undefined, banished: this.banished.includes(p) })),
          prizes: phase === 'final' ? this.prizes : [],
        } satisfies EndTv,
      };
    }
    const last = this.round;
    const named = phase !== 'roles' && phase !== 'pick';
    const done = phase === 'vote' ? [...this.votes.keys()] : phase === 'roles' || phase === 'talk' ? [...this.ready] : [];
    return {
      scene: phase === 'talk' ? `talk-${this.rounds.length}` : 'hall',
      timer: this.timer(),
      data: {
        phase,
        stage,
        order: this.order.map((p) => p.id),
        banished: this.banished.map((p) => p.id),
        cleared: [...this.cleared].map((p) => p.id),
        laws: this.passed,
        powers: powersFor(this.order.length),
        fails: this.fails,
        pile: this.pile.length,
        mayor: this.mayor?.id,
        clerk: named ? this.clerk?.id : undefined,
        done: done.map((p) => p.id),
        votes: phase === 'votes' ? { yes: last.yes, no: last.no, passed: last.passed } : undefined,
        law: phase === 'law' && stage === 'open' ? { side: this.law!.side, text: this.law!.text, lucky: this.law!.lucky } : undefined,
        kind: this.kind,
        target: this.target?.id,
        said: phase === 'power' ? last?.power?.said : undefined,
        coming: phase === 'talk' ? this.coming : undefined,
        rounds: this.rounds,
      } satisfies VillageTv,
    };
  }

  playerView(player: Player): SceneView<VillagePhone | object> {
    const { phase, stage } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    const role = this.roles.get(player)!;
    const mine = this.mayAct(player);
    const ghost = this.banished.includes(player);
    const over = phase === 'reveal' || phase === 'final';
    const scene = over ? 'end'
      : ghost ? 'ghost'
        : phase === 'roles' || phase === 'vote' || phase === 'talk' ? phase
          : !mine ? 'wait'
            : phase === 'pick' || stage === 'choosing' ? 'choose'
              : phase === 'power' ? 'tell' : phase === 'veto' ? 'veto' : 'cards';
    const holds = mine && (phase === 'draw' || phase === 'pass' || phase === 'veto' || (this.kind === 'peek' && stage === 'looking'));
    const place = this.claimOf(player);
    const geese = this.knowsGeese(player) ? this.order.filter((p) => p !== player && this.sideOf(p) === 'goose') : [];
    const gander = geese.find((p) => this.roles.get(p) === 'gander');
    return {
      scene: scene === 'ghost' || scene === 'end' || scene === 'roles' ? scene : `${scene}-${this.rounds.length}${phase}`,
      timer: this.timer(),
      data: {
        phase,
        stage,
        kind: this.kind,
        secret: { role, friends: geese.filter((p) => p !== gander).map((p) => p.id), gander: gander?.id, players: this.order.length },
        banished: ghost,
        mayor: this.mayor?.id,
        clerk: this.clerk?.id,
        target: this.target?.id,
        others: this.table.filter((p) => p !== player).map((p) => p.id),
        marks: Object.assign({}, ...[...this.marks.get(player)!].map(([id, mark]) => ({ [id]: mark }))),
        danger: this.danger,
        fails: this.fails,
        ready: phase === 'vote' ? this.votes.has(player) : (phase === 'roles' || phase === 'talk') && this.ready.has(player),
        swap: phase === 'vote' && (this.rounds.length * 7 + this.order.indexOf(player) * 3) % 4 < 2,
        passed: phase === 'votes' ? this.round.passed : undefined,
        law: phase === 'talk' ? this.round.law : undefined,
        choices: scene === 'choose' ? this.choices().map(({ player: p, why }) => ({ id: p.id, why })) : undefined,
        cards: holds ? this.hand.map(({ side, text }) => ({ side, text })) : undefined,
        mayBurn: scene === 'cards' && phase === 'pass' && this.mayBurn,
        saw: scene === 'tell' && this.kind === 'inspect' ? this.sideOf(this.target!) : undefined,
        claim: place && { of: place.of, options: claimsFor(this.round.law!, place.of), said: this.round[place.key]?.goose },
        end: over ? { winner: this.winner!, role, prize: phase === 'final' ? this.prizes.find((p) => p.id === player.id)?.title : undefined } : undefined,
      } satisfies VillagePhone,
    };
  }
}

export const village: GameDefinition<Law[]> = {
  id: 'village',
  name: 'The Village Committee',
  tagline: 'Democracy, with hoods.',
  inspiredBy: 'Secret Hitler',
  min: 5,
  max: 10,
  minutes: 20,
  party: 'hidden',
  tags: ['dark', 'roles', 'lies', 'talk'],
  intro: 'villageIntro',
  lines: [...LAWS.village, ...LAWS.goose].map((l) => spoken(l.text).text),
  prepare() {
    const content = [...pickUnused('village', LAWS.village, VILLAGE_LAWS), ...pickUnused('village', LAWS.goose, MOST_GOOSE)];
    return { content, lines: content.map((l) => spoken(l.text).text) };
  },
  create: (ctx, laws) => new VillageGame(ctx, laws.slice(0, VILLAGE_LAWS + GOOSE_LAWS[ctx.players.length])),
};
