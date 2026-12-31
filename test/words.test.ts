import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { words } = await import('../src/games/words/server.ts');
const { Box, cellAt, Fridge, isVowel } = await import('../src/games/words/fridge.ts');
const { bestMove, findMoves, simpleMove } = await import('../src/games/words/brain.ts');
const { isRare, isWord } = await import('../src/games/words/dictionary.ts');
const { STARTERS } = await import('../src/games/words/starters.ts');
const { CELLS, RACK, SIZE, TRICKS } = await import('../src/games/words/view.ts');
type Stain = import('../src/games/words/view.ts').Stain;
type TrickId = import('../src/games/words/view.ts').TrickId;
type Mode = import('../src/games/words/view.ts').Mode;
const MODES: Mode[] = ['turns', 'together'];

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(words));

test('it knows plurals, tenses, both spellings and words with accents, but not nonsense', () => {
  for (const word of ['cats', 'played', 'boxes', 'colour', 'color', 'cafe', 'qi']) assert.ok(isWord(word), word);
  for (const word of ['xqz', 'catz', 'a', '']) assert.ok(!isWord(word), word);
  assert.ok(isRare('aecium') && !isRare('house'));
});

test('what Norbert leaves on the fridge are words that cover no stain', () => {
  const stains = new Fridge('a').stains.size;
  for (const word of STARTERS) {
    assert.ok(isWord(word), word);
    assert.equal(new Fridge(word).stains.size, stains, word);
  }
});

/** A door with MILK in row 6, from column 4 to 7, and only these stains. */
function door(stains: [number, number, Stain][] = []) {
  const fridge = new Fridge('milk');
  fridge.stains = new Map(stains.map(([row, column, stain]) => [cellAt(row, column), stain]));
  return fridge;
}
/** Letters from a place on, to the right or downwards. Capitals are wild, and a dot skips a place. */
const lay = (row: number, column: number, letters: string, down = false) => [...letters].flatMap((l, i) =>
  (l === '.' ? [] : [{ id: i, cell: down ? cellAt(row + i, column) : cellAt(row, column + i), letter: l.toLowerCase(), wild: l !== l.toLowerCase() }]));

test('a turn gives the points of every word that it makes or changes', () => {
  // S makes MILKS, and SO goes down from it.
  assert.deepEqual(door().judge(lay(6, 8, 'so', true)), { words: [{ word: 'so', points: 2 }, { word: 'milks', points: 12 }], points: 14 });
  // One magnet that only goes downwards.
  assert.deepEqual(door().judge(lay(7, 5, 't')).words, [{ word: 'it', points: 2 }]);
  assert.equal(door().judge(lay(6, 8, 'S')).points, 11);
});

test('stains count once, coffee and ketchup for each word that goes over them', () => {
  const both = (stain: Stain) => door([[6, 8, stain]]).judge(lay(6, 8, 'so', true)).points;
  assert.deepEqual([both('jam'), both('honey'), both('coffee'), both('ketchup')], [17, 20, 28, 42]);
  const fridge = door([[6, 8, 'ketchup']]);
  fridge.put(cellAt(6, 8), { letter: 's' });
  assert.equal(fridge.judge(lay(7, 8, 'o')).points, 2);
});

test('many magnets in one turn give more', () => {
  // SILVER, down through the I of MILK.
  const { points, problem } = door().judge(lay(5, 5, 's.lver', true));
  assert.equal(problem, undefined);
  assert.equal(points, 1 + 1 + 2 + 6 + 1 + 1 + 5);
});

test('a word has to be in one line, without gaps, next to another one and in the dictionary', () => {
  const why = (placed: ReturnType<typeof lay>) => door().judge(placed).problem;
  assert.match(why([])!, /some magnets/);
  assert.match(why([...lay(6, 8, 's'), { id: 9, cell: cellAt(7, 9), letter: 'o', wild: false }])!, /one line/);
  assert.match(why(lay(7, 5, 't.s', true))!, /gap/);
  assert.match(why(lay(0, 0, 'cat'))!, /Touch/);
  assert.match(why(lay(6, 7, 's'))!, /taken/);
  assert.match(why(lay(6, 8, 'z'))!, /MILKZ is not a word/);
});

test('words do not go around the edge of the door', () => {
  const fridge = door();
  fridge.put(cellAt(3, SIZE - 1), { letter: 'a' });
  assert.match(fridge.judge(lay(4, 0, 't')).problem!, /Touch/);
});

