import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { newRoom, nextStep, type Room } from '../src/games/lockedin/room.ts';
import { DOOR, FLAGS, PLURALS, RECIPES, SHELF, type ItemId, type LockedPhone, type LockedTv } from '../src/games/lockedin/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { lockedin } = await import('../src/games/lockedin/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Works a code out like a person: only from the text of its notes and what the TV shows. */
function decipher(notes: string[], { clock, flags, shelf }: Pick<Room, 'clock' | 'flags' | 'shelf'>): string {
  const all = notes.map((n) => n.replace(/^For the [^:]+: /, '')).join(' ');
  const numbers = (text: string) => [...text.matchAll(/\d/g)].map((m) => Number(m[0]));
  if (all.includes('clock')) return `${clock.hour}`.padStart(2, '0') + `${clock.minute}`.padStart(2, '0');
  if (all.includes('count on')) return [...all.matchAll(/the ([a-z]+)[,.]/g)].map((m) => shelf.filter((s) => PLURALS[SHELF[s]] === m[1]).length).join('');
  if (all.includes('flags')) return flags.map((f) => all.match(new RegExp(`${FLAGS[f].name} is (\\d)`))![1]).join('');
  if (all.includes('letters')) return all.match(/have\? ([A-Z, ]+)\./)![1].split(', ').map((w) => w.length).join('');
  if (all.includes('not in this order')) {
    const sorted = numbers(all).sort((a, b) => a - b);
    return (all.includes('start with the smallest') ? sorted : sorted.reverse()).join('');
  }
  if (all.includes('star')) {
    const star = Number(all.match(/star is (\d)/)![1]);
    const step = (who: string) => {
      const [, n, sign] = all.match(new RegExp(`${who} is (\\d) (more|less)`, 'i'))!;
      return sign === 'more' ? Number(n) : -Number(n);
    };
    const moon = star + step('moon');
    const values: Record<string, number> = { star, moon, sun: moon + step('sun') };
    return all.match(/code is (\w+), (\w+), (\w+)/)!.slice(1, 4).map((w) => values[w]).join('');
  }
  return ['first', 'second', 'third'].map((o) => all.match(new RegExp(`${o} number is (\\d)`))![1]).join('');
}

test('every room can be solved with what is found in it, and nothing in it is useless', () => {
  for (let i = 0; i < 1500; i++) {
    const players = (i % 6) + 1;
    const room = newRoom(players);
    const opened = new Set<number>();
    let bag: ItemId[] = [];
    const seen: string[] = [];
    const codeOf = (lock: number) => decipher(seen.filter((n) => n.startsWith(`For the ${lock === DOOR ? 'door' : room.spots[lock].name}:`)), room);
    const open = (id: number) => {
      opened.add(id);
      bag.push(...room.spots[id].items);
      seen.push(...room.spots[id].notes.map((n) => n.text));
    };
    for (let steps = 0; ; steps++) {
      assert.ok(steps < 40, 'the room never ends');
      const step = nextStep(room, opened, bag);
      assert.ok(step, 'the room is stuck');
      if ('search' in step) open(step.search);
      else if ('use' in step) {
        bag = bag.filter((b) => b !== step.use);
        open(step.spot);
      } else if ('combine' in step) {
        const makes = RECIPES.find(([a, b]) => step.combine[0] === a && step.combine[1] === b)![2];
        bag = [...bag.filter((b) => !step.combine.includes(b)), makes];
      } else {
        const code = step.code === DOOR ? room.door.code : room.spots[step.code].code!.code;
        assert.match(code, /^\d{3,4}$/);
        assert.equal(codeOf(step.code), code);
        if (step.code === DOOR) break;
        open(step.code);
      }
    }
    assert.equal(opened.size, room.spots.length);
    assert.deepEqual(bag, []);
    // Everybody can search something at once, and nobody has much more to do than somebody else.
    assert.ok(room.spots.filter((s) => !s.item && !s.code).length >= players);
    assert.equal(room.spots.length % players, 0);
  }
});

test('everybody searches other furniture, only its owner sees the notes, and the bag is shared', () => {
  const players = crew(3);
  const game = lockedin.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  mock.timers.tick(18_000);
  const phone = (i: number) => game.playerView(players[i]).data as LockedPhone;
  const ids = players.flatMap((_, i) => phone(i).spots.map((s) => s.id));
  assert.equal(new Set(ids).size, 9);
  const other = phone(1).spots.find((s) => s.state === 'closed')!;
  game.action(players[0], 'search', other.id);
  assert.equal(phone(1).spots.find((s) => s.id === other.id)!.state, 'closed');
  game.action(players[1], 'search', other.id);
  const found = phone(1).spots.find((s) => s.id === other.id)!.found!;
  assert.ok(found.items.length + found.notes.length || found.joke);
  assert.deepEqual(phone(0).bag, found.items);
  assert.ok(!JSON.stringify(game.tvView()).includes('For the '));

  players[1].connected = false;
  game.presence(players[1]);
  assert.ok([...phone(0).spots, ...phone(2).spots].some((s) => s.id === other.id));
  game.dispose();
});

test('a wrong code blocks the lock for a moment, and leaving with time left is worth more', () => {
  const players = crew(2);
  const game = lockedin.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  mock.timers.tick(18_000);
  const tv = () => game.tvView().data as LockedTv;
  game.dev!('wrong', players[0]);
  const { n } = tv().event!;
  game.dev!('wrong', players[0]);
  assert.equal(tv().event!.n, n);
  for (let i = 0; i < 40 && tv().stage === 'search'; i++) {
    mock.timers.tick(1000);
    game.dev!('step');
  }
  assert.equal(tv().stage, 'out');
  assert.equal(tv().points, 100 + 7 * 10 - 10);
  game.dispose();
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(lockedin));
