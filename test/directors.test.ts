import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { DEALS } from '../src/games/directors/deals.ts';
import type { AuditTv, Card, DirectorsPhone, DirectorsRoundTv } from '../src/games/directors/view.ts';
import type { Player } from '../src/server/game.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { directors, START_MONEY } = await import('../src/games/directors/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

function begin(count: number, hand: Card[] = []) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = directors.create(ctx, directors.prepare!().content);
  const tv = () => game.tvView().data as DirectorsRoundTv;
  const phone = (p: Player) => game.playerView(p).data as DirectorsPhone;
  const until = (done: () => boolean) => { for (let i = 0; !done(); i++) { assert.ok(i < 400, 'it never happened'); wait(1); } };
  const by = (id: string) => players.find((p) => p.id === id)!;
  const seats = () => ({
    chair: by(tv().chair),
    listed: tv().seats.filter((s) => s.role === 'listed').map((s) => by(s.id)),
    out: tv().seats.filter((s) => s.role === 'out').map((s) => by(s.id)),
  });
  /** Offers these shares to the first listed directors. */
  const offer = (...shares: number[]) => game.action(seats().chair, 'split', shares.map((share, i) => ({ id: seats().listed[i].id, share })));
  const sign = (p: Player) => game.action(p, 'sign', phone(p).version);
  const pay = (from: Player, to: Player, amount: number, note: string) => {
    game.action(from, 'offer', { to: to.id, amount, note });
    const letter = phone(to).offers.received.find((o) => o.state === 'open' && o.who === from.id);
    if (letter) game.action(to, 'answer', { id: letter.id, yes: true });
    return !!letter;
  };
  const money = (p: Player) => phone(p).money;
  for (const p of players) (game as any).hands.set(p, [...hand]);
  game.start();
  game.skip();
  until(() => game.tvView().scene.startsWith('round') && tv().stage === 'bargain');
  return { players, game, tv, phone, until, by, seats, offer, sign, pay, money, rejected };
}

/** Starts new games until one opens with these roles. */
function beginWith(count: number, need: number, listed: number, hand: Card[] = []) {
  for (;;) {
    const g = begin(count, hand);
    if (g.tv().need === need && g.seats().listed.length === listed) return g;
    g.game.dispose();
  }
}

test('ends at every size, whether people play or not', () => endsAtEverySize(directors));

test('a new split needs new signatures, and the money is exactly the value of the deal', () => {
  const { game, tv, players, seats, offer, sign, money, until, rejected, phone } = beginWith(3, 2, 2);
  const [a, b] = seats().listed;
  const { value } = tv();
  offer(value, 1);
  assert.equal(tv().seats.find((s) => s.id === a.id)!.share, 0, 'more than there is');
  offer(5, 3);
  sign(a);
  const { version } = phone(b);
  offer(4, 4);
  assert.ok(tv().seats.every((s) => !s.signed));
  game.action(b, 'sign', version);
  assert.equal(rejected.length, 1);
  sign(a);
  sign(b);
  assert.equal(tv().stage, 'closing');
  until(() => tv().stage === 'signed');
  assert.deepEqual([a, b, seats().chair].map(money), [START_MONEY + 4, START_MONEY + 4, START_MONEY + value - 8]);
  assert.equal(players.reduce((sum, p) => sum + money(p), 0), 3 * START_MONEY + value);
  game.dispose();
});

test('without signatures the value drops once, and then the deal is lost', () => {
  const { game, tv, players, until, money } = beginWith(3, 1, 1);
  const { value } = tv();
  until(() => tv().stage === 'drop');
  assert.equal(tv().value, Math.round((value * 2) / 3));
  until(() => tv().stage === 'lost');
  assert.deepEqual(players.map(money), players.map(() => START_MONEY));
  assert.ok(tv().seats.every((s) => s.cards === 1), 'a card as a consolation');
  game.dispose();
});

test('a card can steal a signed deal, and a veto takes the time away', () => {
  const { game, tv, seats, offer, sign, until, phone } = beginWith(4, 1, 2, ['takeover', 'veto']);
  const [a] = seats().listed;
  const [thief] = seats().out;
  offer(6);
  sign(a);
  assert.equal(phone(a).hand.find((c) => c.card === 'takeover')!.playable, false);
  game.action(thief, 'card', { card: 'takeover', choice: a.id });
  assert.equal(tv().seats.find((s) => s.id === thief.id)!.share, 6);
  assert.equal(tv().seats.find((s) => s.id === a.id)!.role, 'out');
  until(() => tv().stage === 'bargain');
  game.action(a, 'card', { card: 'veto' });
  until(() => tv().stage === 'drop');
  until(() => tv().stage === 'bargain');
  game.action(thief, 'card', { card: 'veto' });
  until(() => tv().stage === 'lost');
  game.dispose();
});

test('envelopes move money at once, stay a secret until the audit, and are judged there', () => {
  const { game, tv, players, seats, offer, sign, pay, money, phone, until } = beginWith(4, 1, 2);
  const { chair, out: [outsider], listed: [signer, other] } = seats();
  const before = JSON.stringify(game.tvView());
  assert.ok(pay(outsider, signer, 3, 'refuse'));
  assert.ok(pay(other, chair, 2, 'choose'));
  assert.ok(!pay(outsider, signer, 8, 'refuse'), 'more than is left');
  assert.deepEqual([outsider, signer, other, chair].map(money), [7, 13, 8, 12]);
  assert.equal(JSON.stringify({ ...(game.tvView() as object) }).replace(/"endsIn":\d+/, ''), before.replace(/"endsIn":\d+/, ''));
  assert.deepEqual(phone(other).offers.received, []);
  assert.deepEqual(phone(other).offers.sent.map((o) => o.who), [chair.id]);
  offer(6);
  sign(signer);
  until(() => tv().stage === 'signed');
  assert.equal(tv().envelopes, 2);
  const paid = players.map(money);
  game.dev('audit');
  const seen = new Map<number, AuditTv['bribes'][0]>();
  let last = game.tvView().data as AuditTv;
  until(() => {
    if (game.tvView().scene === 'audit') {
      last = game.tvView().data as AuditTv;
      if (last.stage === 'verdict') seen.set(last.number, last.bribes[0]);
    }
    return game.tvView().scene === 'final';
  });
  assert.deepEqual([...seen.values()].map((b) => [b.note, b.verdict]), [['choose', 'broken'], ['refuse', 'broken']]);
  assert.deepEqual(last.balances.map((b) => b.money), paid, 'the auditors end with what everybody really has');
  game.dispose();
});

test('everybody chairs equally often', () => {
  for (const count of [3, 4, 5, 6]) {
    const { game, tv, until, players } = begin(count);
    const chairs: string[] = [];
    until(() => {
      if (!game.tvView().scene.startsWith('round')) return true;
      if (chairs.length < tv().number) chairs.push(tv().chair);
      game.dev('lose');
      return false;
    });
    const times = players.map((p) => chairs.filter((id) => id === p.id).length);
    assert.ok(times[0] > 0 && times.every((n) => n === times[0]), String(times));
    game.dispose();
  }
});

test('has enough different deals', () => {
  assert.ok(DEALS.length >= 200);
  assert.equal(new Set(DEALS.map((d) => d.text)).size, DEALS.length);
});
