import { Offers, Purses } from '../../server/deals.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { DEALS } from './deals.ts';
import {
  CARDS, DEPTS, NOTES, type AuditTv, type AwardView, type BribeView, type Card, type Dept, type DirectorsPhone, type DirectorsTv,
  type HandView, type Note, type Role, type RoundStage, type ShowView, type Verdict,
} from './view.ts';

export const START_MONEY = 10;
const HAND = 2;
const MOST_CARDS = 3;
const LAST_MS = 30_000;
/** After a card, nobody loses the deal because the clock was nearly over. */
const BACK_MS = 20_000;
const CLOSING_MS = 8000;
const SHOW_MS = 4500;
const DROP = 2 / 3;
const NEWS = 1 / 4;
const HIGHLIGHTS = 8;
const SMALL_PAGE = 5;

type Pattern = [need: number, listed: number];
/** Who may sign each deal, by the number of players. The rounds are a multiple of the players, so all have the chair equally often. */
const PLANS: Record<number, { bargain: number; patterns: Pattern[] }> = {
  3: { bargain: 75_000, patterns: [[1, 1], [1, 1], [1, 1], [1, 2], [1, 2], [1, 2], [2, 2], [2, 2], [2, 2]] },
  4: { bargain: 85_000, patterns: [[1, 2], [1, 2], [2, 2], [2, 2], [2, 3], [2, 3], [2, 3], [1, 1]] },
  5: { bargain: 120_000, patterns: [[2, 3], [2, 3], [2, 2], [1, 3], [3, 4]] },
  6: { bargain: 115_000, patterns: [[2, 3], [2, 3], [2, 4], [3, 4], [2, 2], [3, 3]] },
};
/** Millions, by the number of signatures: the lowest, and how much more it can be. */
const VALUES: Record<number, [number, number]> = { 1: [12, 7], 2: [18, 11], 3: [26, 13] };

const DECK: Record<Card, number> = { veto: 2, scandal: 2, press: 3, leak: 2, takeover: 3, cousin: 2 };
/** With 3 players there is often nobody to swap. */
const SMALL_DECK: Record<Card, number> = { veto: 2, scandal: 3, press: 3, leak: 2, takeover: 1, cousin: 1 };
const CARD_LINES: Record<Card, LineKey> = {
  takeover: 'directorsTakeover', cousin: 'directorsCousin', veto: 'directorsVeto', scandal: 'directorsScandal', press: 'directorsPress', leak: 'directorsLeak',
};

interface Deal { id: string; text: string }

interface Bribe {
  from: Player;
  to: Player;
  amount: number;
  note: Note;
  round: number;
  /** The place in the order of everything that happened. */
  at: number;
  verdict?: Verdict;
  why?: string;
}

interface Closed { round: number; chair: Player; partners: Player[]; signed: boolean }

const millions = (n: number) => `${n} million.`;

class DirectorsGame extends TimedGame implements Game {
  private phase: 'intro' | 'meet' | 'round' | 'audit' | 'final' = 'intro';
  private stage: RoundStage = 'chair';
  private depts = new Map<Player, Dept>();
  private waiting: Player[];
  private patterns: Pattern[];
  private rounds: number;
  private current = -1;
  private chair!: Player;
  private deal!: Deal;
  private value = 0;
  private need = 1;
  private listed: Player[] = [];
  private timesListed = new Map<Player, number>();
  /** The partners in the contract, and what each one gets. The chair keeps the rest. */
  private shares = new Map<Player, number>();
  private version = 0;
  private signed = new Set<Player>();
  private refused = new Set<Player>();
  private lastChance = false;
  /** What is left of the clock while it stands still. */
  private rest = 0;
  private show?: ShowView;
  private hands = new Map<Player, Card[]>();
  private consoled = new Map<Player, Card>();
  private gained = new Map<Player, number>();
  private purses: Purses;
  private offers: Offers;
  private bribes: Bribe[] = [];
  private played: { player: Player; at: number }[] = [];
  private closed: Closed[] = [];
  private clock = 0;
  private prices = [100];
  private salaries = new Map<Player, number>();
  private audit: AuditTv = { stage: 'open', bribes: [], number: 0, of: 0, balances: [], titles: [] };
  private scores: Scoreboard;

