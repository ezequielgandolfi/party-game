import { randomBytes } from 'node:crypto';
import type { WebSocket } from 'ws';
import { NICKNAMES, type LineKey } from '../narration/lines.ts';
import {
  LOOK_COUNT, type Browse, type DevAction, type FromClient, type Opening, type PublicPlayer, type SceneView, type Sfx, type ToPhone, type ToTv, type UpdateView,
} from '../shared/protocol.ts';
import { PausableClock } from '../shared/pausable.ts';
import { readFavorites, saveFavorite } from './favorites.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from './game.ts';
import { linesOf, nameOf, nickname, type Narrator, type Part } from './narrator.ts';
import { pick } from './random.ts';
import { countPlay, isSort, readSort, saveSort, sortGames } from './shelf.ts';
import { markUsed, pickUnused } from './used.ts';

export const MAX_PLAYERS = 10;
/** The longest wait for recordings. After it, lines that aren't ready show as subtitles. */
const START_WAIT_MS = 15_000;
const NAME_WAIT_MS = 8000;
/** Nobody touches anything in the lobby: a joke after this long, and then more, further and further apart. */
const FIRST_JOKE_MS = 40_000;
const LAST_JOKE_MS = 180_000;
const MOST_JOKES = 15;
/** What he says in the lobby, recorded before the content of the games. */
const LOBBY_KINDS: LineKey[] = ['hello', 'lobbyJoke', 'welcome', 'backToLobby', 'renamed'];
const VIRTUAL_NAMES = ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gus', 'Hana', 'Ivo', 'Jo'].map((n) => `${n} (bot)`);

const tidy = (name: string) => name.trim().replace(/\s+/g, ' ').slice(0, 12).trim();

interface RoomOptions {
  code: string;
  joinUrl: string;
  qr: string;
  games: GameDefinition[];
  narrator: Narrator;
  version: string;
  update: () => UpdateView | undefined;
}

export class Room {
  readonly code: string;
  lastActive = Date.now();
  private players: Player[] = [];
  private tvs = new Set<WebSocket>();
  private devTvs = new WeakSet<WebSocket>();
  /** Everything that a pause has to stop runs on this. */
  private clock = new PausableClock();
  private quietAt = 0;
  private phones = new Map<string, WebSocket>();
  private game?: { def: GameDefinition; run: Game; players: Player[]; lines: string[] };
  private starting?: string;
  private prepared = new Map<GameDefinition, Prepared<unknown>>();
  private newcomers: Player[] = [];
  /** Who got the remote from the previous lead player. Without them, it's the first who is here. */
  private lead?: Player;
  /** Who was here when the game was paused, and what phones sent just before they knew. */
  private paused?: { here: Player[]; late: (() => void)[] };
  private greeting = false;
  private gameCount = 0;
  private browsed?: string;
  /** Whether the game waits for the lead player before its first round. */
  private introducing = false;
  private explained?: number;
  private rules = false;
  private onlyFavorites = false;
  private onlyPlayable = false;
  private boredom?: NodeJS.Timeout;
  private jokes = 0;
  private autoplay?: number;

  constructor(private options: RoomOptions) {
    this.code = options.code;
    for (const def of options.games) this.prepare(def);
  }

  private prepare(def: GameDefinition) {
    if (def.prepare) this.prepared.set(def, def.prepare());
  }

  /** What Norbert will soon say here, the most urgent first. */
  parts(): Part[] {
    const { games } = this.options;
    const text = (line: string) => ({ text: line });
    return [
      ...games.filter((g) => g.name === this.starting).flatMap((g) => this.opening(g)),
      ...this.players.map(nameOf),
      ...(this.game ? [...this.game.lines, ...linesOf(this.game.def.id)].map(text)
        : [...games.map((g) => g.intro), ...LOBBY_KINDS, ...games.flatMap((g) => this.prepared.get(g)?.lines ?? []).map(text)]),
    ];
  }

  private opening(def: GameDefinition): Part[] {
    return [def.intro, ...(this.prepared.get(def)?.lines ?? []).slice(0, 1).map((text) => ({ text }))];
  }