test('the tricks that last change the points', () => {
  const points = (trick: TrickId) => door().judge(lay(6, 8, 'so', true), trick).points;
  assert.equal(points('happy'), 28);
  assert.equal(points('vowels'), 17);
  assert.equal(points('critic'), 24);
  // S, O, M, I, L, K and S again are worth 5, 5, 3, 5, 4, 1 and 5.
  assert.equal(points('opposite'), 28);
});

test('letters never run out, and a full rack has vowels and other letters', () => {
  const box = new Box();
  const ids = new Set<number>();
  for (let i = 0; i < 60; i++) {
    const rack = box.fill([]);
    const vowels = rack.filter((t) => isVowel(t.letter)).length;
    const others = rack.length - vowels;
    assert.ok(rack.length === RACK && vowels >= 2 && others >= 2, rack.map((t) => t.letter).join(''));
    rack.forEach((t) => ids.add(t.id));
  }
  assert.equal(ids.size, 60 * RACK);
});

test('virtual players only find moves that count, also with a wild magnet', () => {
  const fridge = door();
  const rack = [...'sote?'].map((letter, id) => ({ id, letter }));
  const moves = findMoves(fridge, rack);
  assert.ok(moves.length > 20 && moves.some((m) => m.some((p) => p.wild)));
  for (const move of moves) assert.equal(fridge.judge(move).problem, undefined);
});

function begin(count = 3, mode: Mode = 'turns', tricks = true, timer = true) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = words.create(ctx, 'milk') as any;
  game.start();
  game.skip();
  game.action(players[0], 'tricks', tricks);
  game.action(players[0], 'timer', timer);
  game.action(players[0], 'mode', mode);
  game.fridge = door();
  const give = (seat: number, letters: string) => (game.seats[seat].rack = [...letters].map((letter, i) => ({ id: 1000 * (seat + 1) + i, letter })));
  const letters = () => game.seats.map((s: any) => s.rack.map((t: any) => t.letter).join(''));
  const phone = (seat: number) => game.playerView(game.seats[seat].player).data;
  const act = (seat: number, action: string, value?: unknown) => game.action(game.seats[seat].player, action, value);
  const score = (seat: number) => game.board.of(game.seats[seat].player);
  return { game, players, rejected, give, letters, phone, act, score };
}

test('only the lead player chooses, and without a choice it is one by one without tricks', () => {
  const players = crew(2);
  const game = words.create(fakeContext(players).ctx, 'milk');
  game.start();
  game.skip();
  game.action(players[1], 'mode', 'together');
  game.action(players[1], 'tricks', true);
  game.action(players[1], 'timer', false);
  assert.deepEqual(game.tvView().data, { tricks: false, timer: true });
  assert.equal(game.tvView().scene, 'setup');
  mock.timers.tick(60_000);
  assert.equal((game.tvView().data as any).mode, 'turns');
  assert.equal((game as any).withTricks, false);
  game.dispose();
});

test('without tricks there are none, and everybody has the same number of turns', () => {
  const { game, act } = begin(2, 'turns', false);
  let turns = 0;
  for (; game.tvView().scene === 'play'; turns++) {
    const seat = turns % 2;
    act(1 - seat, 'pass');
    const [move] = findMoves(game.fridge, game.seats[seat].rack);
    if (move) act(seat, 'play', move);
    else act(seat, 'swap', [game.seats[seat].rack[0].id]);
    assert.equal(game.stage, 'shown');
    mock.timers.tick(4000);
    assert.notEqual(game.stage, 'trick');
  }
  assert.equal(turns, 20);
  game.dispose();
});

test('a turn lays the magnets, gives points and fills the rack', () => {
  const { game, rejected, give, phone, act, score } = begin();
  give(0, 'sozzzz?');
  act(1, 'play', []);
  act(0, 'play', [{ id: 1002, cell: cellAt(6, 8), letter: 'z' }]);
  assert.match(rejected[0], /not a word/);
  act(0, 'play', [{ id: 1006, cell: cellAt(6, 8), letter: 's' }, { id: 1001, cell: cellAt(7, 8), letter: 'q' }]);
  assert.equal(game.last.points, 12, 'a plain magnet keeps its letter, and a wild one gives nothing');
  assert.deepEqual([score(0), phone(0).rack.length, phone(0).fridge.letters[cellAt(6, 8)]], [12, RACK, 'S']);
  mock.timers.tick(4000);
  assert.deepEqual([phone(0).mine, phone(1).mine, phone(2).wait], [false, true, 1]);
  game.dispose();
});