  constructor(ctx: GameContext, private deals: Deal[]) {
    super(ctx);
    const { players } = ctx;
    this.purses = new Purses(players, START_MONEY);
    this.offers = new Offers(this.purses);
    this.scores = new Scoreboard(players);
    const plan = PLANS[players.length];
    this.rounds = plan.patterns.length;
    const order = shuffle(players);
    this.waiting = Array.from({ length: this.rounds }, (_, i) => order[i % order.length]);
    // With 3 players, everybody chairs each kind of deal once.
    const kinds = shuffle([0, 3, 6]);
    this.patterns = players.length === 3
      ? [0, 1, 2].flatMap((lap) => [0, 1, 2].map((seat) => plan.patterns[kinds[(lap + seat) % 3]]))
      : shuffle(plan.patterns);
    const depts = shuffle(Object.keys(DEPTS) as Dept[]);
    players.forEach((p, i) => {
      this.depts.set(p, depts[i]);
      this.salaries.set(p, START_MONEY);
      this.hands.set(p, []);
      for (let n = 0; n < HAND; n++) this.draw(p);
    });
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('directorsIntro');
    this.step.hold(() => this.meet());
  }

  private meet() {
    this.phase = 'meet';
    this.ctx.music('lounge');
    this.ctx.sfx('door');
    this.step.after(Math.max(7000, this.ctx.say('directorsMeet') + 1500), () => this.nextRound());
    this.ctx.push();
  }

  private draw(player: Player) {
    const hand = this.hands.get(player)!;
    if (hand.length >= MOST_CARDS) return undefined;
    const deck = this.ctx.players.length === 3 ? SMALL_DECK : DECK;
    const card = pick((Object.keys(deck) as Card[]).filter((c) => !hand.includes(c)).flatMap((c) => Array<Card>(deck[c]).fill(c)));
    hand.push(card);
    return card;
  }

  private nextRound() {
    this.stop();
    this.current++;
    if (this.current >= this.rounds) {
      this.startAudit();
      return;
    }
    this.phase = 'round';
    this.stage = 'chair';
    this.deal = this.deals[this.current % this.deals.length];
    markUsed('directors-deals', [this.deal]);
    const at = Math.max(0, this.waiting.findIndex((p) => p.connected));
    [this.chair] = this.waiting.splice(at, 1);
    const [need, listed] = this.patterns[this.current];
    this.need = need;
    const [low, more] = VALUES[need];
    this.value = low + Math.floor(Math.random() * more);
    const times = (p: Player) => this.timesListed.get(p) ?? 0;
    this.listed = shuffle(this.ctx.players.filter((p) => p !== this.chair)).sort((a, b) => times(a) - times(b)).slice(0, listed);
    for (const p of this.listed) this.timesListed.set(p, times(p) + 1);
    this.setContract(new Map(need === listed ? this.listed.map((p) => [p, 0]) : []));
    this.lastChance = false;
    this.show = undefined;
    this.consoled.clear();
    this.gained.clear();
    this.offers.clear();
    this.ctx.music('lounge');
    this.ctx.sfx('door');
    this.step.after(this.ctx.say('directorsChair', nameOf(this.chair)) + 500, () => this.showDeal());
    this.ctx.push();
  }

  private showDeal() {
    this.stage = 'deal';
    this.ctx.sfx('paper');
    const spoken = this.ctx.say('directorsDeal', { text: `${this.deal.text}.` }, { text: millions(this.value) });
    this.step.after(Math.max(5000, spoken + 700), () => {
      const start = this.ctx.say('directorsOpen');
      this.ctx.buzz(this.chair, 200);
      this.bargain(PLANS[this.ctx.players.length].bargain + start);
    });
    this.ctx.push();
  }

  private bargain(ms: number) {
    this.stage = 'bargain';
    this.show = undefined;
    this.collect(ms, () => this.timeUp(), false);
  }

  /** Any new contract needs new signatures. */
  private setContract(shares: Map<Player, number>) {
    this.shares = shares;
    this.version++;
    this.signed.clear();
    this.refused.clear();
  }

  private changeValue(value: number) {
    const smaller = Math.min(1, value / this.value);
    this.value = value;
    this.setContract(new Map([...this.shares].map(([p, share]) => [p, Math.floor(share * smaller)])));
  }

  private get kept() {
    return this.value - [...this.shares.values()].reduce((sum, share) => sum + share, 0);
  }

