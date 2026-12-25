import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { ANYWHERE, ITEMS, SETTINGS, STORIES, type Effect, type Item, type Option, type Setting, type Story } from './scenes.ts';
import {
  ALIVE_POINTS, COIN_POINTS, GOOD_POINTS, MOST_HEARTS, START_HEARTS, WARNED_POINTS, type AdventurePhone, type AdventureStep, type AdventureTv,
} from './view.ts';

const VOTE_MS = 40_000;
const OUTCOME_MS = 4500;
const OPENING_MS = 4000;
const END_MS = 4000;
const OWN_SCENES = 5;

interface Content {
  setting: Setting;
  opening: string;
  /** The last one is the finale. */
  stories: Story[];
  item: Item;
}

const isBad = ({ h = 0, c = 0 }: Effect) => h < 0 || c < 0;
const isGood = (effect: Effect) => !isBad(effect) && !!(effect.h || effect.c || effect.i);

class AdventureGame extends TimedGame implements Game {
  private phase: 'intro' | 'story' | 'final' = 'intro';
  private stage: AdventureStep['stage'] = 'opening';
  private at = -1;
  private hearts = START_HEARTS;
  private coins = 0;
  private items: Item[];
  private options: Option[] = [];
  private votes = new Map<Player, number>();
  private gained = new Map<Player, number>();
  private chosen?: number;
  private right = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'adventure');
    this.items = [content.item];
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('adventureIntro');
    this.step.hold(() => this.open());
  }

  private get story() {
    return this.content.stories[this.at];
  }

  private open() {
    this.phase = 'story';
    markUsed('adventure-settings', [this.content.setting]);
    this.ctx.music('spooky');
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(OPENING_MS, this.ctx.say({ text: this.content.opening }) + 800), () => this.nextStory());
    this.ctx.push();
  }

  private nextStory() {
    this.stage = 'vote';
    this.at++;
    markUsed('adventure', [this.story]);
    this.chosen = undefined;
    this.votes.clear();
    this.gained.clear();
    const [golden, plain] = [true, false].map((gold) => this.story.options.filter((o) => !!o.needs === gold));
    this.options = [...shuffle(plain), ...golden.filter((o) => this.items.includes(o.needs!))];
    this.board.newRound();
    this.ctx.sfx('whoosh');
    this.collectCalmly(VOTE_MS + this.ctx.say({ text: this.story.text }), () => this.resolve());
  }

  /** The most votes decide. In a tie, Norbert picks one of the best. */
  private decide() {
    const counts = this.options.map((_, i) => [...this.votes.values()].filter((v) => v === i).length);
    const most = Math.max(...counts);
    const best = counts.flatMap((n, i) => (n === most ? [i] : []));
    if (!most) this.ctx.say('adventureNobody');
    else if (best.length > 1) this.ctx.say('adventureTie');
    return pick(best);
  }

  private resolve() {
    this.stop();
    this.stage = 'outcome';
    this.chosen = this.decide();
    const { effect, outcome, needs } = this.options[this.chosen];
    if (needs) this.items = this.items.filter((i) => i !== needs);
    if (effect.i && !this.items.includes(effect.i)) this.items.push(effect.i);
    this.hearts = Math.max(0, Math.min(MOST_HEARTS, this.hearts + (effect.h ?? 0)));
    this.coins = Math.max(0, this.coins + (effect.c ?? 0));
    for (const [p, vote] of this.votes) {
      const points = vote === this.chosen ? (isGood(effect) ? GOOD_POINTS : 0) : isBad(effect) ? WARNED_POINTS : 0;
      if (!points) continue;
      this.gained.set(p, points);
      this.right.set(p, (this.right.get(p) ?? 0) + 1);
      this.board.award(p, points);
    }
    this.ctx.sfx(isBad(effect) ? (effect.h ? 'damage' : 'trombone') : isGood(effect) ? 'levelup' : 'pop');
    const spoken = this.ctx.say({ text: outcome });
    const last = this.at === this.content.stories.length - 1;
    const over = !this.hearts || last;
    if (this.hearts === 1 && (effect.h ?? 0) < 0 && !over) this.ctx.say('adventureLow');
    this.step.after(Math.max(OUTCOME_MS, spoken + 1500, this.ctx.talking() + 500), () => (over ? this.close() : this.nextStory()));
    this.ctx.push();
  }

  private close() {
    this.stage = 'end';
    const alive = this.hearts > 0;
    for (const p of this.ctx.players) this.board.award(p, this.coins * COIN_POINTS + (alive ? ALIVE_POINTS : 0));
    this.ctx.music('none');
    this.ctx.sfx(alive ? 'fanfare' : 'trombone');
    this.step.after(Math.max(END_MS, this.ctx.say(alive ? 'adventureAlive' : 'adventureDead') + 800), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'adventureWinner', loser: 'adventureLoser', record: 'adventureRecord', alone: 'adventureAloneEnd' },
      (p) => `chose well ${this.right.get(p) ?? 0} of ${this.at + 1} times`);
  }

  protected isDone(player: Player) {
    return this.votes.has(player);
  }

  private get voting() {
    return this.phase === 'story' && this.stage === 'vote';
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.voting || action !== 'vote' || this.votes.has(player) || !this.options[value as number]) return;
    this.votes.set(player, value as number);
    this.submitted();
  }

  autoplay(player: Player) {
    if (this.voting && Math.random() < 0.3) this.action(player, 'vote', Math.floor(Math.random() * this.options.length));
  }

  devActions(): DevAction[] {
    if (!this.voting) return [];
    return [
      { id: 'items', label: 'Give all items' },
      { id: 'low', label: 'One heart left' },
      { id: 'last', label: 'Go to the finale' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.voting) return;
    if (action === 'items' || action === 'last') {
      if (action === 'items') this.items = [...ITEMS];
      this.at = action === 'last' ? this.content.stories.length - 2 : this.at - 1;
      this.nextStory();
    } else if (action === 'low') {
      this.hearts = 1;
      this.ctx.push();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'story' && this.stage === 'opening');
  }

  private common(): AdventureStep {
    return {
      stage: this.stage, step: this.at + 1, steps: this.content.stories.length, chosen: this.chosen,
      options: this.options.map(({ label, needs }) => ({ label, needs })),
    };
  }

  tvView(): SceneView<AdventureTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const { setting, opening } = this.content;
    const option = this.stage === 'outcome' || this.stage === 'end' ? this.options[this.chosen!] : undefined;
    const alive = this.hearts > 0;
    return {
      scene: `story-${this.at + 1}${this.stage === 'end' ? 'end' : ''}`, timer: this.timer(),
      data: {
        ...this.common(), setting: setting.id, title: setting.title, hearts: this.hearts, coins: this.coins, items: this.items, alive,
        text: this.stage === 'opening' ? opening : option?.outcome ?? this.story.text, art: this.story?.art ?? [], effect: option?.effect,
        party: this.ctx.players.map((p) => p.id), voted: [...this.votes.keys()].map((p) => p.id),
        votes: option && this.options.map((_, i) => [...this.votes].flatMap(([p, v]) => (v === i ? [p.id] : []))),
      },
    };
  }

  playerView(player: Player): SceneView<AdventurePhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: `story-${this.at + 1}`, timer: this.timer(), data: { ...this.common(), vote: this.votes.get(player), gained: this.gained.get(player) ?? 0 } };
  }
}

