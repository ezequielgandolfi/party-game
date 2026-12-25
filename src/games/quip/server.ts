import { Ballot, type Candidate } from '../../server/ballot.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { FINALS, type FinalPrompt } from './finals.ts';
import { EMERGENCY, PROMPTS, type Prompt } from './prompts.ts';
import {
  FINAL_LENGTH, MAX_LENGTH, type AnswerView, type BattleKind, type BattleStage,
  type Outcome, type PromptView, type QuipPhone, type QuipTv,
} from './view.ts';

const WRITE_MS = 70_000;
/** For the second prompt of a player. */
const WRITE_MORE_MS = 40_000;
const FINAL_WRITE_MS = 85_000;
const JUDGE_MS = 25_000;
const MEDALS_MS = 45_000;
const COUNT_MS = 2400;
const SLAM_MS = 1900;
/** Shared by the answers of a duel, by votes. */
const DUEL = 1000;
const MEDALS = [400, 200];
const SLAM = 500;
const SLAM_VOTES = 3;
const LANDSLIDE = 0.75;

/** Up to this many players, everybody answers the same prompt. */
const TOGETHER = 4;
const PROMPTS_TOGETHER = 3;
/** From this many players on, the second round has one prompt each, or the game gets too long. */
const CROWDED = 9;
const MOST_PROMPTS = 16;
const ACTS = 2;

interface Entry extends Candidate {
  player: Player;
  borrowed: boolean;
}

interface Battle {
  prompt: Prompt & Partial<FinalPrompt>;
  kind: BattleKind;
  entries: Entry[];
  ballot?: Ballot<Entry>;
}

/** Battles that are written at the same time. */
interface Writing { act: number; battles: Battle[]; final?: boolean }

interface Content { prompts: Prompt[]; final: FinalPrompt }

/** Two prompts each, in a ring. The second round skips a seat, so nobody meets the same opponent again. */
const ring = (players: Player[], skip: number) => players.map((p, i) => [p, players[(i + skip) % players.length]]);

/** One prompt each. With an odd number, one battle has three authors. */
function pairs(players: Player[]) {
  const half = Math.floor(players.length / 2);
  const groups = Array.from({ length: half }, (_, i) => [players[i], players[i + half]]);
  if (players.length % 2) groups[Math.floor(half / 2)].push(players[players.length - 1]);
  return groups;
}

class QuipGame extends TimedGame implements Game {
  private phase: 'intro' | 'write' | 'battle' | 'scores' | 'final' = 'intro';
  private stage: BattleStage = 'prompt';
  private plan: Writing[];
  private at = -1;
  private index = 0;
  /** How many answers are on the stage. */
  private shown = 0;
  private helped = false;
  private scores: Scoreboard;

  constructor(ctx: GameContext, { prompts, final }: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    const { players } = ctx;
    const seats = shuffle(players);
    const left = [...prompts];
    const battle = (authors: Player[], kind: BattleKind, prompt: Battle['prompt'] = left.shift()!): Battle => ({
      prompt, kind,
      entries: shuffle(authors).map((player, id) => ({ id, text: '', authors: [player], player, borrowed: false })),
    });
    const duels = (groups: Player[][]) => shuffle(groups).map((g) => battle(g, 'duel'));
    this.plan = Array.from({ length: ACTS }, (_, act): Writing[] => {
      if (players.length <= TOGETHER) {
        return Array.from({ length: PROMPTS_TOGETHER }, () => ({ act, battles: [battle(players, 'group')] }));
      }
      return [{ act, battles: duels(act && players.length >= CROWDED ? pairs(seats) : ring(seats, act + 1)) }];
    }).flat();
    this.plan.push({ act: ACTS, battles: [battle(players, 'group', final)], final: true });
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('quipIntro');
    this.step.hold(() => this.nextWriting());
  }

  private get writing(): Writing | undefined {
    return this.plan[this.at];
  }

  private get battle() {
    return this.writing!.battles[this.index];
  }

  private get multiplier() {
    return this.writing?.act ? 2 : 1;
  }

  private entriesOf = (player: Player) => (this.writing?.battles ?? []).flatMap((battle) =>
    battle.entries.filter((e) => e.player === player).map((entry) => ({ battle, entry })));