test('plans are kept, also for somebody else\'s turn, and lose what is no longer possible', () => {
  const { game, give, phone, act } = begin();
  give(0, 'saeiout');
  give(1, 'soaeiut');
  const plan = [{ id: 2000, cell: cellAt(6, 8), letter: 's' }, { id: 2001, cell: cellAt(7, 8), letter: 'o' }];
  act(1, 'draft', { n: 4, placed: [...plan, { id: 1000, cell: 0, letter: 's' }, { id: 2002, cell: -1, letter: 'a' }, null] });
  assert.deepEqual([phone(1).draft.n, phone(1).draft.placed, phone(1).draft.preview.points], [4, plan, 14]);
  act(1, 'draft', 'nonsense');
  act(0, 'play', [{ id: 1000, cell: cellAt(6, 8), letter: 's' }]);
  assert.deepEqual(phone(1).draft.placed, [plan[1]]);
  game.dispose();
});

test('when the time is up, a finished word still counts, and otherwise nothing happens', () => {
  const { game, give, phone, act, score } = begin();
  give(0, 'soaeiut');
  act(0, 'draft', { n: 1, placed: [{ id: 1000, cell: cellAt(6, 8), letter: 's' }] });
  mock.timers.tick(75_000);
  assert.deepEqual([game.last.what, score(0)], ['play', 12]);
  mock.timers.tick(4000);
  mock.timers.tick(75_000);
  assert.equal(phone(1).last.what, 'pass');
  game.dispose();
});

test('swapping takes the turn and changes only the chosen magnets', () => {
  const { game, give, act, phone } = begin();
  give(0, 'aeiouqz');
  act(0, 'swap', [1005, 1006, 2000]);
  assert.equal(phone(0).rack.length, RACK);
  assert.deepEqual(phone(0).rack.slice(0, 5).map((t: any) => t.letter), [...'aeiou']);
  assert.ok(!phone(0).rack.some((t: any) => t.id === 1005 || t.id === 1006));
  assert.equal(game.last.what, 'swap');
  game.dispose();
});

test('it ends early when everybody only passes', () => {
  const { game, act } = begin(2, 'turns', false);
  for (let i = 0; i < 4; i++) {
    act(i % 2, 'pass');
    mock.timers.tick(3000);
  }
  assert.equal(game.tvView().scene, 'final');
  game.dispose();
});

function trick(id: TrickId, count = 3, mode: Mode = 'turns') {
  const all = begin(count, mode);
  all.give(0, 'abcdefg');
  all.give(1, 'hijklmn');
  if (count > 2) all.give(2, 'opqrstu');
  all.game.board.award(all.game.seats[0].player, 50);
  all.game.board.award(all.game.seats[1].player, 20);
  return { ...all, play: () => all.game.dev(`trick-${id}`) };
}

for (const mode of MODES) test(`passing on gives each rack to the next player, and stirring deals all of them again (${mode})`, () => {
  const passed = trick('pass', 3, mode);
  passed.act(0, 'draft', { n: 1, placed: [{ id: 1000, cell: 0, letter: 'a' }] });
  passed.play();
  assert.deepEqual(passed.letters(), ['opqrstu', 'abcdefg', 'hijklmn']);
  assert.deepEqual(passed.phone(0).draft.placed, []);
  passed.game.dispose();

  const two = trick('pass', 2, mode);
  two.play();
  assert.deepEqual(two.letters(), ['hijklmn', 'abcdefg']);
  two.game.dispose();

  const stirred = trick('stir', 3, mode);
  stirred.play();
  assert.deepEqual(stirred.letters().map((l: string) => l.length), [RACK, RACK, RACK]);
  assert.equal([...stirred.letters().join('')].sort().join(''), 'abcdefghijklmnopqrstu');
  stirred.game.dispose();
});

for (const mode of MODES) test(`pity gives a wild magnet to the last player, and leftovers one more to everybody (${mode})`, () => {
  const pity = trick('pity', 3, mode);
  pity.play();
  assert.deepEqual(pity.letters().map((l: string) => [...l].filter((c) => c === '?').length), [0, 0, 1]);
  assert.deepEqual([pity.letters()[2].length, pity.game.trick.to], [RACK, pity.game.seats[2].player.id]);
  pity.game.dispose();

  const more = trick('leftovers', 3, mode);
  more.play();
  assert.deepEqual(more.letters().map((l: string) => l.length), [RACK + 1, RACK + 1, RACK + 1]);
  assert.equal(more.game.possible('leftovers'), false);
  more.game.dispose();
});

