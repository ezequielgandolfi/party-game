import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { ENDINGS, FAMILIES, HAPPY, linesFor, nameLine, SAD, titleLine, type Event, type Relative } from './content.ts';
import {
  HAND, membersFor, MEMORY, PLAYS, READY, roundsFor, signed, targetsOf, tooLate,
  type CardKind, type CardView, type FamilyId, type FamilyView, type FuneralPhone, type FuneralTv, type FuneralView, type ShowView,
} from './view.ts';

const TURN_MS = 45_000;
const MORE_MS = 30_000;
/** The least time a card stays on the TV before the next one. */
const SHOW_MS = 3500;
const ENDING_MS = 4500;
const OBITUARY_MS = 7000;

/** How often each kind is drawn, and how many of it fit in a hand. */
const DRAW: Record<CardKind, { weight: number; most: number }> = {
  sad: { weight: 46, most: 4 },
  happy: { weight: 20, most: 1 },
  ending: { weight: 26, most: 2 },
  twist: { weight: 3, most: 1 },
  forget: { weight: 2, most: 1 },
  will: { weight: 3, most: 1 },
};

const TRICKS: Record<'twist' | 'forget' | 'will', Pick<CardView, 'art' | 'title' | 'text'>> = {
  twist: { art: 'twist', title: 'What a twist', text: 'The newest event turns around: good becomes bad, and bad becomes good.' },
  forget: { art: 'forget', title: 'A bump on the head', text: 'Somebody forgets everything that happened to them.' },
  will: { art: 'will', title: 'A new will', text: 'Swap your whole hand for new cards. It is free.' },
};

const MEET = {
  mortlake: 'funeralMortlake', bogsworth: 'funeralBogsworth', fangley: 'funeralFangley', quill: 'funeralQuill', hollow: 'funeralHollow',
} as const;

interface Card extends CardView { event?: Event }
interface Content { sad: Event[]; happy: Event[]; endings: Event[] }

interface Member extends Relative {
  id: string;
  events: { title: string; value: number }[];
  gone: boolean;
}

interface Family {
  owner: Player;
  id: FamilyId;
  members: Member[];
  hand: Card[];
}

interface Move { card: Card; target?: Member }

const moodOf = (m: Member) => m.events.reduce((sum, e) => sum + e.value, 0);
const isTrick = (kind: CardKind): kind is keyof typeof TRICKS => kind in TRICKS;

class FuneralGame extends TurnGame implements Game {
  private phase: 'intro' | FuneralTv['phase'] | 'final' = 'intro';
  private families: Family[];
  private piles: Record<'sad' | 'happy' | 'ending', Card[]>;
  private used: Card[] = [];
  private round = 1;
  private rounds: number;
  private turn: Player;
  private first: Player;
  private left = 0;
  private meet?: Family;
  private show?: ShowView;
  private funeral?: FuneralView;
  private stage?: FuneralTv['stage'];
  /** When the card on the TV has been read, so the next one may come. */
  private readyAt = 0;
  private waiting = new Step(this.ctx.clock);
  private queued = false;
  private cards = 0;
  private over?: FuneralTv['over'];
  private tricks = 0;
  private podium?: Podium;

  constructor(ctx: GameContext, content: Content) {
    super(ctx);
    const count = membersFor(ctx.players.length);
    this.rounds = roundsFor(ctx.players.length);
    const card = (kind: CardKind) => (event: Event): Card => ({ ...event, kind, event });
    this.piles = { sad: content.sad.map(card('sad')), happy: content.happy.map(card('happy')), ending: content.endings.map(card('ending')) };
    const ids = shuffle(Object.keys(FAMILIES) as FamilyId[]);
    this.families = ctx.players.map((owner, i) => {
      const id = ids[i];
      const members = FAMILIES[id].members.map((m, n) => ({ ...m, id: `${id}-${n}`, events: [], gone: false }));
      const kept = shuffle(members).slice(0, count);
      return { owner, id, members: members.filter((m) => kept.includes(m)), hand: [] };
    });
    for (const f of this.families) this.fill(f);
    this.turn = this.first = pick(ctx.players);
  }