  get empty() {
    return this.tvs.size === 0 && this.phones.size === 0;
  }

  get playing() {
    return this.game !== undefined || this.starting !== undefined;
  }

  refresh() {
    this.push();
  }

  addTv(ws: WebSocket, dev: boolean) {
    this.tvs.add(ws);
    if (dev) this.devTvs.add(ws);
    ws.on('close', () => {
      this.tvs.delete(ws);
      this.lastActive = Date.now();
    });
    this.send(ws, this.tvState(dev));
    if (this.game) return;
    this.send(ws, { t: 'music', name: 'lobby' });
    this.wakeUp();
    if (this.players.length === 0) this.interrupt('hello');
  }

  join(ws: WebSocket, name: string | undefined, token: string | undefined, look?: unknown): boolean {
    const cleanName = tidy(name ?? '');
    const returning =
      this.players.find((p) => token && p.token === token) ??
      this.players.find((p) => !p.connected && cleanName && p.name.toLowerCase() === cleanName.toLowerCase());

    if (returning) {
      this.attach(ws, returning);
      return true;
    }
    if (!cleanName) {
      this.fail(ws, 'bad-name', 'Type a name first.');
      return false;
    }
    if (this.nameIsTaken(cleanName)) {
      this.fail(ws, 'bad-name', 'Someone already has that name.');
      return false;
    }
    if (this.players.length >= MAX_PLAYERS) {
      const gone = !this.game && this.players.find((p) => !p.connected);
      if (!gone) {
        this.fail(ws, 'full', 'This room is full.');
        return false;
      }
      this.remove(gone);
    }

    const player = this.addPlayer(cleanName, look);
    this.attach(ws, player);
    this.welcome(player);
    return true;
  }

  private addPlayer(name: string, look?: unknown, virtual = false) {
    const freeNicks = NICKNAMES.filter((_, i) => !this.players.some((p) => p.nick === i)).map((id) => ({ id }));
    const [nick] = pickUnused('nicknames', freeNicks, 1);
    markUsed('nicknames', [nick]);
    const freeLooks = Array.from({ length: LOOK_COUNT }, (_, i) => i).filter(this.lookIsFree);
    const player: Player = {
      id: randomBytes(4).toString('hex'),
      token: randomBytes(16).toString('hex'),
      name,
      nick: NICKNAMES.indexOf(nick.id),
      look: freeLooks.find((i) => i === look) ?? pick(freeLooks),
      junior: false,
      connected: true,
      virtual,
    };
    this.players.push(player);
    return player;
  }

  private nameIsTaken = (name: string, by?: Player) =>
    this.players.some((p) => p !== by && p.name.toLowerCase() === name.toLowerCase());

  private lookIsFree = (look: number) => !this.players.some((p) => p.look === look);

  private welcome(player: Player) {
    if (this.playing) return;
    this.wakeUp();
    this.sfx('join');
    this.newcomers.push(player);
    if (!this.greeting) void this.greet();
  }

  /** Welcomes one player at a time, once Norbert can say their name. */
  private async greet() {
    this.greeting = true;
    for (let player = this.newcomers.shift(); player; player = this.newcomers.shift()) {
      await this.options.narrator.whenReady([nameOf(player)], NAME_WAIT_MS);
      if (this.playing || !this.players.includes(player)) continue;
      const spoken = this.say(nameOf(player), 'welcome', nickname(player));
      await new Promise((resolve) => setTimeout(resolve, spoken));
    }
    this.greeting = false;
  }

  private rename(player: Player, value: unknown) {
    const name = tidy(typeof value === 'string' ? value : '');
    const problem = !name ? 'Type a name first.' : this.nameIsTaken(name, player) ? 'Someone already has that name.' : '';
    if (problem) return this.toPhone(player, { t: 'error', code: 'rejected', message: problem });
    if (name === player.name) return;
    player.name = name;
    this.sfx('pop');
    this.push();
    if (!this.newcomers.includes(player)) void this.tease(player);
  }