for (const mode of MODES) test(`the wet cloth moves every stain that is left to a free place (${mode})`, () => {
  const cloth = trick('cloth', 3, mode);
  cloth.game.fridge = new Fridge('milk');
  const before = [...cloth.game.fridge.stains.values()].sort();
  cloth.play();
  const { stains, magnets } = cloth.game.fridge;
  assert.deepEqual([...stains.values()].sort(), before);
  assert.ok([...stains.keys()].every((cell) => cell >= 0 && cell < CELLS && !magnets[cell]));
  cloth.game.dispose();
});

for (const mode of MODES) test(`the first pays the rent to the last, if there is enough between them (${mode})`, () => {
  const rent = trick('rent', 3, mode);
  rent.play();
  assert.deepEqual([rent.score(0), rent.score(1), rent.score(2)], [40, 20, 10]);
  rent.game.dispose();
  const { game } = begin(3, mode);
  assert.deepEqual([game.possible('rent'), game.possible('pity')], [false, false]);
  game.dispose();
});

test('the cat sits on four free places until everybody had a turn', () => {
  const { game, play, act, phone } = trick('cat');
  play();
  const cat: number[] = phone(0).fridge.cat;
  assert.ok(cat.length === 4 && cat.every((cell) => !game.fridge.magnets[cell]));
  assert.match(game.fridge.judge([{ id: 1, cell: cat[0], letter: 's', wild: false }]).problem, /taken/);
  for (const move of findMoves(game.fridge, game.seats[0].rack)) assert.ok(move.every((p) => !cat.includes(p.cell)));
  mock.timers.tick(6000);
  assert.equal(game.possible('happy'), false, 'only one trick lasts at a time');
  game.untilTrick = 9;
  for (let i = 0; i < 3; i++) {
    assert.equal(phone(0).fridge.cat.length, 4);
    act(i, 'pass');
    mock.timers.tick(3000);
  }
  assert.deepEqual([phone(0).fridge.cat, phone(0).active], [[], undefined]);
  game.dispose();
});

test('when something burns, there is half the time, and a last short round has no lasting tricks', () => {
  const { game, play } = trick('burning');
  play();
  mock.timers.tick(6000);
  assert.equal(game.tvView().timer.total, 37_500);
  game.effect = undefined;
  game.turn = game.rounds * 3 - 2;
  for (const [id, { lasts }] of Object.entries(TRICKS)) if (lasts) assert.equal(game.possible(id), false, id);
  game.dispose();
});

test('tricks come every 2 or 3 turns, and none repeats before the others had a chance', () => {
  const { game, act } = begin(3);
  const seen: string[] = [];
  let since = 0;
  while (game.tvView().scene === 'play') {
    if (game.stage === 'trick') {
      seen.push(game.trick.id);
      assert.ok(since === 2 || since === 3, `after ${since} turns`);
      since = 0;
      mock.timers.tick(6000);
      continue;
    }
    const seat = game.turn % 3;
    act(seat, 'swap', [game.seats[seat].rack[0].id]);
    game.passes = 0;
    since++;
    mock.timers.tick(4000);
  }
  assert.ok(seen.length >= 7, String(seen.length));
  // Rent and pity need a leader, and nobody has points here.
  assert.equal(new Set(seen.slice(0, 5)).size, 5);
  game.dispose();
});

/** Seat 0 has a word for 12 points and seat 1 one for 14, on the same places. */
function together(tricks = false) {
  const all = begin(3, 'together', tricks);
  all.give(0, 'saeiout');
  all.give(1, 'soaeiut');
  const s = [{ id: 1000, cell: cellAt(6, 8), letter: 's' }];
  const so = [{ id: 2000, cell: cellAt(6, 8), letter: 's' }, { id: 2001, cell: cellAt(7, 8), letter: 'o' }];
  const tv = () => all.game.tvView().data;
  return { ...all, s, so, tv, scores: () => [0, 1, 2].map(all.score) };
}