  private get complete() {
    return this.shares.size === this.need;
  }

  private timeUp() {
    if (this.lastChance) this.lose();
    else this.drop();
  }

  private drop() {
    this.stop();
    const before = this.value;
    this.lastChance = true;
    this.changeValue(Math.max(3, Math.round(before * DROP)));
    this.prices.push(Math.max(8, this.prices[this.prices.length - 1] - 4));
    this.stage = 'drop';
    this.show = { kind: 'drop', title: 'Last chance', text: `Nobody signed in time. The deal falls from ${before} to ${this.value} million.` };
    this.ctx.sfx('trombone');
    this.step.after(Math.max(SHOW_MS, this.ctx.say('directorsDrop') + 600), () => {
      this.ctx.music('tense');
      this.bargain(LAST_MS);
    });
    this.ctx.push();
  }

  private close() {
    this.stop();
    this.stage = 'closing';
    this.show = undefined;
    this.ctx.sfx('hammer');
    this.step.after(Math.max(CLOSING_MS, this.ctx.say('directorsClosing') + 5000), () => this.win());
    this.ctx.push();
  }

  private win() {
    this.stop();
    this.stage = 'signed';
    this.pay(this.chair, this.kept);
    for (const [p, share] of this.shares) this.pay(p, share);
    this.end(true);
    this.ctx.music('none');
    this.ctx.sfx('stamp');
    this.step.after(900, () => {
      this.ctx.sfx('till');
      this.step.after(Math.max(7500, this.ctx.say('directorsSigned') + 3500), () => this.nextRound());
    });
    this.ctx.push();
  }

  private pay(player: Player, amount: number) {
    this.purses.add(player, amount);
    this.gained.set(player, amount);
    this.salaries.set(player, this.salaries.get(player)! + amount);
  }

  private lose() {
    this.stop();
    this.stage = 'lost';
    this.show = {
      kind: 'lost', by: this.chair.id, title: 'No deal', text: `${this.chair.name} goes home with nothing. So does everybody else.`,
    };
    this.end(false);
    this.ctx.music('none');
    this.ctx.sfx('boo');
    this.step.after(Math.max(7000, this.ctx.say('directorsLost', nameOf(this.chair)) + 3000), () => this.nextRound());
    this.ctx.push();
  }

  private end(signed: boolean) {
    for (const p of this.ctx.players) {
      if (this.gained.get(p)) continue;
      const card = this.draw(p);
      if (card) this.consoled.set(p, card);
    }
    const last = this.prices[this.prices.length - 1];
    this.prices.push(Math.max(4, last - Math.round(last * (signed ? 0.08 : 0.24)) - 1));
    this.closed.push({ round: this.current, chair: this.chair, partners: [...this.shares.keys()], signed });
    for (const bribe of this.bribes) if (bribe.round === this.current && bribe.note !== 'later') this.judge(bribe, signed);
    for (const p of this.ctx.players) this.offers.withdraw(p);
  }

  /** Whether they did what they were paid for. */
  private judge(bribe: Bribe, signed: boolean) {
    const { from, to, note, at } = bribe;
    const say = (verdict: Verdict, why: string) => Object.assign(bribe, { verdict, why });
    const partner = this.shares.has(to);
    const name = to.name;
    switch (note) {
      case 'sign':
        if (!partner) return say('void', `${name} was never asked to sign`);
        return this.signed.has(to) ? say('kept', `${name} signed, as ordered`) : say('broken', `${name} never signed`);
      case 'refuse':
        if (!partner) return say('void', `${name} was never asked to sign`);
        return signed ? say('broken', `${name} signed anyway`) : say('kept', `${name} did not sign`);
      case 'choose':
        if (to === this.chair && this.shares.has(from)) return signed ? say('kept', `${from.name} got the place`) : say('void', 'There was no deal in the end');
        return to === this.chair ? say('broken', `${from.name} was left out`) : say('void', `${name} was not in charge`);
      case 'card':
      case 'quiet': {
        const used = this.played.some((c) => c.player === to && c.at > at);
        if (note === 'card') return used ? say('kept', `${name} used a card`) : say('broken', `${name} never used one`);
        return used ? say('broken', `${name} used a card anyway`) : say('kept', `${name} used no cards`);
      }
    }
  }