  private familyOf = (player: Player) => this.families.find((f) => f.owner === player)!;
  private memberOf = (id: string) => this.families.flatMap((f) => f.members).find((m) => m.id === id)!;
  private ownerOf = (member: Member) => this.families.find((f) => f.members.includes(member))!;
  private totalOf = (f: Family) => f.members.filter((m) => m.gone).reduce((sum, m) => sum + moodOf(m), 0);

  private fill(family: Family, size = HAND) {
    while (family.hand.length < size) family.hand.push(this.draw(family.hand));
    const order = Object.keys(DRAW);
    family.hand.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.value - b.value);
  }

  /** Not a plain deck: every hand has something sad in it, and never too much of the rest. */
  private draw(hand: Card[]): Card {
    const count = (kind: CardKind) => hand.filter((c) => c.kind === kind).length;
    const kinds = (Object.keys(DRAW) as CardKind[]).filter((kind) => count(kind) < DRAW[kind].most);
    const tickets = kinds.reduce((sum, kind) => sum + DRAW[kind].weight, 0);
    let ticket = Math.random() * tickets;
    const kind = count('sad') ? kinds.find((k) => (ticket -= DRAW[k].weight) < 0) ?? 'sad' : 'sad';
    if (isTrick(kind)) return { ...TRICKS[kind], kind, id: `${kind}-${++this.tricks}`, value: 0 };
    if (!this.piles[kind].length) {
      this.piles[kind] = shuffle(this.used.filter((c) => c.kind === kind));
      this.used = this.used.filter((c) => c.kind !== kind);
    }
    return this.piles[kind].shift()!;
  }

  start() {
    this.ctx.music('spooky');
    this.ctx.sfx('start');
    this.ctx.say('funeralIntro');
    this.step.hold(() => this.introduce(0));
  }

  private introduce(at: number) {
    const family = this.families[at];
    if (!family) {
      this.meet = undefined;
      this.startTurn(this.first);
      return;
    }
    this.phase = 'meet';
    this.meet = family;
    this.ctx.sfx('door');
    const said = this.ctx.say(MEET[family.id], nameOf(family.owner));
    this.step.after(Math.max(2500, said + 300), () => this.introduce(at + 1));
    this.ctx.push();
  }

  private startTurn(player: Player) {
    this.phase = 'play';
    this.turn = player;
    this.left = PLAYS;
    if (!this.cards) this.ctx.say('funeralStart', nameOf(player));
    else if (this.round === this.rounds && player === this.first) this.ctx.say('funeralLast');
    this.decide(TURN_MS);
  }

  private decide(ms: number) {
    this.waitFor(this.turn, ms, () => {
      const move = this.bestMove(this.turn);
      this.whenRead(() => (move ? this.play(move) : this.throwAway(this.familyOf(this.turn).hand[0])));
    });
  }

  /** People may choose while Norbert is still reading, but their card waits for him. */
  private whenRead(next: () => void) {
    this.stop();
    const ms = this.readyAt - this.ctx.clock.now();
    if (ms <= 0) {
      next();
      return;
    }
    this.queued = true;
    this.waiting.after(ms, () => {
      this.queued = false;
      next();
    });
    this.ctx.push();
  }

  private present(show: Omit<ShowView, 'n' | 'by'>, said: number) {
    this.show = { ...show, n: ++this.cards, by: this.turn.id };
    this.readyAt = this.ctx.clock.now() + Math.max(SHOW_MS, said + 300);
  }

  private spend(card: Card, plays = 1) {
    const family = this.familyOf(this.turn);
    family.hand = family.hand.filter((c) => c !== card);
    if (card.event) this.used.push(card);
    this.left -= plays;
  }

  private play({ card, target }: Move) {
    if (card.event) markUsed(`funeral-${card.kind}`, [card.event]);
    this.spend(card, card.kind === 'will' ? 0 : 1);
    if (card.kind === 'will') this.newWill(card);
    else if (card.kind === 'ending') {
      this.end(card, target!);
      return;
    } else if (card.kind === 'twist') this.twist(card, target!);
    else if (card.kind === 'forget') this.forget(card, target!);
    else this.happen(card, target!);
    this.carryOn();
  }

  private happen(card: Card, member: Member) {
    const before = moodOf(member);
    member.events.push({ title: card.title, value: card.value });
    const forgot = member.events.length > MEMORY ? member.events.shift()!.title : undefined;
    const after = moodOf(member);
    this.ctx.sfx(card.kind === 'sad' ? 'damage' : 'good');
    let said = this.ctx.say({ text: nameLine(member) }, ...linesFor([card.event!]).map((text) => ({ text })));
    if (card.kind === 'happy' && before <= READY && Math.random() < 0.5) said = this.ctx.say('funeralCruel');
    this.present({ card: this.faceOf(card), member: member.id, before, after, forgot }, said);
  }

  private twist(card: Card, member: Member) {
    const before = moodOf(member);
    const newest = member.events[member.events.length - 1];
    const turned = { title: newest.title, from: newest.value };
    newest.value = -newest.value;
    this.ctx.sfx('warp');
    this.present({ card: this.faceOf(card), member: member.id, before, after: moodOf(member), turned }, this.ctx.say('funeralTwist', { text: nameLine(member) }));
  }

  private forget(card: Card, member: Member) {
    const before = moodOf(member);
    member.events = [];
    this.ctx.sfx('clang');
    this.present({ card: this.faceOf(card), member: member.id, before, after: 0 }, this.ctx.say('funeralForget', { text: nameLine(member) }));
  }

  private newWill(card: Card) {
    const family = this.familyOf(this.turn);
    const old = family.hand;
    family.hand = [];
    this.fill(family, old.length + 1);
    this.used.push(...old.filter((c) => c.event));
    this.ctx.sfx('paper');
    this.present({ card: this.faceOf(card) }, this.ctx.say('funeralWill', nameOf(this.turn)));
  }

  private throwAway(card: Card) {
    this.spend(card);
    this.ctx.sfx('paper');
    this.present({}, this.ctx.say('funeralBin', nameOf(this.turn)));
    this.carryOn();
  }

  private carryOn() {
    if (this.left > 0) this.decide(MORE_MS);
    else this.endTurn();
  }

  private endTurn() {
    this.stop();
    this.fill(this.familyOf(this.turn));
    const next = this.after(this.turn)!;
    if (next === this.first && this.round++ >= this.rounds) {
      this.round = this.rounds;
      this.left = 0;
      this.whenRead(() => this.close(false));
      return;
    }
    this.startTurn(next);
  }

  private end(card: Card, member: Member) {
    this.stop();
    this.phase = 'funeral';
    this.funeral = { member: member.id, by: this.turn.id, title: card.title, text: card.text, events: [...member.events] };
    this.stage = 'ending';
    this.ctx.music('none');
    this.ctx.sfx('boom');
    const said = this.ctx.say({ text: nameLine(member) }, ...linesFor([card.event!]).map((text) => ({ text })));
    this.step.after(Math.max(ENDING_MS, said + 500), () => this.bury(member));
    this.ctx.push();
  }

  private bury(member: Member) {
    member.gone = true;
    const family = this.ownerOf(member);
    this.stage = 'obituary';
    this.ctx.sfx('organ');
    this.ctx.say('funeralObituary', { text: nameLine(member) });
    this.ctx.say(...member.events.map((e) => ({ text: titleLine(e) })));
    const said = family.owner === this.turn ? this.ctx.say('funeralRest') : this.ctx.say('funeralStolen', nameOf(this.turn));
    this.step.after(Math.max(OBITUARY_MS, said + 800), () => {
      this.funeral = undefined;
      this.stage = undefined;
      this.show = undefined;
      this.readyAt = 0;
      if (family.members.every((m) => m.gone)) this.close(true, family);
      else this.resume();
    });
    this.ctx.push();
  }

  private resume() {
    this.phase = 'play';
    this.ctx.music('spooky');
    this.carryOn();
  }

  private close(complete: boolean, family?: Family) {
    this.stop();
    const said = complete ? this.ctx.say('funeralComplete', nameOf(family!.owner)) : this.ctx.say('funeralClosed');
    this.phase = 'play';
    this.over = complete ? 'family' : 'late';
    this.left = 0;
    this.step.after(Math.max(3500, said + 600), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const sorted = [...this.families].sort((a, b) => this.totalOf(a) - this.totalOf(b));
    const places = sorted.map((f) => ({
      player: f.owner,
      place: 1 + sorted.filter((o) => this.totalOf(o) < this.totalOf(f)).length,
      note: `Mood ${signed(this.totalOf(f))}`,
    }));
    const best = sorted.filter((f) => this.totalOf(f) === this.totalOf(sorted[0]));
    const headline = best.length === 1 ? `Nobody is sadder than the ${FAMILIES[best[0].id].name} family` : 'Equally miserable';
    this.podium = new Podium(places, headline);
    this.podium.start(this.ctx, this.step, 'funeralWinner', 'funeralLoser');
  }

  protected stop() {
    super.stop();
    this.waiting.cancel();
    this.queued = false;
  }

  private parse(player: Player, value: unknown): Move | undefined {
    const { card: id, target } = (value ?? {}) as { card?: unknown; target?: unknown };
    const card = this.familyOf(player).hand.find((c) => c.id === id);
    if (!card || tooLate(card, this.left)) return undefined;
    if (card.kind === 'will') return { card };
    if (typeof target !== 'string' || !targetsOf(card, this.familyViews(), player.id).includes(target)) return undefined;
    return { card, target: this.memberOf(target) };
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'play' || !this.mayAct(player)) return;
    if (action === 'play') {
      const move = this.parse(player, value);
      if (!move) return;
      this.ctx.sfx('card');
      this.whenRead(() => this.play(move));
    } else if (action === 'bin') {
      const card = this.familyOf(player).hand.find((c) => c.id === value);
      if (card) this.whenRead(() => this.throwAway(card));
    } else if (action === 'stop' && this.left < PLAYS) this.endTurn();
  }

  /** What each move is worth to this player, with the sad sign turned around. */
  private worth(player: Player, { card, target }: Move): number {
    if (!target) return this.familyOf(player).hand.some((c) => c.kind === 'ending') ? 0.2 : 0.9;
    const own = this.ownerOf(target).owner === player;
    const mood = moodOf(target);
    const full = target.events.length === MEMORY;
    if (card.kind === 'ending') {
      if (own) return mood <= -6 || (full && mood <= -5) ? 4 - mood : mood <= READY && Math.random() < 0.25 ? 3 : -1;
      return mood >= -5 ? 2.5 : -2;
    }
    const kept = full ? target.events.slice(1) : target.events;
    const newest = target.events[target.events.length - 1]?.value ?? 0;
    const change = card.kind === 'forget' ? -mood : card.kind === 'twist' ? -2 * newest
      : kept.reduce((sum, e) => sum + e.value, 0) + card.value - mood;
    return own ? -change + (mood < 0 ? 0.6 : 0) : change * 0.75 + (mood <= READY ? 1.2 : 0);
  }

  private bestMove(player: Player): Move | undefined {
    const views = this.familyViews();
    const moves = this.familyOf(player).hand.filter((c) => !tooLate(c, this.left)).flatMap((card): Move[] =>
      card.kind === 'will' ? [{ card }] : targetsOf(card, views, player.id).map((id) => ({ card, target: this.memberOf(id) })));
    const scored = moves.map((move) => ({ move, worth: this.worth(player, move) + Math.random() * 0.8 })).sort((a, b) => b.worth - a.worth);
    return scored[0]?.worth > 0 ? scored[0].move : undefined;
  }

  autoplay(player: Player) {
    if (this.phase !== 'play' || !this.mayAct(player) || Math.random() > 0.3) return;
    const move = this.bestMove(player);
    if (move) this.action(player, 'play', { card: move.card.id, target: move.target?.id });
    else if (this.left < PLAYS) this.action(player, 'stop', undefined);
    else this.action(player, 'bin', this.familyOf(player).hand[0].id);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'play' ? [{ id: 'funeral', label: 'Has a funeral', player: true }, { id: 'last', label: 'Last round' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'last') {
      this.round = this.rounds;
      this.ctx.push();
      return;
    }
    if (!player) return;
    const family = this.familyOf(player);
    const misery = () => shuffle(SAD).slice(0, MEMORY).map(({ title, value }) => ({ title, value }));
    if (action === 'funeral') {
      const member = family.members.find((m) => !m.gone);
      if (!member) return;
      if (!member.events.length) member.events = misery();
      this.left = 1;
      this.end({ ...pick(ENDINGS.map((event) => ({ ...event, event }))), kind: 'ending' }, member);
      return;
    }
    this.stop();
    for (const m of family.members) Object.assign(m, { gone: true, events: [-4, -4, -4].map((value) => ({ title: pick(SAD).title, value })) });
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'meet';
  }

  skip() {
    if (this.phase === 'meet') this.introduce(this.families.length);
    else super.skip();
  }

  private faceOf = ({ id, kind, value, title, text, art }: CardView): CardView => ({ id, kind, value, title, text, art });

  private familyViews(): FamilyView[] {
    return this.families.map((f) => ({
      owner: f.owner.id,
      family: f.id,
      name: FAMILIES[f.id].name,
      total: this.totalOf(f),
      members: f.members.map((m) => ({ id: m.id, name: m.name, short: m.short, mood: moodOf(m), events: m.events.map((e) => e.value), gone: m.gone })),
    }));
  }

  private shared() {
    return {
      phase: this.phase as FuneralTv['phase'],
      round: this.round,
      rounds: this.rounds,
      families: this.familyViews(),
      turn: this.phase === 'play' && this.left ? this.turn.id : undefined,
      left: this.left,
    };
  }

  tvView(): SceneView<FuneralTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    return {
      scene: 'house',
      timer: this.timer(),
      data: { ...this.shared(), meet: this.meet?.owner.id, show: this.show, funeral: this.funeral, stage: this.stage, over: this.over } satisfies FuneralTv,
    };
  }

  playerView(player: Player): SceneView<FuneralPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    return {
      scene: 'house',
      timer: this.active === player ? this.timer() : undefined,
      data: { ...this.shared(), hand: this.familyOf(player).hand.map(this.faceOf), queued: this.queued && this.left > 0 && this.turn === player } satisfies FuneralPhone,
    };
  }
}

