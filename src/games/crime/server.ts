import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { EVIDENCE, WEAPONS, type Card } from './cards.ts';
import { FINDS, MOTIVES, SUSPECTS, VICTIMS, type Person, type Story } from './people.ts';
import { markFor, Mind, type Page as MarkedPage } from './pilot.ts';
import { TILES, type Tile } from './tiles.ts';
import {
  ESCAPE, POINTS, STARS, type Accused, type CardView, type ClaimView, type CrimePhone, type CrimeTv, type EndView, type HuntView, type Marks, type Moment,
  type PageView, type Portrait, type Role, type SuspectView,
} from './view.ts';

const ROUNDS = 3;
const ROLE_MS = 45_000;
const PICK_MS = 45_000;
const PAGE_MS = 35_000;
const SWAP_MS = 25_000;
const LAST_MS = 30_000;
const HUNT_MS = 30_000;
/** What is left of an argument after an accusation, at least. */
const AFTER_CLAIM_MS = 20_000;
/** Besides the cause and the place. Many players have many badges, so they get less help. */
const firstPages = (players: number) => (players >= 8 ? 2 : 3);
/** The invented suspects of a co-operative case. */
const INVENTED = 5;
/** Whoever murdered already does it again this often, compared with the others. */
const AGAIN = 1 / 4;

const ACCOMPLICE_FROM = 6;
const WITNESS_FROM = 8;

const casesFor = (players: number) => (players === 3 ? 3 : 2);
const cardsFor = (suspects: number, coop: boolean) => (coop || suspects === 3 || suspects > 6 ? 3 : 4);
const talkMs = (round: number, people: number) => [55_000 + people * 8000, 45_000 + people * 5000, 45_000 + people * 5000][round];

type Phase = 'intro' | 'story' | 'lineup' | 'role' | 'pick' | 'mark' | 'argue' | 'swap' | 'claim' | 'hunt' | 'end' | 'scores' | 'final';

interface Content {
  weapons: Card[];
  evidence: Card[];
  victims: Person[];
  finds: Story[];
  suspects: Person[];
  motives: Story[];
  tiles: Tile[];
}

interface Suspect {
  id: string;
  name: string;
  motive: string;
  person?: Person;
  weapons: Card[];
  evidence: Card[];
}

interface Page extends MarkedPage {
  extra: boolean;
}

interface Next {
  tile: Tile;
  mark?: number;
  /** The id of the page that goes away. */
  drop?: string;
}

const spoken = (text: string) => ({ text: `${text}.` });
const seedOf = (text: string) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 1_000_003, 7);
const face = (p: Person): Portrait => ({ seed: seedOf(p.name), female: p.female });
const show = ({ id, name, icon }: Card): CardView => ({ id, name, icon });
const same = (a: Accused, b: Accused) => a.suspect === b.suspect && a.weapon === b.weapon && a.evidence === b.evidence;

class CrimeGame extends TurnGame implements Game {
  private phase: Phase = 'intro';
  private coop: boolean;
  private cases: number;
  private at = -1;
  private order: Player[];
  private scores: Scoreboard;
  private stars: number[] = [];
  private content: Content;

  private expert!: Player;
  private suspects: Suspect[] = [];
  private roles = new Map<Player, Role>();
  private murders = new Map<Player, number>();
  private pages: Page[] = [];
  private page = 0;
  private pile: Tile[] = [];
  private upcoming?: Next;
  private picks = new Map<Player, { weapon?: string; evidence?: string }>();
  private marks = new Map<Player, Marks>();
  private ready = new Set<Player>();
  private badges = new Set<Player>();
  private solution?: Accused;
  private round = 0;
  private last = false;
  private escape = 0;
  private warrant?: Accused & { by: Player };
  private claim?: Accused & { by: Player[]; stage: ClaimView['stage'] };
  private wrong: (Accused & { by: string[] })[] = [];
  private solvers: Player[] = [];
  private hunt?: { stage: HuntView['stage']; guess?: string };
  private stage: EndView['stage'] = 'murderer';
  private minds = new Map<Player, Mind>();

  constructor(ctx: GameContext, content: Content) {
    super(ctx);
    this.content = { ...content };
    this.coop = ctx.players.length === 3;
    this.cases = casesFor(ctx.players.length);
    this.order = shuffle(ctx.players);
    this.scores = new Scoreboard(ctx.players);
  }

  private withRole = (role: Role) => this.ctx.players.find((p) => this.roles.get(p) === role);
  private get others() {
    return this.ctx.players.filter((p) => p !== this.expert);
  }
  private get solved() {
    return this.solvers.length > 0;
  }
  private get found() {
    return this.hunt?.stage === 'found';
  }
  private playerOf = (id: string) => this.ctx.players.find((p) => p.id === id);
  private suspect = (id: string) => this.suspects.find((s) => s.id === id)!;
  private cardsOf({ suspect, weapon, evidence }: Accused) {
    const s = this.suspect(suspect);
    return { weapon: s.weapons.find((c) => c.id === weapon)!, evidence: s.evidence.find((c) => c.id === evidence)! };
  }