  /** What was paid "for later" is settled when they sign a deal together, later. */
  private judgeLater() {
    for (const bribe of this.bribes) {
      if (bribe.note !== 'later') continue;
      const both = (d: Closed) => [d.chair, ...d.partners].includes(bribe.from) && [d.chair, ...d.partners].includes(bribe.to);
      const kept = this.closed.some((d) => d.round > bribe.round && d.signed && both(d));
      bribe.verdict = kept ? 'kept' : 'broken';
      bribe.why = kept ? 'They signed a deal together, later' : 'Later never came';
    }
  }

  protected isDone() {
    return false;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round' || !['bargain', 'closing', 'card', 'drop'].includes(this.stage)) return;
    const v = (value ?? {}) as Record<string, unknown>;
    const find = (id: unknown) => this.ctx.players.find((p) => p.id === id);
    if (action === 'offer') {
      const to = find(v.to);
      if (!to || !Object.hasOwn(NOTES, String(v.note)) || !Number(v.amount)) return;
      if (this.offers.make(player, to, v.amount, String(v.note))) this.ctx.push();
      else this.ctx.reject(player, 'You do not have that much money.');
    } else if (action === 'withdraw') {
      const to = find(value);
      if (to) this.offers.withdraw(player, to);
      this.ctx.push();
    } else if (action === 'answer') this.answer(player, v.id, v.yes === true);
    else if (action === 'split' && player === this.chair && this.stage === 'bargain') this.split(value);
    else if (action === 'sign') this.sign(player, value);
    else if (action === 'refuse' && this.stage === 'bargain' && this.shares.has(player) && !this.refused.has(player)) {
      this.signed.delete(player);
      this.refused.add(player);
      this.ctx.sfx('clang');
      this.ctx.push();
    } else if (action === 'card') this.play(player, v.card as Card, v.choice);
  }

  private answer(player: Player, id: unknown, yes: boolean) {
    const offer = this.offers.answer(player, id, yes);
    if (!offer) return;
    if (yes) this.bribes.push({ from: offer.from, to: player, amount: offer.amount, note: offer.note as Note, round: this.current, at: this.clock++ });
    this.ctx.push();
  }

  private split(value: unknown) {
    if (!Array.isArray(value) || value.length > this.need) return;
    const shares = new Map<Player, number>();
    for (const { id, share } of value as { id?: unknown; share?: unknown }[]) {
      const player = this.listed.find((p) => p.id === id);
      if (!player || !Number.isInteger(share) || (share as number) < 0) return;
      shares.set(player, share as number);
    }
    const total = [...shares.values()].reduce((sum, share) => sum + share, 0);
    if (total > this.value || shares.size !== value.length) return;
    if (shares.size === this.shares.size && [...shares].every(([p, share]) => this.shares.get(p) === share)) return;
    this.setContract(shares);
    this.ctx.push();
  }

  private sign(player: Player, version: unknown) {
    if (this.stage !== 'bargain' || !this.shares.has(player) || this.signed.has(player)) return;
    if (version !== this.version) {
      this.ctx.reject(player, 'The contract has just changed. Read it again.');
      return;
    }
    if (!this.complete) return;
    this.refused.delete(player);
    this.signed.add(player);
    if (this.signed.size === this.need) {
      this.rest = this.step.view().endsIn;
      this.close();
      return;
    }
    this.ctx.sfx('stamp');
    this.ctx.push();
  }

  private roleOf = (player: Player): Role => (player === this.chair ? 'chair' : this.listed.includes(player) ? 'listed' : 'out');

  private label = (player: Player) => `${DEPTS[this.depts.get(player)!]} (${player.name})`;

  /** What a card needs to know. A card without a valid target can't be used. */
  private optionsOf(player: Player, card: Card): HandView['options'] {
    if (card === 'takeover') {
      if (this.roleOf(player) !== 'out') return [];
      return this.listed.map((p) => ({ value: p.id, label: this.label(p) }));
    }
    if (card !== 'cousin') return [];
    const out = this.ctx.players.filter((p) => this.roleOf(p) === 'out' && p !== player);
    return this.listed.flatMap((p) => out.map((q) => ({ value: `${p.id}>${q.id}`, label: `${p.name} out, ${q.name} in` })));
  }