test('all at once: everybody gets the points of their word, and only the best one stays', () => {
  const { game, act, s, so, tv, phone, scores } = together();
  act(1, 'play', so);
  act(0, 'play', s);
  assert.deepEqual([game.stage, scores()], ['think', [0, 0, 0]]);
  act(2, 'pass');
  assert.deepEqual([tv().stage, scores()], ['reveal', [12, 0, 0]]);
  assert.deepEqual(tv().results.map((r: any) => r.points), [0, 12], 'the best word is still a secret');
  assert.equal(tv().fridge.letters[cellAt(6, 8)], '.');
  mock.timers.tick(2400);
  assert.deepEqual([tv().stage, tv().last.by, scores()], ['shown', game.seats[1].player.id, [12, 14, 0]]);
  assert.deepEqual([tv().fridge.letters[cellAt(6, 8)], tv().fridge.letters[cellAt(7, 8)]], ['s', 'o']);
  for (const seat of [0, 1]) {
    assert.equal(phone(seat).rack.length, RACK);
    assert.ok(!phone(seat).rack.some((t: any) => [1000, 2000, 2001].includes(t.id)), 'nobody keeps what they used');
  }
  assert.ok(game.box.tiles.some((t: any) => t.id === 1000) && !game.box.tiles.some((t: any) => t.id === 2000));
  mock.timers.tick(4000);
  assert.deepEqual([tv().stage, tv().round, tv().results], ['think', 2, undefined]);
  game.dispose();
});

test('all at once: with equal points, whoever was ready first stays', () => {
  const { game, act, s, so, tv, scores } = together();
  act(1, 'play', so.slice(0, 1));
  act(0, 'play', s);
  act(2, 'pass');
  mock.timers.tick(2400);
  assert.deepEqual([tv().last.by, scores()], [game.seats[1].player.id, [12, 12, 0]]);
  game.dispose();
});

test('all at once: a decision can change until everybody is ready, and nobody else sees it', () => {
  const { game, act, s, phone, tv, rejected, scores } = together();
  act(0, 'play', [{ ...s[0], cell: 0 }]);
  assert.match(rejected[0], /Touch/);
  act(0, 'play', s);
  assert.deepEqual([phone(0).done, phone(0).mine, phone(1).mine], ['play', false, true]);
  assert.deepEqual(tv().seats.map((x: any) => x.done), [true, false, false]);
  assert.ok(!('results' in phone(1)) || !phone(1).results);
  act(0, 'draft', { n: 9, placed: [] });
  assert.equal(phone(0).draft.placed.length, 1);
  act(0, 'undo');
  assert.equal(phone(0).done, undefined);
  act(0, 'swap', [1001, 1002]);
  act(1, 'pass');
  act(2, 'pass');
  assert.deepEqual([tv().last.what, phone(0).rack.length, scores()], ['nobody', RACK, [0, 0, 0]]);
  assert.ok(phone(0).rack.some((t: any) => t.id === 1000) && !phone(0).rack.some((t: any) => t.id === 1001));
  game.dispose();
});

test('all at once: when the time is up, finished words count, and two empty rounds end the game', () => {
  const { game, act, so, tv, scores } = together();
  act(1, 'draft', { n: 1, placed: so });
  mock.timers.tick(90_000);
  assert.deepEqual([tv().last.by, scores()], [game.seats[1].player.id, [0, 14, 0]]);
  mock.timers.tick(4000);
  for (let round = 0; round < 2; round++) {
    assert.equal(game.tvView().scene, 'play');
    for (const seat of [0, 1, 2]) act(seat, 'pass');
    mock.timers.tick(3000);
  }
  assert.equal(game.tvView().scene, 'final');
  game.dispose();
});

test('all at once: a trick that lasts counts for everybody in one round', () => {
  const points: Partial<Record<TrickId, number[]>> = { happy: [24, 28], vowels: [12, 17], critic: [22, 24], opposite: [18, 28] };
  for (const id of Object.keys(TRICKS) as TrickId[]) {
    if (!TRICKS[id].lasts) continue;
    const { game, act, s, so, tv, scores } = together();
    game.dev(`trick-${id}`);
    mock.timers.tick(6000);
    assert.deepEqual(tv().active, { id, turns: 1 });
    assert.equal(game.tvView().timer.total, id === 'burning' ? 45_000 : 90_000);
    assert.equal(tv().fridge.cat.length, id === 'cat' ? 4 : 0);
    if (points[id]) {
      act(0, 'play', s);
      act(1, 'play', so);
    } else for (const seat of [0, 1]) act(seat, 'pass');
    act(2, 'pass');
    mock.timers.tick(2400);
    if (points[id]) assert.deepEqual(scores().slice(0, 2), points[id], id);
    mock.timers.tick(4000);
    assert.deepEqual([tv().active, tv().fridge.cat], [undefined, []], id);
    game.dispose();
  }
});

