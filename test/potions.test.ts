import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { potions } = await import('../src/games/potions/server.ts');
const { agrees, bestMix, brew, CUSTOMERS, DAYS, newShop, possible, priceOf, TRIES } = await import('../src/games/potions/brew.ts');
type Brew = import('../src/games/potions/brew.ts').Brew;
type PotionsPhone = import('../src/games/potions/view.ts').PotionsPhone;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends, whether somebody plays or not', () => endsAtEverySize(potions));

test('every new effect is asked for on its day, and nothing that nobody can make yet', () => {
  for (let i = 0; i < 200; i++) {
    const { days, secret } = newShop();
    days.forEach(({ ingredients, effects, orders }, d) => {
      assert.deepEqual(ingredients.map((id) => secret[id]).sort(), [...effects].sort());
      const known = days.slice(0, d + 1).flatMap((x) => x.effects);
      assert.ok(effects.every((e) => orders.flat().includes(e)));
      for (const wants of orders) assert.ok(new Set(wants).size === wants.length && wants.every((e) => known.includes(e)));
    });
  }
});

test('a wrong mix says how many were right, and shows one effect that was not', () => {
  const secret = { frog: 'fire', bat: 'hair', milk: 'spin' } as const;
  assert.deepEqual(brew(secret, ['frog', 'bat'], ['fire', 'spin']), { mix: ['frog', 'bat'], wants: ['fire', 'spin'], right: 1, side: 'hair' });
  assert.equal(brew(secret, ['frog', 'milk'], ['spin', 'fire']).side, undefined);
});

test('the clues are enough: whoever thinks serves nearly everybody, and can always find out everything', () => {
  const GAMES = 60;
  let left = 0;
  for (let game = 0; game < GAMES; game++) {
    const { days, secret } = newShop();
    const log: Brew[] = [];
    const known = (d: number) => possible(days.slice(0, d + 1), log);
    days.forEach(({ effects, orders }, d) => {
      for (const wants of orders) {
        let served = false;
        for (let i = 0; i < TRIES && !served; i++) {
          const result = brew(secret, bestMix(known(d), wants), wants);
          assert.ok(agrees(secret, result));
          log.push(result);
          served = result.right === wants.length;
        }
        if (!served) left++;
      }
      // Whatever is still open after the day, a few more mixes always settle it.
      for (let i = 0; known(d).length > 1; i++) {
        assert.ok(i < 40, 'the clues never settle it');
        const wants = [effects[i % 5], effects[(i + 1 + Math.floor(i / 5)) % 5]].filter((e, at, all) => all.indexOf(e) === at);
        log.push(brew(secret, bestMix(known(d), wants), wants));
      }
      assert.ok(Object.entries(known(d)[0]).every(([id, e]) => secret[id as keyof typeof secret] === e));
    });
  }
  assert.ok(left / (GAMES * DAYS * CUSTOMERS) < 0.01, `${left} customers left`);
});

test('a customer pays less after each wrong mix, and leaves after the last one', () => {
  const shop = newShop();
  const [me] = crew(1);
  const game = potions.create(fakeContext([me]).ctx, undefined);
  Object.assign(game, { shop });
  const view = () => game.playerView(me).data as PotionsPhone;
  game.start();
  game.skip!();
  game.action(me, 'open', undefined);
  const wants = view().wants;
  const bad = shop.days[0].ingredients.filter((i) => !wants.includes(shop.secret[i]!)).slice(0, wants.length);
  game.action(me, 'mix', bad.slice(1));
  game.action(me, 'mix', [bad[0], bad[0]]);
  assert.equal(view().log.length, 0);
  for (let i = 1; i <= TRIES; i++) {
    game.action(me, 'mix', bad);
    assert.deepEqual([view().tries, view().outcome, view().score], [i, i < TRIES ? 'again' : 'left', 0]);
    mock.timers.tick(5000);
  }
  assert.equal(view().number, 2);
  const { price } = view();
  assert.equal(price, priceOf(view().wants.length, 0));
  game.action(me, 'mix', bestMix([shop.secret], view().wants));
  assert.deepEqual([view().outcome, view().score], ['served', price]);
  game.dispose();
});

test('the notebook goes from no to yes to nothing, and only knows what was delivered', () => {
  const [me] = crew(1);
  const game = potions.create(fakeContext([me]).ctx, undefined);
  game.start();
  game.skip!();
  game.action(me, 'open', undefined);
  const { days } = game.playerView(me).data as PotionsPhone;
  const [ingredient, effect] = [days[0].ingredients[0], days[0].effects[0]];
  const mark = () => {
    game.action(me, 'note', { ingredient, effect });
    return (game.playerView(me).data as PotionsPhone).notes[ingredient]?.[effect];
  };
  assert.deepEqual([mark(), mark(), mark()], [1, 2, undefined]);
  game.action(me, 'note', { ingredient: 'nothing', effect });
  assert.equal(Object.keys((game.playerView(me).data as PotionsPhone).notes).length, 1);
  game.dispose();
});