  /** Takes them out of the content, so nothing comes twice in a game. */
  private take<K extends keyof Content>(key: K, count: number): Content[K] {
    const list = this.content[key] as { id: string }[];
    const taken = list.slice(0, count);
    this.content[key] = list.slice(count) as Content[K];
    markUsed(`crime-${key}`, taken);
    return taken as Content[K];
  }

  start() {
    this.ctx.music('noir');
    this.ctx.sfx('start');
    this.ctx.say('crimeIntro');
    if (this.coop) this.ctx.say('crimeTogether');
    this.step.hold(() => this.startCase());
  }

  private startCase() {
    this.stop();
    this.phase = 'story';
    this.at++;
    this.expert = this.order[this.at % this.order.length];
    this.scores.newRound();
    for (const set of [this.roles, this.picks, this.marks, this.ready, this.badges, this.minds]) set.clear();
    this.solution = this.upcoming = this.warrant = this.claim = this.hunt = undefined;
    this.round = this.escape = this.page = 0;
    this.last = false;
    this.wrong = [];
    this.solvers = [];
    this.gather();
    for (const p of this.others) this.badges.add(p);
    if (!this.coop) this.castRoles();
    else {
      const guilty = pick(this.suspects);
      this.solution = { suspect: guilty.id, weapon: pick(guilty.weapons).id, evidence: pick(guilty.evidence).id };
    }
    [this.victim] = this.take('victims', 1);
    [this.find] = this.take('finds', 1);
    this.ctx.music('noir');
    this.ctx.sfx('scream');
    this.ctx.say('crimeOpening');
    const speech = this.ctx.say({ text: this.victim.text }, { text: this.find.text });
    this.step.after(Math.max(8000, speech + 1500), () => this.showLineup());
    this.ctx.push();
  }
  private victim!: Person;
  private find!: Story;

  private gather() {
    const people = this.coop ? this.take('suspects', INVENTED) : [];
    const list = this.coop ? people : this.others;
    const each = cardsFor(list.length, this.coop);
    const motives = this.take('motives', list.length);
    const weapons = shuffle(this.take('weapons', each * list.length));
    const evidence = shuffle(this.take('evidence', each * list.length));
    this.suspects = list.map((p, i) => ({
      id: p.id, name: p.name, motive: motives[i].text, person: people[i],
      weapons: weapons.slice(i * each, (i + 1) * each), evidence: evidence.slice(i * each, (i + 1) * each),
    }));
    const tiles = this.content.tiles;
    const of = (kind: Tile['kind']) => tiles.filter((t) => t.kind === kind);
    const free = firstPages(this.ctx.players.length);
    const first = [of('cause')[0], of('place')[0], ...of('other').slice(0, free)];
    this.pile = of('other').slice(free, free + ROUNDS - 1);
    this.pages = first.map((tile) => ({ tile, extra: false }));
    const used = [...first, ...this.pile];
    this.content.tiles = tiles.filter((t) => !used.includes(t));
    markUsed('crime-tiles', used);
  }

  private castRoles() {
    const { others } = this;
    const weights = others.map((p) => AGAIN ** (this.murders.get(p) ?? 0));
    let luck = Math.random() * weights.reduce((a, b) => a + b);
    const murderer = others.find((_, i) => (luck -= weights[i]) < 0) ?? others[0];
    const rest = shuffle(others.filter((p) => p !== murderer));
    this.murders.set(murderer, (this.murders.get(murderer) ?? 0) + 1);
    this.roles.set(this.expert, 'expert').set(murderer, 'murderer');
    if (this.ctx.players.length >= ACCOMPLICE_FROM) this.roles.set(rest.pop()!, 'accomplice');
    if (this.ctx.players.length >= WITNESS_FROM) this.roles.set(rest.pop()!, 'witness');
    for (const p of rest) this.roles.set(p, 'detective');
  }

  private showLineup() {
    this.phase = 'lineup';
    this.ctx.sfx('shutter');
    this.ctx.say('crimeLineup');
    const speech = this.ctx.say('crimeExpert', nameOf(this.expert));
    this.step.after(Math.max(4000 + this.suspects.length * 2300, speech + 1200), () => (this.coop ? this.startMarking() : this.startRoles()));
    this.ctx.push();
  }

  private startRoles() {
    this.phase = 'role';
    this.ctx.music('sneak');
    this.ctx.sfx('lock');
    this.collect(ROLE_MS + this.ctx.say('crimeRole'), () => this.startPick());
  }

  private startPick() {
    this.phase = 'pick';
    this.ready.clear();
    this.ctx.music('spooky');
    this.ctx.sfx('card');
    this.collect(PICK_MS + this.ctx.say('crimePick'), () => {
      const murderer = this.withRole('murderer')!;
      const { weapon, evidence } = this.picks.get(murderer) ?? {};
      const own = this.suspect(murderer.id);
      this.solution = { suspect: murderer.id, weapon: weapon ?? pick(own.weapons).id, evidence: evidence ?? pick(own.evidence).id };
      this.startMarking();
    });
  }

