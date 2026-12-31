import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { bestMove, findMoves, simpleMove } from './brain.ts';
import { isRare } from './dictionary.ts';
import { Box, Fridge, type Laid } from './fridge.ts';
import { STARTERS } from './starters.ts';
import {
  RACK, RENT, TRICKS, WILD,
  type BestWord, type Last, type Mode, type Preview, type Result, type Stage, type Tile, type TrickId, type What,
  type WordsFinalPhone, type WordsFinalTv, type WordsPhone, type WordsSetup, type WordsTv, type WordsView, type WordView,
} from './view.ts';

/** With more players, everybody has fewer turns, so that a game never has more than 25. */
const ROUNDS: Record<number, number> = { 2: 10, 3: 8, 4: 6, 5: 5, 6: 4 };
/** One word stays per round, so there is room for this many at every size. */
const TOGETHER_ROUNDS = 10;
const TOGETHER_MS = 90_000;
const REVEAL_MS = 2400;
/** Waiting for five others takes long enough. */
const thinkMs = (players: number) => (players < 4 ? 75_000 : players === 4 ? 60_000 : 45_000);
/** Without the timer. Only so that a forgotten game does not wait forever. */
const ENDLESS_MS = 60 * 60_000;
const SETUP_MS = 60_000;
const SHOWN_MS = 3600;
const PASSED_MS = 2200;
const TRICK_MS = 5500;
const BREATH_MS = 400;
/** If everybody passes this many times in a row, nobody wants to go on. */
const PASSES = 2;
/** The magnets that fit on a phone in one row. */
const FULLEST = RACK + 1;
const BIG_POINTS = 40;
const TINY_POINTS = 5;
const MANY_TILES = 6;
/** What makes it worth to take money from somebody. */
const RENT_GAP = 2 * RENT;

const LINE: Record<TrickId, LineKey> = {
  pass: 'wordsTrickPass', stir: 'wordsTrickStir', pity: 'wordsTrickPity', cloth: 'wordsTrickCloth', leftovers: 'wordsTrickLeftovers', rent: 'wordsTrickRent',
  happy: 'wordsTrickHappy', vowels: 'wordsTrickVowels', burning: 'wordsTrickBurning', cat: 'wordsTrickCat', critic: 'wordsTrickCritic', opposite: 'wordsTrickOpposite',
};
const ALL_TRICKS = Object.keys(TRICKS) as TrickId[];

interface Seat {
  player: Player;
  rack: Tile[];
  draft: { n: number; placed: Laid[] };
  /** The words that this player got as a hint since the last turn. */
  hints: string[];
  /** Only when all play together. `at` says who was first. */
  choice?: { what: What; at: number; ids: number[] };
}

class WordsGame extends TurnGame implements Game {
  private phase: 'intro' | 'setup' | 'play' | 'final' = 'intro';
  private mode: Mode = 'turns';
  private withTricks = false;
  private withTimer = true;
  private stage: Stage = 'think';
  private fridge: Fridge;
  private box = new Box();
  private seats: Seat[];
  /** Counts the turns of the whole game, from 0, or the rounds when all play together. */
  private turn = 0;
  private rounds: number;
  private passes = 0;
  private last?: Last;
  private results: Result[] = [];
  private queue: Result[] = [];
  private choices = 0;
  private best?: BestWord;
  private effect?: { id: TrickId; turns: number };
  private trick?: WordsView['trick'];
  private tricks: TrickId[] = [];
  private untilTrick = 0;
  private board: Scoreboard;