  private nextWriting() {
    this.stop();
    const before = this.writing?.act;
    this.at++;
    const { writing } = this;
    if (!writing) {
      this.showFinal();
      return;
    }
    const { battles, final } = writing;
    this.phase = 'write';
    this.index = 0;
    this.helped = false;
    if (writing.act !== before) this.scores.newRound();
    if (final) markUsed('quip-final', [battles[0].prompt]);
    else markUsed('quip', battles.map((b) => b.prompt));
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    for (const p of this.ctx.players) this.ctx.buzz(p, 200);
    const doubled = writing.act === 1 && before === 0;
    const line = final ? 'quipFinal' : doubled ? 'quipDouble' : battles[0].kind === 'duel' ? 'quipWrite' : 'quipPrompt';
    const spoken = battles[0].kind === 'duel' ? this.ctx.say(line) : this.ctx.say(line, { text: battles[0].prompt.id });
    const most = Math.max(...this.ctx.players.map((p) => this.entriesOf(p).length));
    this.collect(spoken + (final ? FINAL_WRITE_MS : WRITE_MS + WRITE_MORE_MS * (most - 1)), () => this.closeWriting());
  }

  /** One of the prompt's own answers, or something that fits nowhere and therefore everywhere. */
  private borrow({ prompt, entries }: Battle, entry: Entry) {
    const taken = entries.map((e) => e.text);
    entry.text = [...shuffle(prompt.safe), ...shuffle(EMERGENCY)].find((text) => !taken.includes(text))!;
    entry.borrowed = true;
  }

  private closeWriting() {
    for (const battle of this.writing!.battles) for (const e of battle.entries) if (!e.text) this.borrow(battle, e);
    this.index = -1;
    this.nextBattle();
  }

  private nextBattle() {
    this.stop();
    this.index++;
    const { battle, writing } = this;
    if (!battle) {
      const next = this.plan[this.at + 1];
      if (next && next.act !== writing!.act) this.showScores();
      else this.nextWriting();
      return;
    }
    this.phase = 'battle';
    this.stage = 'prompt';
    this.shown = 0;
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    const spoken = battle.kind === 'duel' ? this.ctx.say('quipNext', { text: battle.prompt.id }) : this.ctx.say('quipShow');
    this.step.after(Math.max(2500, spoken + 300), () => this.showAnswer());
    this.ctx.push();
  }

  private showAnswer() {
    const { battle } = this;
    this.stage = 'answers';
    const entry = battle.entries[this.shown++];
    this.ctx.sfx(battle.kind === 'duel' && this.shown === 1 ? 'whoosh' : 'pop');
    const readMs = 1000 + entry.text.length * (battle.kind === 'duel' ? 35 : 22);
    this.step.after(readMs, () => (this.shown < battle.entries.length ? this.showAnswer() : this.openVote()));
    this.ctx.push();
  }

  private openBallot(battle: Battle) {
    const { players } = this.ctx;
    const duel = battle.kind === 'duel';
    const values = duel || players.length === 3 ? MEDALS.slice(0, 1) : MEDALS;
    const judges = duel ? players.filter((p) => !battle.entries.some((e) => e.player === p)) : players;
    battle.ballot = new Ballot(battle.entries, values, judges);
  }

  private openVote() {
    const { battle } = this;
    const duel = battle.kind === 'duel';
    this.openBallot(battle);
    this.stage = 'vote';
    this.ctx.music('tense');
    this.ctx.sfx('ding');
    const spoken = this.index ? 0 : this.ctx.say(duel ? 'quipJudge' : 'quipMedals');
    this.collect(spoken + (duel ? JUDGE_MS : MEDALS_MS), () => this.count(), !duel);
    // The judges may have left before this began.
    this.advance();
  }

  private count() {
    this.stop();
    this.stage = 'count';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(COUNT_MS, () => (this.slammed(this.battle) ? this.showSlam() : this.showResult()));
    this.ctx.push();
  }

  private showSlam() {
    this.stage = 'slam';
    this.ctx.sfx('boom');
    this.step.after(SLAM_MS, () => this.showResult());
    this.ctx.push();
  }

  /** Every first vote for the same answer. Its author, who could not, does not count against it. */
  private slammed({ entries, ballot }: Battle) {
    const loved = entries.filter((e) => ballot!.givers(e).length >= SLAM_VOTES);
    return loved.find((e) => entries.every((o) => o === e || ballot!.givers(o).every((p) => p === e.player)));
  }

  private share({ entries, ballot }: Battle, entry: Entry) {
    const all = entries.reduce((sum, e) => sum + ballot!.givers(e).length, 0);
    return all ? ballot!.givers(entry).length / all : 0;
  }

  private points(battle: Battle, entry: Entry) {
    const base = battle.kind === 'duel' ? DUEL * this.share(battle, entry) : battle.ballot!.points(entry);
    const bonus = this.slammed(battle) === entry ? SLAM : 0;
    return Math.round(((base + bonus) * this.multiplier) / (entry.borrowed ? 20 : 10)) * 10;
  }