  private startMarking() {
    this.phase = 'mark';
    this.ctx.music('noir');
    this.ctx.sfx('paper');
    if (this.withRole('accomplice')) this.ctx.say('crimeReread');
    this.ctx.say('crimeReport');
    this.nextPage();
  }

  private nextPage() {
    if (this.page >= this.pages.length) {
      this.startArgument();
      return;
    }
    this.waitFor(this.expert, PAGE_MS, () => {
      if (this.expert.connected) this.page++;
      else this.stampPage(this.bestMark(this.pages[this.page].tile));
      this.ctx.push();
      this.step.after(600, () => this.nextPage());
    });
  }

  private bestMark(tile: Tile) {
    const { weapon, evidence } = this.cardsOf(this.solution!);
    return markFor(tile, weapon, evidence);
  }

  private stampPage(mark: number) {
    this.stop();
    this.pages[this.page].mark = mark;
    this.page++;
    this.ctx.sfx('stamp');
    if (!this.ctx.talking() && Math.random() < 0.5) this.ctx.say('crimeMark');
    this.ctx.push();
    this.step.after(1100, () => this.nextPage());
  }

  private startArgument() {
    this.phase = 'argue';
    this.ready.clear();
    if (this.round < ROUNDS - 1) this.upcoming = { tile: this.pile[this.round] };
    this.ctx.music('noir');
    this.ctx.sfx('ding');
    this.argueFor(talkMs(this.round, this.others.length) + this.ctx.say('crimeTalk'));
  }

  private argueFor(ms: number) {
    this.collect(ms, () => this.endRound(), false);
    this.advance();
  }

  private endRound() {
    this.warrant = undefined;
    if (this.last) {
      this.startEnd();
      return;
    }
    this.round++;
    if (this.round >= ROUNDS) {
      this.round = ROUNDS - 1;
      this.last = true;
      this.ready.clear();
      this.ctx.music('tense');
      this.ctx.sfx('church');
      this.argueFor(LAST_MS + this.ctx.say('crimeLast'));
      return;
    }
    if (this.coop) this.escape++;
    this.swap();
  }

  private swap() {
    this.phase = 'swap';
    if (this.upcoming!.mark !== undefined && this.upcoming!.drop) {
      this.showSwap();
      return;
    }
    this.waitFor(this.expert, SWAP_MS, () => {
      const next = this.upcoming!;
      if (this.expert.connected && next.mark === undefined) {
        this.upcoming = undefined;
        this.startArgument();
        return;
      }
      next.mark ??= this.bestMark(next.tile);
      next.drop ??= pick(this.droppable).tile.id;
      this.showSwap();
    });
  }

  private get droppable() {
    return this.pages.filter((p) => p.tile.kind !== 'cause');
  }

  private showSwap() {
    this.stop();
    const { tile, mark, drop } = this.upcoming!;
    this.upcoming = undefined;
    this.pages = this.pages.map((p) => (p.tile.id === drop ? { tile, extra: true } : p));
    this.ctx.sfx('paper');
    const speech = this.ctx.say('crimeSwap');
    if (this.coop) this.ctx.say('crimeStep');
    this.ctx.push();
    this.step.after(Math.max(1800, speech), () => {
      this.pages.find((p) => p.tile === tile)!.mark = mark;
      this.ctx.sfx('stamp');
      this.ctx.push();
      this.step.after(Math.max(1500, this.ctx.talking() + 300), () => this.startArgument());
    });
  }

  private startClaim(by: Player[], accused: Accused) {
    const left = this.timer()?.endsIn ?? 0;
    this.stop();
    this.warrant = undefined;
    this.phase = 'claim';
    this.claim = { ...accused, by, stage: 'claim' };
    this.ctx.music('none');
    this.ctx.sfx('hammer');
    const speech = this.coop ? this.ctx.say('crimeWarrant') : this.ctx.say('crimeClaim', nameOf(by[0]));
    this.ctx.push();
    this.step.after(Math.max(4500, speech + 500), () => {
      this.claim!.stage = 'suspense';
      this.ctx.sfx('heartbeat');
      this.ctx.push();
      this.step.after(3000, () => this.judge(left));
    });
  }