  constructor(ctx: GameContext, private starter: string) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.fridge = new Fridge(starter);
    this.seats = shuffle(ctx.players).map((player) => ({ player, rack: this.box.fill([]), draft: { n: 0, placed: [] }, hints: [] }));
    this.rounds = ROUNDS[this.seats.length];
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('wordsIntro');
    this.step.hold(() => {
      this.phase = 'setup';
      this.ctx.say('wordsSetup');
      this.collect(SETUP_MS, () => this.begin(), false);
    });
  }

  private begin() {
    this.stop();
    this.phase = 'play';
    if (this.together) this.rounds = TOGETHER_ROUNDS;
    markUsed('words', [{ id: this.starter }]);
    this.ctx.music('lounge');
    this.planTrick();
    this.think();
  }

  private get together() {
    return this.mode === 'together';
  }

  private get perRound() {
    return this.together ? 1 : this.seats.length;
  }

  private get seat() {
    return this.seats[this.turn % this.seats.length];
  }

  private get turnsLeft() {
    return this.rounds * this.perRound - this.turn;
  }

  private planTrick() {
    this.untilTrick = pick(this.together ? [1, 2] : [2, 2, 3]);
  }

  private think() {
    this.stage = 'think';
    const time = (this.together ? TOGETHER_MS : thinkMs(this.seats.length)) / (this.effect?.id === 'burning' ? 2 : 1);
    if (this.turnsLeft === this.perRound) this.remark('wordsLastRound');
    this.ctx.sfx('ding');
    if (this.together) {
      this.results = [];
      for (const { player } of this.seats) this.ctx.buzz(player, 200);
      if (this.withTimer) this.collectCalmly(time + this.ctx.talking(), () => this.settle());
      else this.collect(ENDLESS_MS, () => this.settle(), false, true);
      return;
    }
    this.waitFor(this.seat.player, this.withTimer ? time : ENDLESS_MS, () => {
      const { seat } = this;
      if (this.preview(seat).problem) this.pass();
      else this.play(seat.draft.placed);
    }, !this.withTimer);
  }

  private remark(line: LineKey, player?: Player) {
    if (!this.ctx.talking()) this.ctx.say(line, ...(player ? [nameOf(player)] : []));
  }

  private preview = (seat: Seat): Preview => this.fridge.judge(seat.draft.placed, this.effect?.id);

  /** What is still possible of a draft: magnets that the player has, on free places. */
  private laid(seat: Seat, value: unknown): Laid[] {
    const out: Laid[] = [];
    if (!Array.isArray(value)) return out;
    for (const p of value.slice(0, FULLEST)) {
      const tile = seat.rack.find((t) => t.id === p?.id);
      if (!tile || !Number.isInteger(p.cell) || p.cell < 0 || p.cell >= this.fridge.magnets.length || !this.fridge.free(p.cell)) continue;
      if (out.some((o) => o.id === tile.id || o.cell === p.cell)) continue;
      const wild = tile.letter === WILD;
      const letter = wild ? p.letter : tile.letter;
      if (typeof letter === 'string' && /^[a-z]$/.test(letter)) out.push({ id: tile.id, cell: p.cell, letter, wild });
    }
    return out;
  }

  /** Magnets or places may be gone after somebody else's turn or a trick. */
  private tidyDrafts() {
    for (const seat of this.seats) seat.draft.placed = this.laid(seat, seat.draft.placed);
  }

  /** Lays the word on the player's own fridge, where they can play it or take it back. */
  private suggest(seat: Seat, placed: Laid[]) {
    seat.draft = { n: seat.draft.n + 1, placed };
    this.ctx.push();
  }

  private hint(seat: Seat) {
    const move = simpleMove(this.fridge, seat.rack, seat.hints, this.effect?.id);
    if (!move) {
      this.ctx.reject(seat.player, 'I see no word. Swap some magnets.');
      return;
    }
    seat.hints = seat.hints.includes(move.word) ? [move.word] : [...seat.hints, move.word];
    this.suggest(seat, move.placed);
  }

  private play(placed: Laid[]) {
    this.stop();
    const { seat } = this;
    const { player } = seat;
    const { words, points } = this.fridge.judge(placed, this.effect?.id);
    const leader = this.leader();
    for (const p of placed) this.fridge.put(p.cell, { letter: p.letter, ...(p.wild && { wild: true }) });
    seat.rack = this.box.fill(seat.rack.filter((t) => !placed.some((p) => p.id === t.id)));
    this.board.award(player, points);
    for (const w of words) if (!this.best || w.points > this.best.points) this.best = { ...w, by: player.id };
    this.passes = 0;
    this.praise(player, placed.length, words, points, leader);
    this.show({ what: 'play', words, points, cells: placed.map((p) => p.cell) }, SHOWN_MS);
  }

  private praise(player: Player, magnets: number, words: WordView[], points: number, leader: Player) {
    this.ctx.sfx(points >= BIG_POINTS ? 'fanfare' : 'latch');
    if (magnets >= MANY_TILES) this.remark('wordsMany', player);
    else if (points >= BIG_POINTS) this.remark('wordsBig', player);
    else if (words.some((w) => isRare(w.word)) && Math.random() < 0.6) this.remark('wordsRare');
    else if (this.turn >= this.perRound && leader !== this.leader() && Math.random() < 0.6) this.remark('wordsLead', player);
    else if (points <= TINY_POINTS && Math.random() < 0.7) this.remark('wordsTiny', player);
    else if (this.together) this.remark('wordsStays', player);
    else if (Math.random() < 0.3) this.remark('wordsGood', player);
  }

  /** The end of a round where all played together. Everybody was on the same fridge, so nothing changes before all count. */
  private settle() {
    this.stop();
    const plays: (Result & { at: number })[] = [];
    const used = new Map<string, Tile[]>();
    this.results = [];
    for (const seat of this.seats) {
      const { rack, choice } = seat;
      const { placed } = seat.draft;
      const preview = this.preview(seat);
      const what = choice?.what ?? (preview.problem ? 'pass' : 'play');
      const result = { by: seat.player.id, what, words: [], points: 0, laid: [] };
      if (what === 'play') {
        plays.push({ ...result, words: preview.words, points: preview.points, laid: placed.map(({ cell, letter, wild }) => ({ cell, letter, wild })), at: choice?.at ?? Infinity });
      } else this.results.push(result);
      const ids = what === 'play' ? placed.map((p) => p.id) : what === 'swap' ? choice!.ids : [];
      if (ids.length) seat.rack = this.box.fill(rack.filter((t) => !ids.includes(t.id)), what === 'swap' ? rack.length : RACK);
      used.set(seat.player.id, rack.filter((t) => ids.includes(t.id)));
      seat.draft.placed = [];
      seat.choice = undefined;
    }
    plays.sort((a, b) => a.points - b.points || b.at - a.at);
    const winner = plays[plays.length - 1]?.by;
    used.forEach((tiles, by) => by !== winner && this.box.back(tiles));
    this.queue = plays.map(({ at: _, ...result }) => result);
    this.reveal(this.leader());
  }

  /** Shows the next word, up to the best one, which stays. */
  private reveal(leader: Player) {
    const result = this.queue.shift();
    if (!result) {
      this.passes++;
      this.ctx.sfx('trombone');
      this.remark('wordsNobody');
      this.stays({ by: '', what: 'nobody', words: [], points: 0, cells: [] }, PASSED_MS);
      return;
    }
    const { by, words, points, laid } = result;
    const { player } = this.seats.find((s) => s.player.id === by)!;
    this.results.push(result);
    this.board.award(player, points);
    for (const w of words) if (!this.best || w.points > this.best.points) this.best = { ...w, by };
    if (this.queue.length) {
      this.stage = 'reveal';
      this.ctx.sfx('pop');
      this.step.after(REVEAL_MS, () => this.reveal(leader));
      this.ctx.push();
      return;
    }
    for (const { cell, letter, wild } of laid) this.fridge.put(cell, { letter, ...(wild && { wild }) });
    this.passes = 0;
    this.praise(player, laid.length, words, points, leader);
    this.stays({ by, what: 'play', words, points, cells: laid.map((p) => p.cell) }, SHOWN_MS);
  }

  private stays(what: Omit<Last, 'n'>, ms: number) {
    this.last = { ...what, n: this.turn + 1 };
    this.stage = 'shown';
    for (const seat of this.seats) seat.hints = [];
    this.tidyDrafts();
    this.step.after(Math.max(ms, this.ctx.talking() + BREATH_MS), () => this.endTurn());
    this.ctx.push();
  }

  private pass() {
    this.stop();
    this.passes++;
    this.ctx.sfx('trombone');
    if (Math.random() < 0.7) this.remark('wordsPass', this.seat.player);
    this.show({ what: 'pass', words: [], points: 0, cells: [] }, PASSED_MS);
  }

  private swap(ids: number[]) {
    this.stop();
    const { seat } = this;
    const away = seat.rack.filter((t) => ids.includes(t.id));
    const size = seat.rack.length;
    seat.rack = this.box.fill(seat.rack.filter((t) => !away.includes(t)), size);
    this.box.back(away);
    this.passes++;
    this.ctx.sfx('rattle');
    if (Math.random() < 0.7) this.remark('wordsSwap', seat.player);
    this.show({ what: 'swap', words: [], points: 0, cells: [] }, PASSED_MS);
  }

  private show(what: Omit<Last, 'n' | 'by'>, ms: number) {
    this.seat.draft.placed = [];
    this.stays({ ...what, by: this.seat.player.id }, ms);
  }

  private endTurn() {
    this.turn++;
    if (this.effect && --this.effect.turns <= 0) {
      if (this.effect.id === 'cat') this.fridge.cat = [];
      this.effect = undefined;
    }
    if (this.turnsLeft <= 0 || this.passes >= PASSES * this.perRound) this.showFinal();
    else if (this.withTricks && --this.untilTrick <= 0) this.surprise();
    else this.think();
  }

  private ranked = () => [...this.seats].sort((a, b) => this.board.of(b.player) - this.board.of(a.player));
  private leader = () => this.ranked()[0].player;

  private possible(id: TrickId) {
    const ranked = this.ranked();
    const [first, last] = [ranked[0], ranked[ranked.length - 1]];
    const gap = this.board.of(first.player) - this.board.of(last.player);
    if (TRICKS[id].lasts && (this.effect || this.turnsLeft < this.perRound)) return false;
    if (id === 'burning' && !this.withTimer) return false;
    if (id === 'leftovers') return this.seats.every((s) => s.rack.length < FULLEST);
    if (id === 'rent') return gap >= RENT_GAP;
    if (id === 'pity') return gap > 0 && last.rack.filter((t) => t.letter === WILD).length < 2;
    return true;
  }

  private surprise() {
    this.planTrick();
    if (!this.tricks.some((id) => this.possible(id))) this.tricks = shuffle(ALL_TRICKS);
    const id = this.tricks.find((t) => this.possible(t))!;
    this.tricks = this.tricks.filter((t) => t !== id);
    this.apply(id);
  }

  private apply(id: TrickId) {
    this.stop();
    const { seats } = this;
    const ranked = this.ranked();
    const [first, last] = [ranked[0].player, ranked[ranked.length - 1]];
    const trick: NonNullable<WordsView['trick']> = { id, n: (this.trick?.n ?? 0) + 1 };
    const racks = seats.map((s) => s.rack);
    if (id === 'pass') seats.forEach((s, i) => (s.rack = racks[(i + seats.length - 1) % seats.length]));
    else if (id === 'stir') {
      const all = shuffle(racks.flat());
      for (const s of seats) s.rack = all.splice(0, s.rack.length);
    } else if (id === 'pity') {
      const plain = last.rack.filter((t) => t.letter !== WILD);
      const away = pick(plain);
      const wild = this.box.wild();
      last.rack = last.rack.map((t) => (t === away ? wild : t));
      this.box.back([away]);
      trick.to = last.player.id;
    } else if (id === 'cloth') this.fridge.wipe();
    else if (id === 'leftovers') for (const s of seats) s.rack = this.box.fill(s.rack, s.rack.length + 1);
    else if (id === 'rent') {
      this.board.award(first, -RENT);
      this.board.award(last.player, RENT);
      Object.assign(trick, { from: first.id, to: last.player.id });
    } else if (id === 'cat') this.fridge.seatCat();
    if (TRICKS[id].lasts) this.effect = { id, turns: this.perRound };
    this.tidyDrafts();
    this.trick = trick;
    this.stage = 'trick';
    this.ctx.sfx(id === 'cat' ? 'meow' : id === 'burning' ? 'alarm' : id === 'rent' ? 'till' : 'whoosh');
    this.step.after(Math.max(TRICK_MS, this.ctx.say(LINE[id]) + BREATH_MS), () => this.think());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.board.newRound();
    this.board.finale(this.ctx, this.step, 'wordsWinner', 'wordsLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'setup') return !this.ctx.leads(player);
    return this.together ? !!this.seats.find((s) => s.player === player)!.choice : super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'setup') {
      if (!this.ctx.leads(player)) return;
      if ((action === 'tricks' || action === 'timer') && typeof value === 'boolean') {
        if (action === 'tricks') this.withTricks = value;
        else this.withTimer = value;
        this.ctx.sfx('pop');
        this.ctx.push();
      } else if (action === 'mode' && (value === 'turns' || value === 'together')) {
        this.mode = value;
        this.ctx.sfx('submit');
        this.begin();
      }
      return;
    }
    if (this.phase !== 'play') return;
    const seat = this.seats.find((s) => s.player === player)!;
    if (action === 'draft') {
      const { n, placed } = (value ?? {}) as { n?: unknown; placed?: unknown };
      if (!Number.isSafeInteger(n) || seat.choice) return;
      seat.draft = { n: n as number, placed: this.laid(seat, placed) };
      this.ctx.push();
      return;
    }
    if (this.stage !== 'think') return;
    if (action === 'hint') {
      if (!seat.choice) this.hint(seat);
      return;
    }
    if (this.together) {
      this.decide(seat, action, value);
      return;
    }
    if (!this.mayAct(player)) return;
    if (action === 'play') {
      const placed = this.laid(seat, value);
      const { problem } = this.fridge.judge(placed, this.effect?.id);
      if (problem) this.ctx.reject(player, `${problem}.`);
      else this.play(placed);
    } else if (action === 'pass') this.pass();
    else if (action === 'swap' && Array.isArray(value)) {
      const ids = value.filter((id) => seat.rack.some((t) => t.id === id));
      if (ids.length) this.swap(ids);
    }
  }

  /** Until everybody is ready, a player can still think again. */
  private decide(seat: Seat, action: string, value: unknown) {
    if (!this.collecting) return;
    if (action === 'undo' && seat.choice) {
      seat.choice = undefined;
      this.ctx.push();
      return;
    }
    if (seat.choice) return;
    let ids: number[] = [];
    if (action === 'play') {
      const placed = this.laid(seat, value);
      const { problem } = this.fridge.judge(placed, this.effect?.id);
      if (problem) {
        this.ctx.reject(seat.player, `${problem}.`);
        return;
      }
      seat.draft.placed = placed;
    } else if (action === 'swap' && Array.isArray(value)) {
      ids = value.filter((id) => seat.rack.some((t) => t.id === id));
      if (!ids.length) return;
    } else if (action !== 'pass') return;
    if (action !== 'play') seat.draft.placed = [];
    seat.choice = { what: action as What, at: ++this.choices, ids };
    this.submitted();
  }

  autoplay(player: Player) {
    if (this.phase === 'setup') {
      this.action(player, 'tricks', Math.random() < 0.8);
      this.action(player, 'timer', Math.random() < 0.7);
      this.action(player, 'mode', pick(['turns', 'together']));
      return;
    }
    const seat = this.seats.find((s) => s.player === player)!;
    const may = this.together ? this.collecting && !seat.choice : this.mayAct(player);
    if (this.phase !== 'play' || this.stage !== 'think' || !may || Math.random() < 0.4) return;
    if (!this.preview(seat).problem) {
      this.action(player, 'play', seat.draft.placed);
      return;
    }
    const moves = shuffle(findMoves(this.fridge, seat.rack)).slice(0, 60)
      .map((placed) => ({ placed, points: this.fridge.judge(placed, this.effect?.id).points }))
      .sort((a, b) => b.points - a.points);
    if (moves.length) this.action(player, 'draft', { n: seat.draft.n + 1, placed: pick(moves.slice(0, 8)).placed });
    else this.action(player, 'swap', seat.rack.map((t) => t.id));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'play' || this.stage !== 'think') return [];
    return [
      { id: 'last', label: 'Last turn' },
      ...ALL_TRICKS.filter((id) => id !== 'burning' || this.withTimer).map((id) => ({ id: `trick-${id}`, label: TRICKS[id].name })),
      { id: 'super', label: 'Super hint', player: true },
      { id: 'wild', label: 'Two wild magnets', player: true },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'play' || this.stage !== 'think') return;
    const seat = this.seats.find((s) => s.player === player);
    const id = action.replace('trick-', '') as TrickId;
    if (action === 'last') {
      this.turn = this.rounds * this.perRound - 1;
      this.effect = undefined;
      this.fridge.cat = [];
      this.think();
    } else if (TRICKS[id]) {
      this.effect = undefined;
      this.fridge.cat = [];
      this.apply(id);
    } else if (action === 'super' && seat) {
      const best = bestMove(this.fridge, seat.rack, this.effect?.id);
      seat.choice = undefined;
      if (best) this.suggest(seat, best);
    } else if (action === 'wild' && seat) {
      seat.choice = undefined;
      seat.rack = [this.box.wild(), this.box.wild(), ...seat.rack.slice(2)];
      this.tidyDrafts();
      this.ctx.push();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 7);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'play' && this.stage !== 'think');
  }

  private view(): WordsView {
    return {
      mode: this.mode, stage: this.stage, fridge: this.fridge.view(), who: this.together ? undefined : this.seat.player.id,
      round: Math.floor(this.turn / this.perRound) + 1, rounds: this.rounds, last: this.last, active: this.effect,
      results: this.together && (this.stage === 'reveal' || this.stage === 'shown') ? this.results : undefined,
      trick: this.stage === 'trick' ? this.trick : undefined,
    };
  }

  tvView(): SceneView<WordsTv | WordsSetup | WordsFinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'setup') return { scene: 'setup', timer: this.timer(), data: { tricks: this.withTricks, timer: this.withTimer } };
    if (this.phase === 'final') return { scene: 'final', data: { ...this.board.tv(), best: this.best } };
    return { scene: 'play', timer: this.timer(), data: { ...this.view(), seats: this.seats.map(({ player, choice }) => ({ id: player.id, score: this.board.of(player), done: !!choice })) } };
  }

  playerView(player: Player): SceneView<WordsPhone | WordsSetup | WordsFinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'setup') return { scene: 'setup', timer: this.timer(), data: { tricks: this.withTricks, timer: this.withTimer } };
    if (this.phase === 'final') return { scene: 'final', data: { ...this.board.phone(player), best: this.best } };
    const seat = this.seats.find((s) => s.player === player)!;
    const count = this.seats.length;
    const { choice } = seat;
    const wait = this.together ? 0 : (this.seats.indexOf(seat) - (this.turn % count) + count) % count;
    const { n, placed } = seat.draft;
    return {
      scene: 'play', timer: this.timer(),
      data: {
        ...this.view(), rack: seat.rack, score: this.board.of(player), mine: !wait && !choice && this.stage === 'think', wait, done: choice?.what,
        draft: { n, placed: placed.map(({ id, cell, letter }) => ({ id, cell, letter })), preview: placed.length ? this.preview(seat) : undefined },
      },
    };
  }
}

export const words: GameDefinition<string> = {
  id: 'words',
  name: 'Words Fail Me',
  tagline: 'Cross words with magnets on Norbert\'s fridge. He has read worse.',
  inspiredBy: 'Scrabble',
  min: 2,
  max: 6,
  minutes: 20,
  party: 'rivals',
  tags: ['board', 'words'],
  intro: 'wordsIntro',
  prepare(): Prepared<string> {
    const [starter] = pickUnused('words', STARTERS.map((id) => ({ id })), 1);
    return { content: starter.id, lines: [] };
  },
  create: (ctx, starter) => new WordsGame(ctx, starter),
};
