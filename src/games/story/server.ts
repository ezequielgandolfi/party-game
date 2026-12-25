import { Ballot, type Candidate } from '../../server/ballot.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { TEMPLATES, type Gap, type Template } from './templates.ts';
import {
  ANSWER_MAX, HINTS, SPOKEN,
  type CoverView, type GapKind, type LineView, type PartView, type SettingId, type StoryPhone, type StoryTv, type TaleStage,
} from './view.ts';

const ROUNDS = 2;
const MOST_STORIES = 4;
const PART_POINTS = 300;
const GOLD = 200;
const SILVER = 100;
const FAVOURITE = 500;
const WRITE_MS = 90_000;
const VOTE_MS = 40_000;
/** The reader gets a head start, so the room hears a part before it can read it. */
const HEAD_START_MS = 1300;
const PER_LETTER_MS = 75;
const READ_MS = 8000;
const MOST_LINES = 6;
const LINES_EACH = 2;

const storiesFor = (players: number) => (players <= 5 ? 3 : MOST_STORIES);
/** With 3 players, everybody knows a third of each story, so Norbert adds more. */
const surprisesFor = (players: number) => (players === 3 ? 2 : 1);

const OPENING: Record<SettingId, Sfx> = {
  bus: 'tram', space: 'warp', wedding: 'organ', detective: 'door', football: 'applause', hotel: 'ghost',
  kitchen: 'chop', pirates: 'whoosh', castle: 'start', camp: 'rattle', farm: 'baa', beach: 'whoosh',
};
const SOUNDS: Record<GapKind, Sfx> = {
  who: 'pop', with: 'pop', where: 'door', thing: 'coin', do: 'rattle', say: 'ding', reply: 'ding', wrong: 'crash', news: 'paper', end: 'stamp',
};

interface Part {
  gap: Gap;
  /** Norbert, if it's missing. */
  author?: Player;
  answer?: string;
  laughs: Set<Player>;
}

interface Tale {
  template: Template;
  parts: Part[];
  reader: Player;
  best: boolean;
}

interface Line extends Candidate {
  tale: Tale;
  part: Part;
}

/** Gives the parts to the players, equally, and never two in a row of one story to the same person. */
function assign(tales: Tale[], players: Player[]) {
  const load = new Map<Player, number>();
  for (let attempt = 0; attempt < 200; attempt++) {
    players.forEach((p) => load.set(p, p.junior ? 1 : 0));
    for (const { parts } of tales) {
      parts.forEach((part, i) => {
        if (part.answer) return;
        const allowed = players.filter((p) => p !== parts[i - 1]?.author);
        const least = Math.min(...allowed.map((p) => load.get(p)!));
        part.author = pick(allowed.filter((p) => load.get(p) === least));
        load.set(part.author, least + 1);
      });
    }
    if (Math.max(...load.values()) - Math.min(...load.values()) <= 1) return;
  }
}

/** Two stories in the same setting should not come in the same round. */
function spread(templates: Template[], perRound: number) {
  const left = [...templates];
  const out: Template[] = [];
  while (left.length) {
    const arts = out.slice(out.length - (out.length % perRound)).map((t) => t.art);
    const at = Math.max(0, left.findIndex((t) => !arts.includes(t.art)));
    out.push(...left.splice(at, 1));
  }
  return out;
}

class StoryGame extends TimedGame implements Game {
  private phase: 'intro' | 'write' | 'tale' | 'vote' | 'best' | 'lines' | 'award' | 'scores' | 'shelf' | 'final' = 'intro';
  private stage: TaleStage | 'ask' | 'count' | 'line' | 'author' = 'ask';
  private round = -1;
  private readonly templates: Template[];
  private readonly readers: Player[];
  private tales: Tale[] = [];
  private shelf: Tale[] = [];
  private tasks = new Map<Player, Part[]>();
  private written = new Map<Player, number>();
  private current = 0;
  private at = -1;
  private ballot?: Ballot<Candidate>;
  private lines: Line[] = [];
  private favourites: Line[] = [];
  private scores: Scoreboard;