  private judge(left: number) {
    const claim = this.claim!;
    const right = same(claim, this.solution!);
    claim.stage = right ? 'right' : 'wrong';
    this.ctx.sfx(right ? 'siren' : 'overload');
    if (right) {
      this.solvers = claim.by;
      const speech = this.ctx.say('crimeRight');
      this.ctx.push();
      this.step.after(Math.max(3500, speech + 700), () => (this.withRole('witness') ? this.startHunt() : this.startEnd()));
      return;
    }
    const { suspect, weapon, evidence, by } = claim;
    this.wrong.push({ suspect, weapon, evidence, by: by.map((p) => p.id) });
    if (this.coop) this.escape++;
    else for (const p of by) this.badges.delete(p);
    const speech = this.ctx.say('crimeWrong');
    const over = this.coop ? this.escape >= ESCAPE.length - 1 : !this.others.some((p) => this.badges.has(p) && this.isInnocent(p));
    const wait = this.coop ? this.ctx.say('crimeStep') : over ? this.ctx.say('crimeNoBadges') : speech;
    this.ctx.push();
    this.step.after(Math.max(3500, wait + 700), () => {
      this.claim = undefined;
      if (over) {
        this.startEnd();
        return;
      }
      this.phase = 'argue';
      this.ctx.music(this.last ? 'tense' : 'noir');
      this.argueFor(Math.max(left, AFTER_CLAIM_MS));
    });
  }

  private isInnocent = (p: Player) => ['detective', 'witness'].includes(this.roles.get(p) ?? 'detective');

  private startHunt() {
    this.phase = 'hunt';
    this.hunt = { stage: 'choosing' };
    this.ctx.music('tense');
    this.ctx.say('crimeHunt');
    this.waitFor(this.withRole('murderer')!, HUNT_MS, () => this.endHunt());
  }

  private get hunted() {
    return this.others.filter(this.isInnocent).map((p) => p.id);
  }

  private endHunt() {
    this.stop();
    const { guess } = this.hunt!;
    const finish = () => {
      const found = guess === this.withRole('witness')!.id;
      this.hunt!.stage = found ? 'found' : 'safe';
      this.ctx.music('none');
      this.ctx.sfx(found ? 'scream' : 'truth');
      const speech = this.ctx.say(found ? 'crimeFound' : 'crimeSafe');
      this.ctx.push();
      this.step.after(Math.max(3500, speech + 900), () => this.startEnd());
    };
    if (!guess) {
      finish();
      return;
    }
    this.hunt!.stage = 'said';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.ctx.push();
    this.step.after(Math.max(2800, this.ctx.talking() + 500), finish);
  }