  private playable(player: Player, card: Card) {
    if (this.stage !== 'bargain' && this.stage !== 'closing') return false;
    return card !== 'takeover' && card !== 'cousin' ? true : this.optionsOf(player, card).length > 0;
  }

  private swap(out: Player, next: Player) {
    this.listed = this.listed.map((p) => (p === out ? next : p));
    this.setContract(new Map([...this.shares].map(([p, share]) => [p === out ? next : p, share])));
  }

  private play(player: Player, card: Card, choice: unknown) {
    const hand = this.hands.get(player)!;
    if (!hand.includes(card)) return;
    if (!this.playable(player, card)) {
      this.ctx.reject(player, 'Not now. One drama at a time.');
      return;
    }
    const options = this.optionsOf(player, card);
    if (options.length && !options.some((o) => o.value === choice)) return;
    const closing = this.stage === 'closing';
    if (!closing) this.rest = this.step.view().endsIn;
    this.stop();
    hand.splice(hand.indexOf(card), 1);
    this.played.push({ player, at: this.clock++ });
    this.stage = 'card';
    this.show = { kind: card, by: player.id, title: CARDS[card].name, ...this.effect(player, card, choice) };
    this.ctx.sfx(card === 'veto' ? 'clang' : card === 'press' ? 'applause' : card === 'leak' ? 'shutter' : card === 'scandal' ? 'scream' : 'door');
    const time = Math.max(SHOW_MS + (this.show.envelope ? 1500 : 0), this.ctx.say(CARD_LINES[card], nameOf(player)) + 900);
    this.step.after(time, () => {
      if (card === 'veto') this.timeUp();
      else if (closing && this.signed.size === this.need) this.close();
      else this.bargain(Math.max(this.rest, BACK_MS));
    });
    this.ctx.push();
  }

  private effect(player: Player, card: Card, choice: unknown): Pick<ShowView, 'text' | 'envelope'> {
    const before = this.value;
    const change = Math.max(2, Math.round(before * NEWS));
    const find = (id: string) => this.ctx.players.find((p) => p.id === id)!;
    switch (card) {
      case 'veto': return { text: this.lastChance ? 'This was the last chance. The deal is dead.' : 'The time for this deal is up.' };
      case 'scandal':
        this.changeValue(Math.max(2, before - change));
        return { text: `The deal falls from ${before} to ${this.value} million. The contract needs new signatures.` };
      case 'press':
        this.changeValue(before + change);
        return { text: `The deal rises from ${before} to ${this.value} million. The contract needs new signatures.` };
      case 'takeover': {
        const out = find(String(choice));
        this.swap(out, player);
        return { text: `${this.label(player)} takes the place of ${this.label(out)}.` };
      }
      case 'cousin': {
        const [out, next] = String(choice).split('>').map(find);
        this.swap(out, next);
        return { text: `${this.label(out)} is out. ${this.label(next)} is in.` };
      }
      case 'leak': {
        const fattest = this.bribes.filter((b) => b.round === this.current).sort((a, b) => b.amount - a.amount)[0];
        if (!fattest) return { text: 'There are no envelopes in this deal. Nobody believes it.' };
        const { from, to, amount, note } = fattest;
        return {
          text: `${from.name} paid ${to.name} ${amount} million, with a note: "${NOTES[note]}".`,
          envelope: { from: from.id, to: to.id, amount, note },
        };
      }
    }
  }

  private viewOf = ({ from, to, amount, note, round, verdict, why }: Bribe, judged = true): BribeView => ({
    from: from.id, to: to.id, amount, note, deal: round + 1, ...(judged && { verdict, why }),
  });

  private startAudit() {
    this.stop();
    this.phase = 'audit';
    this.judgeLater();
    this.ctx.music('sneak');
    this.ctx.sfx('latch');
    this.audit = { ...this.audit, stage: 'open', of: this.bribes.length, balances: this.balances() };
    const juice = (b: Bribe) => (b.verdict === 'broken' ? 100 : b.verdict === 'void' ? -100 : 0) + b.amount * 3 + b.round / 10;
    const best = [...this.bribes].sort((a, b) => juice(a) - juice(b)).slice(-HIGHLIGHTS);
    const small = this.bribes.filter((b) => !best.includes(b));
    const pages = Array.from({ length: Math.ceil(small.length / SMALL_PAGE) }, (_, i) => small.slice(i * SMALL_PAGE, (i + 1) * SMALL_PAGE));
    this.step.after(Math.max(6000, this.ctx.say('directorsAudit') + 1200), () => {
      if (!this.bribes.length) {
        this.audit = { ...this.audit, stage: 'clean' };
        this.ctx.sfx('sniff');
        this.step.after(Math.max(4500, this.ctx.say('directorsClean') + 1000), () => this.showFinal());
        this.ctx.push();
        return;
      }
      if (pages.length) this.ctx.say('directorsSmall');
      this.showSmall(pages, best);
    });
    this.ctx.push();
  }

