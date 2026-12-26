import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { scribble } from '../../server/scribble.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import { editDrawing, type Stroke } from '../../shared/drawing.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { SENTENCES, type Sentence } from './sentences.ts';
import { similar, verdictOf } from './similar.ts';
import { SPARE_DRAWINGS, SPARE_TEXTS } from './spare.ts';
import {
  GOLD, REACTIONS, TEXT_MAX,
  type AwardKind, type PageKind, type PageView, type Reaction, type Stage, type TelephonePhone, type TelephoneStream, type TelephoneTv, type Verdict,
} from './view.ts';

const MAX_PLAYERS = 10;
const CHOICES = 3;
const CHOOSE_MS = 25_000;
const DRAW_MS = 80_000;
const WRITE_MS = 40_000;
const VOTE_MS = 20_000;
/** Before it, the owner of a book can't turn the page yet. */
const LOOK_MS = 1000;
const STAMP_MS = 1900;
const REACT_MS = 300;
const THROW_MS = 900;
const REMARKS = 0.35;

/** The number of steps is even, so that every book ends with a sentence to compare with the first one. */
const plan = (players: number) => (players <= 4 ? { rounds: 2, steps: 4 } : players <= 6 ? { rounds: 1, steps: 6 } : { rounds: 1, steps: 4 });
/** How long a page stays if its book's owner does nothing. */
const patience = (players: number) => (players <= 4 ? 24_000 : players <= 7 ? 18_000 : 14_000);
const sentencesFor = (players: number) => plan(players).rounds * players * CHOICES;
const MOST_SENTENCES = Math.max(...Array.from({ length: MAX_PLAYERS + 1 }, (_, n) => sentencesFor(n)));

const VERDICT_LINES: Record<Verdict, LineKey> = { through: 'telephoneThrough', crackle: 'telephoneCrackle', wrong: 'telephoneWrong' };
const AWARD_LINES: Record<AwardKind, LineKey> = { lost: 'telephoneLost', clear: 'telephoneClear', caption: 'telephoneCaption', drawing: 'telephoneBest' };

interface Page {
  kind: PageKind;
  /** Nobody means Norbert. */
  author?: Player;
  asleep?: Player;
  text: string;
  strokes: Stroke[];
  done: boolean;
  /** Who reacted, and how. */
  hearts: Set<string>;
  gold: number;
}

interface Book {
  owner: Player;
  options: string[];
  /** The first page is the sentence. It earns nothing. */
  pages: Page[];
}

interface Award {
  kind: AwardKind;
  player: Player;
  book: Book;
  page: Page;
}

const newPage = (kind: PageKind, author?: Player): Page => ({ kind, author, text: '', strokes: [], done: false, hearts: new Set(), gold: 0 });
const heartsOf = (page: Page) => page.hearts.size + GOLD * page.gold;
const last = <T>(items: T[]) => items[items.length - 1];
const textBefore = (book: Book, page: Page) => book.pages[book.pages.indexOf(page) - 1].text;
const scoreOf = ({ pages }: Book) => similar(pages[0].text, last(pages).text);

class TelephoneGame extends TimedGame implements Game {
  private phase: 'intro' | 'work' | 'book' | 'verdict' | 'award' | 'final' = 'intro';
  private stage: Stage = 'cover';
  private plan: ReturnType<typeof plan>;
  private round = -1;
  private number = 0;
  private offsets: number[] = [];
  private books: Book[] = [];
  private shelf: Book[] = [];
  private current = 0;
  private at = 0;
  private shownAt = 0;
  private votes = new Map<Player, Page>();
  private awards: Award[] = [];
  private podium?: Podium;
  private spareDrawings = shuffle(SPARE_DRAWINGS);
  private spareTexts = shuffle(SPARE_TEXTS);
  private lastReaction = new Map<Player, number>();
  private lastThrow = new Map<Player, number>();

  constructor(ctx: GameContext, private sentences: Sentence[]) {
    super(ctx);
    this.plan = plan(ctx.players.length);
  }

  private get book() {
    return this.books[this.current];
  }

  /** The owner, or somebody else while the owner is away. */
  private get turner() {
    const { owner } = this.book;
    return owner.connected ? owner : this.ctx.players.find((p) => p.connected) ?? owner;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('telephoneIntro');
    this.step.hold(() => this.startRound());
  }