  private startEnd() {
    this.stop();
    this.phase = 'end';
    this.stage = 'murderer';
    this.claim = undefined;
    for (const p of this.ctx.players) for (const [, points] of this.prizes(p)) this.scores.award(p, points);
    if (this.coop) {
      this.stars.push(this.solved ? Math.max(1, STARS - Math.ceil(this.escape / 2)) : 0);
      if (!this.solved) this.escape = ESCAPE.length - 1;
    }
    const { weapon, evidence } = this.cardsOf(this.solution!);
    const culprit = this.playerOf(this.solution!.suspect);
    this.ctx.music('none');
    this.ctx.sfx(this.solved ? 'door' : 'siren');
    const name = culprit ? nameOf(culprit) : spoken(this.suspect(this.solution!.suspect).name);
    const speech = this.ctx.say(this.found ? 'crimeFreed' : this.solved ? 'crimeSolved' : 'crimeEscaped', name);
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 400), () => {
      this.stage = 'weapon';
      this.ctx.sfx('clang');
      const said = this.ctx.say('crimeWeapon', spoken(weapon.name));
      this.ctx.push();
      this.step.after(Math.max(2500, said + 300), () => {
        this.stage = 'evidence';
        this.ctx.sfx('shutter');
        const told = this.ctx.say('crimeTrace', spoken(evidence.name));
        this.ctx.push();
        this.step.after(Math.max(3000, told + 900), () => this.closeCase());
      });
    });
  }

  private closeCase() {
    this.stage = 'roles';
    this.ctx.music('lounge');
    this.ctx.sfx(this.solved && !this.found ? 'applause' : 'trombone');
    const speech = this.ctx.say('crimeEpilogue');
    this.ctx.push();
    this.step.after(Math.max(7000, speech + 1500), () => {
      if (!this.coop) this.showScores();
      else if (this.at < this.cases - 1) this.startCase();
      else this.showFinal();
    });
  }

  /** What each player gets for this case, and why. */
  private prizes(player: Player): [reason: string, points: number][] {
    if (this.coop) return [];
    const role = this.roles.get(player)!;
    const won = !this.solved || this.found;
    if (role === 'murderer') return won ? [[this.solved ? 'You silenced the witness' : 'You got away with it', POINTS.murderer]] : [];
    if (role === 'accomplice') return won ? [['Your friend got away', POINTS.accomplice]] : [];
    const prizes: [string, number][] = won ? [] : [['The case is solved', POINTS.solved]];
    if (this.solvers.includes(player)) prizes.push(['Your accusation was right', POINTS.solver[this.round]]);
    return prizes;
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const last = this.at >= this.cases - 1;
    const speech = last ? 0 : this.ctx.say('crimeScores');
    this.step.after(Math.max(4500, speech + 1000), () => (last ? this.showFinal() : this.startCase()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    if (!this.coop) {
      this.scores.finale(this.ctx, this.step, 'crimeWinner', 'crimeLoser');
      return;
    }
    const total = this.stars.reduce((a, b) => a + b, 0);
    this.ctx.music('none');
    this.ctx.sfx(total ? 'fanfare' : 'trombone');
    this.ctx.say(total >= 7 ? 'crimeGold' : total >= 4 ? 'crimeSilver' : total ? 'crimeBronze' : 'crimeNothing');
    this.ctx.push();
  }

  protected isDone(player: Player) {
    const { phase } = this;
    if (phase === 'role') return this.ready.has(player);
    if (phase === 'pick') {
      const picked = this.picks.get(player);
      return player === this.expert || Boolean(picked?.weapon && picked.evidence && this.ready.has(player));
    }
    if (phase === 'argue') return player === this.expert || this.ready.has(player) || (this.last && !this.mayAccuse(player));
    return super.isDone(player);
  }

  private mayAccuse = (player: Player) => this.badges.has(player);

  /** Without a sound or a mark for each player, because in the dark parts nobody may see who takes long. */
  private quietly() {
    this.ctx.push();
    this.advance();
  }

  action(player: Player, action: string, value: unknown) {
    const { phase } = this;
    if (action === 'mark' && player !== this.expert) this.note(player, value);
    else if (action === 'ready') this.sayReady(player);
    else if (action === 'pick' && phase === 'pick' && player !== this.expert && !this.ready.has(player)) this.choose(player, value);
    else if (action === 'stamp' && player === this.expert) this.stamp(value);
    else if (action === 'drop' && player === this.expert && this.upcoming && this.droppable.some((p) => p.tile.id === value)) {
      this.upcoming.drop = value as string;
      this.nextIsReady();
    } else if (action === 'accuse' && phase === 'argue' && this.timer()) this.accuse(player, value);
    else if (action === 'sign' && phase === 'argue' && this.warrant && this.badges.has(player)) this.sign(player, value);
    else if (action === 'hunt' && phase === 'hunt' && this.mayAct(player) && this.hunted.includes(value as string)) {
      this.hunt!.guess = value as string;
      this.endHunt();
    }
  }

  /** Nothing is sent back, because it is only a private note. */
  private note(player: Player, value: unknown) {
    const { card, mark } = (value ?? {}) as { card?: unknown; mark?: unknown };
    if (typeof card !== 'string' || !this.suspects.some((s) => [...s.weapons, ...s.evidence].some((c) => c.id === card))) return;
    const marks = { ...this.marks.get(player) };
    if (mark === 1 || mark === 2) marks[card] = mark;
    else delete marks[card];
    this.marks.set(player, marks);
  }

  private sayReady(player: Player) {
    const { phase } = this;
    if (this.ready.has(player) || !this.timer()) return;
    if (phase === 'pick') {
      const picked = this.picks.get(player);
      if (!picked?.weapon || !picked.evidence) return;
    } else if (phase !== 'role' && !(phase === 'argue' && player !== this.expert)) return;
    this.ready.add(player);
    if (phase === 'argue') this.submitted();
    else this.quietly();
  }

  private choose(player: Player, id: unknown) {
    const own = this.suspect(player.id);
    const picked = { ...this.picks.get(player) };
    if (own.weapons.some((c) => c.id === id)) picked.weapon = id as string;
    else if (own.evidence.some((c) => c.id === id)) picked.evidence = id as string;
    else return;
    this.picks.set(player, picked);
    this.ctx.push();
  }

  private stamp(value: unknown) {
    const { page, option } = (value ?? {}) as { page?: unknown; option?: unknown };
    if (typeof option !== 'number' || ![0, 1, 2, 3, 4, 5].includes(option)) return;
    if (this.phase === 'mark' && this.mayAct(this.expert) && this.pages[this.page]?.tile.id === page) this.stampPage(option);
    else if (this.upcoming?.tile.id === page) {
      this.upcoming!.mark = option;
      this.nextIsReady();
    }
  }

  /** During the argument the expert may still change it. */
  private nextIsReady() {
    if (this.phase === 'swap' && this.upcoming!.mark !== undefined && this.upcoming!.drop) this.showSwap();
    else this.ctx.push();
  }

  private accuse(player: Player, value: unknown) {
    const { suspect, weapon, evidence } = (value ?? {}) as Partial<Accused>;
    const s = this.suspects.find((x) => x.id === suspect);
    if (!this.mayAccuse(player) || this.warrant || !s || s.id === player.id) return;
    if (!s.weapons.some((c) => c.id === weapon) || !s.evidence.some((c) => c.id === evidence)) return;
    const accused = { suspect: s.id, weapon: weapon!, evidence: evidence! };
    if (this.wrong.some((w) => same(w, accused))) {
      this.ctx.reject(player, 'Somebody tried that already.');
      return;
    }
    if (this.roles.get(player) === 'accomplice' && same(accused, this.solution!)) {
      this.ctx.reject(player, 'That is the truth. You are paid to hide it.');
      return;
    }
    const partner = this.coop && this.others.find((p) => p !== player);
    if (!partner || !partner.connected) {
      this.startClaim([player], accused);
      return;
    }
    this.warrant = { ...accused, by: player };
    this.ctx.sfx('paper');
    this.ctx.buzz(partner, 200);
    this.ctx.push();
  }

  /** Both detectives have to sign a warrant, and both can tear it up. */
  private sign(player: Player, value: unknown) {
    const { by, ...accused } = this.warrant!;
    if (value === true && player !== by) this.startClaim([by, player], accused);
    else if (value === false) {
      this.warrant = undefined;
      this.ctx.sfx('crumple');
      this.ctx.push();
    }
  }

  presence(player: Player) {
    super.presence(player);
    const { warrant } = this;
    if (warrant && player !== warrant.by && player !== this.expert && !player.connected) this.sign(player, true);
  }

  private mindOf(player: Player) {
    // In a co-operative case, two people think together and nobody lies to them.
    if (!this.minds.has(player)) this.minds.set(player, new Mind(this.coop ? 0.56 : 0.75));
    return this.minds.get(player)!;
  }

  private guessOf(player: Player) {
    const hands = this.suspects.filter((s) => s.id !== player.id);
    return this.mindOf(player).guess(hands, this.pages, this.wrong)[0];
  }

  autoplay(player: Player) {
    const { phase } = this;
    const maybe = (chance: number) => Math.random() < chance;
    if (player === this.expert && ['mark', 'argue', 'swap'].includes(phase)) this.autoexpert(player);
    else if (phase === 'hunt') {
      if (this.mayAct(player) && maybe(0.1)) this.action(player, 'hunt', pick(this.hunted));
    } else if (!this.timer() || this.isDone(player)) return;
    else if (phase === 'role') {
      if (maybe(0.2)) this.action(player, 'ready', undefined);
    }
    else if (phase === 'pick') {
      const own = this.suspect(player.id);
      const picked = this.picks.get(player);
      if (!maybe(0.25)) return;
      if (!picked?.weapon) this.action(player, 'pick', pick(own.weapons).id);
      else if (!picked.evidence) this.action(player, 'pick', pick(own.evidence).id);
      else this.action(player, 'ready', undefined);
    } else if (phase === 'argue') this.autoargue(player, maybe);
  }

  private autoexpert(player: Player) {
    if (Math.random() > 0.12) return;
    if (this.phase === 'mark') {
      if (this.mayAct(player)) this.stamp({ page: this.pages[this.page].tile.id, option: this.bestMark(this.pages[this.page].tile) });
    } else if (this.upcoming && this.upcoming.mark === undefined) this.stamp({ page: this.upcoming.tile.id, option: this.bestMark(this.upcoming.tile) });
    else if (this.upcoming && !this.upcoming.drop) this.action(player, 'drop', pick(this.droppable).tile.id);
  }

  private autoargue(player: Player, maybe: (chance: number) => boolean) {
    const { warrant } = this;
    if (warrant) {
      if (warrant.by !== player && maybe(0.2)) this.sign(player, this.last || maybe(0.7));
      return;
    }
    if (maybe(0.05)) this.note(player, { card: pick(pick(this.suspects).weapons).id, mark: pick([1, 2]) });
    const patient = this.timer()!.endsIn > 25_000 && !this.last;
    if (this.mayAccuse(player) && this.isInnocent(player) && maybe(patient ? 0.01 : 0.08)) {
      const { accused, chance } = this.guessOf(player);
      if (chance > (this.last ? 0 : [0.6, 0.45, 0.35][this.round])) this.action(player, 'accuse', accused);
      return;
    }
    if (maybe(patient ? 0.01 : 0.04)) this.action(player, 'ready', undefined);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const open = ['role', 'pick', 'mark', 'argue', 'swap'].includes(this.phase);
    return [
      ...(open ? [
        { id: 'talk', label: 'Finish the report' }, { id: 'wrong', label: 'A wrong accusation' }, { id: 'solve', label: 'Solve the case' }, { id: 'escape', label: 'The murderer escapes' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    if (winner) {
      this.stop();
      this.ctx.music('none');
      if (this.coop) this.stars = Array(this.cases).fill(STARS);
      else {
        this.scores.fakeRound(winner, POINTS.murderer);
        this.scores.putFirst(winner, POINTS.solved);
      }
      this.at = Math.max(0, this.at);
      this.showFinal();
      return;
    }
    this.stop();
    if (!this.solution) {
      const own = this.suspect(this.withRole('murderer')!.id);
      this.solution = { suspect: own.id, weapon: own.weapons[0].id, evidence: own.evidence[0].id };
    }
    for (const page of this.pages) page.mark ??= this.bestMark(page.tile);
    const innocent = this.others.filter(this.isInnocent);
    if (action === 'talk') this.startArgument();
    else if (action === 'escape') this.startEnd();
    else if (action === 'solve') this.startClaim(this.coop ? innocent : [innocent[0]], this.solution);
    else if (action === 'wrong') {
      if (this.phase !== 'argue') this.upcoming = { tile: this.pile[Math.min(this.round, this.pile.length - 1)] };
      const s = this.suspects.find((x) => x.id !== this.solution!.suspect && x.id !== innocent[0].id)!;
      this.startClaim(this.coop ? innocent : [innocent[0]], { suspect: s.id, weapon: s.weapons[0].id, evidence: s.evidence[0].id });
    }
  }

  canSkip() {
    return ['intro', 'story', 'lineup', 'scores'].includes(this.phase);
  }

  private get moment(): Moment {
    const { phase } = this;
    if (phase === 'pick' || phase === 'mark' || phase === 'swap') return phase;
    return this.last ? 'last' : 'argue';
  }

  private get current() {
    return this.phase === 'mark' ? this.pages[this.page]?.tile.id : undefined;
  }

  private suspectViews(): SuspectView[] {
    return this.suspects.map(({ person, weapons, evidence, id, name, motive }) => ({
      id, name, motive, ...(person ? { face: face(person), job: person.text } : {}), weapons: weapons.map(show), evidence: evidence.map(show),
    }));
  }

  private pageView = ({ tile, mark, extra }: Page): PageView => ({ id: tile.id, title: tile.title, options: tile.options, mark, extra });

  private endView(): EndView {
    const { weapon, evidence } = this.cardsOf(this.solution!);
    const at = ['murderer', 'weapon', 'evidence', 'roles'].indexOf(this.stage);
    return {
      stage: this.stage,
      solution: { suspect: this.solution!.suspect, weapon: at > 0 ? show(weapon) : undefined, evidence: at > 1 ? show(evidence) : undefined },
      solved: this.solved && !this.found,
      roles: at > 2 && !this.coop
        ? this.ctx.players.map((p) => ({ id: p.id, role: this.roles.get(p)!, points: this.prizes(p).reduce((sum, [, points]) => sum + points, 0) })) : undefined,
      stars: at > 2 && this.coop ? this.stars[this.at] : undefined,
    };
  }

  private rolesInPlay(): [Role, number][] {
    const list = [...this.roles.values()];
    return (['expert', 'murderer', 'accomplice', 'witness', 'detective'] as const)
      .map((role): [Role, number] => [role, list.filter((r) => r === role).length]).filter(([, count]) => count);
  }

  tvView(): SceneView<CrimeTv | object> {
    const { phase, at } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'final' && this.coop) return { scene: 'final', data: { coop: true, stars: this.stars } };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${at}`, data: this.scores.tv() };
    const board = ['pick', 'mark', 'argue', 'swap'].includes(phase);
    return {
      scene: `${board ? 'board' : phase}-${at}${phase === 'claim' ? `-${this.wrong.length}` : ''}`,
      timer: this.timer(),
      data: {
        case: at + 1,
        cases: this.cases,
        coop: this.coop,
        expert: this.expert.id,
        victim: phase === 'story' ? { name: this.victim.name, text: this.victim.text, find: this.find.text, face: face(this.victim) } : undefined,
        suspects: phase === 'story' ? [] : this.suspectViews(),
        pages: this.pages.map(this.pageView),
        page: this.current,
        step: this.moment,
        round: this.round + 1,
        rounds: ROUNDS,
        ready: phase === 'argue' || phase === 'role' ? [...this.ready].map((p) => p.id) : [],
        badges: [...this.badges].map((p) => p.id),
        escape: this.escape,
        warrant: this.warrant && { ...this.warrant, by: this.warrant.by.id },
        claim: phase === 'claim' ? { ...this.claim!, by: this.claim!.by.map((p) => p.id) } : undefined,
        wrong: this.wrong,
        roles: phase === 'role' ? this.rolesInPlay() : undefined,
        hunt: phase === 'hunt' ? this.huntView() : undefined,
        end: phase === 'end' ? this.endView() : undefined,
      } satisfies CrimeTv,
    };
  }

  private huntView(): HuntView {
    const { stage, guess } = this.hunt!;
    const over = stage === 'found' || stage === 'safe';
    return {
      stage, guess, murderer: this.withRole('murderer')!.id, accomplice: this.withRole('accomplice')?.id, suspects: this.hunted,
      witness: over ? this.withRole('witness')!.id : undefined,
    };
  }

  /** Every role gets a title and a text of about the same size. */
  private secretOf(player: Player): { title: string; text: string } {
    if (this.coop) return { title: 'Detective', text: '' };
    const murderer = this.withRole('murderer')!;
    const known = this.solution && this.phase !== 'pick' ? this.cardsOf(this.solution) : undefined;
    const how = known && `${known.weapon.name} + ${known.evidence.name}.`;
    const helper = this.withRole('accomplice');
    switch (this.roles.get(player)!) {
      case 'expert': return { title: 'Forensic expert', text: 'You will know everything, and you may say nothing.' };
      case 'murderer': return { title: 'Murderer', text: `${how ?? 'It was you. Your choice of cards will be real.'}${helper ? ` ${helper.name} helps you.` : how ? ' Blame somebody else.' : ''}` };
      case 'accomplice': return { title: 'Accomplice', text: how ? `${murderer.name}: ${how} Hide it.` : `It was ${murderer.name}. Help, and do not get noticed.` };
      case 'witness': return { title: 'Witness', text: `You saw ${murderer.name}, but not how. Give hints, and stay hidden.` };
      default: return { title: 'Detective', text: 'You know nothing yet. Find out who did it, and how.' };
    }
  }

  playerView(player: Player): SceneView<CrimePhone | object> {
    const { phase, at } = this;
    const mine = player === this.expert;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'final' && this.coop) return { scene: 'final', data: { coop: true, stars: this.stars } };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${at}`, data: this.scores.phone(player) };
    const playing = ['mark', 'argue', 'swap', 'claim'].includes(phase);
    const hunting = phase === 'hunt' && player === this.withRole('murderer');
    const scene = playing ? (mine ? (phase === 'mark' ? 'mark' : 'expert') : 'study') : phase === 'pick' && mine ? 'preview' : phase === 'hunt' && !hunting ? 'watch' : phase;
    const next = this.upcoming;
    return {
      scene: `${scene}-${at}`,
      timer: this.timer(),
      data: {
        coop: this.coop,
        expert: this.expert.id,
        suspects: phase === 'story' || phase === 'end' ? [] : this.suspectViews(),
        pages: playing || (mine && phase === 'pick') ? this.pages.map(this.pageView) : [],
        page: this.current,
        secret: this.secretOf(player),
        marks: this.marks.get(player) ?? {},
        step: this.moment,
        round: this.round + 1,
        rounds: ROUNDS,
        ready: this.ready.has(player),
        badge: this.badges.has(player),
        accusing: phase === 'argue' && this.badges.has(player) && !this.warrant,
        warrant: this.warrant && { ...this.warrant, by: this.warrant.by.id },
        picked: phase === 'pick' && !mine ? this.picks.get(player) ?? {} : undefined,
        solution: mine && playing ? { suspect: this.suspect(this.solution!.suspect).name, ...this.solutionCards() } : undefined,
        next: mine && playing && next
          ? { page: this.pageView({ tile: next.tile, extra: true }), mark: next.mark, drop: next.drop, can: this.droppable.map((p) => p.tile.id) } : undefined,
        hunt: hunting ? { suspects: this.hunted, guess: this.hunt!.guess } : undefined,
        result: phase === 'end' && this.stage === 'roles' ? {
          solved: this.solved && !this.found, role: this.roles.get(player) ?? (mine ? 'expert' : 'detective'),
          notes: this.prizes(player).map(([reason, points]) => `${reason}: +${points}`),
        } : undefined,
        stars: this.coop && phase === 'end' && this.stage === 'roles' ? this.stars : undefined,
      } satisfies CrimePhone,
    };
  }

  private solutionCards() {
    const { weapon, evidence } = this.cardsOf(this.solution!);
    return { weapon: show(weapon), evidence: show(evidence) };
  }
}

/** Enough for the largest and the longest game. */
const MOST_CARDS = 72;

export const crime: GameDefinition<Content> = {
  id: 'crime',
  name: 'Crime Scene',
  tagline: 'An expert knows who did it, and may only give strange clues.',
  inspiredBy: 'Deception: Murder in Hong Kong',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['dark', 'roles', 'lies', 'talk'],
  intro: 'crimeIntro',
  lines: [...[...VICTIMS, ...FINDS].map((v) => v.text), ...[...SUSPECTS, ...WEAPONS, ...EVIDENCE].map((c) => spoken(c.name).text)],
  prepare() {
    const content: Content = {
      weapons: pickUnused('crime-weapons', WEAPONS, MOST_CARDS),
      evidence: pickUnused('crime-evidence', EVIDENCE, MOST_CARDS),
      victims: pickUnused('crime-victims', VICTIMS, 3),
      finds: pickUnused('crime-finds', FINDS, 3),
      suspects: pickUnused('crime-suspects', SUSPECTS, INVENTED * 3),
      motives: pickUnused('crime-motives', MOTIVES, 18),
      tiles: [...pickUnused('crime-tiles', TILES.filter((t) => t.kind === 'cause'), 3), ...pickUnused('crime-tiles', TILES.filter((t) => t.kind === 'place'), 3),
        ...pickUnused('crime-tiles', TILES.filter((t) => t.kind === 'other'), 3 * (3 + ROUNDS - 1))],
    };
    const stories = content.victims.flatMap((v, i) => [v.text, content.finds[i].text]);
    const names = [...content.suspects, ...content.weapons, ...content.evidence].map((c) => spoken(c.name).text);
    return { content, lines: [...stories, ...names] };
  },
  create: (ctx, content) => new CrimeGame(ctx, content),
};