  /** One remark about the new name, unless he is busy or the player has changed it again. */
  private async tease(player: Player) {
    const { name } = player;
    await this.options.narrator.whenReady([nameOf(player)], NAME_WAIT_MS);
    if (this.playing || this.greeting || this.talking() || player.name !== name || !this.players.includes(player)) return;
    this.say('renamed', nameOf(player));
  }

  /** Somebody did something, so he waits longer before the next joke. */
  private wakeUp() {
    this.jokes = 0;
    this.waitForJoke(FIRST_JOKE_MS);
  }

  private waitForJoke(ms: number) {
    clearTimeout(this.boredom);
    if (this.playing || this.jokes >= MOST_JOKES) return;
    this.boredom = setTimeout(() => this.joke(), ms);
    this.boredom.unref();
  }

  private joke() {
    if (this.playing) return;
    const audience = this.tvs.size > 0 && this.players.some((p) => p.connected);
    if (!audience || this.showRules || this.talking()) return this.waitForJoke(FIRST_JOKE_MS);
    this.jokes++;
    this.waitForJoke(this.say('lobbyJoke') + Math.min(LAST_JOKE_MS, FIRST_JOKE_MS + 10_000 * this.jokes));
  }

  private devActions(): DevAction[] {
    if (this.starting) return [];
    if (this.paused) return [{ id: 'end', label: 'Back to the lobby' }];
    if (this.game) {
      const skip = this.game.run.canSkip() ? [{ id: 'skip', label: 'Skip' }] : [];
      return [...skip, ...this.game.run.devActions(), { id: 'end', label: 'Back to the lobby' }];
    }
    const add = this.players.length < MAX_PLAYERS ? [{ id: 'add', label: 'Add a virtual player' }] : [];
    const clear = this.players.some((p) => p.virtual) ? [{ id: 'clear', label: 'Remove virtual players' }] : [];
    return [...add, ...clear];
  }

  dev(ws: WebSocket, action: string, value: unknown) {
    if (!this.devTvs.has(ws) || !this.devActions().some((a) => a.id === action)) return;
    this.lastActive = Date.now();
    if (this.game) {
      if (action === 'skip') this.skip();
      else if (action === 'end') this.exitGame();
      else {
        this.interrupt();
        this.endIntroduction();
        this.game.run.dev(action, this.game.players.find((p) => p.id === value));
      }
      return;
    }
    if (action === 'add') {
      this.welcome(this.addPlayer(VIRTUAL_NAMES.find((n) => !this.players.some((p) => p.name === n))!, undefined, true));
    } else for (const p of this.players.filter((x) => x.virtual)) this.remove(p);
    this.push();
  }

  private skip() {
    this.interrupt();
    if (this.introducing) countPlay(this.game!.def.id);
    this.endIntroduction();
    this.game?.run.skip();
  }

  private attach(ws: WebSocket, player: Player) {
    const old = this.phones.get(player.id);
    this.phones.set(player.id, ws);
    if (old && old !== ws) old.close(4000, 'replaced');
    player.connected = true;
    this.send(ws, { t: 'joined', token: player.token, room: this.code });
    ws.on('close', () => {
      if (this.phones.get(player.id) !== ws) return;
      this.phones.delete(player.id);
      player.connected = false;
      this.lastActive = Date.now();
      this.presence(player);
    });
    ws.on('message', (raw) => {
      if (this.phones.get(player.id) !== ws) return;
      let msg: FromClient;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (msg?.t === 'act' && typeof msg.a === 'string') this.act(player, msg.a, msg.v);
    });
    this.presence(player);
  }

  private presence(player: Player) {
    if (!this.paused && this.game?.players.includes(player)) this.game.run.presence(player);
    this.push();
  }