  private balances = () => this.ctx.players.map((p) => ({ id: p.id, money: this.salaries.get(p)! }));

  /** Moves the money of these envelopes on the board of the auditors. */
  private settle(bribes: Bribe[]) {
    for (const { from, to, amount } of bribes) {
      this.salaries.set(from, this.salaries.get(from)! - amount);
      this.salaries.set(to, this.salaries.get(to)! + amount);
    }
    return this.balances();
  }

  private showSmall(pages: Bribe[][], best: Bribe[]) {
    const page = pages.shift();
    if (!page) {
      this.showBest(best);
      return;
    }
    this.ctx.sfx('paper');
    this.audit = {
      ...this.audit, stage: 'small', bribes: page.map((b) => this.viewOf(b)), number: this.audit.number + page.length, balances: this.settle(page),
    };
    this.step.after(Math.max(2000 + page.length * 900, pages.length ? 0 : this.ctx.talking() + 400), () => this.showSmall(pages, best));
    this.ctx.push();
  }

  private showBest(best: Bribe[]) {
    const bribe = best.shift();
    if (!bribe) {
      this.showTitles(this.titles());
      return;
    }
    this.ctx.sfx('coin');
    this.audit = {
      ...this.audit, stage: 'paid', bribes: [this.viewOf(bribe, false)], number: this.audit.number + 1, balances: this.settle([bribe]),
    };
    this.step.after(2600, () => {
      this.audit = { ...this.audit, stage: 'verdict', bribes: [this.viewOf(bribe)] };
      this.ctx.sfx(bribe.verdict === 'broken' ? 'damage' : 'stamp');
      const line = bribe.verdict === 'broken' ? 'directorsBroken' : bribe.verdict === 'kept' ? 'directorsKept' : 'directorsVoid';
      this.step.after(Math.max(3000, this.ctx.say(line) + 600), () => this.showBest(best));
      this.ctx.push();
    });
    this.ctx.push();
  }

  private titles(): AwardView[] {
    const best = (title: string, count: (p: Player) => number, text: (n: number) => string): AwardView[] => {
      const [top] = shuffle(this.ctx.players).map((p) => ({ p, n: count(p) })).sort((a, b) => b.n - a.n);
      return top.n > 0 ? [{ title, id: top.p.id, text: text(top.n) }] : [];
    };
    const sum = (list: Bribe[]) => list.reduce((total, b) => total + b.amount, 0);
    return [
      ...best('The open wallet', (p) => sum(this.bribes.filter((b) => b.from === p)), (n) => `paid ${n} million in envelopes`),
      ...best('The open hand', (p) => sum(this.bribes.filter((b) => b.to === p)), (n) => `accepted ${n} million in envelopes`),
      ...best('The empty promise', (p) => this.bribes.filter((b) => b.to === p && b.verdict === 'broken').length,
        (n) => `broke ${n} ${n === 1 ? 'promise' : 'promises'}`),
    ];
  }

  private showTitles(left: AwardView[]) {
    const [next, ...rest] = left;
    if (!next) {
      this.showFinal();
      return;
    }
    const first = this.audit.stage !== 'titles';
    this.audit = { ...this.audit, stage: 'titles', bribes: [], titles: [...this.audit.titles, next] };
    this.ctx.sfx('ding');
    const spoken = first ? this.ctx.say('directorsTitles') : 0;
    this.step.after(rest.length ? Math.max(2600, spoken) : 4500, () => this.showTitles(rest));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    for (const p of this.ctx.players) this.scores.award(p, this.purses.of(p));
    this.scores.finale(this.ctx, this.step, 'directorsWinner', 'directorsLoser');
  }

