import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { EVIDENCE, WEAPONS } from '../src/games/crime/cards.ts';
import { TILES } from '../src/games/crime/tiles.ts';
import { ESCAPE, POINTS } from '../src/games/crime/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { crime } = await import('../src/games/crime/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

function begin(count: number) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = crime.create(ctx, crime.prepare!().content);
  const tv = () => game.tvView().data as any;
  const phone = (p: Player) => game.playerView(p).data as any;
  const until = (done: () => unknown, what: string) => {
    for (let i = 0; i < 6000 && !done(); i++) mock.timers.tick(100);
    assert.ok(done(), what);
  };
  const scene = (name: string) => until(() => game.tvView().scene.startsWith(name), name);
  const titled = (title: string) => players.filter((p) => phone(p).secret.title === title);
  const expert = () => players.find((p) => p.id === tv().expert)!;
  const others = () => players.filter((p) => p !== expert());
  /** Reads the roles, picks the last two cards and fills in the report. */
  const report = () => {
    if (count > 3) {
      scene('role');
      players.forEach((p) => game.action(p, 'ready', undefined));
      scene('board');
      for (const p of others()) {
        const own = tv().suspects.find((s: any) => s.id === p.id);
        for (const card of [own.weapons.slice(-1)[0], own.evidence.slice(-1)[0]]) game.action(p, 'pick', card.id);
        game.action(p, 'ready', undefined);
      }
    }
    until(() => {
      if (tv().step === 'mark' && tv().page) game.action(expert(), 'stamp', { page: tv().page, option: 0 });
      return tv().step === 'argue' && game.tvView().scene.startsWith('board') && game.tvView().timer;
    }, 'argument');
  };
  /** Everything about the murder, as the expert sees it on the phone. */
  const truth = () => {
    const { solution } = phone(expert());
    const s = tv().suspects.find((x: any) => x.name === solution.suspect);
    return { suspect: s.id as string, weapon: solution.weapon.id as string, evidence: solution.evidence.id as string };
  };
  const lie = (by?: Player) => {
    const s = tv().suspects.find((x: any) => x.id !== truth().suspect && x.id !== by?.id);
    return { suspect: s.id, weapon: s.weapons[0].id, evidence: s.evidence[0].id };
  };
  const total = (p: Player) => tv().scores.find((row: any) => row.id === p.id).score;
  game.start();
  game.skip();
  return { players, game, tv, phone, rejected, until, scene, titled, expert, others, report, truth, lie, total };
}