  private act(player: Player, action: string, value: unknown) {
    this.lastActive = Date.now();
    if (!this.playing) this.wakeUp();
    const vip = this.vip() === player;
    switch (action) {
      case 'room:start':
        if (vip && !this.playing) void this.startGame(player, String(value));
        return;
      case 'room:end':
        if (vip && this.game) this.exitGame();
        return;
      case 'room:pause':
        if (vip && this.game && !this.introducing && !this.paused) this.pause();
        return;
      case 'room:resume':
        if (vip) this.resume();
        return;
      case 'room:ready':
        if (vip && this.introducing) this.skip();
        return;
      case 'room:skip':
        if (vip && !this.paused && this.game?.run.canSkip()) this.skip();
        return;
      case 'room:browse': {
        if (!vip || this.playing || (value !== 1 && value !== -1)) return;
        const { pick: now, shown } = this.browse();
        if (shown.length) this.show(shown[(shown.indexOf(now) + value + shown.length) % shown.length]);
        return;
      }
      case 'room:pick': {
        const def = this.options.games.find((g) => g.id === value);
        if (vip && !this.playing && def) this.show(def.id);
        return;
      }
      case 'room:favorite': {
        const def = this.options.games.find((g) => g.id === value);
        if (!vip || this.playing || !def) return;
        const on = !readFavorites().includes(def.id);
        saveFavorite(def.id, on);
        this.sfx(on ? 'ding' : 'pop');
        this.push();
        return;
      }
      case 'room:sort':
        if (!vip || this.playing || !isSort(value)) return;
        saveSort(value);
        this.show(this.browse().shown[0] ?? sortGames(this.options.games)[0].id);
        return;
      case 'room:only':
        if (!vip || this.playing) return;
        if (value === 'favorites') this.onlyFavorites = !this.onlyFavorites;
        else if (value === 'playable') this.onlyPlayable = !this.onlyPlayable;
        else return;
        this.rules = false;
        this.sfx('card');
        this.push();
        return;
      case 'room:rules':
        if (!vip || (this.playing && !this.introducing)) return;
        this.rules = Boolean(value);
        this.sfx(this.rules ? 'whoosh' : 'card');
        this.push();
        return;
      case 'room:scroll':
        if (vip && this.rules && (value === 1 || value === -1)) this.toTvs({ t: 'stream', data: value });
        return;
      case 'room:look':
        if (this.playing || !Number.isInteger(value) || (value as number) < 0 || (value as number) >= LOOK_COUNT) return;
        if (!this.lookIsFree(value as number)) return;
        player.look = value as number;
        this.sfx('pop');
        this.push();
        return;
      case 'room:name':
        if (!this.playing) this.rename(player, value);
        return;
      case 'room:junior':
        if (this.playing) return;
        player.junior = Boolean(value);
        this.push();
        return;
      case 'room:kick': {
        const target = this.players.find((p) => p.id === value);
        if (vip && !this.playing && target && target !== player) {
          this.remove(target);
          this.sfx('leave');
          this.push();
        }
        return;
      }
      case 'room:lead': {
        const target = this.players.find((p) => p.id === value);
        if (!vip || this.playing || !target || target === player || !this.canLead(target)) return;
        this.lead = target;
        this.sfx('ding');
        this.toPhone(target, { t: 'buzz', ms: 200 });
        this.push();
        return;
      }
      default:
        if (this.paused) this.paused.late.push(() => this.act(player, action, value));
        else if (this.game?.players.includes(player)) this.game.run.action(player, action, value);
    }
  }

  private pause() {
    this.paused = { here: this.game!.players.filter((p) => p.connected), late: [] };
    this.clock.pause();
    this.push();
  }

  private resume() {
    if (!this.paused) return;
    const { here, late } = this.paused;
    this.paused = undefined;
    this.clock.resume();
    // First, so the TV has its sound back for what follows.
    this.push();
    // A phone that slept during the pause and is back never left the game.
    for (const p of this.game!.players) if (here.includes(p) !== p.connected) this.game?.run.presence(p);
    for (const act of late) act();
    this.push();
  }

  private show(id: string) {
    this.browsed = id;
    this.rules = false;
    this.sfx('card');
    this.push();
  }

  private async startGame(by: Player, id: string) {
    const def = this.options.games.find((g) => g.id === id);
    if (!def || !this.canStart(by, def)) return;
    this.starting = def.name;
    this.rules = false;
    this.browsed = def.id;
    this.push();
    await this.options.narrator.whenReady(this.opening(def), START_WAIT_MS);
    this.starting = undefined;
    if (this.canStart(by, def)) this.run(def);
    else this.push();
  }

