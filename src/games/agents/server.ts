import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Step } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { normalize, typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { AgentsMode, AgentsPhoneBoard, BoardTv, CardView, ClueView, FinalView, Side, TeamId, TeamsView, TeamView } from './view.ts';
import { WORDS } from './words.ts';

const TEAM_NAMES = ['Team Mint', 'Team Sky'];
const TEAM_LINES = TEAM_NAMES.map((name) => `${name}.`);
const COOP_PLAYERS = 3;
const MISSIONS = 3;
const COOP_CLUES = 4;
const COOP = { size: 16, columns: 4, words: 7 };
const VERSUS = { size: 25, columns: 5, words: [9, 8] };
const TEAMS_MS = 60_000;
const CLUE_MS = 120_000;
const GUESS_MS = 75_000;
/** Time to change your mind once enough players point at the same word. */
const LOCK_MS = 2200;
const PASS = -1;
const MAX_CLUE = 20;
const MAX_COUNT = 9;

type Phase = 'intro' | 'teams' | 'clue' | 'guess' | 'over' | 'final';

interface Card {
  word: string;
  side: Side;
  revealed: boolean;
}

interface Team {
  members: Player[];
  chief?: Player;
}

class AgentsGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private mode: AgentsMode;
  private teams: Team[] = [];
  private ready = new Set<Player>();
  private chiefs: Player[] = [];
  private cards: Card[] = [];
  private board = 0;
  private turns = 0;
  private turn: TeamId = 0;
  private cluesLeft = 0;
  private guessesLeft = 0;
  private clue?: ClueView;
  private pointing = new Map<Player, number>();
  private lock = new Step(this.ctx.clock);
  private locking?: number;
  private winner?: TeamId | 'nobody';
  private trapped = false;
  private won = 0;

  constructor(ctx: GameContext) {
    super(ctx);
    this.mode = ctx.players.length <= COOP_PLAYERS ? 'coop' : 'versus';
    const players = shuffle(ctx.players);
    if (this.mode === 'coop') {
      this.teams = [{ members: players }];
      // Whoever plays with easy words gives clues last, after seeing how it's done.
      this.chiefs = [...players].sort((a, b) => Number(a.junior) - Number(b.junior));
    } else {
      const half = Math.ceil(players.length / 2);
      this.teams = [{ members: players.slice(0, half) }, { members: players.slice(half) }];
    }
  }

  private get boards() {
    return this.mode === 'coop' ? MISSIONS : 1;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say(this.mode === 'coop' ? 'agentsCoopIntro' : 'agentsIntro');
    this.step.hold(() => (this.mode === 'coop' ? this.deal() : this.chooseTeams()));
  }

  private chooseTeams() {
    this.phase = 'teams';
    this.ready.clear();
    this.winner = undefined;
    this.ctx.sfx('whoosh');
    this.collect(TEAMS_MS + this.ctx.say('agentsTeams'), () => this.teamsChosen(), false);
  }

  private get validTeams() {
    return this.teams.every((t) => t.members.length >= 2);
  }

  private teamsChosen() {
    while (!this.validTeams) {
      const [small, large] = [...this.teams].sort((a, b) => a.members.length - b.members.length);
      small.members.push(large.members.pop()!);
    }
    for (const team of this.teams) {
      if (!team.chief || !team.members.includes(team.chief)) {
        const present = team.members.filter((p) => p.connected);
        const adults = present.filter((p) => !p.junior);
        team.chief = pick(adults.length ? adults : present.length ? present : team.members);
      }
    }
    this.turn = pick([0, 1]);
    this.deal();
  }

  private deal() {
    const versus = this.mode === 'versus';
    const size = versus ? VERSUS.size : COOP.size;
    const pool = this.ctx.players.some((p) => p.junior) ? WORDS.filter((w) => w.easy) : WORDS;
    const words = pickUnused('words', pool, size);
    markUsed('words', words);
    const count = (side: Side, n: number) => Array<Side>(n).fill(side);
    const own = versus
      ? [...count(this.turn, VERSUS.words[0]), ...count(this.rival(this.turn), VERSUS.words[1])]
      : count(0, COOP.words);
    const sides = shuffle([...own, 'trap' as const, ...count('nobody', size - own.length - 1)]);
    this.cards = words.map((w, i) => ({ word: w.id, side: sides[i], revealed: false }));
    this.trapped = false;
    this.winner = undefined;
    if (!versus) {
      this.teams[0].chief = this.chiefs[this.board % this.chiefs.length];
      this.cluesLeft = COOP_CLUES;
    }
    this.ctx.music('think');
    this.startClue();
  }

  private rival = (team: TeamId): TeamId => (team === 0 ? 1 : 0);

  private get team() {
    return this.teams[this.turn];
  }

  private startClue() {
    this.phase = 'clue';
    this.turns++;
    this.clue = undefined;
    this.pointing.clear();
    this.ctx.sfx('whoosh');
    const spoken = this.ctx.say('agentsClue', nameOf(this.team.chief!));
    this.ctx.buzz(this.team.chief!, 200);
    this.collect(CLUE_MS + spoken, () => this.endTurn(true));
  }

  private startGuessing(clue: ClueView) {
    this.phase = 'guess';
    this.clue = clue;
    this.guessesLeft = clue.count + 1;
    const spoken = this.mode === 'coop' ? this.ctx.say('agentsGuess') : this.ctx.say({ text: TEAM_LINES[this.turn] }, 'agentsGuess');
    for (const p of this.guessers) this.ctx.buzz(p, 200);
    this.waitForGuess(spoken);
  }

  private waitForGuess(extra = 0) {
    this.pointing.clear();
    this.locking = undefined;
    this.collect(GUESS_MS + extra, () => this.endTurn(true));
  }

  private get guessers() {
    return this.team.members.filter((p) => p !== this.team.chief);
  }

  /** Small teams have to agree. In larger ones, a majority is enough. */
  private agreed() {
    const present = this.guessers.filter((p) => p.connected);
    const needed = Math.floor(present.length / 2) + 1;
    const targets = present.map((p) => this.pointing.get(p)).filter((t) => t !== undefined);
    return targets.find((t) => targets.filter((x) => x === t).length >= needed);
  }

  private updateLock() {
    const target = this.agreed();
    if (target === this.locking) return;
    this.lock.cancel();
    this.locking = target;
    if (target === undefined) return;
    this.ctx.sfx('tick');
    this.lock.after(LOCK_MS, () => {
      this.locking = undefined;
      if (target === PASS) this.endTurn(false);
      else this.reveal(this.cards[target]);
    });
  }

  private left = (team: TeamId) => this.cards.filter((c) => c.side === team && !c.revealed).length;

  private reveal(card: Card) {
    card.revealed = true;
    this.stop();
    if (card.side === 'trap') {
      this.trapped = true;
      this.ctx.sfx('boom');
      this.endBoard(this.mode === 'coop' ? 'nobody' : this.rival(this.turn));
      return;
    }
    const finished = ([0, 1] as const).find((t) => this.cards.some((c) => c.side === t) && !this.left(t));
    if (card.side === this.turn) {
      this.ctx.sfx('good');
      if (finished !== undefined) this.endBoard(finished);
      else if (--this.guessesLeft > 0) this.waitForGuess(this.ctx.talking() || this.ctx.say('agentsRight'));
      else this.pause(this.ctx.say('agentsRight'), () => this.endTurn(false));
      return;
    }
    this.ctx.sfx('damage');
    if (finished !== undefined) this.endBoard(finished);
    else this.pause(this.ctx.say(card.side === 'nobody' ? 'agentsNobody' : 'agentsRival'), () => this.endTurn(false));
  }

  /** Lets everybody see what happened before the turn changes. */
  private pause(spoken: number, next: () => void) {
    this.pointing.clear();
    this.step.after(Math.max(2500, spoken + 300), next);
    this.ctx.push();
  }

  private endTurn(late: boolean) {
    this.stop();
    this.locking = undefined;
    if (this.mode === 'versus') this.turn = this.rival(this.turn);
    else if (--this.cluesLeft <= 0) {
      this.endBoard('nobody');
      return;
    }
    if (late) this.pause(this.ctx.say('agentsLate'), () => this.startClue());
    else this.startClue();
  }

  private endBoard(winner: TeamId | 'nobody') {
    this.stop();
    this.phase = 'over';
    this.winner = winner;
    this.pointing.clear();
    this.ctx.music('none');
    const good = this.mode === 'versus' || winner === 0;
    if (this.mode === 'coop' && good) this.won++;
    this.ctx.sfx(good ? 'levelup' : 'timeup');
    const trap = this.trapped ? (['agentsTrap'] as const) : [];
    const spoken =
      this.mode === 'versus' ? this.ctx.say(...trap)
      : good ? this.ctx.say('agentsMissionWon')
      : this.ctx.say(this.trapped ? 'agentsTrap' : 'agentsMissionLost');
    this.step.after(Math.max(7000, spoken + 2500), () => this.nextBoard());
    this.ctx.push();
  }

  private nextBoard() {
    if (++this.board < this.boards) this.deal();
    else this.showFinal();
  }

  private showFinal() {
    this.phase = 'final';
    if (this.mode === 'versus') {
      this.ctx.sfx('fanfare');
      this.ctx.say('agentsWinner', { text: TEAM_LINES[this.winner as TeamId] });
    } else {
      this.ctx.sfx(this.won ? 'fanfare' : 'fall');
      this.ctx.say(this.won === MISSIONS ? 'agentsAllWon' : this.won ? 'agentsSomeWon' : 'agentsNoneWon');
    }
    this.ctx.push();
  }

  protected isDone(player: Player) {
    if (this.phase === 'teams') return this.ready.has(player) && this.validTeams;
    // Turns end with a clue or an agreement, never because everybody acted.
    return this.phase === 'clue' ? player !== this.team.chief : !this.guessers.includes(player);
  }

  protected advance() {
    if (this.phase === 'teams') super.advance();
  }

  presence(player: Player) {
    if (this.phase === 'guess' && this.timer()) {
      if (!player.connected) this.pointing.delete(player);
      this.updateLock();
    } else super.presence(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'teams') this.teamAction(player, action);
    else if (this.phase === 'clue' && action === 'clue' && player === this.team.chief && this.timer()) this.giveClue(player, value);
    else if (this.phase === 'guess' && action === 'point' && this.guessers.includes(player) && this.timer()) this.point(player, value);
    else if (this.phase === 'final' && action === 'again') this.again();
  }

  private teamAction(player: Player, action: string) {
    const team = this.teams.find((t) => t.members.includes(player))!;
    if (action === 'ready') {
      if (!this.validTeams) {
        this.ctx.reject(player, 'Each team needs at least 2 players.');
        return;
      }
      this.ready.add(player);
      this.submitted();
      return;
    }
    if (action === 'swap') {
      const other = this.teams.find((t) => t !== team)!;
      team.members = team.members.filter((p) => p !== player);
      if (team.chief === player) team.chief = undefined;
      other.members.push(player);
      this.ready.clear();
    } else if (action === 'chief') team.chief = team.chief === player ? undefined : player;
    else return;
    this.ctx.sfx('pop');
    this.ctx.push();
  }

  private giveClue(player: Player, value: unknown) {
    const { text, count } = (value ?? {}) as { text?: unknown; count?: unknown };
    const clue = typed(text, MAX_CLUE);
    const key = normalize(clue).replace(/ /g, '');
    if (!clue || !Number.isInteger(count) || (count as number) < 1 || (count as number) > MAX_COUNT) return;
    if (clue.includes(' ')) {
      this.ctx.reject(player, 'Only one word. Not two. I can count.');
      return;
    }
    const taken = this.cards.find((c) => !c.revealed && key && (key.includes(c.word) || (key.length > 2 && c.word.includes(key))));
    if (taken) {
      this.ctx.reject(player, `Too close to "${taken.word}", which is on the board.`);
      return;
    }
    this.ctx.sfx('submit');
    this.startGuessing({ text: clue, count: count as number });
  }

  private point(player: Player, value: unknown) {
    const valid = value === PASS ? this.guessesLeft <= this.clue!.count : this.cards[value as number] && !this.cards[value as number].revealed;
    if (!valid) return;
    if (this.pointing.get(player) === value) this.pointing.delete(player);
    else this.pointing.set(player, value as number);
    this.updateLock();
    this.ctx.push();
  }

  /** The same teams, with somebody else giving the clues. */
  private again() {
    this.board = 0;
    this.won = 0;
    if (this.mode === 'coop') {
      this.deal();
      return;
    }
    for (const team of this.teams) {
      const next = team.members[(team.members.indexOf(team.chief!) + 1) % team.members.length];
      team.chief = next;
    }
    this.chooseTeams();
  }

  autoplay(player: Player) {
    if (this.phase === 'teams' && !this.ready.has(player) && this.validTeams) this.action(player, 'ready', undefined);
    if (Math.random() > 0.25 || !this.timer()) return;
    if (this.phase === 'clue' && player === this.team.chief) {
      this.startGuessing({ text: pick(['Thing', 'Stuff', 'Vibes', 'Whatsit', 'Potatoish']), count: 1 + Math.floor(Math.random() * 2) });
    } else if (this.phase === 'guess' && this.guessers.includes(player) && !this.pointing.has(player)) {
      const open = this.cards.map((c, i) => ({ ...c, i })).filter((c) => !c.revealed);
      const own = open.filter((c) => c.side === this.turn);
      const followed = [...this.pointing.values()][0];
      this.point(player, followed ?? pick(Math.random() < 0.75 ? own : open).i);
    }
  }

  /** What a virtual chief's silly clue is supposed to mean. */
  shouts() {
    const { chief } = this.team ?? {};
    if (this.phase !== 'guess' || !chief?.virtual) return [];
    return [`${chief.name} means: ${this.cards.filter((c) => c.side === this.turn && !c.revealed).slice(0, this.clue!.count).map((c) => c.word).join(', ')}`];
  }

  devActions(): DevAction[] {
    if (this.phase !== 'clue' && this.phase !== 'guess') return [];
    return this.mode === 'coop'
      ? [{ id: 'win', label: 'Win the mission' }, { id: 'lose', label: 'Lose the mission' }, { id: 'trap', label: 'Hit the trap' }]
      : [{ id: 'win', label: `${TEAM_NAMES[0]} wins` }, { id: 'lose', label: `${TEAM_NAMES[1]} wins` }, { id: 'trap', label: 'Hit the trap' }];
  }

  dev(action: string) {
    if (action === 'trap') this.reveal(this.cards.find((c) => c.side === 'trap')!);
    else this.endBoard(action === 'win' ? 0 : this.mode === 'coop' ? 'nobody' : 1);
  }

  protected stop() {
    super.stop();
    this.lock.cancel();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'over';
  }

  private teamView = (team: Team, i: number): TeamView => ({
    name: this.mode === 'coop' ? 'Agents' : TEAM_NAMES[i],
    members: team.members.map((p) => p.id),
    chief: team.chief?.id,
    left: this.left(i as TeamId),
  });

  private boardView(secret: boolean): BoardTv {
    const open = secret || this.phase === 'over';
    const pointing = [...this.pointing];
    return {
      mode: this.mode,
      phase: this.phase as BoardTv['phase'],
      board: this.board + 1,
      boards: this.boards,
      columns: this.mode === 'coop' ? COOP.columns : VERSUS.columns,
      teams: this.teams.map(this.teamView),
      turn: this.turn,
      clue: this.clue,
      guessesLeft: this.guessesLeft,
      cluesLeft: this.cluesLeft,
      cards: this.cards.map((c, i): CardView => ({
        word: c.word,
        side: c.revealed || open ? c.side : undefined,
        revealed: c.revealed,
        votes: pointing.filter(([, target]) => target === i).map(([p]) => p.id),
      })),
      passing: pointing.filter(([, target]) => target === PASS).map(([p]) => p.id),
      locking: this.locking,
      winner: this.winner,
      trapped: this.trapped,
    };
  }

  private get onBoard() {
    return this.phase === 'clue' || this.phase === 'guess' || this.phase === 'over';
  }

  private lobbyView(): TeamsView & FinalView {
    return {
      mode: this.mode,
      teams: this.teams.map(this.teamView),
      ready: [...this.ready].map((p) => p.id),
      valid: this.validTeams,
      winner: this.winner,
      won: this.won,
      boards: this.boards,
    };
  }

  tvView(): SceneView<BoardTv | (TeamsView & FinalView)> {
    // The board stays on the screen while turns change.
    if (this.onBoard) return { scene: `board-${this.board}`, timer: this.timer(), data: this.boardView(false) };
    return { scene: this.phase === 'intro' ? `intro-${this.mode}` : this.phase, timer: this.timer(), data: this.lobbyView() };
  }

  playerView(player: Player): SceneView<AgentsPhoneBoard | (TeamsView & FinalView)> {
    if (!this.onBoard) return { scene: this.phase, timer: this.timer(), data: this.lobbyView() };
    const team = Math.max(0, this.teams.findIndex((t) => t.members.includes(player))) as TeamId;
    const chief = this.teams[team].chief === player;
    const myTurn = team === this.turn;
    const role =
      this.phase === 'over' ? 'over'
      : chief ? `chief-${this.board}`
      : myTurn && this.phase === 'guess' ? `guess-${this.turns}`
      : `wait-${this.turns}`;
    return { scene: role, timer: this.timer(), data: { ...this.boardView(chief), team, chief, myTurn } };
  }
}

export const agents: GameDefinition = {
  id: 'agents',
  name: 'Secret Agents',
  tagline: 'One clue, many words, one trap.',
  inspiredBy: 'Codenames',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'teams',
  tags: ['kids', 'words'],
  intro: 'agentsIntro',
  lines: TEAM_LINES,
  prepare: () => ({ content: undefined, lines: TEAM_LINES }),
  create: (ctx) => new AgentsGame(ctx),
};
