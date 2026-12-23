import type { RevealView, VotePhone } from '../games/common/view.ts';
import type { LineKey } from '../narration/lines.ts';
import type { GameContext, Player, Step } from './game.ts';
import { nameOf } from './narrator.ts';
import { shuffle } from './random.ts';
import { normalize, typed } from './text.ts';

const MIN_OPTIONS = 5;
const MAX_LENGTH = 40;

interface Riddle {
  truth: string;
  /** Other spellings that also count as the truth. */
  alts?: string[];
  /** Lies by Norbert, for small groups and players without ideas. */
  decoys: string[];
}

interface Option {
  id: number;
  text: string;
  truth: boolean;
  author?: Player;
}

interface RevealRules {
  truthPoints: number;
  foolPoints: number;
  lines: Record<'truth' | 'allRight' | 'someRight' | 'noneRight' | 'lie' | 'liar' | 'robotLie', LineKey>;
  award(player: Player, points: number): void;
  /** Extra points for someone who can't vote, once per player who found the truth. */
  bonus?: { player: Player; points: number };
}

/** One truth hidden among the lies that players invent: writing, voting and revealing. */
export class LieRound {
  private lies = new Map<Player, string>();
  private votes = new Map<Player, Option>();
  private options: Option[] = [];
  private reveal?: RevealView;

  constructor(private ctx: GameContext, private riddle: Riddle, private voters: Player[]) {}

  hasLied = (player: Player) => this.lies.has(player);
  hasVoted = (player: Player) => this.votes.has(player);

  submit(player: Player, value: unknown): boolean {
    const text = typed(value, MAX_LENGTH);
    if (!text || this.lies.has(player) || !this.voters.includes(player)) return false;
    const key = normalize(text) || text;
    if ([this.riddle.truth, ...(this.riddle.alts ?? [])].some((t) => normalize(t) === key)) {
      this.ctx.reject(player, 'Whoa, that is the TRUTH! Keep it secret and invent a lie.');
      return false;
    }
    if ([...this.lies.values()].some((l) => normalize(l) === key)) {
      this.ctx.reject(player, 'Someone already wrote that. Great minds! Try another.');
      return false;
    }
    this.lies.set(player, text);
    return true;
  }

  suggest(player: Player): boolean {
    const [idea] = this.spareDecoys();
    if (idea) return this.submit(player, idea);
    this.ctx.reject(player, 'Norbert is out of ideas. You are on your own.');
    return false;
  }

  private spareDecoys() {
    const taken = new Set([...this.lies.values()].map(normalize));
    return shuffle(this.riddle.decoys).filter((d) => !taken.has(normalize(d)));
  }

  openVote() {
    const lies = [...this.lies].map(([author, text]) => ({ text, author, truth: false }));
    const decoys = this.spareDecoys().slice(0, Math.max(0, MIN_OPTIONS - 1 - lies.length));
    this.options = shuffle([...lies, ...decoys.map((text) => ({ text, truth: false })), { text: this.riddle.truth, truth: true }])
      .map((o, id) => ({ ...o, id }));
  }

  vote(player: Player, id: unknown): boolean {
    const option = this.options.find((o) => o.id === id);
    if (!option || option.author === player || this.votes.has(player) || !this.voters.includes(player)) return false;
    this.votes.set(player, option);
    return true;
  }

  votable = (player: Player) => this.options.filter((o) => o.author !== player).map((o) => o.id);

  private pickers(option: Option) {
    return this.voters.filter((p) => this.votes.get(p) === option);
  }

  /** Reveals every lie that fooled someone, and the truth at the end. */
  play(step: Step, rules: RevealRules, done: () => void) {
    const picked = this.options.filter((o) => !o.truth && this.pickers(o).length > 0);
    picked.sort((a, b) => this.pickers(a).length - this.pickers(b).length);
    this.next([...picked, this.options.find((o) => o.truth)!], step, rules, done);
  }

  private next([option, ...rest]: Option[], step: Step, rules: RevealRules, done: () => void) {
    if (!option) {
      done();
      return;
    }
    const pickers = this.pickers(option);
    this.reveal = {
      id: option.id,
      text: option.text,
      stage: 'picked',
      truth: false,
      pickers: pickers.map((p) => p.id),
      authors: [],
      robot: false,
      points: 0,
    };
    this.ctx.sfx(option.truth ? 'drumroll' : 'pop');
    const pause = option.truth ? this.ctx.say(rules.lines.truth) + 900 : this.options.length > 7 ? 1500 : 2200;
    step.after(pause, () => {
      const spoken = this.answer(option, pickers, rules);
      step.after(Math.max(option.truth ? 4500 : 3000, spoken + 800), () => this.next(rest, step, rules, done));
      this.ctx.push();
    });
    this.ctx.push();
  }

  private answer(option: Option, pickers: Player[], rules: RevealRules): number {
    const points = option.truth ? rules.truthPoints : rules.foolPoints * pickers.length;
    if (option.truth) for (const p of pickers) rules.award(p, points);
    else if (option.author) rules.award(option.author, points);
    const bonus = option.truth && rules.bonus && { id: rules.bonus.player.id, points: rules.bonus.points * pickers.length };
    if (bonus && bonus.points) rules.award(rules.bonus!.player, bonus.points);

    this.reveal = {
      ...this.reveal!,
      stage: 'answer',
      truth: option.truth,
      authors: option.author ? [option.author.id] : [],
      robot: !option.truth && !option.author,
      points: option.truth || option.author ? points : 0,
      bonus: bonus || undefined,
    };
    if (option.truth) {
      this.ctx.sfx('truth');
      if (pickers.length === 0) return this.ctx.say(rules.lines.noneRight);
      return this.ctx.say(pickers.length === this.voters.length ? rules.lines.allRight : rules.lines.someRight);
    }
    this.ctx.sfx('stamp');
    if (!option.author) return this.ctx.say(rules.lines.robotLie);
    return Math.random() < 0.5 ? this.ctx.say(rules.lines.liar, nameOf(option.author)) : this.ctx.say(rules.lines.lie);
  }

  tv() {
    return { options: this.options.map(({ id, text }) => ({ id, text })), reveal: this.reveal };
  }

  phone(player: Player): VotePhone {
    return {
      submitted: this.lies.get(player),
      options: this.options.map(({ id, text, author }) => ({ id, text, mine: author === player })),
      voted: this.votes.get(player)?.id,
    };
  }
}