const linesOf = (stories: Story[]) => stories.flatMap((s) => [s.text, ...s.options.map((o) => o.outcome)]);

export const adventure: GameDefinition<Content> = {
  id: 'adventure',
  name: 'Norbert\'s Terrible Adventure',
  tagline: 'He tells the story. You make the mistakes.',
  inspiredBy: 'choose-your-path books',
  min: 1,
  max: 10,
  minutes: 8,
  party: 'together',
  tags: ['kids', 'talk'],
  intro: 'adventureIntro',
  lines: [...SETTINGS.flatMap((s) => s.openings), ...linesOf(STORIES)],
  prepare() {
    const [setting] = pickUnused('adventure-settings', SETTINGS, 1);
    const middle = shuffle([...pickUnused('adventure', setting.scenes, OWN_SCENES), ...pickUnused('adventure', ANYWHERE, 1)]);
    const stories = [...middle, ...pickUnused('adventure', setting.finales, 1)];
    const useful = middle.flatMap((s) => s.options.flatMap((o) => (o.needs ? [o.needs] : [])));
    const opening = pick(setting.openings);
    return { content: { setting, opening, stories, item: pick(useful.length ? useful : ITEMS) }, lines: [opening, ...linesOf(stories)] };
  },
  create: (ctx, content) => new AdventureGame(ctx, content),
};