  autoplay(player: Player) {
    if (this.phase !== 'round' || (this.stage !== 'bargain' && this.stage !== 'closing')) return;
    const { sent, received, free } = this.offers.phone(player);
    const open = received.find((o) => o.state === 'open');
    if (open && Math.random() < 0.4) this.action(player, 'answer', { id: open.id, yes: Math.random() < 0.8 });
    if (free > 1 && !sent.some((o) => o.state === 'open') && Math.random() < 0.02) this.autoBribe(player, free);
    const card = pick(this.hands.get(player)!);
    if (card && this.playable(player, card) && Math.random() < (this.stage === 'closing' ? 0.03 : 0.004)) {
      this.action(player, 'card', { card, choice: this.optionsOf(player, card).length ? pick(this.optionsOf(player, card)).value : undefined });
    } else if (this.stage !== 'bargain') return;
    else if (player === this.chair) this.autoSplit();
    else if (this.shares.has(player) && !this.signed.has(player) && !this.refused.has(player) && Math.random() < 0.12) {
      const paidFor = (note: Note) => this.bribes.some((b) => b.round === this.current && b.to === player && b.note === note);
      const fair = (this.value / (this.need + 1)) * (this.lastChance ? 0.5 : 0.85) * (paidFor('sign') ? 0.6 : 1) * (paidFor('refuse') ? 1.5 : 1);
      if (this.complete && this.shares.get(player)! >= fair) this.action(player, 'sign', this.version);
      else this.action(player, 'refuse', undefined);
    }
  }

  private autoBribe(player: Player, free: number) {
    const to = pick(this.ctx.players.filter((p) => p !== player));
    const role = this.roleOf(to);
    const notes: Note[] = role === 'chair' ? ['choose', 'quiet', 'card', 'later'] : role === 'listed' ? ['sign', 'sign', 'refuse', 'later'] : ['quiet', 'card', 'later'];
    this.action(player, 'offer', { to: to.id, amount: 1 + Math.floor(Math.random() * Math.min(4, free - 1)), note: pick(notes) });
  }