  private outcome(battle: Battle): Outcome {
    const best = battle.ballot!.best();
    if (!best.length) return 'nobody';
    if (best.length > 1) return 'tie';
    if (best[0].borrowed) return 'robotWin';
    if (this.slammed(battle)) return 'slam';
    if (battle.kind === 'duel' && battle.entries.some((e) => e.borrowed)) return 'robotLost';
    return this.share(battle, best[0]) >= LANDSLIDE ? 'landslide' : 'win';
  }

  private announce(battle: Battle, outcome: Outcome) {
    const name = nameOf(battle.ballot!.best()[0]?.player ?? battle.entries[0].player);
    switch (outcome) {
      case 'nobody': return this.ctx.say('quipNobody');
      case 'tie': return this.ctx.say('quipTie');
      case 'robotWin': return this.ctx.say('quipRobotWin');
      case 'robotLost': return this.ctx.say('quipRobotLost');
      case 'slam': return this.ctx.say('quipSlam', name);
      case 'landslide': return this.ctx.say('quipLandslide', name);
      case 'win': return this.ctx.say('quipWin', name);
    }
  }

  private showResult() {
    const { battle } = this;
    const outcome = this.outcome(battle);
    this.stage = 'result';
    for (const e of battle.entries) this.scores.award(e.player, this.points(battle, e));
    this.ctx.sfx(outcome === 'nobody' ? 'trombone' : outcome === 'robotWin' ? 'boo' : 'applause');
    const readMs = battle.kind === 'duel' ? 5000 : 6000 + battle.entries.length * 400;
    this.step.after(Math.max(readMs, this.announce(battle, outcome) + 1500), () => this.nextBattle());
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('quipScores') + 1500), () => this.nextWriting());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'quipWinner', 'quipLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'write') return this.entriesOf(player).every((o) => o.entry.text);
    return this.battle.ballot?.isDone(player) ?? true;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'write') {
      const next = this.entriesOf(player).find((o) => !o.entry.text);
      if (!next) return;
      if (action === 'write') {
        next.entry.text = typed(value, this.maxlength);
        if (next.entry.text) this.submitted();
      } else if (action === 'suggest') {
        this.borrow(next.battle, next.entry);
        if (!this.helped && !this.ctx.talking()) {
          this.helped = true;
          this.ctx.say('quipHelp');
        }
        this.submitted();
      }
    } else if (this.phase === 'battle' && this.stage === 'vote' && action === 'vote') {
      if (this.battle.ballot!.vote(player, value)) this.submitted();
    }
  }

  private get maxlength() {
    return this.writing?.final ? FINAL_LENGTH : MAX_LENGTH;
  }

  autoplay(player: Player) {
    if (this.phase === 'write') {
      const next = this.entriesOf(player).find((o) => !o.entry.text);
      if (!next || Math.random() > 0.06) return;
      if (Math.random() < 0.12) this.action(player, 'suggest', undefined);
      else this.action(player, 'write', pick([...next.battle.prompt.safe, ...EMERGENCY]));
    } else if (this.phase === 'battle' && this.stage === 'vote' && !this.isDone(player) && Math.random() < 0.25) {
      const { ballot, entries } = this.battle;
      const liked = shuffle(entries.filter((e) => e.player !== player));
      if (Math.random() < 0.5) liked.sort((a, b) => a.id - b.id);
      this.action(player, 'vote', liked.slice(0, ballot!.medalsOf(player)).map((e) => e.id));
    }
  }

  private get undecided() {
    return this.phase === 'battle' && ['prompt', 'answers', 'vote'].includes(this.stage);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'write' ? [{ id: 'write', label: 'Finish all answers' }] : []),
      ...(this.undecided
        ? [{ id: 'battle', label: 'Gets every vote', player: true }, { id: 'nobody', label: 'Nobody votes' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'write' && this.phase === 'write') {
      for (const b of this.writing!.battles) for (const e of b.entries) if (!e.text) e.text = pick(EMERGENCY);
      this.stop();
      this.closeWriting();
    } else if ((action === 'battle' || action === 'nobody') && this.undecided) {
      const { battle } = this;
      const winner = battle.entries.find((e) => e.player === player);
      if (action === 'battle' && !winner) return;
      this.shown = battle.entries.length;
      this.openBallot(battle);
      if (winner) for (const p of this.ctx.players) {
        const liked = [winner, ...battle.entries.filter((e) => e !== winner)].filter((e) => e.player !== p);
        battle.ballot!.vote(p, liked.slice(0, battle.ballot!.medalsOf(p)).map((e) => e.id));
      }
      this.count();
    } else if (action === 'game' && player) {
      this.stop();
      this.scores.fakeRound(player, 2000);
      this.scores.putFirst(player, 100);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private promptView({ prompt }: Battle): PromptView {
    return { text: prompt.id, final: prompt.kind, letters: prompt.letters, panels: prompt.panels };
  }

  private answers(): AnswerView[] {
    if (this.phase !== 'battle') return [];
    const { battle, stage } = this;
    const { ballot, entries } = battle;
    const counted = stage === 'count' || stage === 'slam' || stage === 'result';
    const best = counted ? ballot!.best() : [];
    return entries.slice(0, this.shown).map((e) => ({
      id: e.id,
      text: e.text,
      gold: counted ? ballot!.givers(e).map((p) => p.id) : [],
      silver: counted && battle.kind === 'group' ? ballot!.givers(e, 1).map((p) => p.id) : [],
      ...(stage === 'result' && { author: e.player.id, borrowed: e.borrowed, points: this.points(battle, e) }),
      ...((stage === 'result' || stage === 'slam') && { won: best.includes(e) }),
    }));
  }

  tvView(): SceneView<QuipTv> {
    const { writing, phase, stage } = this;
    const fighting = phase === 'battle';
    const active = phase === 'write' || fighting ? writing : undefined;
    const battle = active && this.battle;
    const { players } = this.ctx;
    return {
      scene: fighting ? `battle-${this.at}-${this.index}` : phase === 'write' ? `write-${this.at}` : phase,
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        act: (writing?.act ?? 0) + 1,
        last: !!writing?.final,
        multiplier: this.multiplier,
        kind: battle?.kind ?? 'group',
        stage: fighting ? stage : undefined,
        prompt: battle && (fighting || battle.kind === 'group') ? this.promptView(battle) : undefined,
        number: this.index + 1,
        of: active?.battles.length ?? 0,
        answers: this.answers(),
        outcome: fighting && stage === 'result' ? this.outcome(battle!) : undefined,
        voters: battle?.ballot ? players.filter((p) => battle.ballot!.medalsOf(p)).map((p) => p.id) : [],
        done: fighting && stage === 'vote'
          ? players.filter((p) => battle!.ballot!.medalsOf(p) && this.isDone(p)).map((p) => p.id) : [],
        sent: phase === 'write'
          ? players.map((p) => ({ id: p.id, count: this.entriesOf(p).filter((o) => o.entry.text).length })) : [],
        each: phase === 'write' ? Math.max(...players.map((p) => this.entriesOf(p).length)) : 0,
      },
    };
  }

  playerView(player: Player): SceneView<QuipPhone> {
    const { phase, stage } = this;
    const fighting = phase === 'battle';
    const own = phase === 'write' ? this.entriesOf(player) : [];
    const written = own.filter((o) => o.entry.text);
    const next = own.find((o) => !o.entry.text);
    const battle = fighting ? this.battle : next?.battle;
    const entry = fighting ? battle!.entries.find((e) => e.player === player) : undefined;
    const voting = fighting && stage === 'vote';
    const result = fighting && stage === 'result';
    const step = result ? 'result' : voting ? 'vote' : 'show';
    return {
      scene: fighting ? `${step}-${this.at}-${this.index}` : phase !== 'write' ? phase
        : next ? `write-${this.at}-${written.length}` : `sent-${this.at}`,
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        ...(voting ? battle!.ballot!.phone(player) : {}),
        kind: battle?.kind ?? 'group',
        prompt: battle && this.promptView(battle),
        number: written.length + 1,
        of: own.length,
        maxlength: this.maxlength,
        written: written.map(({ battle: { prompt }, entry: { text, borrowed } }) => ({ prompt: prompt.id, text, borrowed })),
        mine: !!entry,
        points: result && entry ? this.points(battle!, entry) : undefined,
        won: result && entry ? battle!.ballot!.best().includes(entry) : undefined,
      },
    };
  }
}

export const quip: GameDefinition<Content> = {
  id: 'quip',
  name: 'Quip Battle',
  tagline: 'Be funny. Or be quick.',
  inspiredBy: 'Quiplash',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['words'],
  intro: 'quipIntro',
  lines: [...PROMPTS, ...FINALS].map((p) => p.id),
  prepare() {
    const prompts = pickUnused('quip', PROMPTS, MOST_PROMPTS);
    const [final] = pickUnused('quip-final', FINALS, 1);
    const together = ACTS * PROMPTS_TOGETHER;
    const lines = [...prompts.slice(0, together), final, ...prompts.slice(together)].map((p) => p.id);
    return { content: { prompts, final }, lines };
  },
  create: (ctx, content) => new QuipGame(ctx, content),
};