  constructor(ctx: GameContext, content: Template[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.readers = shuffle(ctx.players);
    const perRound = storiesFor(ctx.players.length);
    this.templates = spread(content.slice(0, ROUNDS * perRound), perRound);
  }

  private get multiplier() {
    return this.round + 1;
  }

  private get tale(): Tale | undefined {
    return this.tales[this.current];
  }

  private get part(): Part | undefined {
    return this.tale?.parts[this.at];
  }

  private get winner() {
    return this.tales.find((t) => t.best);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('storyIntro');
    this.step.hold(() => this.startWriting());
  }

  private startWriting() {
    this.round++;
    this.phase = 'write';
    this.stage = 'ask';
    this.scores.newRound();
    const { players } = this.ctx;
    const count = storiesFor(players.length);
    const templates = this.templates.slice(this.round * count, (this.round + 1) * count);
    markUsed('story', templates);
    this.tales = templates.map((template) => {
      const surprises = shuffle(template.gaps.map((_, i) => i));
      const first = surprises[0];
      const own = [first, surprises.find((i) => Math.abs(i - first) > 1)!].slice(0, surprisesFor(players.length));
      const parts = template.gaps.map((gap, i): Part => ({ gap, laughs: new Set(), answer: own.includes(i) ? pick(gap.answers) : undefined }));
      return { template, parts, reader: this.nextReader(), best: false };
    });
    assign(this.tales, players);
    this.shelf.push(...this.tales);
    const parts = this.tales.flatMap((t) => t.parts);
    for (const p of players) {
      this.tasks.set(p, shuffle(parts.filter((part) => part.author === p)));
      this.written.set(p, 0);
    }
    this.ctx.music('think');
    this.ctx.sfx('paper');
    this.collect(WRITE_MS + this.ctx.say(this.round ? 'storyDouble' : 'storyWrite'), () => this.startTales());
  }

  /** Everybody reads equally often, as long as they are here. */
  private nextReader() {
    const at = Math.max(0, this.readers.findIndex((p) => p.connected));
    const [reader] = this.readers.splice(at, 1);
    this.readers.push(reader);
    return reader;
  }

  private startTales() {
    this.stop();
    for (const part of this.tales.flatMap((t) => t.parts)) {
      if (part.answer) continue;
      part.author = undefined;
      part.answer = pick(part.gap.answers);
    }
    this.current = -1;
    this.nextTale();
  }

  private nextTale() {
    this.stop();
    this.current++;
    this.at = -1;
    const { tale } = this;
    if (!tale) {
      this.startVote();
      return;
    }
    if (!tale.reader.connected) tale.reader = this.nextReader();
    this.phase = 'tale';
    this.stage = 'cover';
    this.ctx.music('none');
    this.ctx.sfx(OPENING[tale.template.art]);
    this.ctx.buzz(tale.reader, 300);
    this.ctx.say('storyReader', nameOf(tale.reader));
    this.step.after(this.ctx.say({ text: `${tale.template.title}.` }) + 900, () => this.nextPart());
    this.ctx.push();
  }

  private nextPart() {
    this.stop();
    this.at++;
    const { part } = this;
    if (!part) {
      this.endTale();
      return;
    }
    this.stage = 'norbert';
    if (this.at % 2 === 0) this.ctx.sfx('paper');
    this.step.after(this.ctx.say({ text: part.gap.text }) + 200, () => {
      this.stage = 'reading';
      this.ctx.buzz(this.tale!.reader, 100);
      this.step.after(HEAD_START_MS, () => this.showPart(part));
      this.ctx.push();
    });
    this.ctx.push();
  }

  private showPart(part: Part) {
    this.stage = 'shown';
    this.ctx.sfx(SOUNDS[part.gap.kind]);
    this.step.after(READ_MS + part.answer!.length * PER_LETTER_MS, () => this.nextPart());
    this.ctx.push();
  }

  private endTale() {
    this.stage = 'end';
    this.ctx.sfx('applause');
    this.step.after(Math.max(4000, this.ctx.say('storyEnd') + 1200), () => this.nextTale());
    this.ctx.push();
  }

  private startVote() {
    this.phase = 'vote';
    this.stage = 'ask';
    this.current = 0;
    this.ballot = new Ballot<Candidate>(this.tales.map((t, id) => ({ id, text: t.template.title, authors: [] })), [2, 1], this.ctx.players);
    this.ctx.music('calm');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('storyVote'), () => this.count(() => this.showBest()));
  }

  private count(next: () => void) {
    this.stop();
    this.stage = 'count';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(2200, next);
    this.ctx.push();
  }

  private laughsOf = (tale: Tale) => tale.parts.reduce((sum, p) => sum + p.laughs.size, 0);

