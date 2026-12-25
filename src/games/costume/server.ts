import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { COSTUME_IDS, type CostumeId } from './costumes.ts';
import { CLAIMS, type CostumePhone, type CostumeStage, type CostumeTv, type GuestView } from './view.ts';

const BOARD = 8;
const FEWEST_SEEN = 3;
const MOST_SEEN = 5;
const VISION_MS = 7000;
const JUNIOR_VISION_MS = 10_000;
const CLAIM_MS = 30_000;
const CHOOSE_MS = 30_000;
const SAFE = 1000;
/** Shared by the guests, so the teller earns the same with few and with many. */
const CATCH_ALL = 1600;

const lapsFor = (players: number) => (players <= 4 ? 2 : 1);

class CostumeGame extends TimedGame implements Game {
  private phase: 'intro' | 'round' | 'scores' | 'final' = 'intro';
  private stage: CostumeStage = 'vision';
  private tellers: Player[];
  private current = -1;
  private board: CostumeId[] = [];
  private seen: CostumeId[] = [];
  private claims: CostumeId[] = [];
  private claimed = false;
  private outfits = new Map<Player, CostumeId>();
  private lastBoard: CostumeId[] = [];
  private scores: Scoreboard;

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    const order = shuffle(ctx.players);
    this.tellers = Array.from({ length: lapsFor(order.length) }, () => order).flat();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('costumeIntro');
    this.step.hold(() => this.nextRound());
  }

  private get teller() {
    return this.tellers[this.current];
  }

  private get guests() {
    return this.ctx.players.filter((p) => p !== this.teller);
  }

  private nextRound() {
    this.stop();
    this.current++;
    if (!this.teller) {
      this.phase = 'final';
      this.scores.finale(this.ctx, this.step, 'costumeWinner', 'costumeLoser');
      return;
    }
    this.phase = 'round';
    this.scores.newRound();
    this.outfits.clear();
    this.claims = [];
    this.claimed = false;
    this.board = shuffle(COSTUME_IDS.filter((c) => !this.lastBoard.includes(c))).slice(0, BOARD);
    this.lastBoard = this.board;
    const progress = this.current / (this.tellers.length - 1);
    this.seen = shuffle(this.board).slice(0, FEWEST_SEEN + Math.round((MOST_SEEN - FEWEST_SEEN) * progress));
    this.stage = 'vision';
    this.ctx.music('spooky');
    this.ctx.sfx('ghost');
    const spoken = this.ctx.say('costumeVision', nameOf(this.teller));
    this.step.after(Math.max(this.teller.junior ? JUNIOR_VISION_MS : VISION_MS, spoken), () => this.askClaims());
    this.ctx.push();
  }

  private askClaims() {
    this.stage = 'claim';
    this.collect(CLAIM_MS + this.ctx.say('costumeClaim'), () => this.askOutfits());
  }

  private askOutfits() {
    this.stage = 'choose';
    this.ctx.sfx('whoosh');
    const spoken = this.claims.length ? this.ctx.say('costumeChoose') : this.ctx.say('costumeSilent', nameOf(this.teller));
    this.collect(CHOOSE_MS + spoken, () => this.arrive());
  }

  private arrive() {
    this.stage = 'arrive';
    this.ctx.music('none');
    this.ctx.sfx('door');
    this.step.after(Math.max(4000, this.ctx.say('costumeArrive') + 600), () => {
      this.ctx.sfx('drumroll');
      this.step.after(2100, () => this.showCaught());
    });
    this.ctx.push();
  }

  private isCaught(player: Player) {
    const outfit = this.outfits.get(player);
    return outfit !== undefined && this.seen.includes(outfit);
  }

  private isShared(player: Player) {
    const outfit = this.outfits.get(player);
    return outfit !== undefined && [...this.outfits.values()].filter((o) => o === outfit).length > 1;
  }

  private pointsOf(player: Player) {
    if (!this.outfits.has(player) || this.isCaught(player)) return 0;
    return this.isShared(player) ? SAFE / 2 : SAFE;
  }

  private get tellerPoints() {
    const caught = this.guests.filter((p) => this.isCaught(p)).length;
    return Math.round((CATCH_ALL * caught) / this.guests.length / 50) * 50;
  }

  private showCaught() {
    this.stage = 'caught';
    for (const p of this.guests) this.scores.award(p, this.pointsOf(p));
    this.scores.award(this.teller, this.tellerPoints);
    const caught = this.guests.filter((p) => this.isCaught(p));
    const twins = this.guests.filter((p) => this.isShared(p) && !this.isCaught(p));
    this.ctx.sfx(caught.length ? 'alarm' : 'truth');
    let spoken: number;
    if (!caught.length) spoken = twins.length ? this.ctx.say('costumeTwins', ...twins.slice(0, 2).map(nameOf)) : this.ctx.say('costumeAllSafe', nameOf(this.teller));
    else if (caught.length === this.guests.length) spoken = this.ctx.say('costumeAllCaught', nameOf(this.teller));
    else spoken = this.ctx.say('costumeCaught', ...caught.slice(0, 3).map(nameOf));
    this.step.after(Math.max(6000, spoken + 1500), () => {
      if (this.current + 1 === Math.ceil(this.tellers.length / 2)) this.showScores();
      else this.nextRound();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('costumeScores') + 1500), () => this.nextRound());
    this.ctx.push();
  }

  protected isDone(player: Player) {
    if (this.stage === 'claim') return player !== this.teller || this.claimed;
    return player === this.teller || this.outfits.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round' || this.isDone(player)) return;
    if (this.stage === 'claim' && action === 'claim') {
      const claims = Array.isArray(value) ? this.board.filter((c) => value.includes(c)) : [];
      if (claims.length !== CLAIMS) return;
      this.claims = claims;
      this.claimed = true;
      this.submitted();
    }
    if (this.stage === 'choose' && action === 'wear' && this.board.includes(value as CostumeId)) {
      this.outfits.set(player, value as CostumeId);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.25 || this.phase !== 'round' || this.isDone(player)) return;
    const mixed = shuffle(this.board);
    if (this.stage === 'claim') this.action(player, 'claim', mixed.slice(0, CLAIMS));
    else if (this.stage === 'choose') this.action(player, 'wear', mixed.find((c) => !this.claims.includes(c)));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'round' || this.stage === 'caught') return this.phase === 'final' ? [] : [{ id: 'game', label: 'Wins the game', player: true }];
    return [
      { id: 'caught', label: 'All caught' },
      { id: 'safe', label: 'All safe' },
      { id: 'twins', label: 'All the same costume' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    if (winner) {
      this.scores.fakeRound(winner, 1000);
      this.scores.putFirst(winner, 100);
      this.current = this.tellers.length;
      this.nextRound();
      return;
    }
    const safe = this.board.filter((c) => !this.seen.includes(c));
    const from = action === 'caught' ? this.seen : safe;
    this.guests.forEach((p, i) => this.outfits.set(p, from[action === 'twins' ? 0 : i % from.length]));
    this.arrive();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private guestView(player: Player): GuestView {
    const ended = this.stage === 'caught';
    return {
      id: player.id,
      costume: this.outfits.get(player),
      shared: this.isShared(player),
      caught: ended ? this.isCaught(player) : undefined,
      points: ended ? this.pointsOf(player) : 0,
    };
  }

  private scene() {
    return this.phase === 'round' ? `round-${this.current}` : this.phase;
  }

  tvView(): SceneView<CostumeTv> {
    const arrived = this.stage === 'arrive' || this.stage === 'caught';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        stage: this.stage,
        number: this.current + 1,
        of: this.tellers.length,
        teller: this.teller?.id ?? '',
        board: this.board,
        seenCount: this.seen.length,
        claims: this.stage === 'vision' || this.stage === 'claim' ? [] : this.claims,
        guests: this.guests.map((p) => (arrived ? this.guestView(p) : { id: p.id, shared: false, points: 0 })),
        seen: this.stage === 'caught' ? this.seen : undefined,
        tellerPoints: this.stage === 'caught' ? this.tellerPoints : 0,
      },
    };
  }

  playerView(player: Player): SceneView<CostumePhone> {
    const mine = player === this.teller;
    const ended = this.stage === 'caught';
    return {
      scene: this.phase === 'round' ? `${this.stage}-${this.current}` : this.phase,
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        stage: this.stage,
        mine,
        teller: this.teller?.id ?? '',
        board: this.board,
        seenCount: this.seen.length,
        vision: mine && this.stage === 'vision' ? this.seen : undefined,
        claims: this.claimed && (mine || this.stage !== 'claim') ? this.claims : [],
        claimed: this.claimed,
        costume: this.outfits.get(player),
        caught: ended ? this.isCaught(player) : undefined,
        shared: ended && this.isShared(player),
        points: ended ? (mine ? this.tellerPoints : this.pointsOf(player)) : undefined,
      },
    };
  }
}

export const costume: GameDefinition<undefined> = {
  id: 'costume',
  name: 'Costume Party',
  tagline: 'Fool the fortune teller. Arrive in disguise.',
  inspiredBy: 'Boo Party',
  min: 3,
  max: 8,
  minutes: 10,
  party: 'one',
  tags: ['lies', 'cards'],
  intro: 'costumeIntro',
  create: (ctx) => new CostumeGame(ctx),
};
