import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { apply, describe, furnish, makeTrouble, type Trouble } from './changes.ts';
import { CHANGE_KINDS, ROOMS, type Change, type Room, type Thing } from './rooms.ts';
import { FIX_POINTS, MOST_TROUBLES, SURVIVE_POINTS, WRONG_POINTS, type MorningTv, type NoticeView, type SpotPhone, type SpotTv } from './view.ts';

const CAMERAS = 5;
const TOUR_MS = 6000;
const NIGHT_MS = 270_000;
/** How long the TV stays with a camera, by itself or because somebody chose it. */
const CAMERA_MS = 7000;
const CHOSEN_MS = 11_000;
const SWITCH_MS = 3000;
const FIRST_MS = 9000;
/** Between two changes, at the start of the night and at its end. */
const SLOWEST_MS = 22_000;
const FASTEST_MS = 13_000;
const LOCK_MS = 8000;
/** Whoever reports what somebody else has just fixed was only a bit slow. */
const LATE_MS = 5000;
const MORNING_MS = 9000;

interface Camera {
  room: Room;
  things: Thing[];
  troubles: Trouble[];
  /** What was fixed last, and when. */
  fixed?: { change: Change; at: number };
}

class SpotGame implements Game {
  private phase: 'intro' | 'tour' | 'night' | 'morning' | 'final' = 'intro';
  private step: Step;
  private viewing: Step;
  private trouble: Step;
  private cameras: Camera[];
  private camera = 0;
  private cut = 0;
  private switchAt = 0;
  private locked = new Map<Player, number>();
  private fixed = new Map<Player, number>();
  private last = new Map<Player, SpotPhone['last']>();
  private notices = 0;
  private notice?: NoticeView;
  private survived = false;
  private board: Scoreboard;
  private ending: Ending;