/** More than a game needs, so nothing comes back while it lasts. */
const DEAL = { sad: 60, happy: 36, endings: 30 };

export const funeral: GameDefinition<Content> = {
  id: 'funeral',
  name: 'A Lovely Funeral',
  tagline: 'The saddest family wins.',
  inspiredBy: 'Gloom',
  min: 3,
  max: 5,
  minutes: 20,
  party: 'rivals',
  tags: ['dark', 'cards'],
  intro: 'funeralIntro',
  lines: [...Object.values(FAMILIES).flatMap((f) => f.members.map(nameLine)), ...linesFor([...SAD, ...HAPPY, ...ENDINGS])],
  prepare() {
    const content = {
      sad: pickUnused('funeral-sad', SAD, DEAL.sad),
      happy: pickUnused('funeral-happy', HAPPY, DEAL.happy),
      endings: pickUnused('funeral-ending', ENDINGS, DEAL.endings),
    };
    // The piles are dealt from the front, so what comes first in a game is also recorded first.
    const mixed = Array.from({ length: DEAL.sad }, (_, i) => [content.sad[i], content.happy[i], content.endings[i]]).flat().filter(Boolean);
    return { content, lines: [...Object.values(FAMILIES).flatMap((f) => f.members.map(nameLine)), ...linesFor(mixed)] };
  },
  create: (ctx, content) => new FuneralGame(ctx, { sad: [...content.sad], happy: [...content.happy], endings: [...content.endings] }),
};
