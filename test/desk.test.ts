import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { desk } = await import('../src/games/desk/server.ts');
const { ALL_RULES, dateOf, newChats, newGuest, newQueue, newRules, problemsOf, textOf } = await import('../src/games/desk/guests.ts');
const { MOST_COMPLAINTS, NIGHTS } = await import('../src/games/desk/view.ts');
type DeskView = import('../src/games/desk/view.ts').DeskView;

const TODAY = 22_600;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends, whether somebody plays or not', () => endsAtEverySize(desk));

test('with any rules, there are guests who may stay, and guests who break exactly one of them', () => {
  for (let i = 0; i < 300; i++) {
    const all = newRules(4);
    assert.equal(new Set(all.map((r) => r.id)).size, 7);
    for (let n = 2; n <= all.length; n++) {
      const rules = all.slice(0, n);
      assert.deepEqual(problemsOf(newGuest(rules, TODAY), rules, TODAY), []);
      for (const rule of rules) {
        const guest = newGuest(rules, TODAY, rule);
        assert.equal(problemsOf(guest, rules, TODAY).length, 1);
        assert.equal(problemsOf(guest, [rule], TODAY).length, 1, textOf(rule));
      }
    }
  }
});

test('the papers that a rule is about are always there', () => {
  for (let i = 0; i < 200; i++) {
    const rules = newRules(4);
    const ids = rules.map((r) => r.id);
    const guest = newGuest(rules, TODAY);
    assert.equal(!!guest.luggage, ids.includes('weight') || ids.includes('item'));
  }
});

test('every rule that can come up is known in advance, for the recordings', () => {
  const known = new Set(ALL_RULES.map(textOf));
  for (let i = 0; i < 300; i++) for (const rule of newRules(4)) assert.ok(known.has(textOf(rule)), textOf(rule));
});

test('every night has guests of both kinds, and the newest rule comes up', () => {
  const chats = newChats();
  for (let i = 0; i < 200; i++) {
    const rules = newRules(4).slice(0, 2 + (i % 6));
    const bad = newQueue(NIGHTS[i % 6], rules, TODAY, chats).map((g) => problemsOf(g, rules, TODAY).length);
    assert.ok(bad.includes(0) && bad.includes(1));
  }
});

test('dates are written with the year', () => assert.equal(dateOf(Date.UTC(2031, 9, 31) / 86_400_000), '31 Oct 2031'));

test('what the player sees is enough to judge, quick decisions give a tip, and five mistakes end the job', () => {
  for (const good of [true, false]) {
    const [me] = crew(1);
    const rules = newRules(4);
    const game = desk.create(fakeContext([me]).ctx, rules);
    const view = () => game.playerView(me).data as DeskView;
    const stamp = () => {
      const { guest, night, today } = view();
      game.action(me, 'stamp', !problemsOf(guest!, rules.slice(0, 2 + night), today).length === good);
    };
    game.start();
    game.skip!();
    game.action(me, 'open', undefined);
    stamp();
    assert.deepEqual([view().right, view().score, view().complaints], good ? [true, 20, 0] : [false, 0, 1]);
    let judged = 1;
    for (let i = 0; i < 2000 && game.tvView().scene !== 'final'; i++) {
      if (view().stage === 'rules') game.action(me, 'open', undefined);
      if (view().stage === 'guest') {
        mock.timers.tick(60_000);
        stamp();
        judged++;
      }
      mock.timers.tick(1000);
    }
    const guests = NIGHTS.reduce((sum, n) => sum + n, 0);
    assert.equal(judged, good ? guests : MOST_COMPLAINTS);
    assert.equal((game.playerView(me).data as any).score, good ? 10 + guests * 10 + NIGHTS.length * 30 : 0);
    game.dispose();
  }
});