  private autoSplit() {
    if (Math.random() > 0.15) return;
    const draft = [...this.shares].map(([p, share]) => ({ id: p.id, share: share + (this.refused.has(p) || !share ? Math.ceil(this.value / 8) : 0) }));
    const rest = this.listed.filter((p) => !this.shares.has(p));
    if (draft.length < this.need) draft.push({ id: pick(rest).id, share: Math.ceil(this.value / 5) });
    else if (rest.length && this.refused.size && Math.random() < 0.3) draft.splice(0, 1, { id: pick(rest).id, share: Math.ceil(this.value / 4) });
    this.action(this.chair, 'split', draft);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const dealing = this.phase === 'round' && this.stage !== 'signed' && this.stage !== 'lost';
    return [
      ...(dealing ? [
        { id: 'sign', label: 'Everybody signs' }, { id: 'drop', label: 'The time is up' }, { id: 'lose', label: 'Lose the deal' },
        { id: 'bribes', label: 'Take five envelopes' },
      ] : []),
      ...(this.phase === 'audit' ? [] : [{ id: 'audit', label: 'Skip to the audit' }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'game') {
      if (!player || this.phase === 'final') return;
      const best = Math.max(...this.ctx.players.filter((p) => p !== player).map(this.purses.of));
      this.purses.add(player, Math.max(0, best + 5 - this.purses.of(player)));
      this.showFinal();
      return;
    }
    if (action === 'audit' && this.phase !== 'audit' && this.phase !== 'final') this.startAudit();
    if (this.phase !== 'round' || this.stage === 'signed' || this.stage === 'lost') return;
    if (action === 'bribes') {
      this.stage = 'bargain';
      for (let i = 0; i < 5; i++) {
        const from = pick(this.ctx.players);
        const free = this.offers.free(from);
        if (free < 2) continue;
        this.autoBribe(from, free);
        for (const p of this.ctx.players) for (const o of this.offers.phone(p).received) this.answer(p, o.id, true);
      }
      this.bargain(LAST_MS);
    } else if (action === 'sign') {
      const partners = [...new Set([...this.shares.keys(), ...this.listed])].slice(0, this.need);
      this.setContract(new Map(partners.map((p) => [p, Math.floor(this.value / (this.need + 1))])));
      this.signed = new Set(partners);
      this.rest = BACK_MS;
      this.close();
    } else if (action === 'drop') this.timeUp();
    else if (action === 'lose') this.lose();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'meet';
  }

  private get clockView() {
    return this.stage === 'closing' ? this.step.view() : this.timer();
  }

  tvView(): SceneView<DirectorsTv> {
    const { players } = this.ctx;
    if (this.phase === 'meet') {
      return { scene: 'meet', data: { directors: players.map((p) => ({ id: p.id, dept: this.depts.get(p)! })), start: START_MONEY } };
    }
    if (this.phase === 'audit') return { scene: 'audit', data: this.audit };
    if (this.phase !== 'round') return { scene: this.phase, data: this.scores.tv() };
    const over = this.stage === 'signed' || this.stage === 'lost';
    const hidden = this.stage === 'chair';
    return {
      scene: `round-${this.current}`,
      timer: this.clockView,
      data: {
        stage: this.stage,
        number: this.current + 1,
        of: this.rounds,
        chair: this.chair.id,
        deal: hidden ? undefined : this.deal.text,
        value: hidden ? 0 : this.value,
        need: this.need,
        seats: players.map((p) => ({
          id: p.id,
          dept: this.depts.get(p)!,
          role: hidden && p !== this.chair ? 'out' : this.roleOf(p),
          cards: this.hands.get(p)!.length,
          share: hidden ? undefined : p === this.chair ? this.kept : this.shares.get(p),
          signed: this.signed.has(p),
          refused: this.refused.has(p),
          consoled: this.consoled.has(p),
        })),
        lastChance: this.lastChance,
        show: this.show,
        prices: this.prices,
        envelopes: over ? this.bribes.filter((b) => b.round === this.current).length : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<DirectorsPhone> {
    const score = this.scores.phone(player);
    if (this.phase !== 'round') {
      const start = { dept: this.depts.get(player)!, money: START_MONEY } as DirectorsPhone;
      return { scene: this.phase, data: { ...start, ...score } };
    }
    const over = this.stage === 'signed' || this.stage === 'lost';
    const soon = this.stage === 'chair' || this.stage === 'deal';
    return {
      scene: `${over ? 'result' : soon ? 'soon' : 'talks'}-${this.current}`,
      timer: this.clockView,
      data: {
        ...score,
        stage: this.stage,
        dept: this.depts.get(player)!,
        role: soon && player !== this.chair ? 'out' : this.roleOf(player),
        money: this.purses.of(player),
        chair: this.chair.id,
        deal: soon ? '' : this.deal.text,
        value: soon ? 0 : this.value,
        need: this.need,
        version: this.version,
        complete: this.complete,
        people: this.ctx.players.map((p) => ({
          id: p.id, dept: this.depts.get(p)!, role: soon ? 'out' : this.roleOf(p),
          share: soon ? undefined : p === this.chair ? this.kept : this.shares.get(p), signed: this.signed.has(p), refused: this.refused.has(p),
        })),
        offers: this.offers.phone(player),
        hand: this.hands.get(player)!.map((card) => ({ card, playable: this.playable(player, card), options: this.optionsOf(player, card) })),
        lastChance: this.lastChance,
        gained: this.gained.get(player) ?? 0,
        newCard: this.consoled.get(player),
      },
    };
  }
}

const AMOUNTS = Object.values(VALUES).flatMap(([low, more]) => Array.from({ length: more }, (_, i) => low + i));
const MILLIONS = [...new Set(AMOUNTS)].map(millions);
const MOST_ROUNDS = Math.max(...Object.values(PLANS).map((p) => p.patterns.length));

export const directors: GameDefinition<Deal[]> = {
  id: 'directors',
  name: 'The Board of Directors',
  tagline: 'A terrible company needs terrible people.',
  inspiredBy: 'Intrigue and I\'m the Boss!',
  min: 3,
  max: 6,
  minutes: 15,
  party: 'rivals',
  tags: ['dark', 'money', 'talk', 'lies'],
  intro: 'directorsIntro',
  lines: [...MILLIONS, ...DEALS.map((d) => `${d.text}.`)],
  prepare() {
    const content = pickUnused('directors-deals', DEALS, MOST_ROUNDS);
    return { content, lines: [...content.map((d) => `${d.text}.`), ...MILLIONS] };
  },
  create: (ctx, deals) => new DirectorsGame(ctx, [...deals]),
};