test('there are enough different cards and pages, and no name appears twice', () => {
  const names = [...WEAPONS, ...EVIDENCE].map((c) => c.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(WEAPONS.length >= 120 && EVIDENCE.length >= 200 && TILES.length >= 30);
  for (const { title, options, tags } of TILES) assert.ok(new Set(options).size === 6 && tags.length === 6, title);
});

test('ends at every size, also when nobody does anything', () => endsAtEverySize(crime));

test('the solution is only on the phones that may know it', () => {
  const { players, tv, phone, game, titled, expert, report } = begin(10);
  report();
  assert.deepEqual([titled('Murderer').length, titled('Accomplice').length, titled('Witness').length, titled('Detective').length], [1, 1, 1, 6]);
  const { solution } = phone(expert());
  const how = `${solution.weapon.name} + ${solution.evidence.name}`;
  assert.ok(!tv().end && !tv().hunt && !tv().roles && !JSON.stringify(tv()).includes('solution'));
  for (const p of players) {
    const view = phone(p);
    const title: string = view.secret.title;
    assert.equal(Boolean(view.solution), p === expert());
    assert.equal(view.secret.text.includes(how), title === 'Murderer' || title === 'Accomplice', title);
    assert.equal(view.secret.text.includes(solution.suspect), title === 'Accomplice' || title === 'Witness', title);
    // Apart from the card that is closed, a neighbour sees the same as on any other phone.
    if (p !== expert()) assert.deepEqual({ ...view, secret: 0 }, { ...phone(titled('Detective')[0]), secret: 0 });
  }
  assert.equal(new Set(players.filter((p) => p !== expert()).map((p) => game.playerView(p).scene)).size, 1);
});

test('the murderer chooses the solution', () => {
  const { tv, report, truth } = begin(5);
  report();
  const { suspect, weapon, evidence } = truth();
  const own = tv().suspects.find((s: any) => s.id === suspect);
  assert.deepEqual([weapon, evidence], [own.weapons.slice(-1)[0].id, own.evidence.slice(-1)[0].id]);
});

test('a right accusation pays the good side, and more to whoever made it', () => {
  const { game, scene, titled, expert, report, truth, total } = begin(4);
  report();
  const [first, second] = titled('Detective');
  const [murderer] = titled('Murderer');
  const boss = expert();
  game.action(first, 'accuse', truth());
  scene('scores');
  assert.deepEqual([first, second, boss, murderer].map(total), [POINTS.solved + POINTS.solver[0], POINTS.solved, POINTS.solved, 0]);
});

test('each detective has one badge, and the murderer wins when all are gone', () => {
  const { game, tv, scene, titled, expert, report, lie, until, total } = begin(4);
  report();
  const [first, second] = titled('Detective');
  const [murderer] = titled('Murderer');
  const wrong = lie(first);
  for (const bad of [{ ...wrong, weapon: 'w' }, { ...wrong, suspect: first.id }, null]) game.action(first, 'accuse', bad);
  game.action(expert(), 'accuse', wrong);
  assert.ok(game.tvView().scene.startsWith('board'));
  game.action(first, 'accuse', wrong);
  scene('claim');
  until(() => game.tvView().scene.startsWith('board') && game.tvView().timer, 'more argument');
  assert.ok(!tv().badges.includes(first.id));
  game.action(first, 'accuse', lie(first));
  assert.ok(game.tvView().scene.startsWith('board'));
  game.action(second, 'accuse', { ...lie(second), evidence: tv().suspects.find((s: any) => s.id === lie(second).suspect).evidence[1].id });
  scene('scores');
  assert.equal(total(murderer), POINTS.murderer);
  assert.equal(total(first), 0);
});

test('the accomplice cannot solve the case', () => {
  const { game, titled, report, truth, rejected } = begin(6);
  report();
  game.action(titled('Accomplice')[0], 'accuse', truth());
  assert.ok(game.tvView().scene.startsWith('board'));
  assert.equal(rejected.length, 1);
});

test('a murderer who finds the witness goes free', () => {
  const { game, scene, titled, report, truth, total, until } = begin(8);
  report();
  const [detective] = titled('Detective');
  const [murderer] = titled('Murderer');
  const [witness] = titled('Witness');
  game.action(detective, 'accuse', truth());
  scene('hunt');
  until(() => game.tvView().timer, 'time to choose');
  game.action(witness, 'hunt', detective.id);
  game.action(murderer, 'hunt', witness.id);
  scene('scores');
  assert.deepEqual([murderer, detective, witness].map(total), [POINTS.murderer, POINTS.solver[0], 0]);
});

test('the expert prepares a page, which replaces an old one but never the cause', () => {
  const { game, tv, phone, expert, others, report, until } = begin(4);
  report();
  const before = tv().pages.map((p: any) => p.id);
  const { page } = phone(expert()).next;
  game.action(others()[0], 'stamp', { page: page.id, option: 3 });
  game.action(expert(), 'drop', before[0]);
  assert.deepEqual([phone(expert()).next.mark, phone(expert()).next.drop], [undefined, undefined]);
  game.action(expert(), 'stamp', { page: page.id, option: 3 });
  game.action(expert(), 'drop', before[2]);
  others().forEach((p) => game.action(p, 'ready', undefined));
  until(() => tv().round === 2 && tv().step === 'argue', 'second round');
  assert.deepEqual(tv().pages.map((p: any) => p.id), before.map((id: string) => (id === before[2] ? page.id : id)));
  assert.equal(tv().pages[2].mark, 3);
});

test('three players are a team: both detectives sign, and mistakes help the murderer to escape', () => {
  const { game, tv, expert, others, report, truth, lie, until, scene } = begin(3);
  report();
  const [first, second] = others();
  assert.ok(![...others(), expert()].some((p) => p.id === truth().suspect));
  game.action(first, 'accuse', lie());
  game.action(first, 'sign', true);
  assert.ok(tv().warrant);
  game.action(second, 'sign', false);
  assert.ok(!tv().warrant);
  game.action(first, 'accuse', lie());
  game.action(second, 'sign', true);
  scene('claim');
  until(() => game.tvView().scene.startsWith('board') && game.tvView().timer, 'more argument');
  assert.equal(tv().escape, 1);
  const right = truth();
  game.action(second, 'accuse', right);
  game.action(first, 'sign', true);
  until(() => tv().end?.stage === 'roles', 'the end');
  assert.equal(tv().end.solved, true);
  assert.equal(tv().end.stars, 2);
  assert.ok(tv().escape < ESCAPE.length - 1);
});