test('all at once: 10 rounds, with a trick after every 1 or 2 if they are on', () => {
  for (const tricks of [true, false]) {
    const { game, act, tv } = together(tricks);
    let rounds = 0;
    let since = 0;
    let seen = 0;
    while (game.tvView().scene === 'play') {
      if (tv().stage === 'trick') {
        assert.ok(since === 1 || since === 2);
        since = 0;
        seen++;
        mock.timers.tick(6000);
        continue;
      }
      for (const seat of [0, 1, 2]) act(seat, 'pass');
      game.passes = 0;
      rounds++;
      since++;
      mock.timers.tick(3000);
    }
    assert.equal(rounds, 10);
    assert.ok(tricks ? seen >= 4 : !seen);
    game.dispose();
  }
});

test('a hint is a simple word that is not the best one, and the next hint is another one', () => {
  const fridge = door();
  const rack = [...'soteanr'].map((letter, id) => ({ id, letter }));
  const best = fridge.judge(bestMove(fridge, rack)!).points;
  const known: string[] = [];
  for (let i = 0; i < 10; i++) {
    const { placed, word } = simpleMove(fridge, rack, known)!;
    const { problem, points } = fridge.judge(placed);
    assert.equal(problem, undefined);
    assert.ok(word.length === 3 || word.length === 4, word);
    assert.ok(points < best && !known.includes(word), word);
    known.push(word);
  }
  for (const move of findMoves(fridge, rack)) assert.ok(fridge.judge(move).points <= best);
});

test('a hint is never rude, although the word counts', () => {
  const fridge = door();
  const rack = [...'as'].map((letter, id) => ({ id, letter }));
  fridge.magnets.fill(undefined);
  fridge.put(cellAt(6, 6), { letter: 's' });
  assert.ok(isWord('ass'));
  for (let i = 0; i < 20; i++) assert.notEqual(simpleMove(fridge, rack)?.word, 'ass');
});

for (const mode of MODES) test(`a hint is laid only on the phone of who asked (${mode})`, () => {
  const { game, give, phone, act, rejected } = begin(3, mode, false);
  give(0, 'soteanr');
  give(1, 'soteanr');
  act(0, 'draft', { n: 5, placed: [] });
  for (const seat of [0, 1]) act(seat, 'hint');
  assert.equal(phone(0).draft.n, 6);
  for (const seat of [0, 1]) assert.ok(phone(seat).draft.placed.length && !phone(seat).draft.preview.problem, 'also to plan ahead');
  assert.equal(phone(2).draft.placed.length, 0);
  act(0, 'play', phone(0).draft.placed);
  if (mode === 'together') {
    act(0, 'hint');
    assert.equal(phone(0).draft.n, 6, 'too late');
  } else assert.equal(game.last.what, 'play');
  game.dispose();

  const poor = begin(3, mode, false);
  poor.give(0, 'vvvvvvv');
  poor.act(0, 'hint');
  assert.match(poor.rejected[0], /Swap/);
  assert.equal(rejected.length, 0);
  poor.game.dispose();
});

test('in dev mode, the super hint lays the word with the most points', () => {
  const { game, give, phone } = begin();
  give(0, 'soteanr');
  game.dev('super', game.seats[0].player);
  const { preview } = phone(0).draft;
  assert.equal(preview.problem, undefined);
  for (const move of findMoves(game.fridge, game.seats[0].rack)) assert.ok(game.fridge.judge(move).points <= preview.points);
  game.dispose();
});

for (const mode of MODES) test(`without the timer, the game waits until everybody has decided (${mode})`, () => {
  const { game, act, phone } = begin(3, mode, true, false);
  assert.equal(game.possible('burning'), false);
  assert.equal(game.tvView().timer, undefined);
  mock.timers.tick(20 * 60_000);
  assert.deepEqual([game.stage, game.turn, phone(0).mine], ['think', 0, true]);
  const seats = mode === 'turns' ? [0] : [0, 1];
  for (const seat of seats) act(seat, 'pass');
  if (mode === 'together') {
    // Whoever is gone doesn't keep the others waiting.
    const gone = game.seats[2].player;
    gone.connected = false;
    game.presence(gone);
  }
  assert.equal(game.stage, 'shown');
  game.dispose();
});