  private startRound() {
    this.round++;
    this.number = -1;
    const { players } = this.ctx;
    const n = players.length;
    const sentences = this.sentences.splice(0, n * CHOICES);
    markUsed('telephone', sentences);
    this.books = players.map((owner, i) => ({ owner, options: sentences.slice(i * CHOICES, (i + 1) * CHOICES).map((s) => s.id), pages: [newPage('text')] }));
    this.shelf.push(...this.books);
    // Everybody sees a book once. Only a longer one comes back to its owner, for the last page.
    const others = this.round ? [...this.offsets.slice(1, n)].reverse() : shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1));
    this.offsets = [0, ...others, 0].slice(0, Math.max(n, this.plan.steps));
    this.startStep();
  }

  private startStep() {
    this.phase = 'work';
    this.number++;
    const kind = this.number % 2 ? 'text' : 'drawing';
    const { players } = this.ctx;
    this.books.forEach((book, i) => book.pages.push(newPage(kind, players[(i + this.offsets[this.number]) % players.length])));
    this.ctx.music('studio');
    this.ctx.sfx(this.number ? 'whoosh' : 'pencil');
    const line = this.number === 0 ? (this.round ? 'telephoneAgain' : 'telephoneChoose') : kind === 'text' ? 'telephoneDescribe' : 'telephoneDraw';
    const ms = kind === 'text' ? WRITE_MS : DRAW_MS + (this.number ? 0 : CHOOSE_MS);
    this.collect(ms + this.ctx.say(line), () => this.endStep());
  }

  private bookOf = (player: Player) => this.books.find((b) => last(b.pages).author === player)!;
  private pageOf = (player: Player) => last(this.bookOf(player).pages);

  /** Norbert fills whatever is empty, because the next person needs something to work with. */
  private fillGaps() {
    for (const { pages, options } of this.books) {
      if (!pages[0].done) Object.assign(pages[0], { text: options[0], done: true });
      const page = last(pages);
      if (page.kind === 'drawing' ? page.strokes.length : page.text) continue;
      page.asleep = page.author;
      page.author = undefined;
      const next = <T>(items: T[]) => {
        const item = items.shift()!;
        items.push(item);
        return item;
      };
      if (page.kind === 'drawing') page.strokes = next(this.spareDrawings);
      else page.text = next(this.spareTexts);
    }
  }

  private endStep() {
    this.fillGaps();
    if (this.number + 1 < this.plan.steps) this.startStep();
    else this.openBooks();
  }

  private openBooks() {
    this.stop();
    this.current = -1;
    this.ctx.music('lounge');
    this.ctx.say('telephoneOpen');
    this.nextBook();
  }

  private nextBook() {
    this.stop();
    this.current++;
    if (!this.book) {
      if (this.round + 1 < this.plan.rounds) this.startRound();
      else this.startAwards();
      return;
    }
    this.phase = 'book';
    this.stage = 'cover';
    this.at = -1;
    this.ctx.sfx('paper');
    this.ctx.buzz(this.turner, 200);
    this.step.after(Math.max(3000, this.ctx.say('telephoneBook', nameOf(this.book.owner)) + 700), () => this.turn());
    this.ctx.push();
  }

  private turn() {
    this.stop();
    this.at++;
    const page = this.book.pages[this.at];
    if (!page) {
      this.compare();
      return;
    }
    this.stage = 'wait';
    this.ctx.sfx('paper');
    this.step.after(Math.max(this.at ? 1700 : 900, this.remark(page) + 300), () => this.show(page));
    this.ctx.push();
  }

  /** Says something before a page, but not always, and returns the ms until he is done. */
  private remark(page: Page) {
    if (page.asleep) return this.ctx.say('telephoneAsleep', nameOf(page.asleep));
    if (!this.at) return page.author ? this.ctx.say('telephoneOwn') : 0;
    if (this.ctx.talking() || Math.random() > REMARKS) return this.ctx.talking();
    const before = this.book.pages[this.at - 1];
    if (before.hearts.size >= this.ctx.players.length) return this.ctx.say('telephoneLaughs');
    return this.ctx.say(page.kind === 'drawing' ? 'telephoneDrawn' : 'telephoneWritten');
  }

  private show(page: Page) {
    this.stage = 'shown';
    this.shownAt = this.ctx.clock.now();
    this.ctx.sfx(page.kind === 'drawing' ? 'pencil' : page.author ? 'pop' : 'ding');
    const spoken = page.kind === 'text' && !page.author ? this.ctx.say({ text: page.text }) : 0;
    this.step.after(patience(this.ctx.players.length) + spoken, () => this.turn());
    this.ctx.push();
  }

  private compare() {
    this.phase = 'verdict';
    this.stage = 'compare';
    this.votes.clear();
    this.ctx.sfx('drumroll');
    this.step.after(STAMP_MS, () => this.stamp());
    this.ctx.push();
  }

  private stamp() {
    this.stage = 'vote';
    this.ctx.sfx('stamp');
    this.collect(VOTE_MS + this.ctx.say(VERDICT_LINES[verdictOf(scoreOf(this.book))]), () => this.showGold(), false);
    this.advance();
  }

  private votable = (player: Player) => this.book.pages.slice(1).filter((p) => p.author && p.author !== player);

  private get golden(): Page | undefined {
    const [best] = [...this.book.pages].sort((a, b) => b.gold - a.gold || b.hearts.size - a.hearts.size);
    return best.gold ? best : undefined;
  }

  private showGold() {
    this.stop();
    this.stage = 'gold';
    for (const page of this.votes.values()) page.gold++;
    this.ctx.sfx(this.golden ? 'applause' : 'crumple');
    this.step.after(Math.max(3800, this.ctx.talking() + 800), () => this.nextBook());
    this.ctx.push();
  }

  private chooseAwards(): Award[] {
    const all = this.shelf.flatMap((book) => book.pages.slice(1).filter((p) => p.author).map((page) => ({ book, page })));
    const best = (kind: PageKind) => shuffle(all.filter(({ page }) => page.kind === kind)).sort((a, b) => heartsOf(b.page) - heartsOf(a.page))[0];
    const clearness = ({ book, page }: { book: Book; page: Page }) => {
      const after = book.pages[book.pages.indexOf(page) + 1];
      return after.author ? similar(textBefore(book, page), after.text) : 0;
    };
    const drawing = best('drawing');
    const caption = best('text');
    const [clear] = shuffle(all.filter((a) => a.page.kind === 'drawing' && a.page !== drawing?.page)).sort((a, b) => clearness(b) - clearness(a));
    const [lost] = shuffle(this.shelf).sort((a, b) => scoreOf(a) - scoreOf(b));
    const awards: (Award | false | undefined)[] = [
      all.length > 0 && verdictOf(scoreOf(lost)) !== 'through' && { kind: 'lost', player: lost.owner, book: lost, page: last(lost.pages) },
      clear && clearness(clear) > 0 && { kind: 'clear', player: clear.page.author!, ...clear },
      caption && { kind: 'caption', player: caption.page.author!, ...caption },
      drawing && { kind: 'drawing', player: drawing.page.author!, ...drawing },
    ];
    return awards.filter((a): a is Award => Boolean(a));
  }

  private startAwards() {
    this.awards = this.chooseAwards();
    this.current = -1;
    this.ctx.music('none');
    if (this.awards.length) this.ctx.say('telephoneAwards');
    this.nextAward();
  }

  private nextAward() {
    this.stop();
    this.current++;
    const award = this.awards[this.current];
    if (!award) {
      this.showFinal();
      return;
    }
    this.phase = 'award';
    this.stage = 'wait';
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(2200, this.ctx.talking() + 600), () => {
      this.stage = 'shown';
      this.ctx.sfx(award.kind === 'lost' ? 'trombone' : award.kind === 'drawing' ? 'fanfare' : 'applause');
      this.step.after(Math.max(7000, this.ctx.say(AWARD_LINES[award.kind], nameOf(award.player)) + 3500), () => this.nextAward());
      this.ctx.push();
    });
    this.ctx.push();
  }

  private totalOf = (player: Player) =>
    this.shelf.flatMap((b) => b.pages.slice(1)).filter((p) => p.author === player).reduce((sum, p) => sum + heartsOf(p), 0);

  private showFinal(winner?: Player) {
    this.stop();
    this.phase = 'final';
    const totals = this.ctx.players.map((player) => ({ player, hearts: this.totalOf(player) }));
    const best = Math.max(...totals.map((t) => t.hearts));
    for (const t of totals) if (t.player === winner) t.hearts = best + 1;
    totals.sort((a, b) => b.hearts - a.hearts);
    this.podium = new Podium(totals.map(({ player, hearts }) => ({
      player, place: 1 + totals.filter((t) => t.hearts > hearts).length, note: hearts === 1 ? '1 heart' : `${hearts} hearts`,
    })), 'The most loved artist of the evening');
    this.podium.start(this.ctx, this.step, 'telephoneWinner', 'telephoneLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'work') return this.pageOf(player).done;
    return this.votes.has(player) || !this.votable(player).length;
  }

  presence(player: Player) {
    super.presence(player);
    if (this.phase === 'book') this.ctx.push();
  }

  private stream = (data: TelephoneStream) => this.ctx.stream(data);

  private work(player: Player, action: string, value: unknown) {
    const book = this.bookOf(player);
    const page = last(book.pages);
    if (page.done) {
      if (action === 'throw') this.throwBall(player, value);
      return;
    }
    const [first] = book.pages;
    if (!first.done) {
      if (action !== 'choose') return;
      const own = typed(value, TEXT_MAX);
      const text = own || (Number.isInteger(value) && book.options[value as number]);
      if (!text) return;
      Object.assign(first, { text, done: true, author: own ? player : undefined });
      this.ctx.push();
    } else if (page.kind === 'drawing') {
      if (action === 'draw') {
        const before = page.strokes.length;
        editDrawing(page.strokes, value);
        if (page.strokes.length !== before) this.stream({ ink: player.id, lines: page.strokes.length });
      } else if (action === 'finish') {
        if (!page.strokes.length) {
          this.ctx.reject(player, 'The paper is still white. The next person will need more than that.');
          return;
        }
        page.done = true;
        this.submitted();
      }
    } else if (action === 'write') {
      page.text = typed(value, TEXT_MAX);
      if (!page.text) return;
      page.done = true;
      this.submitted();
    }
  }

  /** Those who are done may throw paper at those who are not. */
  private throwBall(player: Player, value: unknown) {
    const target = this.ctx.players.find((p) => p.id === value);
    const now = this.ctx.clock.now();
    if (!target || this.isDone(target) || now - (this.lastThrow.get(player) ?? 0) < THROW_MS) return;
    this.lastThrow.set(player, now);
    this.ctx.sfx('crumple');
    this.stream({ ball: [player.id, target.id] });
  }

  private react(player: Player, value: unknown) {
    const kind = value as Reaction;
    const now = this.ctx.clock.now();
    if (!REACTIONS.includes(kind) || now - (this.lastReaction.get(player) ?? 0) < REACT_MS) return;
    this.lastReaction.set(player, now);
    const at = this.stage === 'shown' ? this.at : this.at - 1;
    const page = this.phase === 'book' ? this.book.pages[at] : undefined;
    if (!page) {
      this.stream({ react: kind, by: player.id });
      return;
    }
    if (page.author && page.author !== player && at > 0) page.hearts.add(`${player.id} ${kind}`);
    this.stream({ react: kind, by: player.id, at, hearts: page.hearts.size });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'work') this.work(player, action, value);
    else if (action === 'react' && this.phase !== 'intro' && this.phase !== 'final') this.react(player, value);
    else if (action === 'next' && this.phase === 'book' && this.stage === 'shown') {
      if (player === this.turner && this.ctx.clock.now() - this.shownAt >= LOOK_MS) this.turn();
    } else if (action === 'vote' && this.stage === 'vote' && this.phase === 'verdict' && !this.votes.has(player)) {
      const page = this.votable(player).find((p) => this.book.pages.indexOf(p) === value);
      if (!page) return;
      this.votes.set(player, page);
      this.submitted();
    }
  }

  /** What a virtual player writes: sometimes right, mostly not. */
  private guess({ pages }: Book) {
    return Math.random() < 0.4 ? pages[pages.length - 3].text : pick(SENTENCES).id;
  }

  autoplay(player: Player) {
    if (this.phase === 'work') {
      const book = this.bookOf(player);
      const page = last(book.pages);
      if (page.done) {
        const busy = this.ctx.players.filter((p) => !this.isDone(p));
        if (busy.length && Math.random() < 0.1) this.action(player, 'throw', pick(busy).id);
      } else if (!book.pages[0].done) {
        if (Math.random() < 0.2) this.action(player, 'choose', Math.random() < 0.15 ? 'My uncle, but as a lamp' : pick([0, 1, 2]));
      } else if (page.kind === 'text') {
        if (Math.random() < 0.08) this.action(player, 'write', this.guess(book));
      } else if (Math.random() < 0.3) {
        if (page.strokes.length > 12) this.action(player, 'finish', undefined);
        else this.action(player, 'draw', { at: page.strokes.length, add: scribble() });
      }
      return;
    }
    if (this.phase === 'verdict' && this.stage === 'vote' && !this.isDone(player) && Math.random() < 0.25) {
      this.action(player, 'vote', this.book.pages.indexOf(pick(this.votable(player))));
    } else if (this.phase === 'book' && Math.random() < 0.13) this.action(player, 'next', undefined);
    if (Math.random() < 0.12) this.action(player, 'react', pick(REACTIONS));
  }

  devActions(): DevAction[] {
    const { phase } = this;
    if (phase === 'final') return [];
    return [
      ...(phase === 'work' ? [{ id: 'step', label: 'Finish this step' }, { id: 'books', label: 'Open the books' }] : []),
      ...(phase === 'book' ? [{ id: 'verdict', label: 'Finish this book' }] : []),
      ...(phase === 'book' || phase === 'verdict' ? [{ id: 'awards', label: 'Go to the awards' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  private pretend() {
    for (const book of this.books) {
      const page = last(book.pages);
      if (!book.pages[0].done) Object.assign(book.pages[0], { text: book.options[0], done: true });
      if (page.kind === 'text') page.text ||= this.guess(book);
      else while (page.strokes.length < 8) page.strokes.push(scribble());
      page.done = true;
    }
  }

  dev(action: string, player?: Player) {
    this.stop();
    if (action === 'step') {
      this.pretend();
      this.endStep();
    } else if (action === 'books') {
      const { round } = this;
      while (this.phase === 'work' && this.round === round) {
        this.pretend();
        this.endStep();
      }
    } else if (action === 'verdict') {
      this.at = this.book.pages.length;
      this.compare();
    } else if (action === 'awards') this.startAwards();
    else if (player) this.showFinal(player);
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'award';
  }

  private scene() {
    if (this.phase === 'work') return `work-${this.round}-${this.number}`;
    if (this.phase === 'book' || this.phase === 'verdict') return `${this.phase}-${this.round}-${this.current}`;
    return this.phase === 'award' ? `award-${this.current}` : this.phase;
  }

  private pageView(page: Page, at: number, shown: boolean): PageView {
    const { kind, author, asleep, text, strokes } = page;
    return {
      at, kind, author: author?.id, asleep: asleep?.id, hearts: heartsOf(page),
      ...(shown && (kind === 'text' ? { text } : { strokes })),
    };
  }

  private bookTv(): TelephoneTv['book'] {
    if (this.phase !== 'book' && this.phase !== 'verdict') return undefined;
    const { pages, owner } = this.book;
    const views = pages.map((p, i) => this.pageView(p, i, this.phase === 'verdict' || i < this.at || this.stage === 'shown'));
    return {
      number: this.current + 1, count: this.books.length, owner: owner.id, turner: this.turner.id, of: pages.length,
      pages: this.phase === 'verdict' ? views : views.slice(Math.max(0, this.at - 1), this.at + 1),
    };
  }

  private verdictTv(): TelephoneTv['verdict'] {
    if (this.phase !== 'verdict') return undefined;
    const { pages } = this.book;
    const { golden } = this;
    return {
      kind: this.stage === 'compare' ? undefined : verdictOf(scoreOf(this.book)),
      first: pages[0].text, last: last(pages).text,
      voted: [...this.votes.keys()].map((p) => p.id),
      ...(this.stage === 'gold' && golden && { gold: pages.indexOf(golden), votes: golden.gold }),
    };
  }

  private awardTv(): TelephoneTv['award'] {
    if (this.phase !== 'award') return undefined;
    const { kind, player, book, page } = this.awards[this.current];
    if (this.stage !== 'shown') return { kind };
    const at = book.pages.indexOf(page);
    return {
      kind, player: player.id, hearts: heartsOf(page),
      ...(kind === 'lost' && { first: book.pages[0].text, last: page.text }),
      ...(kind === 'clear' && { first: book.pages[at - 1].text, last: book.pages[at + 1].text, strokes: page.strokes }),
      ...(kind === 'caption' && { text: page.text, strokes: book.pages[at - 1].strokes }),
      ...(kind === 'drawing' && { first: book.pages[at - 1].text, strokes: page.strokes }),
    };
  }

  tvView(): SceneView<TelephoneTv> {
    const working = this.phase === 'work';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        stage: working || this.phase === 'intro' || this.phase === 'final' ? undefined : this.stage,
        round: this.round + 1, rounds: this.plan.rounds, step: this.number, steps: this.plan.steps,
        desks: working ? this.ctx.players.map((p) => ({ id: p.id, done: this.isDone(p), lines: this.pageOf(p).strokes.length })) : [],
        book: this.bookTv(),
        verdict: this.verdictTv(),
        award: this.awardTv(),
        ...this.podium?.tv(),
      },
    };
  }

  /** Not who made the page before, because that would spoil the end. */
  private workPhone(player: Player): { scene: string; data: Partial<TelephonePhone> } {
    const book = this.bookOf(player);
    const [first] = book.pages;
    const page = last(book.pages);
    const before = book.pages[book.pages.length - 2];
    const at = `${this.round}-${this.number}`;
    if (!first.done) return { scene: `choose-${at}`, data: { options: book.options } };
    if (page.done) {
      const busy = this.ctx.players.filter((p) => !this.isDone(p)).map((p) => p.id);
      return { scene: `wait-${at}`, data: { strokes: page.strokes, wrote: page.text || undefined, busy } };
    }
    if (page.kind === 'drawing') return { scene: `draw-${at}`, data: { sentence: before.text, strokes: page.strokes } };
    return { scene: `describe-${at}`, data: { look: before.strokes, back: book.owner === player } };
  }

  private bookPhone(player: Player): TelephonePhone['book'] {
    if (this.phase !== 'book') return undefined;
    const { pages, owner } = this.book;
    const page = pages[this.at];
    return {
      owner: owner.id, turner: this.turner.id, at: this.at, of: pages.length, kind: page?.kind, author: page?.author?.id,
      mine: this.at > 0 && page?.author === player,
      given: page ? REACTIONS.filter((kind) => page.hearts.has(`${player.id} ${kind}`)) : [],
    };
  }

  private votePhone(player: Player): TelephonePhone['vote'] {
    if (this.phase !== 'verdict' || this.stage === 'compare') return undefined;
    const { pages } = this.book;
    const vote = this.votes.get(player);
    return {
      options: this.votable(player).map((p) => ({ at: pages.indexOf(p), kind: p.kind, author: p.author!.id, text: p.text || undefined })),
      given: vote && pages.indexOf(vote),
    };
  }

  playerView(player: Player): SceneView<TelephonePhone> {
    const work = this.phase === 'work' ? this.workPhone(player) : undefined;
    return {
      scene: work?.scene ?? this.scene(),
      timer: this.timer(),
      data: {
        stage: work || this.phase === 'intro' || this.phase === 'final' ? undefined : this.stage,
        step: this.number, steps: this.plan.steps,
        options: [], strokes: [], busy: [], back: false,
        ...work?.data,
        book: this.bookPhone(player),
        vote: this.votePhone(player),
        ...this.podium?.phone(player),
      },
    };
  }
}

const linesOf = (sentences: Sentence[]) => [...sentences.map((s) => s.id), ...SPARE_TEXTS];

export const telephone: GameDefinition<Sentence[]> = {
  id: 'telephone',
  name: 'Doodle Telephone',
  tagline: 'It made sense when it started.',
  inspiredBy: 'Telestrations',
  min: 3,
  max: MAX_PLAYERS,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'draw', 'words'],
  intro: 'telephoneIntro',
  lines: linesOf(SENTENCES),
  prepare() {
    const content = pickUnused('telephone', SENTENCES, MOST_SENTENCES);
    return { content, lines: linesOf(content) };
  },
  create: (ctx, content) => new TelephoneGame(ctx, [...content]),
};