  private showBest(chosen?: Tale) {
    this.stop();
    const best = this.ballot!.best().map((o) => this.tales[o.id]);
    const winner = chosen ?? shuffle(best.length ? best : this.tales).sort((a, b) => this.laughsOf(b) - this.laughsOf(a))[0];
    winner.best = true;
    this.phase = 'best';
    for (const part of winner.parts) if (part.author) this.scores.award(part.author, PART_POINTS * this.multiplier);
    if (!chosen && best.length !== 1) this.ctx.say('storyTie');
    this.ctx.sfx('fanfare');
    this.ctx.say('storyBest');
    this.step.after(Math.max(9000, this.ctx.say({ text: `${winner.template.title}.` }) + 5000), () => this.startLines());
    this.ctx.push();
  }

  /** The parts that people laughed about most, but not only from one person. */
  private pickLines() {
    const all = this.tales.flatMap((tale) => tale.parts.map((part) => ({ tale, part, rank: part.laughs.size + (tale.best ? 0.5 : 0) + Math.random() * 0.4 - (part.author ? 0 : 1) })));
    const each = new Map<Player | undefined, number>();
    const chosen: { tale: Tale; part: Part }[] = [];
    for (const item of all.sort((a, b) => b.rank - a.rank)) {
      const used = each.get(item.part.author) ?? 0;
      if (chosen.length === MOST_LINES || used === (item.part.author ? LINES_EACH : 1)) continue;
      each.set(item.part.author, used + 1);
      chosen.push(item);
    }
    return shuffle(chosen).map(({ tale, part }, id): Line => ({ id, text: part.answer!, authors: part.author ? [part.author] : [], tale, part }));
  }

