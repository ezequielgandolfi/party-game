import type { LineKey } from '../../narration/lines.ts';
import { Accusation, NOBODY } from '../../server/accusation.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { DREAMS, GOSSIP, SHEEP } from './content.ts';
import { checkPick, judge, MIDDLE, playNight, type Deed, type NightEvent, type Outcome, type PickRule, type Slot } from './night.ts';
import { GOAL, ROLE, setsFor, type CardSet, type Role } from './roles.ts';
import { POINTS, TURN_MS, type BadnightPhone, type BadnightTv, type CardPhone, type ReplayTv, type RevealStage } from './view.ts';

const MOST_NIGHTS = 3;
const READ_MS = 40_000;
const NIGHT_MS = 90_000;
const VOTE_MS = 35_000;
const CALL_MS = 3800;
const SLOTS = ['left', 'centre', 'right'];
/** Playing this often on the TV would only be noise. */
const CLAIM_SOUND_MS = 1500;

const nightsFor = (players: number) => (players <= 6 ? MOST_NIGHTS : 2);
const talkMs = (players: number) => Math.min(240_000, 105_000 + players * 15_000);
/** The same as on the TV, in `accuse.ts`. */
const votesMs = (votes: number) => 500 + votes * 420;

const CALLS: Partial<Record<Role, { line: LineKey; sound: Sfx }>> = {
  wolf: { line: 'badnightCallWolf', sound: 'howl' },
  fan: { line: 'badnightCallFan', sound: 'whistle' },
  twin: { line: 'badnightCallTwin', sound: 'pop' },
  neighbour: { line: 'badnightCallNeighbour', sound: 'creak' },
  pickpocket: { line: 'badnightCallPickpocket', sound: 'coin' },
  postman: { line: 'badnightCallPostman', sound: 'paper' },
  sleepwalker: { line: 'badnightCallSleepwalker', sound: 'stomp' },
  baker: { line: 'badnightCallBaker', sound: 'clang' },
  constable: { line: 'badnightCallConstable', sound: 'lock' },
};

const DEED_SOUND: Record<Deed, Sfx> = {
  pack: 'howl', lone: 'howl', fan: 'whistle', twins: 'pop', spy: 'creak', rob: 'coin', mix: 'paper', sleepwalk: 'stomp', bake: 'clang', check: 'lock',
};
const isSwap = (kind: Deed) => kind === 'rob' || kind === 'mix' || kind === 'sleepwalk';

const TITLES: Record<Outcome, string> = {
  village: 'The village wins!', calm: 'The village wins!', wolves: 'The werewolves win!', tourist: 'The tourist wins!',
  both: 'The village and the tourist win!', nobody: 'Nobody wins!',
};
const VERDICTS: Record<Outcome, { line: LineKey; sound: Sfx }> = {
  village: { line: 'badnightVillage', sound: 'applause' },
  calm: { line: 'badnightCalm', sound: 'applause' },
  wolves: { line: 'badnightWolves', sound: 'howl' },
  tourist: { line: 'badnightTourist', sound: 'levelup' },
  both: { line: 'badnightBoth', sound: 'levelup' },
  nobody: { line: 'badnightNobody', sound: 'trombone' },
};

const and = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

type Phase = 'intro' | 'deal' | 'night' | 'dawn' | 'talk' | 'vote' | 'votes' | 'reveal' | 'scores' | 'final';
type Item = { id: string; text: string };
interface Content { gossip: Item[]; sheep: Item[] }

class BadnightGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private night = -1;
  private nights: number;
  private sets: CardSet[];
  private scores: Scoreboard;
  /** First the cards of the players, in their order, and then the middle. */
  private dealt: Role[] = [];
  private rules: PickRule[] = [];
  private dreams: string[] = [];
  private picks = new Map<Player, Slot[]>();
  private answers = new Map<Player, string>();
  private ready = new Set<Player>();
  private claims = new Map<Player, Role>();
  private claimSoundAt = 0;
  private doubled = false;
  private calls: Role[] = [];
  private called = -1;
  private stage?: string;
  private story?: ReturnType<typeof playNight>;
  private accusation?: Accusation;
  private out: Player[] = [];
  private verdict?: ReturnType<typeof judge>;
  private event = -1;
  private up: Slot[] = [];
  /** What runs next to the clock: the show at night, and a remark during the argument. */
  private aside = new Step(this.ctx.clock);

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    const count = ctx.players.length;
    this.nights = nightsFor(count);
    this.sets = pickUnused(`badnight-sets-${count}`, setsFor(count), this.nights).sort((a, b) => a.hard - b.hard);
    markUsed(`badnight-sets-${count}`, this.sets);
    this.scores = new Scoreboard(ctx.players);
  }

  private get count() {
    return this.ctx.players.length;
  }

  private slotOf = (player: Player): Slot => this.ctx.players.indexOf(player);
  private nameAt = (slot: Slot) => this.ctx.players[slot].name;
  private names = (slots: Slot[]) => and(slots.map(this.nameAt));

  start() {
    this.ctx.music('night');
    this.ctx.sfx('church');
    this.ctx.say('badnightIntro');
    this.step.hold(() => this.deal());
  }

  protected stop() {
    super.stop();
    this.aside.cancel();
  }

  private deal() {
    this.phase = 'deal';
    this.night++;
    for (const known of [this.picks, this.answers, this.ready, this.claims]) known.clear();
    this.story = this.accusation = this.verdict = this.stage = undefined;
    this.called = this.event = -1;
    this.out = [];
    this.up = [];
    this.doubled = false;
    this.scores.newRound();
    const { roles } = this.sets[this.night];
    this.dealt = shuffle(roles);
    this.calls = [...new Set(roles)].filter((r) => CALLS[r]);
    const dreams = shuffle(DREAMS);
    this.dreams = this.ctx.players.map((_, i) => dreams[i]);
    this.rules = this.ctx.players.map((_, i) => this.ruleFor(i));
    this.ctx.music('sneak');
    this.ctx.sfx('card');
    this.collect(READ_MS + this.ctx.say(this.night ? 'badnightDeal' : 'badnightFirstDeal'), () => this.fallAsleep());
  }

  private get pack() {
    return this.ctx.players.map((_, i) => i).filter((i) => this.dealt[i] === 'wolf');
  }

  private ruleFor(slot: Slot): PickRule {
    const role = this.dealt[slot];
    if (role === 'neighbour') return 'player or two middle';
    if (role === 'pickpocket' || role === 'constable') return 'player';
    if (role === 'postman') return 'two players';
    if (role === 'sleepwalker' || (role === 'wolf' && this.pack.length === 1)) return 'middle';
    return Math.random() < 0.5 ? 'any' : 'any two';
  }

  /** Everybody acts at once, while the TV calls every role that is in play, whoever has it. */
  private fallAsleep() {
    this.phase = 'night';
    this.ctx.music('night');
    this.ctx.sfx('church');
    this.collect(NIGHT_MS, () => this.wakeUp(), false);
    this.aside.after(Math.max(4000, this.ctx.say('badnightNight')) + 500, () => this.callNext());
  }

  private callNext() {
    this.called++;
    const call = CALLS[this.calls[this.called]];
    if (!call) {
      this.ctx.push();
      this.advance();
      return;
    }
    this.ctx.sfx(call.sound);
    this.aside.after(Math.max(CALL_MS, this.ctx.say(call.line)) + 700, () => this.callNext());
    this.ctx.push();
  }

  private randomPick(slot: Slot): Slot[] {
    const rule = this.rules[slot];
    const others = shuffle(this.ctx.players.map((_, i) => i).filter((i) => i !== slot));
    const middle = shuffle([0, 1, 2]).map((i) => this.count + i);
    if (rule === 'middle') return middle.slice(0, 1);
    if (rule === 'player or two middle' && Math.random() < 0.3) return middle.slice(0, 2);
    return others.slice(0, rule === 'two players' || rule === 'any two' ? 2 : 1);
  }

  private resolveNight() {
    this.story = playNight(this.dealt, this.ctx.players.map((p, i) => this.picks.get(p) ?? this.randomPick(i)), this.count);
  }

  private wakeUp() {
    this.resolveNight();
    this.phase = 'dawn';
    this.stage = 'sheep';
    this.ctx.music('none');
    this.ctx.sfx('rooster');
    const speech = this.ctx.say('badnightDawn', { text: `${this.content.sheep[this.night].text}.` });
    this.ctx.push();
    this.step.after(Math.max(5000, speech + 700), () => {
      this.stage = 'question';
      this.ctx.sfx('whoosh');
      const wait = this.ctx.say('badnightGossip', { text: this.content.gossip[this.night].text });
      this.ctx.push();
      this.step.after(Math.max(3500, wait + 500), () => this.answerGossip());
    });
  }

  private get gossip() {
    const count = (p: Player) => [...this.answers.values()].filter((id) => id === p.id).length;
    const votes = Math.max(0, ...this.ctx.players.map(count));
    return { votes, top: votes ? this.ctx.players.filter((p) => count(p) === votes) : [] };
  }

  private answerGossip() {
    this.stage = 'answer';
    const { top } = this.gossip;
    this.ctx.sfx('ding');
    const speech = top.length && top.length <= 3 ? this.ctx.say('badnightGossipNames', ...top.map(nameOf)) : this.ctx.say('badnightGossipNone');
    this.ctx.push();
    this.step.after(Math.max(4000, speech + 700), () => this.startTalk());
  }

  private startTalk() {
    this.phase = 'talk';
    this.stage = undefined;
    this.ready.clear();
    const ms = talkMs(this.count);
    this.ctx.music('sneak');
    this.ctx.sfx('door');
    const speech = this.ctx.say('badnightTalk');
    this.collect(ms + speech, () => this.startVote(), false);
    this.aside.after(speech + ms / 2, () => {
      if (!this.doubled && !this.ctx.talking()) this.ctx.say('badnightMidway');
    });
  }

  private startVote() {
    this.phase = 'vote';
    const { players } = this.ctx;
    this.accusation = new Accusation(players, players, { nobody: true });
    this.ctx.music('tense');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('badnightVote'), () => this.countVotes());
  }

  private voteOf = (player: Player) => this.accusation?.phone(player).vote;

  private countVotes() {
    this.phase = 'votes';
    const { players } = this.ctx;
    const accusation = this.accusation!;
    const top = accusation.most();
    this.out = top.length && accusation.against(top[0]).length >= 2 ? players.filter((p) => top.includes(p.id)) : [];
    const votes = players.filter((p) => this.voteOf(p)).length;
    this.ctx.music('none');
    let speech = this.ctx.say(votes ? 'badnightCount' : 'badnightNoVotes');
    this.ctx.push();
    this.step.after(Math.max(speech, votesMs(votes)) + 800, () => {
      this.ctx.sfx(this.out.length ? 'heartbeat' : 'latch');
      speech = this.out.length ? this.ctx.say('badnightOut', ...this.out.map(nameOf)) : this.ctx.say('badnightNobodyOut');
      this.step.after(Math.max(2500, speech + 700), () => this.startReplay());
    });
  }

  private startReplay() {
    this.phase = 'reveal';
    this.stage = 'dealt' satisfies RevealStage;
    this.ctx.music('night');
    this.ctx.sfx('card');
    const speech = this.ctx.say('badnightReplay');
    this.ctx.push();
    this.step.after(Math.max(5500 + this.count * 300, speech + 800), () => {
      this.stage = 'covered' satisfies RevealStage;
      this.ctx.sfx('card');
      this.ctx.push();
      this.step.after(1500, () => this.nextEvent());
    });
  }

  private nextEvent() {
    this.event++;
    const event = this.story!.events[this.event];
    if (!event) {
      this.turnCards();
      return;
    }
    this.stage = 'event' satisfies RevealStage;
    this.ctx.sfx(DEED_SOUND[event.kind]);
    const swap = isSwap(event.kind);
    const speech = swap && !this.ctx.talking() && Math.random() < 0.5 ? this.ctx.say('badnightSwap') : 0;
    this.ctx.push();
    this.step.after(Math.max(swap ? 4200 : 3400, speech + 500), () => this.nextEvent());
  }

  private turnCards() {
    this.stage = 'turning' satisfies RevealStage;
    this.ctx.music('none');
    const slots = this.dealt.map((_, i) => i);
    const last = this.out.map(this.slotOf);
    const order = [...slots.filter((s) => s >= this.count), ...slots.filter((s) => s < this.count && !last.includes(s))];
    const speech = this.ctx.say('badnightTurn');
    this.ctx.push();
    const turn = () => {
      const slot = order.shift();
      if (slot !== undefined) {
        this.up.push(slot);
        this.ctx.sfx('card');
        this.ctx.push();
        this.step.after(TURN_MS + 150, turn);
      } else if (last.length) this.turnAccused(last);
      else this.step.after(800, () => this.showVerdict());
    };
    this.step.after(speech + 300, turn);
  }

  private turnAccused(slots: Slot[]) {
    this.ctx.sfx('drumroll');
    this.step.after(2200, () => {
      this.up.push(...slots);
      this.ctx.sfx('truth');
      this.ctx.push();
      const { gone } = this.judged();
      const chased = gone.slice(slots.length);
      this.step.after(2200, () => (chased.length ? this.sendDog(chased) : this.showVerdict()));
    });
  }

  private judged() {
    const { players } = this.ctx;
    const voteOf = (slot: Slot) => {
      const i = players.findIndex((p) => p.id === this.voteOf(players[slot]));
      return i < 0 ? undefined : i;
    };
    return judge(this.story!.final.slice(0, this.count), this.out.map(this.slotOf), voteOf);
  }

  private sendDog(chased: Slot[]) {
    this.stage = 'dog' satisfies RevealStage;
    this.out.push(...chased.map((s) => this.ctx.players[s]));
    this.ctx.sfx('roar');
    const speech = this.ctx.say('badnightDog', ...chased.map((s) => nameOf(this.ctx.players[s])));
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 700), () => this.showVerdict());
  }

  private showVerdict() {
    this.stage = 'verdict' satisfies RevealStage;
    this.verdict = this.judged();
    const { outcome, prey } = this.verdict;
    for (const p of this.ctx.players) for (const [, points] of this.prizes(p)) this.scores.award(p, points);
    this.ctx.music('lounge');
    this.ctx.sfx(VERDICTS[outcome].sound);
    let speech = this.ctx.say(VERDICTS[outcome].line);
    const unaware = prey.find((s) => ROLE[this.dealt[s]].side === 'village' && !this.knows(s));
    if (unaware !== undefined) speech = this.ctx.say('badnightTurned', nameOf(this.ctx.players[unaware]));
    this.ctx.push();
    this.step.after(Math.max(10_000, speech + 2500), () => this.showScores());
  }

  /** Whether this player saw their own final card. */
  private knows = (slot: Slot) =>
    this.story!.events.some((e) => e.by.includes(slot) && (e.kind === 'bake' || e.kind === 'rob') && e.cards[0] === this.story!.final[slot]);

  /** What each player gets tonight, and why. */
  private prizes(player: Player): [reason: string, points: number][] {
    const { winners, prey } = this.verdict!;
    const slot = this.slotOf(player);
    const { side } = ROLE[this.story!.final[slot]];
    const prizes: [string, number][] = [];
    if (winners.includes(slot)) prizes.push([side === 'village' ? 'The village won' : side === 'wolves' ? 'No werewolf was thrown out' : 'You were thrown out', POINTS[side]]);
    if (side === 'village' && prey.some((s) => this.ctx.players[s].id === this.voteOf(player))) prizes.push(['You voted for a werewolf', POINTS.vote]);
    return prizes;
  }

  private why() {
    const { outcome, prey, gone } = this.verdict!;
    const cards = this.story!.final;
    const caught = gone.filter((s) => prey.includes(s));
    const homesick = gone.filter((s) => cards[s] === 'tourist');
    const wanted = homesick.length ? `${this.names(homesick)} wanted to be thrown out.` : '';
    const fan = !cards.slice(0, this.count).includes('wolf') ? 'No player was a werewolf, so the Wolf Fan counts as one. ' : '';
    if (outcome === 'calm') return 'No player was a werewolf, and you threw nobody out.';
    if (outcome === 'nobody') return `No player was a werewolf, and you still threw out ${this.names(gone)}.`;
    if (outcome === 'tourist') return wanted;
    if (outcome === 'wolves') return `${fan}${this.names(prey)} got away.`;
    return `${fan || `${this.names(caught)} ${caught.length > 1 ? 'were werewolves' : 'was a werewolf'}. `}${fan ? `You threw out ${this.names(caught)}. ` : ''}${wanted}`.trim();
  }

  private showScores() {
    this.phase = 'scores';
    this.stage = undefined;
    this.ctx.sfx('whoosh');
    const last = this.night >= this.nights - 1;
    const speech = last ? 0 : this.ctx.say('badnightScores');
    this.step.after(Math.max(4500, speech + 1000), () => (last ? this.showFinal() : this.deal()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.stage = undefined;
    this.scores.finale(this.ctx, this.step, 'badnightWinner', 'badnightLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'night') return this.called >= this.calls.length && this.answers.has(player);
    if (this.phase === 'vote') return this.accusation!.isDone(player);
    return this.ready.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    const { phase } = this;
    if (action === 'ready' && (phase === 'deal' || phase === 'talk') && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (action === 'pick' && phase === 'night' && !this.picks.has(player)) this.choose(player, value);
    else if (action === 'gossip' && phase === 'night' && this.picks.has(player) && !this.answers.has(player)) {
      if (!this.ctx.players.some((p) => p.id === value)) return;
      this.answers.set(player, value as string);
      this.ctx.push();
      this.advance();
    } else if (action === 'claim' && (phase === 'dawn' || phase === 'talk')) this.claim(player, value);
    else if (action === 'accuse' && phase === 'vote' && this.accusation!.vote(player, value)) this.submitted();
  }

  /** Without a sound, like everything at night. */
  private choose(player: Player, value: unknown) {
    const slot = this.slotOf(player);
    if (!Array.isArray(value) || new Set(value).size !== value.length) return;
    if (!value.every((s) => Number.isInteger(s) && s >= 0 && s < this.count + MIDDLE && s !== slot)) return;
    if (checkPick(this.rules[slot], value, this.count) !== 'done') return;
    this.picks.set(player, value);
    this.ctx.push();
  }

  private claim(player: Player, value: unknown) {
    if (value === null) this.claims.delete(player);
    else if (this.dealt.includes(value as Role)) this.claims.set(player, value as Role);
    else return;
    if (this.ctx.clock.now() - this.claimSoundAt > CLAIM_SOUND_MS) {
      this.claimSoundAt = this.ctx.clock.now();
      this.ctx.sfx('paper');
    }
    if (!this.doubled && value !== null && this.phase === 'talk' && this.crowded(value as Role) && !this.ctx.talking() && (this.timer()?.endsIn ?? 0) > 20_000) {
      this.doubled = true;
      this.ctx.say('badnightDouble');
    }
    this.ctx.push();
  }

  /** More players say that they have this card than there are such cards. */
  private crowded = (role: Role) =>
    [...this.claims.values()].filter((r) => r === role).length > this.dealt.filter((r) => r === role).length;

  autoplay(player: Player) {
    const { phase } = this;
    if (phase === 'deal') {
      if (Math.random() < 0.3) this.action(player, 'ready', undefined);
    } else if (phase === 'night') {
      if (Math.random() > 0.25) return;
      if (!this.picks.has(player)) this.action(player, 'pick', this.randomPick(this.slotOf(player)));
      else this.action(player, 'gossip', pick(this.ctx.players).id);
    } else if (phase === 'talk' && !this.ready.has(player)) {
      if (!this.claims.has(player) && Math.random() < 0.2) this.action(player, 'claim', this.claimOf(player));
      else if (Math.random() < 0.05) this.action(player, 'ready', undefined);
    } else if (phase === 'vote' && !this.accusation!.isDone(player) && Math.random() < 0.3) this.action(player, 'accuse', this.guess(player));
  }

  /** What a virtual player says to be. */
  private claimOf(player: Player): Role {
    const role = this.dealt[this.slotOf(player)];
    if (ROLE[role].side === 'village' && Math.random() < 0.9) return role;
    return pick(this.dealt.filter((r) => ROLE[r].side === 'village'));
  }

  /** Whom a virtual player accuses: what it saw, then whoever lies badly, then anybody. */
  private guess(player: Player): string {
    const me = this.slotOf(player);
    const others = this.ctx.players.filter((p) => p !== player);
    const evil = ROLE[this.dealt[me]].side === 'wolves';
    const seen = this.story!.events.find((e) => e.by.includes(me) && e.kind === 'spy' && e.at.length === 1 && e.cards[0] === 'wolf');
    if (seen) return this.ctx.players[seen.at[0]].id;
    const liars = others.filter((p) => this.claims.has(p) && this.crowded(this.claims.get(p)!));
    const mates = others.filter((p) => evil && this.dealt[this.slotOf(p)] === 'wolf');
    const options = (liars.length ? liars : others).filter((p) => !mates.includes(p));
    return !options.length || Math.random() < 0.1 ? NOBODY : pick(options).id;
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const open = ['deal', 'night', 'dawn', 'talk', 'vote'].includes(this.phase);
    return [
      ...(this.phase === 'deal' || this.phase === 'night' ? [{ id: 'morning', label: 'Morning' }] : []),
      ...(open ? [{ id: 'caught', label: 'Throw out a werewolf' }, { id: 'out', label: 'Is thrown out', player: true }] : []),
      ...(this.phase === 'intro' || this.phase === 'scores' ? [] : [{ id: 'round', label: 'Wins the night', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  private throwOut(victim: Player | undefined) {
    const { players } = this.ctx;
    this.stop();
    if (!this.story) this.resolveNight();
    this.accusation = new Accusation(players, players, { nobody: true });
    for (const p of players) this.accusation.vote(p, !victim ? NOBODY : p === victim ? players.find((o) => o !== p)!.id : victim.id);
    this.countVotes();
  }

  dev(action: string, player?: Player) {
    if (action === 'morning') {
      this.stop();
      this.wakeUp();
    } else if (action === 'caught') {
      if (!this.story) this.resolveNight();
      const { prey } = judge(this.story!.final.slice(0, this.count), [], () => undefined);
      this.throwOut(this.ctx.players[prey[0]]);
    } else if (action === 'out' && player) this.throwOut(player);
    if (!player || (action !== 'round' && action !== 'game')) return;
    this.stop();
    this.ctx.music('none');
    if (this.phase !== 'scores') this.scores.fakeRound(player, POINTS.tourist);
    if (action === 'round') {
      this.night = Math.max(0, this.night);
      this.showScores();
      return;
    }
    this.scores.putFirst(player, POINTS.vote);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  /** What the phone says before the night is over. */
  private task(slot: Slot): string {
    if (this.picks.has(this.ctx.players[slot])) return 'You are done for tonight. In the morning, this card says what you found out.';
    const role = this.dealt[slot];
    const dream = `Tap ${this.rules[slot] === 'any' ? '1' : '2'} below to dream about.`;
    const others = this.pack.filter((s) => s !== slot);
    if (role === 'wolf') return others.length ? `Your partner: ${this.names(others)}. ${dream}` : 'You are the only werewolf. Tap 1 middle card to look at it.';
    if (role === 'fan') return `${others.length ? `Your heroes: ${this.names(others)}.` : 'No player is a werewolf! So you count as one.'} ${dream}`;
    if (role === 'twin') return `${this.twin(slot)} ${dream}`;
    if (role === 'neighbour') return 'Tap 1 player to look at their card. Or tap 2 middle cards to look at those.';
    if (role === 'pickpocket') return 'Tap 1 player. You get their card, and they get yours.';
    if (role === 'postman') return 'Tap 2 players. They get each other\'s card.';
    if (role === 'sleepwalker') return 'Tap 1 middle card. You swap it for yours, without looking.';
    if (role === 'baker') return `In the morning, you see your card again. ${dream}`;
    if (role === 'constable') return 'Tap 1 player to find out whether their card is swapped tonight.';
    return `Nothing to do tonight. ${dream}`;
  }

  private twin(slot: Slot) {
    const other = this.dealt.findIndex((r, i) => r === 'twin' && i !== slot);
    return other < this.count ? `The other twin: ${this.nameAt(other)}.` : 'The other twin is in the middle.';
  }

  private place = (slot: Slot) => (slot < this.count ? this.nameAt(slot) : `the card ${slot === this.count + 1 ? 'in' : 'on'} the ${SLOTS[slot - this.count]}`);

  private side = (slot: Slot) => SLOTS[slot - this.count];

  /** What this player found out during the night. */
  private saw(slot: Slot): string {
    const event = this.story!.events.find((e) => e.by.includes(slot));
    const names = (event?.cards ?? []).map((r) => ROLE[r].name);
    if (event?.kind === 'pack') return `Your partner: ${this.names(event.by.filter((s) => s !== slot))}. Do not get caught!`;
    if (event?.kind === 'lone') return `You are the only werewolf. In the middle, ${this.side(event.at[0])}: ${names[0]}.`;
    if (event?.kind === 'fan') return event.at.length ? `Your heroes: ${this.names(event.at)}. Protect them!` : 'No player was a werewolf. So you count as one!';
    if (event?.kind === 'twins') return `${this.twin(slot)} That is all you know.`;
    if (event?.kind === 'spy') return event.at.length === 1 ? `${this.place(event.at[0])} had this card: ${names[0]}.` : `In the middle, ${event.at.map((s, i) => `${this.side(s)}: ${names[i]}`).join(', ')}.`;
    if (event?.kind === 'rob') return `You swapped with ${this.place(event.at[0])}. Your new card: ${names[0]}!`;
    if (event?.kind === 'mix') return `You swapped the cards of ${this.names(event.at)}.`;
    if (event?.kind === 'sleepwalk') return `You swapped your card for one in the middle, ${this.side(event.at[0])}. What are you now?`;
    if (event?.kind === 'bake') return event.cards[0] === 'baker' ? 'In the morning, you were still the Baker.' : `In the morning, your card was a different one: ${names[0]}!`;
    if (event?.kind === 'check') return `The card of ${this.place(event.at[0])} was ${event.moved ? 'swapped tonight!' : 'not swapped.'}`;
    const [about] = this.picks.get(this.ctx.players[slot]) ?? [this.count];
    const dream = this.dreams[slot].replace('{x}', about < this.count ? this.nameAt(about) : 'a card');
    return `You slept. You dreamt that ${dream}.`;
  }

  private card(slot: Slot): CardPhone {
    const role = this.dealt[slot];
    if (this.phase === 'deal') return { role, text: `${ROLE[role].card} ${GOAL[ROLE[role].side]}` };
    return { role, text: this.phase === 'night' ? this.task(slot) : this.saw(slot) };
  }

  private tell({ kind, by, at, cards, moved }: NightEvent): string {
    const who = this.names(by);
    const name = `${who}, the ${ROLE[this.dealt[by[0]]].name},`;
    const seen = cards.map((r) => ROLE[r].name);
    if (kind === 'pack') return `${who} met in the dark. All of them are werewolves.`.replace('All', by.length === 2 ? 'Both' : 'All');
    if (kind === 'lone') return `${who}, the only werewolf, looked at a middle card: ${seen[0]}.`;
    if (kind === 'fan') return at.length ? `${name} found out about ${this.names(at)}.` : `${name} found no werewolf at all.`;
    if (kind === 'twins') return by.length > 1 ? `${who} found each other. They are twins.` : `${name} found out that the other twin is in the middle.`;
    if (kind === 'spy') return at.length === 1 ? `${name} spied on ${this.nameAt(at[0])}: ${seen[0]}.` : `${name} looked at 2 middle cards: ${and(seen)}.`;
    if (kind === 'rob') return `${name} stole the card of ${this.nameAt(at[0])}: ${seen[0]}!`;
    if (kind === 'mix') return `${name} mixed up ${this.names(at)}.`;
    if (kind === 'sleepwalk') return `${name} walked to the middle, and took ${this.place(at[0])}.`;
    if (kind === 'bake') return `${name} got up early, and saw this card: ${seen[0]}.`;
    return `${name} checked ${this.nameAt(at[0])}. The card was ${moved ? 'swapped!' : 'not swapped.'}`;
  }

  private replay(): ReplayTv {
    const { events, places } = this.story!;
    const event = events[this.event];
    const done = this.event >= events.length;
    return {
      dealt: this.dealt,
      places: this.event < 0 ? this.dealt.map((_, i) => i) : done ? places : event.places,
      at: this.event,
      event: this.stage === 'event' && event ? { kind: event.kind, by: event.by, at: event.at, text: this.tell(event) } : undefined,
      up: this.stage === 'dealt' ? this.dealt.map((_, i) => i) : this.up,
    };
  }

  private publicClaims = () => Object.fromEntries([...this.claims].map(([p, role]) => [p.id, role]));

  tvView(): SceneView<BadnightTv | object> {
    const { phase, night, stage } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${night}`, data: this.scores.tv() };
    const { gossip } = this;
    const { outcome, winners } = this.verdict ?? {};
    return {
      // The votes land on the faces that are already there.
      scene: `${phase === 'votes' ? 'vote' : phase}-${night}`,
      timer: phase === 'night' ? undefined : this.timer(),
      data: {
        night: night + 1,
        nights: this.nights,
        seats: this.ctx.players.map((p) => p.id),
        cards: this.sets[night].roles,
        ready: phase === 'deal' || phase === 'talk' ? [...this.ready].map((p) => p.id) : [],
        claims: phase === 'talk' || phase === 'vote' || phase === 'votes' ? this.publicClaims() : {},
        stage,
        call: phase === 'night' ? this.calls[this.called] : undefined,
        called: phase === 'night' ? Math.max(0, this.called + 1) : 0,
        calls: this.calls.length,
        sheep: phase === 'dawn' ? this.content.sheep[night].text : undefined,
        gossip: phase === 'dawn' && stage !== 'sheep' ? {
          text: this.content.gossip[night].text,
          ...(stage === 'answer' ? { top: gossip.top.map((p) => p.id), votes: gossip.votes } : { top: [], votes: 0 }),
        } : undefined,
        vote: phase === 'vote' || phase === 'votes' ? this.accusation!.tv(phase === 'votes') : undefined,
        out: phase === 'votes' || phase === 'reveal' ? this.out.map((p) => p.id) : [],
        replay: phase === 'reveal' ? this.replay() : undefined,
        verdict: outcome && winners ? { outcome, title: TITLES[outcome], why: this.why(), winners: winners.map((s) => this.ctx.players[s].id) } : undefined,
        ...(outcome ? this.scores.tv() : {}),
      } satisfies BadnightTv,
    };
  }

  playerView(player: Player): SceneView<BadnightPhone | object> {
    const { phase, night } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${night}`, data: this.scores.phone(player) };
    const me = this.slotOf(player);
    const step = !this.picks.has(player) ? 'night' : this.answers.has(player) ? 'sleep' : 'gossip';
    const scene = phase === 'night' ? step : phase === 'dawn' ? 'talk' : phase === 'votes' ? 'watch' : phase === 'reveal' ? (this.verdict ? 'result' : 'watch') : phase;
    const secret = phase !== 'reveal' && phase !== 'votes';
    return {
      scene: `${scene}-${night}`,
      timer: phase === 'dawn' ? undefined : this.timer(),
      data: {
        night: night + 1,
        cards: this.sets[night].roles,
        seats: this.ctx.players.map((p) => p.id),
        me,
        card: secret ? this.card(me) : undefined,
        rule: phase === 'night' ? this.rules[me] : undefined,
        question: phase === 'night' ? this.content.gossip[night].text : undefined,
        claim: this.claims.get(player),
        claims: this.publicClaims(),
        talking: phase === 'talk',
        ready: this.ready.has(player),
        vote: phase === 'vote' ? this.accusation!.phone(player) : undefined,
        result: this.verdict ? {
          won: this.verdict.winners.includes(me), from: this.dealt[me], to: this.story!.final[me],
          notes: this.prizes(player).map(([reason, points]) => `${reason}: +${points}`),
        } : undefined,
      } satisfies BadnightPhone,
    };
  }
}

export const badnight: GameDefinition<Content> = {
  id: 'badnight',
  name: 'One Bad Night',
  tagline: 'You went to bed innocent. Probably.',
  inspiredBy: 'One Night Ultimate Werewolf',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['dark', 'roles', 'lies', 'talk'],
  intro: 'badnightIntro',
  lines: [...SHEEP.map((s) => `${s.text}.`), ...GOSSIP.map((q) => q.text)],
  prepare() {
    const content = { gossip: pickUnused('badnight-gossip', GOSSIP, MOST_NIGHTS), sheep: pickUnused('badnight-sheep', SHEEP, MOST_NIGHTS) };
    return { content, lines: content.sheep.flatMap((s, i) => [`${s.text}.`, content.gossip[i].text]) };
  },
  create(ctx, content) {
    const nights = nightsFor(ctx.players.length);
    markUsed('badnight-gossip', content.gossip.slice(0, nights));
    markUsed('badnight-sheep', content.sheep.slice(0, nights));
    return new BadnightGame(ctx, content);
  },
};
