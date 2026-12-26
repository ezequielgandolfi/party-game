import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { FLAWS, JOBS, SKILLS } from './content.ts';
import { SKILLS_TO_CHOOSE, type ApplicantView, type HirePhone, type HireStage, type HireTv } from './view.ts';

const CHOOSE_MS = 40_000;
const TALK_MS = 45_000;
const FLAW_AFTER_MS = 15_000;
const DECIDE_MS = 30_000;
const HIRED = 1000;
const FAVOURITE = 500;
const OPTIONS = 4;
const MOST_ROUNDS = 10;
/** From this many players on, only three apply for each job, and the rest are the crowd. */
const CROWD_FROM = 6;
/** Seats after the boss. Everybody applies equally often. */
const SPREAD = [1, 2, 4];

type Item = { id: string; text: string };
interface Content { jobs: Item[]; skills: Item[]; flaws: Item[] }

interface Applicant {
  player: Player;
  options: string[];
  skills?: string[];
  flaw: string;
  flawShown: boolean;
}

class HireGame extends TimedGame implements Game {
  private phase: 'intro' | 'round' | 'scores' | 'final' = 'intro';
  private stage: HireStage = 'choose';
  private bosses: Player[];
  private order: Player[];
  private current = -1;
  private applicants: Applicant[] = [];
  private talker = -1;
  private votes = new Map<Player, Player>();
  private hired?: Player;
  private flawStep?: number;
  private scores: Scoreboard;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.order = shuffle(ctx.players);
    this.bosses = this.order.length === 3 ? [...this.order, ...this.order] : this.order;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('hireIntro');
    this.step.hold(() => this.nextRound());
  }

  private get boss() {
    return this.bosses[this.current];
  }

  private get job() {
    return this.content.jobs[this.current];
  }

  private get crowd() {
    return this.ctx.players.filter((p) => p !== this.boss && !this.applicants.some((a) => a.player === p));
  }

  private nextRound() {
    this.stop();
    this.current++;
    if (!this.boss) {
      this.showFinal();
      return;
    }
    this.phase = 'round';
    this.stage = 'choose';
    this.talker = -1;
    this.votes.clear();
    this.hired = undefined;
    this.scores.newRound();
    const { order, content } = this;
    const at = order.indexOf(this.boss);
    const seats = order.length < CROWD_FROM ? order.slice(1).map((_, i) => i + 1) : SPREAD;
    const dealt = { skills: content.skills.splice(0, OPTIONS * seats.length), flaws: content.flaws.splice(0, seats.length) };
    this.applicants = shuffle(seats.map((s) => order[(at + s) % order.length])).map((player, i) => ({
      player, options: dealt.skills.slice(i * OPTIONS, (i + 1) * OPTIONS).map((s) => s.text), flaw: dealt.flaws[i].text, flawShown: false,
    }));
    markUsed('hire', [this.job]);
    markUsed('hire-skills', dealt.skills);
    markUsed('hire-flaws', dealt.flaws);
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.ctx.say('hireBoss', nameOf(this.boss));
    this.collect(CHOOSE_MS + this.ctx.say('hireJob', { text: `${this.job.text}.` }), () => {
      for (const a of this.applicants) a.skills ??= a.options.slice(0, SKILLS_TO_CHOOSE);
      this.nextTalk();
    });
  }

  private get applicant(): Applicant | undefined {
    return this.applicants[this.talker];
  }

  private nextTalk() {
    this.stop();
    this.talker++;
    const { applicant } = this;
    if (!applicant) {
      this.decide();
      return;
    }
    this.stage = 'talk';
    this.ctx.music('none');
    this.ctx.sfx('door');
    this.ctx.buzz(applicant.player, 300);
    const spoken = this.ctx.say('hireNext', nameOf(applicant.player));
    if (!applicant.player.connected) {
      this.step.after(spoken + 1500, () => this.nextTalk());
      this.ctx.push();
      return;
    }
    this.collect(TALK_MS + spoken, () => this.nextTalk(), false);
    this.flawStep = this.ctx.clock.setTimeout(() => this.showFlaw(applicant), spoken + FLAW_AFTER_MS);
  }

  private showFlaw(applicant: Applicant) {
    applicant.flawShown = true;
    this.ctx.sfx('alarm');
    this.ctx.buzz(applicant.player, 400);
    this.ctx.push();
  }

  protected stop() {
    super.stop();
    this.ctx.clock.clear(this.flawStep);
  }

  private decide() {
    this.stage = 'decide';
    this.talker = this.applicants.length;
    for (const a of this.applicants) a.flawShown = true;
    this.ctx.music('tense');
    this.collect(DECIDE_MS + this.ctx.say('hireDecide', nameOf(this.boss)), () => this.hire());
  }

  /** Whoever the crowd likes most. Several if it's a tie. */
  private get favourites() {
    const count = (a: Applicant) => this.crowd.filter((p) => this.votes.get(p) === a.player).length;
    const most = Math.max(...this.applicants.map(count));
    return most ? this.applicants.filter((a) => count(a) === most).map((a) => a.player) : [];
  }

  private hire() {
    this.stop();
    const asleep = !this.votes.has(this.boss);
    this.hired = this.votes.get(this.boss) ?? shuffle(this.applicants)[0].player;
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.stage = 'decide';
    this.step.after(Math.max(2200, asleep ? this.ctx.say('hireAsleep') + 300 : 0), () => this.showHired());
    this.ctx.push();
  }

  private pointsOf(player: Player) {
    return (player === this.hired ? HIRED : 0) + (this.favourites.includes(player) ? FAVOURITE : 0);
  }

  private showHired() {
    this.stage = 'hired';
    for (const a of this.applicants) this.scores.award(a.player, this.pointsOf(a.player));
    this.ctx.sfx('stamp');
    this.step.after(Math.max(5000, this.ctx.say('hireHired', nameOf(this.hired!)) + 1500), () => {
      if (this.current + 1 === Math.ceil(this.bosses.length / 2)) this.showScores();
      else this.nextRound();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('hireScores') + 1500), () => this.nextRound());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'hireWinner', 'hireLoser');
  }

  private get deciding() {
    return this.stage === 'decide' && !this.hired;
  }

  protected isDone(player: Player) {
    const own = this.applicants.find((a) => a.player === player);
    if (this.stage === 'choose') return !own || !!own.skills;
    if (this.stage === 'talk') return player !== this.applicant?.player;
    return !!own || this.votes.has(player);
  }

  presence(player: Player) {
    if (this.phase === 'round' && this.stage === 'talk') {
      if (player === this.applicant?.player && !player.connected) this.nextTalk();
    } else super.presence(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round') return;
    if (this.stage === 'talk') {
      const mayStop = player === this.applicant?.player || player === this.boss;
      if (action === 'finish' && mayStop && this.applicant?.flawShown) this.nextTalk();
      return;
    }
    if (this.isDone(player)) return;
    const own = this.applicants.find((a) => a.player === player);
    if (this.stage === 'choose' && action === 'skills' && own) {
      const skills = Array.isArray(value) ? own.options.filter((o) => value.includes(o)) : [];
      if (skills.length !== SKILLS_TO_CHOOSE) return;
      own.skills = skills;
      this.submitted();
    }
    if (this.deciding && action === 'hire') {
      const chosen = this.applicants.find((a) => a.player.id === value);
      if (!chosen) return;
      this.votes.set(player, chosen.player);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.25 || this.phase !== 'round') return;
    if (this.stage === 'talk') {
      if (player === this.applicant?.player && Math.random() < 0.3) this.action(player, 'finish', undefined);
      return;
    }
    if (this.isDone(player)) return;
    const own = this.applicants.find((a) => a.player === player);
    if (own) this.action(player, 'skills', shuffle(own.options).slice(0, SKILLS_TO_CHOOSE));
    else this.action(player, 'hire', shuffle(this.applicants)[0].player.id);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const early = this.phase === 'round' && !this.hired;
    return [
      ...(early && this.stage !== 'decide' ? [{ id: 'decide', label: 'Skip the interviews' }] : []),
      ...(early && this.stage === 'talk' ? [{ id: 'flaw', label: 'Reveal the problem' }] : []),
      ...(early ? [{ id: 'hire', label: 'Gets the job', player: true }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'flaw') {
      if (this.applicant) this.showFlaw(this.applicant);
      return;
    }
    if (action === 'hire' && !this.applicants.some((a) => a.player === player)) return;
    this.stop();
    for (const a of this.applicants) a.skills ??= a.options.slice(0, SKILLS_TO_CHOOSE);
    if (action === 'decide') this.decide();
    else if (action === 'hire') {
      this.votes.set(this.boss, player!);
      this.hire();
    } else if (player) {
      this.scores.fakeRound(player, 1000);
      this.scores.putFirst(player, 100);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private applicantView(a: Applicant, i: number): ApplicantView {
    const seen = this.stage !== 'choose' && i <= this.talker;
    const ended = this.stage === 'hired';
    return {
      id: a.player.id,
      skills: seen ? a.skills ?? [] : [],
      flaw: seen && a.flawShown ? a.flaw : undefined,
      hired: ended ? a.player === this.hired : undefined,
      favourite: ended ? this.favourites.includes(a.player) : undefined,
    };
  }

  tvView(): SceneView<HireTv> {
    return {
      scene: this.phase === 'round' ? `round-${this.current}` : this.phase,
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() && this.stage !== 'talk' ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        stage: this.stage,
        number: this.current + 1,
        of: this.bosses.length,
        job: this.job?.text ?? '',
        boss: this.boss?.id ?? '',
        applicants: this.applicants.map((a, i) => this.applicantView(a, i)),
        talking: this.stage === 'talk' ? this.applicant?.player.id : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<HirePhone> {
    const own = this.applicants.find((a) => a.player === player);
    return {
      scene: this.phase !== 'round' ? this.phase : this.stage === 'talk' ? `talk-${this.current}-${this.talker}` : `${this.stage}-${this.current}`,
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        job: this.job?.text ?? '',
        boss: this.boss?.id ?? '',
        role: player === this.boss ? 'boss' : own ? 'applicant' : 'crowd',
        options: own && this.stage === 'choose' ? own.options : [],
        skills: own?.skills,
        flaw: this.stage === 'talk' && this.applicant?.flawShown ? this.applicant.flaw : undefined,
        talking: this.stage === 'talk' ? this.applicant?.player.id : undefined,
        applicants: this.stage === 'decide' ? this.applicants.map((a) => ({ id: a.player.id, skills: a.skills ?? [] })) : [],
        voted: this.votes.get(player)?.id,
        points: this.stage === 'hired' && own ? this.pointsOf(player) : undefined,
      },
    };
  }
}

export const hire: GameDefinition<Content> = {
  id: 'hire',
  name: 'Terrible Hire',
  tagline: 'Get the job. You are not qualified.',
  inspiredBy: 'Funemployed and Snake Oil',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['talk', 'cards'],
  intro: 'hireIntro',
  lines: JOBS.map((j) => `${j.text}.`),
  prepare() {
    const jobs = pickUnused('hire', JOBS, MOST_ROUNDS);
    const most = MOST_ROUNDS * SPREAD.length;
    const content = { jobs, skills: pickUnused('hire-skills', SKILLS, most * OPTIONS), flaws: pickUnused('hire-flaws', FLAWS, most) };
    return { content, lines: jobs.map((j) => `${j.text}.`) };
  },
  create: (ctx, content) => new HireGame(ctx, { ...content, skills: [...content.skills], flaws: [...content.flaws] }),
};