  constructor(private ctx: GameContext, rooms: Room[]) {
    this.step = new Step(ctx.clock);
    this.viewing = new Step(ctx.clock);
    this.trouble = new Step(ctx.clock);
    this.cameras = rooms.map((room) => ({ room, things: furnish(room), troubles: [] }));
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'spot');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('spotIntro');
    this.step.hold(() => {
      markUsed('spot-rooms', this.cameras.map((c) => c.room));
      this.phase = 'tour';
      this.ctx.music('calm');
      this.ctx.say('spotTour');
      this.visit(0);
    });
  }

  private visit(camera: number) {
    this.show(camera);
    this.step.after(TOUR_MS, () => (camera + 1 < CAMERAS ? this.visit(camera + 1) : this.startNight()));
  }

  private startNight() {
    this.phase = 'night';
    this.ctx.music('night');
    this.ctx.say('spotNight');
    this.step.after(NIGHT_MS, () => this.morning(true));
    this.trouble.after(FIRST_MS, () => this.disturb());
    this.view(0, CAMERA_MS);
  }

  private show(camera: number) {
    this.camera = camera;
    this.cut++;
    this.ctx.sfx('static');
    this.ctx.push();
  }

  private view(camera: number, ms: number) {
    this.show(camera);
    this.viewing.after(ms, () => this.view((this.camera + 1) % CAMERAS, CAMERA_MS));
  }

  private get troubles() {
    return this.cameras.reduce((sum, c) => sum + c.troubles.length, 0);
  }

  /** Changes something where nobody is looking. */
  private disturb() {
    const left = this.step.view().endsIn / NIGHT_MS;
    const crowd = this.ctx.players.length > 3 ? 0.85 : 1;
    this.trouble.after((FASTEST_MS + (SLOWEST_MS - FASTEST_MS) * left) * crowd, () => this.disturb());
    const hidden = this.cameras.filter((c, i) => i !== this.camera && c.troubles.length < 2);
    const calm = hidden.filter((c) => !c.troubles.length);
    const target = pick(calm.length ? calm : hidden);
    const trouble = target && makeTrouble(target.things, target.troubles);
    if (!trouble) return;
    target.troubles.push(trouble);
    const { troubles } = this;
    if (troubles >= MOST_TROUBLES) {
      this.morning(false);
      return;
    }
    if (troubles === MOST_TROUBLES - 1) {
      this.ctx.sfx('heartbeat');
      if (!this.ctx.talking()) this.ctx.say('spotWarn');
    }
    this.ctx.push();
  }

  private report(player: Player, index: number, change: Change) {
    const now = this.ctx.clock.now();
    if ((this.locked.get(player) ?? 0) > now) return;
    const camera = this.cameras[index];
    const at = camera.troubles.findIndex((t) => t.kind === change);
    const right = at >= 0;
    if (!right && camera.fixed?.change === change && now - camera.fixed.at < LATE_MS) {
      this.last.set(player, { n: ++this.notices, right: false, text: 'Somebody was faster' });
      this.ctx.push();
      return;
    }
    this.notice = { n: ++this.notices, who: player.id, room: camera.room.name, change, right };
    if (right) {
      camera.troubles.splice(at, 1);
      camera.fixed = { change, at: now };
      this.fixed.set(player, (this.fixed.get(player) ?? 0) + 1);
      this.board.award(player, FIX_POINTS);
      this.last.set(player, { n: this.notices, right, text: `Fixed! +${FIX_POINTS}` });
      this.ctx.sfx('good');
      if (index === this.camera) this.cut++;
    } else {
      this.locked.set(player, now + LOCK_MS);
      const lost = Math.min(WRONG_POINTS, this.board.of(player));
      this.board.award(player, -lost);
      this.last.set(player, { n: this.notices, right, text: lost ? `Nothing there. -${lost}` : 'Nothing there' });
      this.ctx.sfx('beep');
      this.ctx.buzz(player, 200);
    }
    if (!this.ctx.talking() && Math.random() < 0.6) this.ctx.say(right ? 'spotFixed' : 'spotWrong', nameOf(player));
    this.ctx.push();
  }

  private stopNight() {
    this.step.cancel();
    this.viewing.cancel();
    this.trouble.cancel();
  }

  private morning(survived: boolean) {
    this.stopNight();
    this.phase = 'morning';
    this.survived = survived;
    this.ctx.music('none');
    this.ctx.sfx(survived ? 'rooster' : 'scream');
    if (survived) for (const p of this.ctx.players) this.board.award(p, SURVIVE_POINTS);
    const line: LineKey = survived ? 'spotSurvived' : 'spotLost';
    this.step.after(Math.max(MORNING_MS, this.ctx.say(line) + 800), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stopNight();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'spotWinner', loser: 'spotLoser', record: 'spotRecord', alone: 'spotAloneEnd' }, (p) => {
      const fixed = this.fixed.get(p) ?? 0;
      return `fixed ${fixed} ${fixed === 1 ? 'thing' : 'things'}`;
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'night') return;
    if (action === 'watch' && isCamera(value) && value !== this.camera && this.ctx.clock.now() >= this.switchAt) {
      this.switchAt = this.ctx.clock.now() + SWITCH_MS;
      this.view(value, CHOSEN_MS);
    } else if (action === 'report' && Array.isArray(value) && isCamera(value[0]) && CHANGE_KINDS.includes(value[1])) this.report(player, value[0], value[1]);
  }

  autoplay(player: Player) {
    if (this.phase !== 'night') return;
    const chance = Math.random();
    const { troubles } = this.cameras[this.camera];
    if (chance < 0.12 && troubles.length) this.action(player, 'report', [this.camera, troubles[0].kind]);
    else if (chance > 0.985) this.action(player, 'report', [this.camera, pick(CHANGE_KINDS)]);
    else if (chance > 0.95) this.action(player, 'watch', Math.floor(Math.random() * CAMERAS));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'night') return [];
    return [
      { id: 'change', label: 'Change something' },
      { id: 'fix', label: 'Fixes one', player: true },
      { id: 'lost', label: 'End the night badly' },
      { id: 'over', label: 'Survive the night' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'night') return;
    if (action === 'change') this.disturb();
    else if (action === 'lost' || action === 'over') this.morning(action === 'over');
    else if (action === 'fix' && player) {
      const index = this.cameras.findIndex((c) => c.troubles.length);
      if (index >= 0) this.report(player, index, this.cameras[index].troubles[0].kind);
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  presence() {}

  canSkip() {
    return this.phase === 'intro';
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.stopNight();
  }

  tvView(): SceneView<SpotTv | MorningTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    if (this.phase === 'morning') {
      const missed = this.cameras.flatMap(({ room, things, troubles }) => troubles.map((t) => ({ room: room.name, text: describe(t, things) })));
      return { scene: 'morning', data: { survived: this.survived, missed, fixed: [...this.fixed.values()].reduce((a, b) => a + b, 0) } };
    }
    const { room: { id, name, wall, floor, pattern }, things, troubles } = this.cameras[this.camera];
    return {
      scene: 'watch', timer: this.phase === 'night' ? this.step.view() : undefined,
      data: {
        stage: this.phase, camera: this.camera, cut: this.cut, room: { id, name, wall, floor, pattern }, things: apply(things, troubles),
        rooms: this.cameras.map((c) => c.room.name), troubles: this.troubles, notice: this.notice,
        seats: this.ctx.players.map((p) => ({ id: p.id, score: this.board.of(p), fixed: this.fixed.get(p) ?? 0 })),
      },
    };
  }

  playerView(player: Player): SceneView<SpotPhone | FinalPhone | object> {
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    if (this.phase !== 'night') return { scene: this.phase, data: {} };
    const now = this.ctx.clock.now();
    return {
      scene: 'watch', timer: this.step.view(),
      data: {
        rooms: this.cameras.map((c) => c.room.name), camera: this.camera, locked: Math.max(0, (this.locked.get(player) ?? 0) - now),
        busy: Math.max(0, this.switchAt - now), last: this.last.get(player), score: this.board.of(player),
      },
    };
  }
}

const isCamera = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < CAMERAS;

export const spot: GameDefinition<Room[]> = {
  id: 'spot',
  name: 'Something Is Different',
  tagline: 'Watch the cameras of an empty hotel. It should stay empty.',
  inspiredBy: 'I\'m on Observation Duty',
  min: 1,
  max: 6,
  minutes: 7,
  party: 'together',
  tags: ['kids'],
  intro: 'spotIntro',
  prepare: () => ({ content: pickUnused('spot-rooms', ROOMS, CAMERAS), lines: [] }),
  create: (ctx, rooms) => new SpotGame(ctx, rooms),
};