  private canStart(by: Player, def: GameDefinition) {
    const players = this.players.filter((p) => p.connected);
    if (players.length < def.min || players.length > def.max) {
      this.toPhone(by, { t: 'error', code: 'rejected', message: `${def.name} needs ${def.min} to ${def.max} players.` });
      return false;
    }
    return true;
  }

  private run(def: GameDefinition) {
    const players = this.players.filter((p) => p.connected);
    const prepared = this.prepared.get(def);
    const ctx: GameContext = {
      players,
      clock: this.clock,
      push: () => this.push(),
      leads: (p) => this.vip() === p,
      say: (...parts) => this.say(...parts),
      talking: () => this.talking(),
      sfx: (name) => this.sfx(name),
      music: (name) => this.toTvs({ t: 'music', name }),
      stream: (data) => this.toTvs({ t: 'stream', data }),
      reject: (p, message) => this.toPhone(p, { t: 'error', code: 'rejected', message }),
      buzz: (p, ms) => this.toPhone(p, { t: 'buzz', ms }),
      exit: () => this.exitGame(),
    };
    const run = def.create(ctx, prepared?.content);
    this.prepare(def);
    this.gameCount++;
    this.game = { def, run, players, lines: prepared?.lines ?? [] };
    this.autoplay = this.clock.setInterval(() => players.forEach((p) => p.virtual && run.autoplay(p)), 1000);
    this.interrupt();
    this.introducing = true;
    run.start();
    this.push();
    this.explained = this.clock.setTimeout(() => this.push(), this.talking());
    this.options.narrator.studio.wake();
  }

  private endIntroduction() {
    this.introducing = false;
    this.rules = false;
    this.clock.clear(this.explained);
  }

  upload(token: string, photo: Buffer) {
    const player = this.game?.players.find((p) => p.token === token);
    if (!player || this.paused || !this.game?.run.upload) return false;
    this.lastActive = Date.now();
    this.game.run.upload(player, photo);
    return true;
  }

  photo(id: string) {
    return this.game?.run.photo?.(id);
  }

  private exitGame() {
    this.dispose();
    this.game = undefined;
    if (this.paused) {
      this.paused = undefined;
      this.clock.resume();
      // The TV has to wake up before it hears the rest.
      this.push();
    }
    this.toTvs({ t: 'music', name: 'lobby' });
    this.interrupt('backToLobby');
    this.wakeUp();
    this.push();
    this.options.narrator.studio.wake();
  }

  private remove(player: Player) {
    this.players = this.players.filter((p) => p !== player);
    if (this.lead === player) this.lead = undefined;
    const ws = this.phones.get(player.id);
    this.phones.delete(player.id);
    ws?.close(4001, 'removed');
  }

  dispose() {
    this.clock.clear(this.autoplay);
    this.endIntroduction();
    clearTimeout(this.boredom);
    this.game?.run.dispose();
  }

  private vip() {
    return this.lead && this.canLead(this.lead) ? this.lead : this.players.find(this.canLead);
  }

  private canLead = (p: Player) => p.connected && !p.virtual;

  private openingView(): Opening | undefined {
    if (!this.introducing) return undefined;
    return this.talking() ? 'explaining' : 'ready';
  }

  /** Hidden while nobody has the remote, because they cover the QR code. */
  private get showRules() {
    return this.rules && Boolean(this.vip());
  }

  private publicPlayer = (p: Player): PublicPlayer => ({
    id: p.id,
    name: p.name,
    nick: NICKNAMES[p.nick],
    look: p.look,
    junior: p.junior,
    connected: p.connected,
    vip: this.vip() === p,
    virtual: p.virtual,
  });

  private gameInfo() {
    return this.options.games.map(({ id, name, tagline, inspiredBy, min, max, minutes, party, tags }) => (
      { id, name, tagline, inspiredBy, min, max, minutes, party, tags }));
  }