  private startLines() {
    this.phase = 'lines';
    this.stage = 'ask';
    this.lines = this.pickLines();
    this.favourites = [];
    this.ballot = new Ballot<Candidate>(this.lines, [GOLD * this.multiplier, SILVER * this.multiplier], this.ctx.players);
    this.ctx.music('calm');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('storyLine'), () => this.count(() => this.showLine()));
  }

  private showLine() {
    this.stop();
    const { lines } = this;
    const best = this.ballot!.best().map((o) => lines[o.id]);
    const from = best.length ? best : lines;
    const laughs = Math.max(...from.map((l) => l.part.laughs.size));
    this.favourites = from.filter((l) => l.part.laughs.size === laughs).slice(0, best.length ? 2 : 1);
    this.phase = 'award';
    this.stage = 'line';
    this.ctx.sfx('truth');
    this.step.after(4500, () => this.showAuthor());
    this.ctx.push();
  }

  private pointsOf = (line: Line) => this.ballot!.points(line) + (this.favourites.includes(line) ? FAVOURITE * this.multiplier : 0);

  private showAuthor() {
    this.stage = 'author';
    for (const line of this.lines) if (line.part.author) this.scores.award(line.part.author, this.pointsOf(line));
    const authors = [...new Set(this.favourites.flatMap((l) => l.authors))];
    this.ctx.sfx(authors.length ? 'applause' : 'trombone');
    const spoken = authors.length ? this.ctx.say('storyAuthor', ...authors.map(nameOf)) : this.ctx.say('storyMine');
    this.step.after(Math.max(7000, spoken + 2500), () => (this.round + 1 < ROUNDS ? this.showScores() : this.showShelf()));
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('storyScores') + 1500), () => this.startWriting());
    this.ctx.push();
  }

  private showShelf() {
    this.phase = 'shelf';
    this.ctx.sfx('door');
    this.step.after(Math.max(7000, this.ctx.say('storyShelf') + 2500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'storyWinner', 'storyLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'write') return this.written.get(player)! >= this.tasks.get(player)!.length;
    return !this.ballot || this.ballot.isDone(player);
  }

  presence(player: Player) {
    const { tale } = this;
    if (this.phase === 'tale' && tale) {
      if (player !== tale.reader || player.connected) return;
      tale.reader = this.nextReader();
      this.ctx.buzz(tale.reader, 300);
      this.ctx.push();
    } else super.presence(player);
  }

  private write(player: Player, value: unknown, helped = false) {
    const at = this.written.get(player)!;
    const part = this.tasks.get(player)?.[at];
    if (!part || (value as { at?: unknown } | null)?.at !== at) return;
    const answer = helped ? pick(part.gap.answers) : this.tidy(part, (value as { text?: unknown }).text);
    if (!answer) return;
    part.answer = answer;
    if (helped) part.author = undefined;
    this.written.set(player, at + 1);
    this.submitted();
  }

  /** The screens put quotes around spoken parts themselves. */
  private tidy({ gap }: Part, text: unknown) {
    const answer = typed(text, ANSWER_MAX);
    return SPOKEN.includes(gap.kind) ? answer.replace(/^["“”]+|["“”]+$/g, '').trim() : answer;
  }

  /** The last part that everybody could hear. */
  private get heard(): Part | undefined {
    return this.stage === 'shown' || this.stage === 'end' ? this.part ?? this.tale?.parts[this.at - 1] : this.tale?.parts[this.at - 1];
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'write') {
      if (action === 'write') this.write(player, value);
      else if (action === 'suggest') this.write(player, value, true);
    } else if (this.phase === 'tale') {
      const { heard } = this;
      if (action === 'next' && player === this.tale!.reader && this.stage === 'shown') this.nextPart();
      else if (action === 'laugh' && heard && heard.author !== player && !heard.laughs.has(player)) {
        heard.laughs.add(player);
        this.ctx.push();
      }
    } else if ((this.phase === 'vote' || this.phase === 'lines') && action === 'vote' && this.stage === 'ask') {
      if (this.ballot!.vote(player, value)) this.submitted();
    }
  }

  autoplay(player: Player) {
    if (this.phase === 'write') {
      const at = this.written.get(player)!;
      const part = this.tasks.get(player)?.[at];
      if (part && Math.random() < 0.12) this.action(player, 'write', { at, text: pick(part.gap.answers) });
    } else if (this.phase === 'tale') {
      if (this.stage === 'shown' && Math.random() < 0.25) this.action(player, 'next', undefined);
      if (Math.random() < 0.08) this.action(player, 'laugh', undefined);
    } else if ((this.phase === 'vote' || this.phase === 'lines') && !this.isDone(player) && Math.random() < 0.2) {
      const free = shuffle(this.ballot!.phone(player).options.filter((o) => !o.mine).map((o) => o.id));
      this.action(player, 'vote', free.slice(0, this.ballot!.medalsOf(player)));
    }
  }

  devActions(): DevAction[] {
    const { phase } = this;
    if (phase === 'final') return [];
    return [
      ...(phase === 'write' ? [{ id: 'tales', label: 'Finish the writing' }] : []),
      ...(phase === 'tale' ? [{ id: 'end', label: 'Finish this story' }, { id: 'vote', label: 'Go to the vote' }] : []),
      ...(phase === 'vote' ? [{ id: 'best', label: 'Choose a story' }] : []),
      ...(phase === 'lines' ? [{ id: 'line', label: 'Gets the favourite line', player: true }] : []),
      ...(phase === 'award' || phase === 'best' || phase === 'scores' ? [{ id: 'shelf', label: 'Show the shelf' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    this.stop();
    this.ctx.music('none');
    if (action === 'tales') this.startTales();
    else if (action === 'vote') this.startVote();
    else if (action === 'best') this.showBest(pick(this.tales));
    else if (action === 'shelf') this.showShelf();
    else if (action === 'end' && this.tale) {
      this.at = this.tale.parts.length;
      this.endTale();
    } else if (action === 'line' && player) {
      const own = this.lines.find((l) => l.part.author === player) ?? this.lines[0];
      this.phase = 'award';
      this.favourites = [own];
      this.showAuthor();
    } else if (player) {
      this.scores.fakeRound(player, 1000);
      this.scores.putFirst(player, 100);
      this.showFinal();
    }
  }

  canSkip() {
    return ['intro', 'scores', 'shelf'].includes(this.phase);
  }

  private scene() {
    if (this.phase === 'tale') return `tale-${this.round}-${this.current}`;
    return ['intro', 'shelf', 'final'].includes(this.phase) ? this.phase : `${this.phase}-${this.round}`;
  }

  private partView(part: Part, shown: boolean): PartView {
    const { kind, text } = part.gap;
    return { kind, text, answer: shown ? part.answer : undefined, laughs: shown ? part.laughs.size : 0 };
  }

  private coverView({ template, parts, best }: Tale): CoverView {
    const favourite = [...parts].sort((a, b) => b.laughs.size - a.laughs.size)[0];
    return { title: template.title, art: template.art, line: favourite.answer ?? '', best };
  }

  private bestView(): StoryTv['best'] {
    const tale = this.phase === 'best' ? this.winner : undefined;
    if (!tale) return undefined;
    const option = this.ballot!.options[this.tales.indexOf(tale)];
    return {
      ...this.coverView(tale),
      credits: tale.parts.map(({ gap, answer, author }) => ({ kind: gap.kind, text: gap.text, answer: answer!, author: author?.id })),
      gold: this.ballot!.givers(option).length,
      silver: this.ballot!.givers(option, 1).length,
      points: PART_POINTS * this.multiplier,
    };
  }

  private lineView(line: Line): LineView {
    const { tale, part } = line;
    return {
      id: line.id, title: tale.template.title, kind: part.gap.kind, text: part.gap.text, answer: part.answer!,
      award: this.phase !== 'award' ? undefined : {
        author: this.stage === 'author' ? part.author?.id : undefined,
        gold: this.ballot!.givers(line).length,
        silver: this.ballot!.givers(line, 1).length,
        points: this.pointsOf(line),
        favourite: this.favourites.includes(line),
      },
    };
  }

  tvView(): SceneView<StoryTv> {
    const { phase, tale } = this;
    const covers = phase === 'shelf' ? this.shelf : phase === 'vote' ? this.tales : [];
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        stage: this.stage,
        round: this.round + 1,
        rounds: ROUNDS,
        multiplier: Math.max(1, this.multiplier),
        done: this.timer() ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        writers: phase === 'write' ? this.ctx.players.map((p) => ({ id: p.id, written: this.written.get(p)!, of: this.tasks.get(p)!.length })) : [],
        books: phase === 'write' ? this.tales.map((t) => ({ written: t.parts.filter((p) => p.answer).length, of: t.parts.length })) : [],
        tale: phase === 'tale' && tale ? {
          number: this.current + 1,
          count: this.tales.length,
          title: tale.template.title,
          art: tale.template.art,
          reader: tale.reader.id,
          of: tale.parts.length,
          parts: tale.parts.slice(0, this.at + 1).map((p, i) => this.partView(p, i < this.at || this.stage === 'shown')),
        } : undefined,
        covers: covers.map((t) => this.coverView(t)),
        best: this.bestView(),
        lines: phase === 'lines' || phase === 'award' ? this.lines.map((l) => this.lineView(l)) : [],
      },
    };
  }

  playerView(player: Player): SceneView<StoryPhone> {
    const { phase, tale } = this;
    const tasks = this.tasks.get(player) ?? [];
    const at = this.written.get(player) ?? 0;
    const task = phase === 'write' ? tasks[at] : undefined;
    const voting = phase === 'vote' || phase === 'lines';
    const reads = tale?.reader === player;
    const early = this.stage === 'reading' && reads;
    const part = this.part ?? tale?.parts[this.at - 1];
    const { heard } = this;
    const own = this.lines.filter((l) => l.part.author === player);
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        stage: this.stage,
        role: phase === 'tale' ? (reads ? 'reader' : 'listener') : undefined,
        options: [], medals: 0,
        ...(voting ? this.ballot!.phone(player) : {}),
        task: task && { at, of: tasks.length, question: task.gap.question, hint: HINTS[task.gap.kind], kind: task.gap.kind },
        written: phase === 'write' ? tasks.slice(0, at).map((p) => p.answer!) : [],
        tale: phase === 'tale' && tale ? {
          title: tale.template.title,
          reader: tale.reader.id,
          part: part && this.partView(part, early || this.stage === 'shown' || this.stage === 'end'),
          heard: !!heard,
          own: heard?.author === player,
          laughed: !!heard?.laughs.has(player),
          last: this.at >= tale.parts.length - 1,
        } : undefined,
        won: phase === 'best' ? this.partsWon(player) : phase === 'award' && this.stage === 'author'
          ? { parts: own.filter((l) => this.favourites.includes(l)).length, points: own.reduce((sum, l) => sum + this.pointsOf(l), 0) } : undefined,
      },
    };
  }

  private partsWon(player: Player) {
    const parts = this.winner!.parts.filter((p) => p.author === player).length;
    return { parts, points: parts * PART_POINTS * this.multiplier };
  }
}

const linesOf = (templates: Template[]) => templates.flatMap((t) => [`${t.title}.`, ...t.gaps.map((g) => g.text)]);

export const story: GameDefinition<Template[]> = {
  id: 'story',
  name: 'What Happened Next',
  tagline: 'A story by nobody in particular.',
  inspiredBy: 'Consequences',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'words'],
  intro: 'storyIntro',
  lines: linesOf(TEMPLATES),
  prepare() {
    const content = pickUnused('story', TEMPLATES, ROUNDS * MOST_STORIES);
    return { content, lines: linesOf(content) };
  },
  create: (ctx, content) => new StoryGame(ctx, content),
};