  /** The filters and what they leave. If the last game is filtered out, the next one after it is chosen instead. */
  private browse(): Browse {
    const games = sortGames(this.options.games);
    const favorites = readFavorites();
    const count = this.players.filter((p) => p.connected).length;
    const matches = (g: GameDefinition) =>
      (!this.onlyFavorites || favorites.includes(g.id)) && (!this.onlyPlayable || (count >= g.min && count <= g.max));
    const last = Math.max(0, games.findIndex((g) => g.id === this.browsed));
    const fromLast = [...games.slice(last), ...games.slice(0, last)];
    return {
      pick: (fromLast.find(matches) ?? fromLast[0]).id,
      shown: games.filter(matches).map((g) => g.id),
      favorites: games.filter((g) => favorites.includes(g.id)).map((g) => g.id),
      onlyFavorites: this.onlyFavorites,
      onlyPlayable: this.onlyPlayable,
      sort: readSort(),
    };
  }

  private scoped(view: SceneView): SceneView {
    return { ...view, scene: `${this.gameCount}:${view.scene}` };
  }

  private tvState(dev: boolean): ToTv {
    return {
      t: 'state',
      version: this.options.version,
      update: this.options.update(),
      dev: dev ? { actions: this.devActions(), shouts: this.game?.run.shouts?.() ?? [] } : undefined,
      room: this.code,
      joinUrl: this.options.joinUrl,
      qr: this.options.qr,
      game: this.game?.def.id ?? 'lobby',
      players: (this.game?.players ?? this.players).map(this.publicPlayer),
      games: this.gameInfo(),
      ...this.browse(),
      rules: this.showRules,
      starting: this.starting,
      opening: this.openingView(),
      paused: Boolean(this.paused),
      view: this.game ? this.scoped(this.game.run.tvView()) : { scene: 'lobby', data: {} },
    };
  }

  private phoneState(player: Player): ToPhone {
    const playing = this.game?.players.includes(player);
    return {
      t: 'state',
      version: this.options.version,
      room: this.code,
      game: !this.game ? 'lobby' : playing ? this.game.def.id : 'waiting',
      me: this.publicPlayer(player),
      players: this.players.map(this.publicPlayer),
      games: this.gameInfo(),
      ...this.browse(),
      rules: this.showRules,
      starting: this.starting,
      opening: this.openingView(),
      paused: Boolean(this.paused),
      canSkip: this.vip() === player && Boolean(this.game?.run.canSkip()),
      view: playing ? this.scoped(this.game!.run.playerView(player)) : { scene: this.game ? 'waiting' : 'lobby', data: {} },
    };
  }

  private push() {
    for (const ws of this.tvs) this.send(ws, this.tvState(this.devTvs.has(ws)));
    for (const player of this.players) {
      const ws = this.phones.get(player.id);
      if (ws) this.send(ws, this.phoneState(player));
    }
  }

  private talking() {
    return Math.max(0, this.quietAt - this.clock.now());
  }

  private say(...parts: Part[]): number {
    const clips = this.options.narrator.clips(parts);
    if (clips.length) this.speak({ t: 'say', clips });
    return this.talking();
  }

  /** Cuts off whatever is being said. Only for when someone chose to move on. */
  private interrupt(...parts: Part[]) {
    this.quietAt = 0;
    this.speak({ t: 'say', clips: this.options.narrator.clips(parts), cut: true });
  }

  private speak(msg: Extract<ToTv, { t: 'say' }>) {
    this.quietAt = this.clock.now() + this.talking() + msg.clips.reduce((sum, c) => sum + c.ms, 0);
    this.toTvs(msg);
  }

  private sfx(name: Sfx) {
    this.toTvs({ t: 'sfx', name });
  }

  private toTvs(msg: ToTv) {
    for (const ws of this.tvs) this.send(ws, msg);
  }

  private toPhone(player: Player, msg: ToPhone) {
    const ws = this.phones.get(player.id);
    if (ws) this.send(ws, msg);
  }

  private fail(ws: WebSocket, code: 'full' | 'bad-name', message: string) {
    this.send(ws, { t: 'error', code, message });
  }

  private send(ws: WebSocket, msg: ToTv | ToPhone) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }
}
